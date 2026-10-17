/** Require an explicit country code; never guess a client's country. */
export function normalizeWhatsAppNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!/^(\+|00)[\d\s().-]+$/.test(trimmed)) return null;
  const compact = trimmed.replace(/[\s().-]/g, '').replace(/^00/, '+');
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact : null;
}

export function whatsAppContactHref(value: string | null): string | null {
  const number = value ? normalizeWhatsAppNumber(value) : null;
  return number ? `https://wa.me/${number.slice(1)}` : null;
}