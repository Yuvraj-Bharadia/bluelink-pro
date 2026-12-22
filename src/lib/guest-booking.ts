import { normalizeWhatsAppNumber } from "./whatsapp-contact";
import { findArea } from "./uae-areas";

export type GuestContact = { name: string; whatsapp: string; location: string };
export type GuestContactResult = { ok: true; value: GuestContact } | { ok: false; error: string };

/** A guest books with just a name, a WhatsApp number with country code and an area. */
export function validateGuestContact(input: { name: string; whatsapp: string; area: string; detail?: string }): GuestContactResult {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) return { ok: false, error: "Please enter your name" };
  const whatsapp = normalizeWhatsAppNumber(input.whatsapp);
  if (!whatsapp) return { ok: false, error: "Enter your WhatsApp number with country code, for example +971 50 123 4567" };
  const area = findArea(input.area);
  if (!area) return { ok: false, error: "Please choose your area" };
  const detail = input.detail?.trim().slice(0, 150);
  return { ok: true, value: { name, whatsapp, location: detail ? `${area.name} · ${detail}` : area.name } };
}

/** The request note: what the person wrote plus any extras they ticked. */
export function requestMessage(note: string, extras: string[]): string | null {
  const parts = [note.trim(), extras.length ? `Also needed: ${extras.join(", ")}` : ""].filter(Boolean);
  return parts.length ? parts.join("\n").slice(0, 1000) : null;
}

const TOKENS_KEY = "bluelink-guest-bookings";
const CONTACT_KEY = "bluelink-guest-contact";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Private booking links this browser has created, newest first. */
export function loadGuestTokens(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string" && UUID.test(t)).slice(0, 20) : [];
  } catch { return []; }
}
export function rememberGuestToken(token: string) {
  if (!UUID.test(token)) return;
  localStorage.setItem(TOKENS_KEY, JSON.stringify([token, ...loadGuestTokens().filter((t) => t !== token)].slice(0, 20)));
}
export function forgetGuestTokens() { localStorage.removeItem(TOKENS_KEY); }

export function rememberGuestContact(contact: { name: string; whatsapp: string }) {
  localStorage.setItem(CONTACT_KEY, JSON.stringify(contact));
}
export function loadGuestContact(): { name: string; whatsapp: string } | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(CONTACT_KEY) ?? "null") as { name?: unknown; whatsapp?: unknown } | null;
    return parsed && typeof parsed.name === "string" && typeof parsed.whatsapp === "string" ? { name: parsed.name, whatsapp: parsed.whatsapp } : null;
  } catch { return null; }
}
