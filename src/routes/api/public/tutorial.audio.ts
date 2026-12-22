import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { isTutorialLang, tutorialCaption } from "@/lib/tutorial-content";

// Read-aloud for the phone tour. Only the tour's own captions can be asked for, and each clip is made once
// and then served from private storage through a link that expires.
export const Route = createFileRoute("/api/public/tutorial/audio")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getTutorialAudio",
        public: true,
        input: z.object({ step: z.string().max(40), lang: z.string().max(5) }),
        output: z.object({ url: z.string() }),
        handler: async ({ input }) => {
          if (!isTutorialLang(input.lang)) throw apiError(404, "That language isn't available");
          const text = tutorialCaption("phone", input.step, input.lang);
          if (!text) throw apiError(404, "That step isn't part of the tour");
          const { tutorialClipUrl } = await import("@/lib/tutorial-audio.server");
          try {
            return { url: await tutorialClipUrl("phone", input.step, input.lang, text) };
          } catch (error) {
            console.error("getTutorialAudio failed", error);
            throw apiError(503, "The audio isn't available right now");
          }
        },
      }),
    ),
  },
});
