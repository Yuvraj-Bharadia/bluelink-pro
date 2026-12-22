import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ServiceSummary } from "@/lib/api-schemas/provider";

// The main services the phone app offers to browse by.
export const Route = createFileRoute("/api/public/services")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listServices",
        public: true,
        output: z.object({ services: z.array(ServiceSummary) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("categories")
            .select("id, slug, name")
            .eq("is_active", true)
            .is("parent_category_id", null)
            .order("sort_order")
            .order("id");
          if (error) throw error;
          return { services: data };
        },
      }),
    ),
  },
});
