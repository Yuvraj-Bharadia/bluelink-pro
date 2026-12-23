import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Conversation, iso } from "@/lib/api-schemas/social";

// The signed-in person's conversations, whichever side they are on.
export const Route = createFileRoute("/api/public/conversations")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversations",
        output: z.object({ conversations: z.array(Conversation) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("conversations")
            .select("id, client_id, worker_id, created_at")
            .or(`client_id.eq.${userId},worker_id.eq.${userId}`)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(100);
          if (error) throw error;
          const others = [...new Set(data.map((c) => (c.client_id === userId ? c.worker_id : c.client_id)))];
          const ids = data.map((c) => c.id);
          const [names, companies, latest] = await Promise.all([
            others.length
              ? supabase.from("display_profiles").select("id, full_name").in("id", others)
              : Promise.resolve({ data: [] as { id: string | null; full_name: string | null }[] }),
            others.length
              ? supabase.from("workers").select("user_id, company_name").in("user_id", others)
              : Promise.resolve({ data: [] as { user_id: string; company_name: string | null }[] }),
            ids.length
              ? supabase
                  .from("messages")
                  .select("conversation_id, content, created_at")
                  .in("conversation_id", ids)
                  .order("created_at", { ascending: false })
                  .limit(400)
              : Promise.resolve({ data: [] as { conversation_id: string; content: string | null; created_at: string }[] }),
          ]);
          const nameOf = new Map((names.data ?? []).map((p) => [p.id, p.full_name]));
          const companyOf = new Map((companies.data ?? []).map((w) => [w.user_id, w.company_name]));
          const lastOf = new Map<string, { content: string | null; created_at: string }>();
          for (const m of latest.data ?? []) if (!lastOf.has(m.conversation_id)) lastOf.set(m.conversation_id, m);
          const conversations = data.map((c) => {
            const other = c.client_id === userId ? c.worker_id : c.client_id;
            const last = lastOf.get(c.id);
            return {
              id: c.id,
              otherName: companyOf.get(other) ?? nameOf.get(other) ?? (c.client_id === userId ? "Service provider" : "Client"),
              lastMessage: last?.content ? last.content.slice(0, 140) : null,
              lastAt: iso(last?.created_at ?? c.created_at),
            };
          });
          conversations.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
          return { conversations };
        },
      }),
      // A client opens a conversation with a service provider; the same one is reused if it exists.
      apiPost({
        name: "startConversation",
        input: z.object({ providerId: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.providerId === userId) throw apiError(409, "You can't message yourself");
          const { data: existing } = await supabase
            .from("conversations")
            .select("id")
            .eq("client_id", userId)
            .eq("worker_id", input.providerId)
            .limit(1)
            .maybeSingle();
          if (existing) return { id: existing.id };
          const { data, error } = await supabase
            .from("conversations")
            .insert({ client_id: userId, worker_id: input.providerId })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
