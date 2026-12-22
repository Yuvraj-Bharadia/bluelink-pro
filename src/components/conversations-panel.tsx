import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import { MessageSquare, Loader2, Send } from "lucide-react";

export function ConversationsPanel({ role }: { role: "client" | "worker" }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);

  const filter = role === "client" ? "client_id" : "worker_id";
  const otherFilter = role === "client" ? "worker_id" : "client_id";

  const { data: conversations, isLoading } = useQuery({
    queryKey: ["convos", user?.id, role],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data: convs } = await supabase.from("conversations").select("*").eq(filter, user.id).order("created_at", { ascending: false });
      const otherIds = Array.from(new Set((convs ?? []).map((c) => (c as Record<string, string>)[otherFilter])));
      const { data: profs } = otherIds.length ? await supabase.from("display_profiles").select("id, full_name").in("id", otherIds) : { data: [] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return (convs ?? []).map((c) => ({ ...c, other: map.get((c as Record<string, string>)[otherFilter]) }));
    },
  });

  const { data: messages } = useQuery({
    queryKey: ["messages", activeId],
    enabled: !!activeId,
    queryFn: async () => {
      if (!activeId) return [];
      return (await supabase.from("messages").select("*").eq("conversation_id", activeId).order("created_at")).data ?? [];
    },
  });

  useEffect(() => {
    if (!activeId) return;
    const ch = supabase.channel(`conv:${activeId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${activeId}` }, () => qc.invalidateQueries({ queryKey: ["messages", activeId] })).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [activeId, qc]);

  useEffect(() => { feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight }); }, [messages]);

  const send = async () => {
    if (!text.trim() || !activeId || !user) return;
    const body = text.trim();
    setText("");
    const { error } = await supabase.from("messages").insert({ conversation_id: activeId, sender_id: user.id, type: "text", content: body });
    if (error) console.error(error);
    void qc.invalidateQueries({ queryKey: ["messages", activeId] });
  };

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold">Messages</h1>
      {!conversations || conversations.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No conversations" description="Message a service provider from their profile to start a conversation." />
      ) : (
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          <Card className="shadow-soft"><CardContent className="p-2">
            {conversations.map((c) => (
              <Button variant="ghost" key={c.id} onClick={() => setActiveId(c.id)}
                className={"h-auto w-full flex-col items-start whitespace-normal rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary " + (activeId === c.id ? "bg-secondary" : "")}>
                <div className="font-medium">{c.other?.full_name ?? "Conversation"}</div>
                <div className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</div>
              </Button>
            ))}
          </CardContent></Card>
          <Card className="flex h-[70vh] flex-col">
            {!activeId ? (
              <div className="grid flex-1 place-items-center text-muted-foreground">Select a conversation</div>
            ) : (
              <>
                <div ref={feedRef} className="flex-1 space-y-2 overflow-y-auto p-4">
                  {(messages ?? []).map((m) => (
                    <div key={m.id} className={"flex " + (m.sender_id === user?.id ? "justify-end" : "justify-start")}>
                      <div className={"min-w-0 max-w-[85%] rounded-2xl px-4 py-2 text-sm sm:max-w-[70%] " + (m.sender_id === user?.id ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                        <div className="whitespace-pre-wrap break-words">{m.content}</div>
                        <time dateTime={m.created_at} title={new Date(m.created_at).toLocaleString(undefined, { timeZoneName: "short" })} className="mt-1 block text-xs opacity-80">
                          {new Date(m.created_at).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
                        </time>
                      </div>
                    </div>
                  ))}
                </div>
                <form className="flex gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
                  <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" />
                  <Button type="submit" size="icon"><Send className="size-4" /></Button>
                </form>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
