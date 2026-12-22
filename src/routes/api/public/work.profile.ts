import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { requireProvider } from "@/lib/api-provider-work.server";
import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { toNumber } from "@/lib/api-schemas/provider";
import { ProviderProfile } from "@/lib/api-schemas/provider-work";

type Client = Parameters<typeof requireProvider>[0];

async function readProfile(supabase: Client, userId: string) {
  const [worker, requests, jobs] = await Promise.all([
    requireProvider(supabase, userId),
    supabase
      .from("booking_requests")
      .select("id", { count: "exact", head: true })
      .eq("worker_id", userId)
      .eq("status", "pending")
      .gt("starts_at", new Date().toISOString()),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("worker_id", userId)
      .in("status", ["accepted", "worker_on_the_way", "arrived", "in_progress"]),
  ]);
  return {
    description: worker.bio ?? "",
    hourlyRate: toNumber(worker.hourly_rate),
    yearsExperience: worker.years_experience ?? 0,
    requiresApproval: worker.requires_approval,
    listed: worker.is_listed,
    pendingRequests: requests.count ?? 0,
    activeJobs: jobs.count ?? 0,
  };
}

// What the signed-in service provider shows clients, and how many requests and jobs are waiting.
export const Route = createFileRoute("/api/public/work/profile")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProviderProfile",
        output: ProviderProfile,
        handler: ({ supabase, userId }) => readProfile(supabase, userId),
      }),
      apiPatch({
        name: "updateProviderProfile",
        input: z.object({
          description: z.string().trim().max(2000).optional(),
          hourlyRate: z.number().min(0).max(10000).nullable().optional(),
          yearsExperience: z.number().int().min(0).max(70).optional(),
          requiresApproval: z.boolean().optional(),
        }),
        output: ProviderProfile,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          const changes: { bio?: string; hourly_rate?: number | null; years_experience?: number; requires_approval?: boolean } = {};
          if (input.description !== undefined) changes.bio = input.description;
          if (input.hourlyRate !== undefined) changes.hourly_rate = input.hourlyRate;
          if (input.yearsExperience !== undefined) changes.years_experience = input.yearsExperience;
          if (input.requiresApproval !== undefined) changes.requires_approval = input.requiresApproval;
          if (Object.keys(changes).length) {
            const { error } = await supabase.from("workers").update(changes).eq("user_id", userId);
            if (error) throw error;
          }
          return readProfile(supabase, userId);
        },
      }),
    ),
  },
});
