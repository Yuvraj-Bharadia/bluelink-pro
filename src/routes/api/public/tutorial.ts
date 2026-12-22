import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { isTutorialLang, PHONE_TUTORIAL_SCREENS, TUTORIAL_LANGS, TUTORIAL_TOURS, TUTORIAL_UI } from "@/lib/tutorial-content";

// The phone app's guided tour in one language. Captions live on the server so wording can be corrected
// without a new app version, and so read-aloud only ever speaks these fixed captions.
export const Route = createFileRoute("/api/public/tutorial")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getTutorial",
        public: true,
        input: z.object({ lang: z.string().max(5) }),
        output: z.object({
          lang: z.string(),
          rtl: z.boolean(),
          languages: z.array(z.object({ code: z.string(), label: z.string() })),
          labels: z.object({
            title: z.string(),
            next: z.string(),
            back: z.string(),
            done: z.string(),
            listen: z.string(),
            stop: z.string(),
            language: z.string(),
            close: z.string(),
            audioError: z.string(),
          }),
          steps: z.array(
            z.object({
              id: z.string(),
              /** Name of the on-screen part to point at; empty for a step that only speaks. */
              target: z.string(),
              /** The tab the step lives on: explore, bookings or account. */
              screen: z.string(),
              text: z.string(),
            }),
          ),
        }),
        handler: async ({ input }) => {
          const lang = input.lang;
          if (!isTutorialLang(lang)) throw apiError(404, "That language isn't available");
          const pick = (key: keyof typeof TUTORIAL_UI) => TUTORIAL_UI[key][lang];
          return {
            lang,
            rtl: TUTORIAL_LANGS.find((l) => l.code === lang)?.rtl ?? false,
            languages: TUTORIAL_LANGS.map((l) => ({ code: l.code, label: l.label })),
            labels: {
              title: pick("title"),
              next: pick("next"),
              back: pick("back"),
              done: pick("done"),
              listen: pick("listen"),
              stop: pick("stop"),
              language: pick("language"),
              close: pick("close"),
              audioError: pick("audioError"),
            },
            steps: TUTORIAL_TOURS.phone.map((step) => ({
              id: step.id,
              target: step.target,
              screen: PHONE_TUTORIAL_SCREENS[step.id] ?? "explore",
              text: step.text[lang],
            })),
          };
        },
      }),
    ),
  },
});
