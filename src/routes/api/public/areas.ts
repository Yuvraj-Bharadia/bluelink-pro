import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { UAE_AREAS } from "@/lib/uae-areas";

// The areas a booking can be for, the same list the website offers.
export const Route = createFileRoute("/api/public/areas")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAreas",
        public: true,
        output: z.object({ areas: z.array(z.object({ name: z.string(), emirate: z.string() })) }),
        handler: () => ({ areas: UAE_AREAS.map((a) => ({ name: a.name, emirate: a.emirate })) }),
      }),
    ),
  },
});
