import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatMessage, iso } from "@/lib/api-schemas/social";

// One conversation's messages. Reads and writes as the caller, so only its two people can reach it.
export const Route = createFileRoute("/api/public/conversations/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessages",
        input: z.object({ id: z.uuid() }),
        output: z.object({ otherName: z.string(), messages: z.array(ChatMessage) }),
        handler: async ({ input, supabase, userId }) => {
          const { data: conversation, error } = await supabase
            .from("conversations")
            .select("id, client_id, worker_id")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!conversation) throw apiError(404, "Conversation not found");
          const other = conversation.client_id === userId ? conversation.worker_id : conversation.client_id;
          const [name, company, messages] = await Promise.all([
            supabase.from("display_profiles").select("full_name").eq("id", other).maybeSingle(),
            supabase.from("workers").select("company_name").eq("user_id", other).maybeSingle(),
            // The newest 200, shown oldest first.
            supabase
              .from("messages")
              .select("id, sender_id, content, created_at")
              .eq("conversation_id", input.id)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(200),
          ]);
          if (messages.error) throw messages.error;
          return {
            otherName: company.data?.company_name ?? name.data?.full_name ?? "BlueLink member",
            messages: messages.data
              .filter((m) => m.content)
              .reverse()
              .map((m) => ({ id: m.id, mine: m.sender_id === userId, text: m.content ?? "", sentAt: iso(m.created_at) })),
          };
        },
      }),
      apiPost({
        name: "sendMessage",
        input: z.object({ id: z.uuid(), text: z.string().trim().min(1).max(2000) }),
        output: ChatMessage,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("messages")
            .insert({ conversation_id: input.id, sender_id: userId, type: "text", content: input.text })
            .select("id, content, created_at")
            .single();
          if (error) throw error;
          return { id: data.id, mine: true, text: data.content ?? input.text, sentAt: iso(data.created_at) };
        },
      }),
    ),
  },
});
