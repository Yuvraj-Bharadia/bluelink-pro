import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { clientNames, requireProvider } from "@/lib/api-provider-work.server";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { iso, ReceivedReview } from "@/lib/api-schemas/social";

// Reviews clients have left for the signed-in service provider.
export const Route = createFileRoute("/api/public/work/reviews")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProviderReviews",
        output: z.object({ reviews: z.array(ReceivedReview) }),
        handler: async ({ supabase, userId }) => {
          await requireProvider(supabase, userId);
          const { data, error } = await supabase
            .from("reviews")
            .select("id, client_id, rating_overall, comment, worker_reply, created_at")
            .eq("worker_id", userId)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(100);
          if (error) throw error;
          const names = await clientNames(supabase, data.map((r) => r.client_id));
          return {
            reviews: data.map((r) => ({
              id: r.id,
              clientName: names.get(r.client_id) ?? "Client",
              rating: r.rating_overall,
              comment: r.comment,
              reply: r.worker_reply,
              createdAt: iso(r.created_at),
            })),
          };
        },
      }),
    ),
  },
});
