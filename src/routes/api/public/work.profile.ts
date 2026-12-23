import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { requireProvider } from "@/lib/api-provider-work.server";
import { apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp-contact";
import { toNumber } from "@/lib/api-schemas/provider";
import { ProviderProfile } from "@/lib/api-schemas/provider-work";

type Client = Parameters<typeof requireProvider>[0];

async function readProfile(supabase: Client, userId: string) {
  const [worker, requests, jobs, profile, contact] = await Promise.all([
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
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase.from("worker_contacts").select("whatsapp_number").eq("worker_id", userId).maybeSingle(),
  ]);
  return {
    description: worker.bio ?? "",
    hourlyRate: toNumber(worker.hourly_rate),
    yearsExperience: worker.years_experience ?? 0,
    requiresApproval: worker.requires_approval,
    listed: worker.is_listed,
    pendingRequests: requests.count ?? 0,
    activeJobs: jobs.count ?? 0,
    name: profile.data?.full_name ?? "",
    providerType: worker.provider_type === "company" ? "company" : "freelancer",
    companyName: worker.company_name,
    dailyRate: toNumber(worker.daily_rate),
    languages: worker.languages ?? [],
    whatsapp: contact.data?.whatsapp_number ?? null,
    whatsappPublic: worker.whatsapp_public,
    verification: worker.verification_status,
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
          name: z.string().trim().min(2).max(80).optional(),
          dailyRate: z.number().min(0).max(100000).nullable().optional(),
          languages: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
          // An empty string removes the number.
          whatsapp: z.string().trim().max(30).optional(),
          whatsappPublic: z.boolean().optional(),
        }),
        output: ProviderProfile,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          const changes: {
            bio?: string;
            hourly_rate?: number | null;
            daily_rate?: number | null;
            years_experience?: number;
            requires_approval?: boolean;
            languages?: string[];
            whatsapp_public?: boolean;
          } = {};
          if (input.dailyRate !== undefined) changes.daily_rate = input.dailyRate;
          if (input.languages !== undefined) changes.languages = input.languages;
          if (input.whatsapp !== undefined) {
            const number = input.whatsapp ? normalizeWhatsAppNumber(input.whatsapp) : null;
            if (input.whatsapp && !number) throw apiError(400, "Enter your WhatsApp number with country code, for example +971 50 123 4567");
            const saved = number
              ? await supabase.from("worker_contacts").upsert({ worker_id: userId, whatsapp_number: number }, { onConflict: "worker_id" })
              : await supabase.from("worker_contacts").delete().eq("worker_id", userId);
            if (saved.error) throw saved.error;
            if (!number) changes.whatsapp_public = false;
          }
          if (input.whatsappPublic !== undefined && changes.whatsapp_public === undefined) changes.whatsapp_public = input.whatsappPublic;
          if (input.name !== undefined) {
            const { error } = await supabase.from("profiles").update({ full_name: input.name }).eq("id", userId);
            if (error) throw error;
          }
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
