import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Briefcase, Loader2, CalendarClock, MessageCircle, Check, X } from "lucide-react";
import { toast } from "sonner";
import { fmtDay, fmtTime } from "@/lib/availability";
import { whatsAppContactHref, providerGreeting } from "@/lib/whatsapp-contact";

export const Route = createFileRoute("/_authenticated/dashboard/worker/requests")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Requests \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider requests." }, { property: "og:title", content: "Service provider Requests \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider requests." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Requests,
});

function Requests() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: slotRequests, isLoading: loadingSlots } = useQuery({
    queryKey: ["worker-slot-requests", user?.id],
    refetchInterval: 10000,
    enabled: !!user,
    queryFn: async () => {
      const { data: reqs } = await supabase
        .from("booking_requests").select("*")
        .eq("worker_id", user!.id).eq("status", "pending")
        .gt("starts_at", new Date().toISOString()) // past requests can no longer be served
        .order("starts_at");
      const ids = Array.from(new Set((reqs ?? []).map((r) => r.client_id)));
      const { data: profs } = ids.length ? await supabase.from("display_profiles").select("id, full_name").in("id", ids) : { data: [] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return (reqs ?? []).map((r) => ({ ...r, client: map.get(r.client_id) }));
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["worker-requests", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: bookings } = await supabase
        .from("bookings").select("*")
        .eq("worker_id", user!.id).eq("status", "pending")
        .order("created_at", { ascending: false });
      const ids = Array.from(new Set((bookings ?? []).map((b) => b.client_id)));
      const { data: profs } = ids.length ? await supabase.from("display_profiles").select("id, full_name").in("id", ids) : { data: [] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return (bookings ?? []).map((b) => ({ ...b, client: map.get(b.client_id) }));
    },
  });

  const chatHref = (r: { client_whatsapp_number: string | null; service_label: string | null; starts_at: string; client?: { full_name: string | null } }) =>
    whatsAppContactHref(r.client_whatsapp_number, providerGreeting({
      clientName: r.client?.full_name, service: r.service_label,
      when: `${fmtDay(new Date(r.starts_at))} at ${fmtTime(new Date(r.starts_at))}`,
    }));

  const respond = async (id: string, status: "accepted" | "declined", href: string | null) => {
    const { error } = await supabase.from("booking_requests").update({ status }).eq("id", id);
    if (error) { toast.error(error.message.includes("no longer available") ? "You already have a job at this time." : error.message); return; }
    if (status === "accepted") {
      toast.success("Accepted — it's now in your Jobs and calendar", href ? {
        description: "Message the client on WhatsApp to confirm details.",
        action: { label: "Open WhatsApp", onClick: () => window.open(href, "_blank", "noopener,noreferrer") },
        duration: 12000,
      } : undefined);
    } else toast.success("Request declined");
    qc.invalidateQueries({ queryKey: ["worker-slot-requests"] });
    qc.invalidateQueries();
  };

  const transition = async (id: string, status: "accepted" | "rejected", clientId: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(status);
    qc.invalidateQueries();
  };

  const empty = (!slotRequests || slotRequests.length === 0) && (!data || data.length === 0);

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Briefcase className="size-5" /></span>Requests</h1>
      {loadingSlots || isLoading ? <Loader2 className="mx-auto size-5 animate-spin" /> : empty ? (
        <EmptyState icon={Briefcase} title="No pending requests" description="New client requests appear here — accept with one tap, then chat on WhatsApp." />
      ) : (
        <div className="space-y-3">
          {(slotRequests ?? []).map((r) => (
            <Card key={r.id} className="shadow-soft"><CardContent className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-display font-semibold">{r.client?.full_name ?? "Customer"}</div>
                    <Badge variant="secondary">{r.service_label ?? "Service"}</Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarClock className="size-4" />
                    {fmtDay(new Date(r.starts_at))} · {fmtTime(new Date(r.starts_at))} – {fmtTime(new Date(r.ends_at))}
                  </div>
                  {r.location_text && <div className="text-sm text-muted-foreground">{r.location_text}</div>}
                  {r.message && <p className="mt-2 text-sm">{r.message}</p>}
                  {r.client_whatsapp_number && <p className="mt-2 break-words text-sm text-muted-foreground">WhatsApp: <span className="font-medium text-foreground">{r.client_whatsapp_number}</span></p>}
                </div>
              </div>
              <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap">
                <Button onClick={() => respond(r.id, "accepted", chatHref(r))}><Check className="size-4" />Accept</Button>
                {chatHref(r) && (
                  <Button variant="outline" asChild>
                    <a href={chatHref(r) ?? undefined} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />Chat on WhatsApp</a>
                  </Button>
                )}
                <Button variant="ghost" onClick={() => respond(r.id, "declined", null)}><X className="size-4" />Decline</Button>
              </div>
            </CardContent></Card>
          ))}

          {(data ?? []).map((b) => (
            <Card key={b.id} className="shadow-soft"><CardContent className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-display font-semibold">{b.client?.full_name ?? "Client"}</div>
                  <div className="text-sm text-muted-foreground">{new Date(b.scheduled_start).toLocaleString()}</div>
                  <p className="mt-2 text-sm">{b.notes}</p>
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase text-muted-foreground">Estimate</div>
                  <div className="font-semibold">AED {Number(b.price_estimate ?? 0).toFixed(2)}</div>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" onClick={() => transition(b.id, "accepted", b.client_id)}>Accept</Button>
                <Button size="sm" variant="outline" onClick={() => transition(b.id, "rejected", b.client_id)}>Decline</Button>
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
