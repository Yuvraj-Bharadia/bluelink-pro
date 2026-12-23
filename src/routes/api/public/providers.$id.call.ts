import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { passDatabaseRefusal } from "@/lib/api-requests.server";

// Asks a service provider to call back; the database opens the conversation and notifies them in one step.
export const Route = createFileRoute("/api/public/providers/$id/call")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "requestCall",
        input: z.object({ id: z.uuid() }),
        output: z.object({ requested: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("request_call", { _worker: input.id });
          passDatabaseRefusal(error);
          return { requested: true };
        },
      }),
    ),
  },
});
