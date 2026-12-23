import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { iso, Notice } from "@/lib/api-schemas/social";

// The signed-in person's notifications, newest first.
export const Route = createFileRoute("/api/public/notifications")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: z.object({ notifications: z.array(Notice), unread: z.number() }),
        handler: async ({ supabase, userId }) => {
          const [list, unread] = await Promise.all([
            supabase
              .from("notifications")
              .select("id, title, body, is_read, created_at")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(50),
            supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_read", false),
          ]);
          if (list.error) throw list.error;
          return {
            notifications: list.data.map((n) => ({ id: n.id, title: n.title, body: n.body, read: n.is_read, createdAt: iso(n.created_at) })),
            unread: unread.count ?? 0,
          };
        },
      }),
      apiPost({
        name: "markNotificationsRead",
        output: z.object({ unread: z.number() }),
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
          if (error) throw error;
          return { unread: 0 };
        },
      }),
    ),
  },
});
