import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { passDatabaseRefusal } from "@/lib/api-requests.server";

// A client withdraws their own request while it is still waiting for the provider.
export const Route = createFileRoute("/api/public/requests/$id/cancel")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "cancelRequest",
        input: z.object({ id: z.uuid() }),
        output: z.object({ cancelled: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("booking_requests")
            .update({ status: "cancelled" })
            .eq("id", input.id)
            .eq("client_id", userId)
            .eq("status", "pending")
            .select("id");
          passDatabaseRefusal(error);
          if (!data?.length) throw apiError(409, "This request can no longer be cancelled");
          return { cancelled: true };
        },
      }),
    ),
  },
});
