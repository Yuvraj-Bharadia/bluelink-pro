import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { ClientRating } from "@/lib/api-schemas/provider-work";
import { canRateClient } from "@/lib/provider-work";

// The service provider rates the client of their own finished job, once. Other providers only ever see the average.
export const Route = createFileRoute("/api/public/work/jobs/$id/rate")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "rateJobClient",
        input: ClientRating,
        output: z.object({ saved: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: job, error } = await supabase
            .from("bookings")
            .select("status, client_id")
            .eq("id", input.id)
            .eq("worker_id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!job) throw apiError(404, "Job not found");
          if (!job.client_id) throw apiError(409, "Guests without an account can't be rated");
          if (!canRateClient(job.status, job.client_id, false)) throw apiError(409, "You can rate the client once the job is done");
          const { error: failed } = await supabase.from("client_reviews").insert({
            booking_id: input.id,
            worker_id: userId,
            client_id: job.client_id,
            rating_overall: input.overall,
            rating_punctuality: input.punctuality,
            rating_instructions: input.instructions,
            rating_respect: input.respect,
            comment: input.comment || null,
          });
          if (failed) throw failed.code === "23505" ? apiError(409, "You've already rated this job") : failed;
          return { saved: true };
        },
      }),
    ),
  },
});
