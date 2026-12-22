import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isTutorialLang, tutorialCaption } from "@/lib/tutorial-content";

const BUCKET = "tutorial-audio";
const query = z.object({ tour: z.string().max(20), step: z.string().max(40), lang: z.string().max(5) });

async function textHash(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

const audioHeaders = { "content-type": "audio/wav", "cache-control": "public, max-age=86400" };

// Reads a tutorial caption aloud. Only the fixed captions can be requested, and
// each one is generated once and then served from saved storage.
export const Route = createFileRoute("/api/tutorial-audio")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const parsed = query.safeParse(Object.fromEntries(url.searchParams));
        if (!parsed.success || !isTutorialLang(parsed.data.lang)) return new Response("Not found", { status: 404 });
        const { tour, step, lang } = parsed.data;
        const text = tutorialCaption(tour, step, lang);
        if (!text) return new Response("Not found", { status: 404 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const path = `${lang}/${tour}-${step}-${await textHash(text)}.wav`;
        // Passed on as it arrives, so the browser starts playing before the whole clip is here.
        const saved = await supabaseAdmin.storage.from(BUCKET).download(path).asStream();
        if (saved.data) return new Response(saved.data, { headers: audioHeaders });

        try {
          const { generateSpeech } = await import("@lovable.dev/ai-gateway");
          const speech = await generateSpeech({
            model: "google/gemini-3.1-flash-tts-preview",
            contents: [{ role: "user", parts: [{ text }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } },
            },
          });
          const bytes = await speech.arrayBuffer();
          const upload = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: "audio/wav", upsert: true });
          if (upload.error) console.error("tutorial-audio: could not save", upload.error.message);
          return new Response(bytes, { headers: audioHeaders });
        } catch (error) {
          console.error("tutorial-audio: speech failed", error);
          return new Response("Audio unavailable", { status: 503 });
        }
      },
    },
  },
});
