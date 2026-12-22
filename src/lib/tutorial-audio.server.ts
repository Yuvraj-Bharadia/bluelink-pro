// Read-aloud clips for the fixed tutorial captions: each one is generated once and kept in private storage.
const BUCKET = "tutorial-audio";

async function textHash(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function tutorialClipPath(tour: string, step: string, lang: string, text: string): Promise<string> {
  return `${lang}/${tour}-${step}-${await textHash(text)}.wav`;
}

async function generateClip(path: string, text: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { generateSpeech } = await import("@lovable.dev/ai-gateway");
  const speech = await generateSpeech({
    model: "google/gemini-3.1-flash-tts-preview",
    contents: [{ role: "user", parts: [{ text }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } },
    },
  });
  const upload = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, await speech.arrayBuffer(), { contentType: "audio/wav", upsert: true });
  if (upload.error) throw new Error(`tutorial-audio: could not save (${upload.error.message})`);
}

/** A short-lived link to the saved clip for one fixed caption, generating the clip the first time it is asked for. */
export async function tutorialClipUrl(tour: string, step: string, lang: string, text: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const path = await tutorialClipPath(tour, step, lang, text);
  const first = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (first.data?.signedUrl) return first.data.signedUrl;
  await generateClip(path, text);
  const second = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (!second.data?.signedUrl) throw new Error("tutorial-audio: no link for a saved clip");
  return second.data.signedUrl;
}
