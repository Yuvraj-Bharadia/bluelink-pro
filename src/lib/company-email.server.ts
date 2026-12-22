// Server-only: sends and checks the one-time code that confirms a registered company's business email.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { businessEmailProblem, emailDomain, hasMailServer } from "./business-email";

export type CompanyEmailResult = { ok: true } | { ok: false; error: string };

const CODE_MINUTES = 10;
const MAX_TRIES = 5;
const MAX_SENDS_PER_HOUR = 5;
const SECONDS_BETWEEN_SENDS = 55;

const fail = (error: string): CompanyEmailResult => ({ ok: false, error });

/** Whether the domain publishes a mail server. Fails open when no lookup service can be reached. */
async function domainReceivesMail(domain: string): Promise<boolean> {
  const name = encodeURIComponent(domain);
  for (const url of [`https://cloudflare-dns.com/dns-query?name=${name}&type=MX`, `https://dns.google/resolve?name=${name}&type=MX`]) {
    try {
      const res = await fetch(url, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      const answer = hasMailServer(await res.json());
      if (answer !== null) return answer;
    } catch {
      // try the next lookup service
    }
  }
  return true;
}

/** The full check: a company's own domain that can actually receive email. */
export async function businessEmailCheck(email: string): Promise<CompanyEmailResult> {
  const problem = businessEmailProblem(email);
  if (problem) return fail(problem);
  const domain = emailDomain(email);
  if (!domain || !(await domainReceivesMail(domain))) {
    return fail("We couldn't find a mailbox at that address. Check the spelling of your business email.");
  }
  return { ok: true };
}

async function hashCode(userId: string, code: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${userId}:${code}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

function newCode(): string {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return ((n[0] ?? 0) % 1_000_000).toString().padStart(6, "0");
}

export async function sendCompanyCode(userId: string, rawEmail: string, rawCompany: string): Promise<CompanyEmailResult> {
  const email = rawEmail.trim().toLowerCase();
  const companyName = rawCompany.trim().slice(0, 120);
  if (companyName.length < 2) return fail("Enter your company name.");
  const checked = await businessEmailCheck(email);
  if (!checked.ok) return checked;

  const { data: worker } = await supabaseAdmin.from("workers").select("user_id").eq("user_id", userId).maybeSingle();
  if (!worker) return fail("Only service provider accounts can register a company.");

  const { data: taken } = await supabaseAdmin
    .from("company_email_verifications").select("user_id")
    .eq("email", email).not("verified_at", "is", null).neq("user_id", userId).limit(1);
  if (taken && taken.length > 0) return fail("That business email is already registered to another company on BlueLink.");

  const now = Date.now();
  const { data: row } = await supabaseAdmin.from("company_email_verifications").select("sends, sends_window_started_at, last_sent_at").eq("user_id", userId).maybeSingle();
  if (row?.last_sent_at && now - new Date(row.last_sent_at).getTime() < SECONDS_BETWEEN_SENDS * 1000) {
    return fail("We just sent a code. Please wait a minute before asking for another.");
  }
  const windowOpen = row ? now - new Date(row.sends_window_started_at).getTime() < 60 * 60 * 1000 : false;
  const sends = windowOpen && row ? row.sends : 0;
  if (sends >= MAX_SENDS_PER_HOUR) return fail("Too many codes requested. Please try again in an hour.");

  const code = newCode();
  const stamp = new Date(now).toISOString();
  const { error } = await supabaseAdmin.from("company_email_verifications").upsert({
    user_id: userId,
    email,
    company_name: companyName,
    code_hash: await hashCode(userId, code),
    code_expires_at: new Date(now + CODE_MINUTES * 60 * 1000).toISOString(),
    attempts: 0,
    sends: sends + 1,
    sends_window_started_at: windowOpen && row ? row.sends_window_started_at : stamp,
    last_sent_at: stamp,
    verified_at: null,
    updated_at: stamp,
  });
  if (error) {
    console.error("company code save failed", error.message);
    return fail("We couldn't send the code. Please try again.");
  }

  try {
    const sent = await sendTemplateEmail("company-email-code", email, {
      templateData: { code, companyName },
      idempotencyKey: `company-email-code-${userId}-${now}`,
    });
    if (!sent.sent) return fail("We can't send email to that address. Please use another business email.");
  } catch (e) {
    console.error("company code email failed", e instanceof Error ? e.message : e);
    return fail("We couldn't send the code. Please try again in a few minutes.");
  }
  return { ok: true };
}

export async function verifyCompanyCode(userId: string, code: string): Promise<CompanyEmailResult> {
  const { data: row } = await supabaseAdmin.from("company_email_verifications")
    .select("email, company_name, code_hash, code_expires_at, attempts").eq("user_id", userId).maybeSingle();
  if (!row?.code_hash || !row.code_expires_at || new Date(row.code_expires_at).getTime() < Date.now()) {
    return fail("That code has expired. Ask for a new one.");
  }
  if (row.attempts >= MAX_TRIES) return fail("Too many wrong tries. Ask for a new code.");

  // Count the try before comparing, and only if nobody else counted it first.
  const { data: counted } = await supabaseAdmin.from("company_email_verifications")
    .update({ attempts: row.attempts + 1 }).eq("user_id", userId).eq("attempts", row.attempts).select("user_id");
  if (!counted || counted.length === 0) return fail("Please try that code again.");
  if ((await hashCode(userId, code)) !== row.code_hash) return fail("That code isn't right. Check the email and try again.");

  const stamp = new Date().toISOString();
  const { error: markError } = await supabaseAdmin.from("company_email_verifications")
    .update({ verified_at: stamp, code_hash: null, code_expires_at: null, updated_at: stamp }).eq("user_id", userId);
  if (markError) {
    if (markError.code === "23505") return fail("That business email is already registered to another company on BlueLink.");
    console.error("company verify failed", markError.message);
    return fail("We couldn't confirm the code. Please try again.");
  }
  const { error } = await supabaseAdmin.from("workers")
    .update({ provider_type: "company", company_name: row.company_name, business_email_verified_at: stamp }).eq("user_id", userId);
  if (error) {
    console.error("company status update failed", error.message);
    return fail("We couldn't update your profile. Please try again.");
  }
  return { ok: true };
}
