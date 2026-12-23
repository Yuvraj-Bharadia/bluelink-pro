import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { iso, RequestSummary } from "@/lib/api-schemas/request";

// A guest's own request, reachable only with the private link code they got when booking.
export const Route = createFileRoute("/api/public/guest-requests/$token")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getGuestRequest",
        public: true,
        input: z.object({ token: z.uuid() }),
        output: RequestSummary.extend({ claimed: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("get_guest_request", { _token: input.token });
          if (error) throw error;
          const row = data?.[0];
          if (!row) throw apiError(404, "Request not found");
          return {
            id: input.token,
            providerId: row.worker_id,
            providerName: row.provider_name ?? "Service provider",
            serviceLabel: row.service_label ?? null,
            startsAt: iso(row.starts_at),
            endsAt: iso(row.ends_at),
            location: row.location_text ?? null,
            status: row.status,
            bookingStatus: row.booking_status ?? null,
            // Guests have no account to review from.
            canReview: false,
            claimed: Boolean(row.claimed),
          };
        },
      }),
      apiDelete({
        name: "cancelGuestRequest",
        public: true,
        input: z.object({ token: z.uuid() }),
        output: z.object({ cancelled: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("cancel_guest_request", { _token: input.token });
          if (error) throw error;
          if (!data) throw apiError(409, "This request can no longer be cancelled");
          return { cancelled: true };
        },
      }),
    ),
  },
});
