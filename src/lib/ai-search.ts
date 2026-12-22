// Client-safe shapes and checks for the search assistant.
export type ProviderType = "company" | "freelancer";

export type ServiceSuggestion = {
  /** One short sentence restating the need. */
  summary: string;
  /** Up to three category slugs, best match first. */
  categories: string[];
  /** Area slug from the UAE area list, when the request names a place. */
  area: string | null;
  providerType: ProviderType | null;
  verifiedOnly: boolean;
  /** Two or three letter code of the language the person used, when recognised. */
  language: string | null;
};

export const AI_QUERY_MAX = 300;

/**
 * The model's answer is untrusted: keep only categories and areas that really
 * exist, so the assistant can never send people to a filter that matches nothing.
 */
export function sanitizeSuggestion(
  raw: unknown,
  known: { categories: ReadonlySet<string>; areas: ReadonlySet<string> },
): ServiceSuggestion {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = Array.isArray(r["categories"]) ? r["categories"] : [];
  const categories: string[] = [];
  for (const item of list) {
    if (typeof item === "string" && known.categories.has(item) && !categories.includes(item)) categories.push(item);
    if (categories.length === 3) break;
  }
  const area = typeof r["area"] === "string" && known.areas.has(r["area"]) ? r["area"] : null;
  const type = r["provider_type"];
  return {
    summary: typeof r["summary"] === "string" ? r["summary"].trim().slice(0, 200) : "",
    categories,
    area,
    providerType: type === "company" || type === "freelancer" ? type : null,
    verifiedOnly: r["verified_only"] === true,
    language: typeof r["language"] === "string" && /^[a-z]{2,3}$/.test(r["language"]) ? r["language"] : null,
  };
}
