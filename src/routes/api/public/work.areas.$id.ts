import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { readServiceChoices } from "@/lib/api-provider-services.server";
import { apiDelete, apiHandlers } from "@/lib/api-route";
import { ServiceChoices } from "@/lib/api-schemas/social";

// Stops covering one area.
export const Route = createFileRoute("/api/public/work/areas/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "removeProviderArea",
        input: z.object({ id: z.uuid() }),
        output: ServiceChoices,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("service_areas").delete().eq("id", input.id).eq("worker_id", userId);
          if (error) throw error;
          return readServiceChoices(supabase, userId);
        },
      }),
    ),
  },
});
