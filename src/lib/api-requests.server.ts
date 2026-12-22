import { apiError } from "@/lib/api-route";
import { UAE_AREAS } from "@/lib/uae-areas";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp-contact";

// Checks shared by the phone app's guest and signed-in booking operations.
export function readWhatsApp(value: string): string {
  const number = normalizeWhatsAppNumber(value);
  if (!number) throw apiError(400, "Enter your WhatsApp number with country code, for example +971 50 123 4567");
  return number;
}

export function readLocation(area: string, detail?: string): string {
  const known = UAE_AREAS.find((a) => a.name === area);
  if (!known) throw apiError(400, "Please choose your area");
  return (detail ? `${known.name} · ${detail}` : known.name).slice(0, 200);
}

export function readTimes(startsAt: string, endsAt: string): { start: Date; end: Date } {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const now = Date.now();
  const length = end.getTime() - start.getTime();
  if (start.getTime() < now + 30 * 60_000 || start.getTime() > now + 60 * 86_400_000 || length <= 0 || length > 12 * 3_600_000) {
    throw apiError(400, "Please choose a time at least 30 minutes from now, up to 12 hours long");
  }
  return { start, end };
}

// The database's own refusals are written for people ("You already have a request waiting…"): pass them on.
export function passDatabaseRefusal(error: { code?: string; message: string } | null): void {
  if (!error) return;
  if (error.code === "P0001") throw apiError(400, error.message);
  throw error;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Limits an open form by caller address; the address is stored scrambled.
export async function limitByCaller(request: Request, name: string, limit: number, windowSeconds: number): Promise<void> {
  const ip =
    request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("api_rate_hit", {
    _key: `${name}:${await sha256(ip)}`,
    _limit: limit,
    _window_seconds: windowSeconds,
  });
  if (error) throw error;
  if (!data) throw apiError(429, "Too many requests from this connection. Please try again in a little while.");
}
