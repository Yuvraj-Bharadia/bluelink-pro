import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ProviderSummary, toNumber } from "@/lib/api-schemas/provider";

const PAGE_SIZE = 20;

// Provider search for the phone app; filtering, sorting and paging happen in the search_providers function.
export const Route = createFileRoute("/api/public/providers")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "searchProviders",
        public: true,
        input: z.object({
          q: z.string().trim().max(80).optional(),
          serviceId: z.uuid().optional(),
          offset: z.number().int().min(0).max(5000).optional(),
        }),
        output: z.object({ providers: z.array(ProviderSummary), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          let categoryIds: string[] | undefined;
          if (input.serviceId) {
            // A main service also covers the services listed under it.
            const { data: children, error: childError } = await supabase
              .from("categories")
              .select("id")
              .eq("parent_category_id", input.serviceId);
            if (childError) throw childError;
            categoryIds = [input.serviceId, ...children.map((c) => c.id)];
          }
          const { data, error } = await supabase.rpc("search_providers", {
            ...(input.q ? { _q: input.q } : {}),
            ...(categoryIds ? { _category_ids: categoryIds } : {}),
            _sort: "rating",
            _limit: PAGE_SIZE,
            _offset: offset,
          });
          if (error) throw error;
          const rows = data ?? [];
          return {
            providers: rows.map((row) => ({
              id: row.user_id,
              name: row.full_name ?? "Service provider",
              companyName: row.company_name ?? null,
              providerType: row.provider_type ?? "freelancer",
              avatarUrl: row.avatar_url ?? null,
              areaName: row.area_name ?? null,
              hourlyRate: toNumber(row.hourly_rate),
              ratingAvg: toNumber(row.rating_avg),
              ratingCount: toNumber(row.rating_count) ?? 0,
              verified: row.verification_status === "verified",
            })),
            nextOffset: rows.length < PAGE_SIZE ? null : offset + rows.length,
          };
        },
      }),
    ),
  },
});
