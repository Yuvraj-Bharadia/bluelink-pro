import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { UAE_AREAS } from "./uae-areas";
import { sanitizeSuggestion, type ServiceSuggestion } from "./ai-search";

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "categories", "area", "provider_type", "verified_only", "language"],
  properties: {
    summary: { type: "string", description: "One short friendly sentence restating what the person needs, in their language." },
    categories: { type: "array", items: { type: "string" }, description: "Up to three service slugs from the list, best match first. Empty when nothing fits." },
    area: { type: ["string", "null"], description: "Area slug from the list when a place is named, otherwise null." },
    provider_type: { type: ["string", "null"], enum: ["company", "freelancer", null], description: "Only when the person asks for a company/agency or for an individual freelancer." },
    language: { type: "string", description: "ISO 639-1 code of the language the person wrote in, such as en, ar, hi, ur, bn or tl." },
    verified_only: { type: "boolean", description: "True only when the person asks for verified, vetted or trusted-checked providers." },
  },
} as const;

/** Turns a plain-language need into service, area and filter suggestions. */
export async function suggestServicesFor(query: string): Promise<ServiceSuggestion> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabasePublic = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data: cats, error } = await supabasePublic
    .from("categories").select("id, name, slug, parent_category_id").eq("is_active", true).order("sort_order").limit(300);
  if (error) throw new Error("Could not load services");
  const byId = new Map((cats ?? []).map((c) => [c.id, c]));
  const serviceLines = (cats ?? []).map((c) => {
    const parent = c.parent_category_id ? byId.get(c.parent_category_id)?.name : null;
    return `${c.slug}: ${c.name}${parent ? ` (under ${parent})` : ""}`;
  });
  const areaLines = UAE_AREAS.map((a) => `${a.slug}: ${a.name}, ${a.emirate}`);

  const { streamResponse } = await import("@lovable.dev/ai-gateway");
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions:
      "You match what a person in the UAE needs help with to the services of a local services marketplace. " +
      "Choose only slugs from the lists you are given. Prefer the most specific service; add a broader one only if it also fits. " +
      "Common UAE shorthand: Marina = Dubai Marina, JVC = Jumeirah Village Circle, DSO = Dubai Silicon Oasis, RAK = Ras Al Khaimah. " +
      "Never invent slugs, prices, availability or provider names. If the text is not a request for a service, return no categories.",
    input: [
      {
        role: "user",
        content:
          `Services (slug: name):\n${serviceLines.join("\n")}\n\nAreas (slug: name):\n${areaLines.join("\n")}\n\n` +
          `The person wrote:\n"""${query}"""\n\nReturn JSON.`,
      },
    ],
    text: { format: { type: "json_schema", name: "service_suggestion", schema, strict: true } },
  });

  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  let parsed: unknown = null;
  try { parsed = JSON.parse(text); } catch { parsed = null; }
  return sanitizeSuggestion(parsed, {
    categories: new Set((cats ?? []).map((c) => c.slug)),
    areas: new Set(UAE_AREAS.map((a) => a.slug)),
  });
}

/** Writes down a short spoken request and reports the language it was spoken in. */
export async function transcribeNeed(file: Blob): Promise<{ text: string; language: string | null }> {
  const { transcribeAudio } = await import("@lovable.dev/ai-gateway");
  // No language hint: the model detects it from the voice.
  const result = await transcribeAudio({ model: "google/gemini-3.5-transcribe", file });
  if (typeof result === "string") return { text: result.trim(), language: null };
  return { text: result.text.trim(), language: result.languages?.[0]?.code ?? null };
}
