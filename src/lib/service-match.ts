import type { ServiceSuggestion } from "./ai-search";
import { UAE_AREAS } from "./uae-areas";

// Everyday words for each service, used when the AI assistant can't be reached.
const WORDS: [slug: string, words: RegExp][] = [
  ["ac-hvac", /\b(ac|a\/c|air ?con\w*|hvac|cooling|duct)\b/],
  ["plumbing", /\b(plumb\w*|tap|pipe|drain|toilet|sink|water heater|leak\w*)\b/],
  ["electrical", /\b(electric\w*|socket|wiring|breaker|light(s|ing)?|chandelier)\b/],
  ["cleaning", /\b(clean\w*|maid|ironing)\b/],
  ["maths-tutoring", /\bmaths?\b/],
  ["physics-tutoring", /\bphysics\b/],
  ["chemistry-tutoring", /\bchemistry\b/],
  ["biology-tutoring", /\bbiology\b/],
  ["arabic-tutoring", /\barabic (tutor|lesson|class|teacher)\w*\b/],
  ["english-tutoring", /\benglish (tutor|lesson|class|teacher)\w*\b/],
  ["academic-tutoring", /\b(tutor\w*|homework|exam\w*|school|igcse|a level|cbse)\b/],
  ["childcare-family", /\b(babysit\w*|nanny|child\w*|baby|kids?)\b/],
  ["dog-walking", /\bdog walk\w*\b/],
  ["pets", /\b(pets?|dogs?|cats?)\b/],
  ["elderly-assistance", /\b(elderly|parents?|grand(mother|father|parents?)|carer)\b/],
  ["appliance-repair", /\b(washing machine|fridge|oven|dishwasher|dryer|appliance)\b/],
  ["moving", /\b(mov(e|ers?|ing)|pack(ers?|ing)|relocat\w*)\b/],
  ["painting", /\bpaint\w*\b/],
  ["carpentry", /\b(carpent\w*|wardrobe|cabinet|wood\w*)\b/],
  ["handyman", /\b(handyman|mount\w*|shelf|shelves|curtain|assembl\w*|drill\w*)\b/],
  ["gardening", /\b(garden\w*|plants?|lawn|irrigation)\b/],
  ["photography", /\b(photo\w*|portrait)\b/],
  ["videography", /\bvideo\w*\b/],
  ["tech-support", /\b(wi-?fi|laptop|computer|printer|router)\b/],
  ["translation", /\btranslat\w*\b/],
  ["delivery-errands", /\b(deliver\w*|courier|errands?)\b/],
  ["events", /\b(party|event|birthday|wedding)\b/],
  ["fitness-coaching", /\b(personal train\w*|fitness|gym)\b/],
  ["music-lessons", /\b(piano|guitar|music|violin)\b/],
  ["cooking", /\b(cook\w*|chef|meal prep)\b/],
];

/** A plain-word match for a request such as "AC leaking in Marina". Returns null when nothing is recognised. */
export function matchServices(query: string, available: string[]): ServiceSuggestion | null {
  const q = query.toLowerCase();
  const found = WORDS.filter(([slug, words]) => available.includes(slug) && words.test(q)).map(
    ([slug]) => slug,
  );
  // "AC leaking" is an AC job, not a plumbing one.
  const categories = (
    found.includes("ac-hvac") ? found.filter((s) => s !== "plumbing") : found
  ).slice(0, 3);
  if (categories.length === 0) return null;
  const area = UAE_AREAS.find(
    (a) =>
      q.includes(a.name.toLowerCase()) ||
      q.includes(a.slug.replaceAll("-", " ")) ||
      (a.slug === "dubai-marina" && /\bmarina\b/.test(q)),
  );
  return {
    summary: "",
    categories,
    area: area?.slug ?? null,
    providerType: null,
    verifiedOnly: /\bverified\b/.test(q),
    language: null,
  } as ServiceSuggestion;
}
