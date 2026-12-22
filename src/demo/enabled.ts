/**
 * Decides whether this page runs on demo data. An allow-list on purpose: any
 * address not named here, including bluelink.life, always uses the real database.
 */
export const DEMO_SWITCH_KEY = "bluelink-demo";

export function isDemoHost(host: string): boolean {
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (host.endsWith(".lovableproject.com")) return true;
  // Lovable previews look like id-preview--….lovable.app; the published address has no such prefix.
  return /^(id-)?preview(-[a-z0-9]+)?--[a-z0-9-]+\.lovable\.app$/.test(host);
}

export function isDemo(): boolean {
  if (typeof window === "undefined" || !isDemoHost(window.location.hostname)) return false;
  try {
    return localStorage.getItem(DEMO_SWITCH_KEY) !== "off";
  } catch {
    return true;
  }
}
