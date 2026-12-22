import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

// Attaches requests made before signing in to the signed-in account.
export const Route = createFileRoute("/api/public/guest-requests/claim")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "claimGuestRequests",
        input: z.object({ tokens: z.array(z.uuid()).min(1).max(20) }),
        output: z.object({ claimed: z.number() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("claim_guest_requests", { _tokens: input.tokens });
          if (error) throw error;
          return { claimed: data ?? 0 };
        },
      }),
    ),
  },
});
