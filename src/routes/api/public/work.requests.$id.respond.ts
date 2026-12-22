import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

// The service provider accepts or declines a waiting request. The database creates the job and tells the client.
export const Route = createFileRoute("/api/public/work/requests/$id/respond")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "respondToRequest",
        input: z.object({ id: z.uuid(), accept: z.boolean() }),
        output: z.object({ status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const status = input.accept ? "accepted" : "declined";
          const { data, error } = await supabase
            .from("booking_requests")
            .update({ status })
            .eq("id", input.id)
            .eq("worker_id", userId)
            .eq("status", "pending")
            .select("id");
          if (error) {
            if (error.message.includes("no longer available")) throw apiError(409, "You already have a job at this time.");
            if (error.code === "P0001") throw apiError(400, error.message);
            throw error;
          }
          if (!data?.length) throw apiError(409, "This request has already been answered");
          return { status };
        },
      }),
    ),
  },
});
