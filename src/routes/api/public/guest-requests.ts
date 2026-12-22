import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { limitByCaller, passDatabaseRefusal, readLocation, readTimes, readWhatsApp } from "@/lib/api-requests.server";
import { RequestTimes } from "@/lib/api-schemas/request";

// Booking without an account, as on the website: open to everyone, so it is limited per caller and the
// request goes only to the chosen provider through create_guest_request, which applies its own limits.
export const Route = createFileRoute("/api/public/guest-requests")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createGuestRequest",
        public: true,
        input: z.object({ ...RequestTimes, name: z.string().trim().min(2).max(80) }),
        output: z.object({ token: z.uuid() }),
        handler: async ({ input, supabase, request }) => {
          const whatsapp = readWhatsApp(input.whatsapp);
          const location = readLocation(input.area, input.addressDetail);
          const { start, end } = readTimes(input.startsAt, input.endsAt);
          await limitByCaller(request, "guest-request", 6, 3600);
          const { data, error } = await supabase.rpc("create_guest_request", {
            _worker: input.providerId,
            // The database accepts "no service chosen"; the generated type only lists the uuid form.
            _category: (input.serviceId ?? null) as unknown as string,
            _starts: start.toISOString(),
            _ends: end.toISOString(),
            _name: input.name,
            _whatsapp: whatsapp,
            _location: location,
            ...(input.note ? { _message: input.note } : {}),
          });
          passDatabaseRefusal(error);
          if (!data) throw new Error("create_guest_request returned no link");
          return { token: data };
        },
      }),
    ),
  },
});
