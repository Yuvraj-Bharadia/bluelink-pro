import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { readHours, requireProvider } from "@/lib/api-provider-work.server";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { WorkingHours } from "@/lib/api-schemas/provider-work";

// A day the service provider is not working; clients cannot be confirmed instantly on it.
export const Route = createFileRoute("/api/public/work/days-off")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addDayOff",
        input: z.object({ date: z.iso.date() }),
        output: WorkingHours,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          if (input.date < new Date().toISOString().slice(0, 10)) throw apiError(400, "Choose today or a later day");
          const { data: existing } = await supabase
            .from("availability_exceptions")
            .select("id")
            .eq("worker_id", userId)
            .eq("date", input.date)
            .eq("is_blocked", true)
            .limit(1);
          if (!existing?.length) {
            const { error } = await supabase
              .from("availability_exceptions")
              .insert({ worker_id: userId, date: input.date, is_blocked: true, reason: "Day off" });
            if (error) throw error;
          }
          return readHours(supabase, userId);
        },
      }),
    ),
  },
});
