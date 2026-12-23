import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

// Confirms the emailed code; only this grants registered-company status.
export const Route = createFileRoute("/api/public/work/company-email/confirm")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "confirmCompanyEmailCode",
        input: z.object({ code: z.string().trim().regex(/^\d{6}$/) }),
        output: z.object({ confirmed: z.boolean() }),
        handler: async ({ input, userId }) => {
          const { verifyCompanyCode } = await import("@/lib/company-email.server");
          const result = await verifyCompanyCode(userId, input.code);
          if (!result.ok) throw apiError(400, result.error);
          return { confirmed: true };
        },
      }),
    ),
  },
});
