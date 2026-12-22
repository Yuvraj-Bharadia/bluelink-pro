import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { suggestServicesFor, transcribeNeed } from "./ai-search.server";
import { voiceClipError } from "./voice-input";
import { AI_QUERY_MAX, type ServiceSuggestion } from "./ai-search";

const input = z.object({ query: z.string().trim().min(3).max(AI_QUERY_MAX) });

// Public: the homepage and search assistant call this for signed-out visitors too.
// It only ever answers with service and area slugs from BlueLink's own lists.
export const suggestServices = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }): Promise<{ suggestion: ServiceSuggestion | null }> => {
    try {
      return { suggestion: await suggestServicesFor(data.query) };
    } catch (error) {
      console.error("suggestServices failed", error);
      return { suggestion: null };
    }
  });

// Public: turns a short spoken request (a small WAV recorded on the page) into text for the assistant box.
export const transcribeSpokenNeed = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Expected a recording");
    const audio = d.get("audio");
    if (!(audio instanceof Blob)) throw new Error("Expected a recording");
    const problem = voiceClipError(audio.size, audio.type);
    if (problem) throw new Error(problem);
    return { audio };
  })
  .handler(async ({ data }): Promise<{ text: string; language: string | null; error: string | null }> => {
    try {
      const heard = await transcribeNeed(data.audio);
      return { text: heard.text.slice(0, AI_QUERY_MAX), language: heard.language, error: null };
    } catch (error) {
      console.error("transcribeSpokenNeed failed", error);
      return { text: "", language: null, error: "We couldn't hear that. Please try again or type it instead." };
    }
  });
