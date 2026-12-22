import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Database } from "@/integrations/supabase/types";
type BookingStatus = Database["public"]["Enums"]["booking_status"];
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Calendar, Loader2, MessageCircle } from "lucide-react";
import { whatsAppContactHref, providerGreeting } from "@/lib/whatsapp-contact";
import { toast } from "sonner";
import { ClientReviewDialog } from "@/components/client-review-dialog";

export const Route = createFileRoute("/_authenticated/dashboard/worker/jobs")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Jobs \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider jobs." }, { property: "og:title", content: "Service provider Jobs \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider jobs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Jobs,
});

const NEXT: Partial<Record<BookingStatus, BookingStatus>> = {
  accepted: "worker_on_the_way",
  worker_on_the_way: "arrived",
  arrived: "in_progress",
  in_progress: "completed",
};

const NEXT_LABEL: Record<string, string> = {
  accepted: "On the way",
  worker_on_the_way: "Arrived",
  arrived: "Start work",
  in_progress: "Complete",
};

function Jobs() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["worker-jobs", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: bookings } = await supabase.from("bookings").select("*")
        .eq("worker_id", user!.id)
        .in("status", ["accepted", "worker_on_the_way", "arrived", "in_progress", "completed"])
        .order("scheduled_start", { ascending: false });
      const ids = Array.from(new Set((bookings ?? []).map((b) => b.client_id).filter((id): id is string => !!id)));
      const { data: profs } = ids.length ? await supabase.from("display_profiles").select("id, full_name").in("id", ids) : { data: [] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      const bookingIds = (bookings ?? []).map((b) => b.id);
      const { data: reqs } = bookingIds.length
        ? await supabase.from("booking_requests").select("booking_id, client_whatsapp_number, location_text, service_label, guest_name").in("booking_id", bookingIds)
        : { data: [] };
      const { data: rated } = bookingIds.length
        ? await supabase.from("client_reviews").select("booking_id").in("booking_id", bookingIds)
        : { data: [] };
      const ratedSet = new Set((rated ?? []).map((r) => r.booking_id));
      const reqMap = new Map((reqs ?? []).map((r) => [r.booking_id, r]));
      return (bookings ?? []).map((b) => {
        const request = reqMap.get(b.id);
        const clientName = (b.client_id ? map.get(b.client_id)?.full_name : request?.guest_name) ?? "Client";
        return { ...b, clientName, isGuest: !b.client_id, request, rated: ratedSet.has(b.id) };
      });
    },
  });

  const advance = async (id: string, current: BookingStatus) => {
    const next = NEXT[current];
    if (!next) return;
    const { error } = await supabase.from("bookings").update({ status: next }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(next.replaceAll("_", " "));
    qc.invalidateQueries();
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Calendar className="size-5" /></span>Jobs</h1>
      {isLoading ? <Loader2 className="mx-auto size-5 animate-spin" /> :
        !data || data.length === 0 ? <EmptyState icon={Calendar} title="Your first job is one booking away" description="Confirmed bookings show up here with the client's details. Keep your working hours up to date so clients can book you." actionLabel="Set my working hours" actionHref="/dashboard/worker/availability" /> : (
          <div className="space-y-3">
            {data.map((b) => (
              <Card key={b.id}><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="font-display font-semibold">{b.clientName}</div>
                    {b.isGuest && <Badge variant="secondary">Guest</Badge>}
                    <Badge variant="outline">{b.status.replaceAll("_", " ")}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground">{b.request?.service_label ? `${b.request.service_label} · ` : ""}{new Date(b.scheduled_start).toLocaleString()}</div>
                  {b.request?.location_text && <div className="text-sm text-muted-foreground">{b.request.location_text}</div>}
                  {b.request?.client_whatsapp_number && <div className="text-sm text-muted-foreground">WhatsApp: <span className="font-medium text-foreground">{b.request.client_whatsapp_number}</span></div>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.status !== "completed" && whatsAppContactHref(b.request?.client_whatsapp_number ?? null) && (
                    <Button size="sm" variant="outline" asChild>
                      <a href={whatsAppContactHref(b.request?.client_whatsapp_number ?? null, providerGreeting({ clientName: b.clientName, service: b.request?.service_label })) ?? undefined} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />WhatsApp</a>
                    </Button>
                  )}
                  {NEXT[b.status] && (
                    <Button size="sm" onClick={() => advance(b.id, b.status)}>{NEXT_LABEL[b.status]}</Button>
                  )}
                  {b.status === "completed" && b.client_id && !b.rated && (
                    <ClientReviewDialog bookingId={b.id} clientId={b.client_id} clientName={b.clientName} onSubmitted={() => qc.invalidateQueries({ queryKey: ["worker-jobs"] })} />
                  )}
                  {b.status === "completed" && b.rated && <span className="self-center text-xs text-muted-foreground">Client rated</span>}
                </div>
              </CardContent></Card>
            ))}
          </div>
        )}
    </div>
  );
}
