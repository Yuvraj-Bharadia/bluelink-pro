import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPut } from "@/lib/api-route";

const Saved = z.object({ saved: z.boolean() });

// Whether the signed-in client has saved one service provider, and saving or removing them.
export const Route = createFileRoute("/api/public/favorites/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getFavorite",
        input: z.object({ id: z.uuid() }),
        output: Saved,
        handler: async ({ input, supabase, userId }) => {
          const { data } = await supabase.from("favorites").select("id").eq("client_id", userId).eq("worker_id", input.id).limit(1);
          return { saved: Boolean(data?.length) };
        },
      }),
      apiPut({
        name: "saveFavorite",
        input: z.object({ id: z.uuid() }),
        output: Saved,
        handler: async ({ input, supabase, userId }) => {
          const { data } = await supabase.from("favorites").select("id").eq("client_id", userId).eq("worker_id", input.id).limit(1);
          if (!data?.length) {
            const { error } = await supabase.from("favorites").insert({ client_id: userId, worker_id: input.id });
            if (error) throw error;
          }
          return { saved: true };
        },
      }),
      apiDelete({
        name: "removeFavorite",
        input: z.object({ id: z.uuid() }),
        output: Saved,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("favorites").delete().eq("client_id", userId).eq("worker_id", input.id);
          if (error) throw error;
          return { saved: false };
        },
      }),
    ),
  },
});
