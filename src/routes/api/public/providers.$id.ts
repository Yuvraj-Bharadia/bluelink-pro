import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ProviderDetail, toNumber } from "@/lib/api-schemas/provider";

// One listed provider's public page for the phone app. Reads as the caller, so the same rules as the website apply.
export const Route = createFileRoute("/api/public/providers/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProvider",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: ProviderDetail,
        handler: async ({ input, supabase }) => {
          const { data: worker, error } = await supabase
            .from("workers")
            .select(
              "user_id, bio, hourly_rate, daily_rate, years_experience, languages, verification_status, rating_avg, rating_count, provider_type, company_name, requires_approval, is_listed",
            )
            .eq("user_id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!worker || !worker.is_listed) throw apiError(404, "Provider not found");

          const [profile, reviews, categoryLinks, skillLinks, customSkills, areas] = await Promise.all([
            supabase.from("display_profiles").select("full_name, avatar_url").eq("id", input.id).maybeSingle(),
            supabase
              .from("reviews")
              .select("id, rating_overall, comment, worker_reply, created_at")
              .eq("worker_id", input.id)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(10),
            supabase.from("worker_categories").select("category_id").eq("worker_id", input.id),
            supabase.from("worker_skills").select("skill_id").eq("worker_id", input.id),
            supabase.from("worker_custom_skills").select("name").eq("worker_id", input.id).limit(30),
            supabase.from("service_areas").select("name").eq("worker_id", input.id).eq("is_home_base", false).limit(30),
          ]);
          const categoryIds = (categoryLinks.data ?? []).map((c) => c.category_id);
          const skillIds = (skillLinks.data ?? []).map((s) => s.skill_id);
          const [categories, skills] = await Promise.all([
            categoryIds.length
              ? supabase.from("categories").select("id, name").in("id", categoryIds).order("name")
              : Promise.resolve({ data: [] as { id: string; name: string }[] }),
            skillIds.length
              ? supabase.from("skills").select("name").in("id", skillIds)
              : Promise.resolve({ data: [] as { name: string }[] }),
          ]);
          const services = [
            ...(categories.data ?? []).map((c) => c.name),
            ...(skills.data ?? []).map((s) => s.name),
            ...(customSkills.data ?? []).map((s) => s.name),
          ];

          return {
            id: worker.user_id,
            name: profile.data?.full_name ?? "Service provider",
            companyName: worker.company_name ?? null,
            providerType: worker.provider_type ?? "freelancer",
            avatarUrl: profile.data?.avatar_url ?? null,
            hourlyRate: toNumber(worker.hourly_rate),
            ratingAvg: toNumber(worker.rating_avg),
            ratingCount: toNumber(worker.rating_count) ?? 0,
            verified: worker.verification_status === "verified",
            bio: worker.bio ?? null,
            dailyRate: toNumber(worker.daily_rate),
            yearsExperience: toNumber(worker.years_experience),
            languages: worker.languages ?? [],
            requiresApproval: worker.requires_approval,
            services: [...new Set(services)],
            bookable: (categories.data ?? []).map((c) => ({ id: c.id, name: c.name })),
            areas: [...new Set((areas.data ?? []).map((a) => a.name).filter((n): n is string => Boolean(n)))],
            reviews: (reviews.data ?? []).map((r) => ({
              id: r.id,
              rating: r.rating_overall,
              comment: r.comment ?? null,
              reply: r.worker_reply ?? null,
              createdAt: new Date(r.created_at).toISOString(),
            })),
          };
        },
      }),
    ),
  },
});
