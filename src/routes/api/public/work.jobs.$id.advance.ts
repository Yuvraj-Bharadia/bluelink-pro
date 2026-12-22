import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { jobStatusLabel, nextJobAction, nextJobStatus } from "@/lib/provider-work";

// Moves the service provider's own job one step on: on the way, arrived, started, done.
export const Route = createFileRoute("/api/public/work/jobs/$id/advance")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "advanceJob",
        input: z.object({ id: z.uuid() }),
        output: z.object({ status: z.string(), statusLabel: z.string(), nextAction: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: job, error } = await supabase
            .from("bookings")
            .select("status")
            .eq("id", input.id)
            .eq("worker_id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!job) throw apiError(404, "Job not found");
          const next = nextJobStatus(job.status);
          if (!next) throw apiError(409, "This job has no next step");
          const { data: moved, error: failed } = await supabase
            .from("bookings")
            .update({ status: next })
            .eq("id", input.id)
            .eq("worker_id", userId)
            .eq("status", job.status)
            .select("id");
          if (failed) throw failed;
          if (!moved?.length) throw apiError(409, "This job was just updated. Pull down to refresh.");
          return { status: next, statusLabel: jobStatusLabel(next), nextAction: nextJobAction(next) };
        },
      }),
    ),
  },
});
