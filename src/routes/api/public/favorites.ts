import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ProviderSummary, toNumber } from "@/lib/api-schemas/provider";

// Service providers the signed-in client has saved.
export const Route = createFileRoute("/api/public/favorites")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFavorites",
        output: z.object({ providers: z.array(ProviderSummary) }),
        handler: async ({ supabase, userId }) => {
          const { data: saved, error } = await supabase
            .from("favorites")
            .select("worker_id, created_at")
            .eq("client_id", userId)
            .order("created_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          const ids = saved.map((f) => f.worker_id);
          if (!ids.length) return { providers: [] };
          const [profiles, workers] = await Promise.all([
            supabase.from("display_profiles").select("id, full_name, avatar_url").in("id", ids),
            supabase
              .from("workers")
              .select("user_id, company_name, provider_type, hourly_rate, rating_avg, rating_count, verification_status")
              .in("user_id", ids),
          ]);
          const profileOf = new Map((profiles.data ?? []).map((p) => [p.id, p]));
          const workerOf = new Map((workers.data ?? []).map((w) => [w.user_id, w]));
          return {
            providers: ids.flatMap((id) => {
              const worker = workerOf.get(id);
              if (!worker) return [];
              return [
                {
                  id,
                  name: profileOf.get(id)?.full_name ?? "Service provider",
                  companyName: worker.company_name,
                  providerType: worker.provider_type ?? "freelancer",
                  avatarUrl: profileOf.get(id)?.avatar_url ?? null,
                  areaName: null,
                  hourlyRate: toNumber(worker.hourly_rate),
                  ratingAvg: worker.rating_count ? toNumber(worker.rating_avg) : null,
                  ratingCount: worker.rating_count ?? 0,
                  verified: worker.verification_status === "verified",
                },
              ];
            }),
          };
        },
      }),
    ),
  },
});
