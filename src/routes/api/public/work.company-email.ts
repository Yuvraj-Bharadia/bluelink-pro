import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

// Registered-company status from the phone: the same emailed code as on the website, with the same limits.
export const Route = createFileRoute("/api/public/work/company-email")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "sendCompanyEmailCode",
        input: z.object({ email: z.string().trim().min(5).max(200), companyName: z.string().trim().min(2).max(120) }),
        output: z.object({ sent: z.boolean() }),
        handler: async ({ input, userId }) => {
          const { sendCompanyCode } = await import("@/lib/company-email.server");
          const result = await sendCompanyCode(userId, input.email, input.companyName);
          if (!result.ok) throw apiError(400, result.error);
          return { sent: true };
        },
      }),
    ),
  },
});
