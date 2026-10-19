/** Require an explicit country code; never guess a client's country. */
export function normalizeWhatsAppNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!/^(\+|00)[\d\s().-]+$/.test(trimmed)) return null;
  const compact = trimmed.replace(/[\s().-]/g, '').replace(/^00/, '+');
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact : null;
}

/** wa.me link to the exact number, optionally with a ready-to-send greeting. */
export function whatsAppContactHref(value: string | null, text?: string): string | null {
  const number = value ? normalizeWhatsAppNumber(value) : null;
  if (!number) return null;
  const base = `https://wa.me/${number.slice(1)}`;
  const message = text?.trim();
  return message ? `${base}?text=${encodeURIComponent(message.slice(0, 500))}` : base;
}

/** Friendly first message a service provider sends about a request. */
export function providerGreeting(opts: { clientName?: string | null; service?: string | null; when?: string | null }): string {
  const name = opts.clientName?.trim() ? ` ${opts.clientName.trim().split(/\s+/)[0]}` : '';
  const service = opts.service?.trim() ? ` ${opts.service.trim()}` : '';
  const when = opts.when ? ` for ${opts.when}` : '';
  return `Hi${name}, this is your BlueLink service provider about your${service} request${when}.`;
}
