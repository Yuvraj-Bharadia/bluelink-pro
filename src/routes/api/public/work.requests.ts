import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { chatLink, clientNames, requireProvider } from "@/lib/api-provider-work.server";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { IncomingRequest } from "@/lib/api-schemas/provider-work";
import { iso } from "@/lib/api-schemas/request";
import { clientTrustBadge, type ClientTrust } from "@/lib/client-trust";

// Requests waiting for the signed-in service provider's answer. Read as the caller, so only their own appear.
export const Route = createFileRoute("/api/public/work/requests")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listIncomingRequests",
        output: z.object({ requests: z.array(IncomingRequest) }),
        handler: async ({ supabase, userId }) => {
          await requireProvider(supabase, userId);
          const { data, error } = await supabase
            .from("booking_requests")
            .select("id, client_id, guest_name, service_label, starts_at, ends_at, location_text, message, client_whatsapp_number")
            .eq("worker_id", userId)
            .eq("status", "pending")
            .gt("starts_at", new Date().toISOString())
            .order("starts_at")
            .order("id")
            .limit(100);
          if (error) throw error;
          const ids = [...new Set(data.map((r) => r.client_id).filter((id): id is string => Boolean(id)))];
          const [names, trust] = await Promise.all([
            clientNames(supabase, ids),
            ids.length ? supabase.rpc("client_trust", { _client_ids: ids }) : Promise.resolve({ data: [] }),
          ]);
          const trustOf = new Map(((trust.data ?? []) as (ClientTrust & { client_id: string })[]).map((t) => [t.client_id, t]));
          return {
            requests: data.map((r) => {
              const name = r.client_id ? (names.get(r.client_id) ?? null) : r.guest_name;
              return {
                id: r.id,
                clientName: name ?? "Client",
                clientNote: clientTrustBadge(r.client_id ? trustOf.get(r.client_id) : null, !r.client_id).label,
                serviceLabel: r.service_label ?? null,
                startsAt: iso(r.starts_at),
                endsAt: iso(r.ends_at),
                location: r.location_text ?? null,
                message: r.message ?? null,
                chatUrl: chatLink(r.client_whatsapp_number, name, r.service_label, r.starts_at),
              };
            }),
          };
        },
      }),
    ),
  },
});
