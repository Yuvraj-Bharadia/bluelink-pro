import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { readHours, requireProvider } from "@/lib/api-provider-work.server";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { WorkingHours } from "@/lib/api-schemas/provider-work";
import { validHours } from "@/lib/provider-work";

// The signed-in service provider's weekly working hours and days off. Day 0 is Sunday.
export const Route = createFileRoute("/api/public/work/hours")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getWorkingHours",
        output: WorkingHours,
        handler: async ({ supabase, userId }) => {
          await requireProvider(supabase, userId);
          return readHours(supabase, userId);
        },
      }),
      apiPost({
        name: "addWorkingHours",
        input: z.object({ day: z.number().int().min(0).max(6), start: z.string(), end: z.string() }),
        output: WorkingHours,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          if (!validHours(input.start, input.end)) throw apiError(400, "The end time must be after the start time");
          const { error } = await supabase.from("availability_rules").insert({
            worker_id: userId,
            day_of_week: input.day,
            start_time: input.start,
            end_time: input.end,
            is_recurring: true,
          });
          if (error) throw error;
          return readHours(supabase, userId);
        },
      }),
    ),
  },
});
