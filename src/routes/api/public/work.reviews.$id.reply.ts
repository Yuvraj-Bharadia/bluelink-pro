import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

// The service provider's public reply to one review. The database lets them change nothing else on it.
export const Route = createFileRoute("/api/public/work/reviews/$id/reply")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "replyToReview",
        input: z.object({ id: z.uuid(), reply: z.string().trim().max(1000) }),
        output: z.object({ reply: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("reviews")
            .update({ worker_reply: input.reply || null })
            .eq("id", input.id)
            .eq("worker_id", userId)
            .select("worker_reply");
          if (error) throw error;
          if (!data.length) throw apiError(404, "Review not found");
          return { reply: data[0]?.worker_reply ?? null };
        },
      }),
    ),
  },
});
