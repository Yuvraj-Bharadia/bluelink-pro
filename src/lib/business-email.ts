// Decides whether an address is a company's own email rather than a personal or throwaway mailbox.
// Shared by the sign-up form (instant feedback) and the server (the check that counts).

// Mailbox brands that exist under many country endings, e.g. yahoo.co.uk, hotmail.fr, outlook.ae.
const PERSONAL_BRANDS = ["gmail", "googlemail", "yahoo", "ymail", "rocketmail", "hotmail", "outlook", "live", "msn", "gmx", "yandex", "icloud", "aol", "protonmail", "zoho", "zohomail"];

const PERSONAL_DOMAINS = new Set([
  "me.com", "mac.com", "proton.me", "pm.me", "tutanota.com", "tuta.io", "tutamail.com", "mail.com", "email.com",
  "mail.ru", "inbox.ru", "list.ru", "bk.ru", "rambler.ru", "qq.com", "163.com", "126.com", "sina.com", "naver.com",
  "daum.net", "rediffmail.com", "fastmail.com", "fastmail.fm", "hey.com", "duck.com", "hushmail.com", "mailfence.com",
  "inbox.com", "web.de", "t-online.de", "orange.fr", "free.fr", "laposte.net", "libero.it", "comcast.net", "verizon.net",
  "att.net", "sbcglobal.net", "btinternet.com", "sky.com", "emirates.net.ae", "eim.ae",
  // Throwaway inboxes
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com", "temp-mail.org", "yopmail.com",
  "sharklasers.com", "trashmail.com", "getnada.com", "dispostable.com", "maildrop.cc", "throwawaymail.com",
  "mohmal.com", "emailondeck.com", "fakeinbox.com", "mailnesia.com", "tempail.com", "moakt.com", "burnermail.io",
]);

export const BUSINESS_EMAIL_HINT = "Use your company's own email address, such as name@yourcompany.com. Personal addresses like Gmail, Yahoo or Outlook aren't accepted.";

/** The part after the @, lower-cased, or null when the address is not a plausible email. */
export function emailDomain(email: string): string | null {
  const value = email.trim().toLowerCase();
  if (value.length > 254 || !/^[^\s@]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(value)) return null;
  return value.slice(value.lastIndexOf("@") + 1);
}

/** Returns why an address can't be used as a business email, or null when it can. */
export function businessEmailProblem(email: string): string | null {
  const domain = emailDomain(email);
  if (!domain) return "Enter a valid business email address.";
  if (domain === "bluelink.life" || domain.endsWith(".bluelink.life")) return BUSINESS_EMAIL_HINT;
  const labels = domain.split(".");
  // The brand is the first label of a two- or three-part domain: gmail.com, yahoo.co.uk.
  const brand = labels.length === 2 || (labels.length === 3 && (labels[1]?.length ?? 9) <= 3) ? labels[0] : undefined;
  if (PERSONAL_DOMAINS.has(domain) || (brand !== undefined && PERSONAL_BRANDS.includes(brand))) return BUSINESS_EMAIL_HINT;
  return null;
}

/**
 * Reads a DNS-over-HTTPS answer to a mail-server (MX) lookup: true when the domain accepts email,
 * false when it has none or doesn't exist, null when the answer says nothing either way.
 */
export function hasMailServer(answer: unknown): boolean | null {
  if (typeof answer !== "object" || answer === null) return null;
  const { Status: status, Answer: records } = answer as { Status?: unknown; Answer?: unknown };
  if (status === 3) return false;
  if (status !== 0) return null;
  const hosts = (Array.isArray(records) ? records : [])
    .filter((r): r is { type: number; data: string } => typeof r === "object" && r !== null && (r as { type?: unknown }).type === 15 && typeof (r as { data?: unknown }).data === "string")
    .map((r) => r.data.trim().split(/\s+/)[1] ?? "");
  return hosts.some((host) => host !== "" && host !== ".");
}
