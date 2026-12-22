import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AI_QUERY_MAX } from "@/lib/ai-search";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { limitByCaller } from "@/lib/api-requests.server";
import { languageName, VOICE_MAX_SECONDS, VOICE_MIN_BYTES } from "@/lib/voice-input";

// A phone records compressed audio, so half a megabyte is far more than the allowed seconds need.
const MAX_AUDIO_BYTES = 600_000;
const FORMATS = ["audio/mp4", "audio/webm", "audio/wav"] as const;

// Writes down a short spoken request for the phone app's assistant box. Open to everyone, limited per caller.
export const Route = createFileRoute("/api/public/assistant/voice")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "transcribeVoice",
        public: true,
        input: z.object({
          /** The recording, base64 encoded. */
          audio: z.string().min(1).max(Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 4),
          format: z.enum(FORMATS),
        }),
        output: z.object({ text: z.string(), languageName: z.string().nullable() }),
        handler: async ({ input, request }) => {
          let bytes: Uint8Array<ArrayBuffer>;
          try {
            bytes = Uint8Array.from(atob(input.audio), (ch) => ch.charCodeAt(0));
          } catch {
            throw apiError(400, "That recording couldn't be read. Please try again.");
          }
          if (bytes.length < VOICE_MIN_BYTES) {
            throw apiError(400, "That was too short to hear. Hold on a little longer and try again.");
          }
          if (bytes.length > MAX_AUDIO_BYTES) throw apiError(400, `Please keep it under ${VOICE_MAX_SECONDS} seconds.`);
          await limitByCaller(request, "assistant-voice", 20, 3600);
          const { transcribeNeed } = await import("@/lib/ai-search.server");
          const extension = input.format === "audio/mp4" ? "m4a" : input.format === "audio/webm" ? "webm" : "wav";
          try {
            const heard = await transcribeNeed(new File([bytes], `request.${extension}`, { type: input.format }));
            return { text: heard.text.slice(0, AI_QUERY_MAX), languageName: languageName(heard.language) };
          } catch (error) {
            console.error("transcribeVoice failed", error);
            throw apiError(503, "We couldn't hear that. Please try again or type it instead.");
          }
        },
      }),
    ),
  },
});
