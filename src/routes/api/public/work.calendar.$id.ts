import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiDelete, apiHandlers } from "@/lib/api-route";

// Removes a job the service provider added themselves; BlueLink bookings are changed from Jobs.
export const Route = createFileRoute("/api/public/work/calendar/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "removeCalendarEntry",
        input: z.object({ id: z.uuid() }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("calendar_entries")
            .delete()
            .eq("id", input.id)
            .eq("worker_id", userId)
            .neq("kind", "booking")
            .select("id");
          if (error) throw error;
          if (!data.length) throw apiError(404, "That calendar entry can't be removed");
          return { removed: true };
        },
      }),
    ),
  },
});
