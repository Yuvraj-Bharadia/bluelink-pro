import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AI_QUERY_MAX } from "@/lib/ai-search";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { limitByCaller } from "@/lib/api-requests.server";
import { AssistantAnswer } from "@/lib/api-schemas/assistant";
import { UAE_AREAS } from "@/lib/uae-areas";
import { languageName } from "@/lib/voice-input";

// The phone app's "What do you need help with today?" box. Open to everyone like the website's, so it is
// limited per caller, and it only ever answers with services and areas from BlueLink's own lists.
export const Route = createFileRoute("/api/public/assistant")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askAssistant",
        public: true,
        input: z.object({ query: z.string().trim().min(3).max(AI_QUERY_MAX) }),
        output: AssistantAnswer,
        handler: async ({ input, supabase, request }) => {
          await limitByCaller(request, "assistant", 30, 3600);
          const { suggestServicesFor } = await import("@/lib/ai-search.server");
          let suggestion;
          try {
            suggestion = await suggestServicesFor(input.query);
          } catch (error) {
            console.error("askAssistant failed", error);
            throw apiError(503, "The assistant is busy. Please try again in a moment.");
          }
          let services: { id: string; slug: string; name: string }[] = [];
          if (suggestion.categories.length) {
            const { data, error } = await supabase
              .from("categories")
              .select("id, slug, name")
              .in("slug", suggestion.categories)
              .eq("is_active", true);
            if (error) throw error;
            // Keep the assistant's order: best match first.
            services = suggestion.categories.flatMap((slug) => data.filter((row) => row.slug === slug));
          }
          const area = UAE_AREAS.find((a) => a.slug === suggestion.area);
          return {
            summary: suggestion.summary,
            services,
            area: area ? { slug: area.slug, name: area.name } : null,
            providerType: suggestion.providerType,
            verifiedOnly: suggestion.verifiedOnly,
            languageName: languageName(suggestion.language),
          };
        },
      }),
    ),
  },
});
