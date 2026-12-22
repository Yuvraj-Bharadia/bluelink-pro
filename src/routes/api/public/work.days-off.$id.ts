import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/work/days-off/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "removeDayOff",
        input: z.object({ id: z.uuid() }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("availability_exceptions")
            .delete()
            .eq("id", input.id)
            .eq("worker_id", userId)
            .select("id");
          if (error) throw error;
          return { removed: Boolean(data?.length) };
        },
      }),
    ),
  },
});
