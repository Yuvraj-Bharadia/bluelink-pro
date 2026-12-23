import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { chatLink, clientNames, requireProvider } from "@/lib/api-provider-work.server";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { ProviderJob } from "@/lib/api-schemas/provider-work";
import { iso } from "@/lib/api-schemas/request";
import { canRateClient, jobStatusLabel, nextJobAction } from "@/lib/provider-work";

const FIELDS = "id, client_id, status, scheduled_start, scheduled_end";

// The signed-in service provider's jobs: what is coming up, soonest first, then the latest finished ones.
export const Route = createFileRoute("/api/public/work/jobs")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProviderJobs",
        output: z.object({ upcoming: z.array(ProviderJob), finished: z.array(ProviderJob) }),
        handler: async ({ supabase, userId }) => {
          await requireProvider(supabase, userId);
          const [open, done] = await Promise.all([
            supabase
              .from("bookings")
              .select(FIELDS)
              .eq("worker_id", userId)
              .in("status", ["accepted", "worker_on_the_way", "arrived", "in_progress"])
              .order("scheduled_start")
              .order("id")
              .limit(100),
            supabase
              .from("bookings")
              .select(FIELDS)
              .eq("worker_id", userId)
              .eq("status", "completed")
              .order("scheduled_start", { ascending: false })
              .order("id")
              .limit(20),
          ]);
          if (open.error) throw open.error;
          if (done.error) throw done.error;
          const rows = [...open.data, ...done.data];
          const bookingIds = rows.map((b) => b.id);
          const doneIds = done.data.map((b) => b.id);
          const [names, requests, rated] = await Promise.all([
            clientNames(
              supabase,
              rows.map((b) => b.client_id),
            ),
            bookingIds.length
              ? supabase
                  .from("booking_requests")
                  .select("booking_id, client_whatsapp_number, location_text, service_label, guest_name")
                  .in("booking_id", bookingIds)
              : Promise.resolve({ data: [] }),
            doneIds.length
              ? supabase.from("client_reviews").select("booking_id").eq("worker_id", userId).in("booking_id", doneIds)
              : Promise.resolve({ data: [] }),
          ]);
          const ratedIds = new Set((rated.data ?? []).map((r) => r.booking_id));
          const requestOf = new Map((requests.data ?? []).map((r) => [r.booking_id, r]));
          const toJob = (b: (typeof rows)[number]) => {
            const request = requestOf.get(b.id);
            const name = b.client_id ? (names.get(b.client_id) ?? null) : (request?.guest_name ?? null);
            const status = b.status as string;
            return {
              id: b.id,
              clientName: name ?? "Client",
              serviceLabel: request?.service_label ?? null,
              startsAt: iso(b.scheduled_start),
              endsAt: iso(b.scheduled_end),
              location: request?.location_text ?? null,
              status,
              statusLabel: jobStatusLabel(status),
              nextAction: nextJobAction(status),
              chatUrl:
                status === "completed"
                  ? null
                  : chatLink(request?.client_whatsapp_number ?? null, name, request?.service_label ?? null, b.scheduled_start),
              canRateClient: canRateClient(status, b.client_id, ratedIds.has(b.id)),
            };
          };
          return { upcoming: open.data.map(toJob), finished: done.data.map(toJob) };
        },
      }),
    ),
  },
});
