import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { requireProvider } from "@/lib/api-provider-work.server";
import { readServiceChoices } from "@/lib/api-provider-services.server";
import { apiError, apiGet, apiHandlers, apiPost, apiPut } from "@/lib/api-route";
import { ServiceChoices } from "@/lib/api-schemas/social";
import { UAE_AREAS } from "@/lib/uae-areas";

// The services the signed-in service provider offers and the areas they cover.
export const Route = createFileRoute("/api/public/work/services")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProviderServices",
        output: ServiceChoices,
        handler: async ({ supabase, userId }) => {
          await requireProvider(supabase, userId);
          return readServiceChoices(supabase, userId);
        },
      }),
      apiPut({
        name: "setProviderServices",
        input: z.object({ serviceIds: z.array(z.uuid()).max(80) }),
        output: ServiceChoices,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          const wanted = new Set(input.serviceIds);
          const { data: current } = await supabase.from("worker_categories").select("category_id").eq("worker_id", userId);
          const existing = new Set((current ?? []).map((c) => c.category_id));
          const add = [...wanted].filter((id) => !existing.has(id));
          const remove = [...existing].filter((id) => !wanted.has(id));
          if (add.length) {
            const { data: real } = await supabase.from("categories").select("id").eq("is_active", true).in("id", add);
            const rows = (real ?? []).map((c) => ({ worker_id: userId, category_id: c.id }));
            if (rows.length) {
              const { error } = await supabase.from("worker_categories").insert(rows);
              if (error) throw error;
            }
          }
          if (remove.length) {
            const { error } = await supabase.from("worker_categories").delete().eq("worker_id", userId).in("category_id", remove);
            if (error) throw error;
          }
          return readServiceChoices(supabase, userId);
        },
      }),
      // Adds one of BlueLink's known UAE areas; the phone never sends coordinates.
      apiPost({
        name: "addProviderArea",
        input: z.object({ name: z.string().trim().min(2).max(60), radiusKm: z.number().min(1).max(100).optional() }),
        output: ServiceChoices,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          const area = UAE_AREAS.find((a) => a.name.toLowerCase() === input.name.toLowerCase());
          if (!area) throw apiError(400, "Choose an area from the list");
          const { data: have } = await supabase.from("service_areas").select("id").eq("worker_id", userId).eq("name", area.name).limit(1);
          if (!have?.length) {
            const { error } = await supabase.from("service_areas").insert({
              worker_id: userId,
              name: area.name,
              lat: area.lat,
              lng: area.lng,
              radius_km: input.radiusKm ?? 10,
              is_home_base: false,
            });
            if (error) throw error;
          }
          return readServiceChoices(supabase, userId);
        },
      }),
    ),
  },
});
