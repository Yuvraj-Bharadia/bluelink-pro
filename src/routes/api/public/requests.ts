import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { passDatabaseRefusal, readLocation, readTimes, readWhatsApp } from "@/lib/api-requests.server";
import { iso, RequestSummary, RequestTimes } from "@/lib/api-schemas/request";

const PAGE_SIZE = 30;

// The signed-in client's own booking requests. Reads and writes as the caller, so the website's rules apply.
export const Route = createFileRoute("/api/public/requests")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyRequests",
        input: z.object({ offset: z.number().int().min(0).max(5000).optional() }),
        output: z.object({ requests: z.array(RequestSummary), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const offset = input.offset ?? 0;
          const { data, error } = await supabase
            .from("booking_requests")
            .select("id, worker_id, service_label, starts_at, ends_at, location_text, status, booking_id")
            .eq("client_id", userId)
            .order("starts_at", { ascending: false })
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          const providerIds = [...new Set(data.map((r) => r.worker_id))];
          const bookingIds = data.map((r) => r.booking_id).filter((id): id is string => Boolean(id));
          const [names, companies, bookings, reviewed] = await Promise.all([
            providerIds.length
              ? supabase.from("display_profiles").select("id, full_name").in("id", providerIds)
              : Promise.resolve({ data: [] as { id: string | null; full_name: string | null }[] }),
            providerIds.length
              ? supabase.from("workers").select("user_id, company_name").in("user_id", providerIds)
              : Promise.resolve({ data: [] as { user_id: string; company_name: string | null }[] }),
            bookingIds.length
              ? supabase.from("bookings").select("id, status").in("id", bookingIds)
              : Promise.resolve({ data: [] as { id: string; status: string }[] }),
            bookingIds.length
              ? supabase.from("reviews").select("booking_id").eq("client_id", userId).in("booking_id", bookingIds)
              : Promise.resolve({ data: [] as { booking_id: string }[] }),
          ]);
          const reviewedIds = new Set((reviewed.data ?? []).map((r) => r.booking_id));
          const nameOf = new Map((names.data ?? []).map((p) => [p.id, p.full_name]));
          const companyOf = new Map((companies.data ?? []).map((w) => [w.user_id, w.company_name]));
          const bookingOf = new Map((bookings.data ?? []).map((b) => [b.id, b.status as string]));
          return {
            requests: data.map((r) => ({
              id: r.id,
              providerId: r.worker_id,
              providerName: companyOf.get(r.worker_id) ?? nameOf.get(r.worker_id) ?? "Service provider",
              serviceLabel: r.service_label ?? null,
              startsAt: iso(r.starts_at),
              endsAt: iso(r.ends_at),
              location: r.location_text ?? null,
              status: r.status,
              bookingStatus: r.booking_id ? (bookingOf.get(r.booking_id) ?? null) : null,
              canReview: Boolean(r.booking_id && bookingOf.get(r.booking_id) === "completed" && !reviewedIds.has(r.booking_id)),
            })),
            nextOffset: data.length < PAGE_SIZE ? null : offset + data.length,
          };
        },
      }),
      apiPost({
        name: "createRequest",
        input: z.object(RequestTimes),
        output: z.object({ id: z.uuid(), status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const whatsapp = readWhatsApp(input.whatsapp);
          const location = readLocation(input.area, input.addressDetail);
          const { start, end } = readTimes(input.startsAt, input.endsAt);
          let serviceLabel: string | null = null;
          if (input.serviceId) {
            const { data: offered } = await supabase
              .from("worker_categories")
              .select("category_id")
              .eq("worker_id", input.providerId)
              .eq("category_id", input.serviceId)
              .maybeSingle();
            const { data: category } = offered
              ? await supabase.from("categories").select("name").eq("id", input.serviceId).maybeSingle()
              : { data: null };
            if (!category) passDatabaseRefusal({ code: "P0001", message: "This service provider does not offer that service" });
            serviceLabel = category?.name ?? null;
          }
          const { data, error } = await supabase
            .from("booking_requests")
            .insert({
              worker_id: input.providerId,
              client_id: userId,
              category_id: input.serviceId ?? null,
              service_label: serviceLabel,
              starts_at: start.toISOString(),
              ends_at: end.toISOString(),
              message: input.note ?? null,
              location_text: location,
              client_whatsapp_number: whatsapp,
            })
            .select("id")
            .single();
          passDatabaseRefusal(error);
          if (!data) throw new Error("booking request was not created");
          // Open times can be confirmed at once by the database; report what happened.
          const { data: after } = await supabase.from("booking_requests").select("status").eq("id", data.id).maybeSingle();
          return { id: data.id, status: after?.status ?? "pending" };
        },
      }),
    ),
  },
});
