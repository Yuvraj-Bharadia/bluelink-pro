import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ReviewDialog } from "@/components/review-dialog";
import { ReportDialog } from "@/components/report-dialog";

import { Calendar, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/client/bookings")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Client Bookings \u2014 BlueLink" }, { name: "description", content: "BlueLink client bookings." }, { property: "og:title", content: "Client Bookings \u2014 BlueLink" }, { property: "og:description", content: "BlueLink client bookings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ClientBookings,
});

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-warning/15 text-warning-foreground",
  accepted: "bg-primary/15 text-primary",
  worker_on_the_way: "bg-primary/15 text-primary",
  arrived: "bg-primary/15 text-primary",
  in_progress: "bg-primary/15 text-primary",
  completed: "bg-success/15 text-success-foreground",
  rejected: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  refunded: "bg-muted text-muted-foreground",
};

function ClientBookings() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: requests, isLoading: requestsLoading } = useQuery({
    queryKey: ['client-requests', user?.id], enabled: !!user, refetchInterval: 10000,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from('booking_requests').select('*').eq('client_id', user.id).order('starts_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const cancelRequest = async (id: string) => {
    const { error } = await supabase.from('booking_requests').update({ status: 'cancelled' }).eq('id', id);
    if (error) toast.error(error.message); else { toast.success('Request cancelled'); qc.invalidateQueries(); }
  };
  const { data, isLoading } = useQuery({
    queryKey: ["client-bookings", user?.id],
    enabled: !!user,
    refetchInterval: 10000,
    queryFn: async () => {
      const { data: bookings } = await supabase
        .from("bookings").select("*")
        .eq("client_id", user!.id)
        .order("scheduled_start", { ascending: false });
      const workerIds = Array.from(new Set((bookings ?? []).map((b) => b.worker_id)));
      const [{ data: profs }, { data: reviews }] = await Promise.all([
        workerIds.length
          ? supabase.from("display_profiles").select("id, full_name, avatar_url").in("id", workerIds)
          : Promise.resolve({ data: [] as { id: string; full_name: string | null; avatar_url: string | null }[] }),
        supabase.from("reviews").select("booking_id").eq("client_id", user!.id),
      ]);
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      const reviewed = new Set((reviews ?? []).map((r) => r.booking_id));
      return (bookings ?? []).map((b) => ({ ...b, worker: map.get(b.worker_id), reviewed: reviewed.has(b.id) }));
    },
  });

  const cancel = async (id: string) => {
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Cancelled"); qc.invalidateQueries({ queryKey: ["client-bookings"] }); }
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Calendar className="size-5" /></span>My bookings</h1>
      <section data-tour="bk-requests" className="space-y-3"><h2 className="text-xl font-semibold">Service requests</h2>{requestsLoading ? <Loader2 className="size-5 animate-spin" /> : requests?.filter(r => !r.booking_id).length ? requests.filter(r => !r.booking_id).map(r => <Card key={r.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-5"><div><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{r.service_label ?? 'Service request'}</p><Badge variant="outline">{r.status === 'pending' ? 'Awaiting approval' : r.status}</Badge></div><p className="text-sm text-muted-foreground">{new Date(r.starts_at).toLocaleString()} – {new Date(r.ends_at).toLocaleTimeString()}</p><p className="text-sm">{r.location_text}</p></div><div className="flex gap-2"><Button asChild size="sm" variant="outline"><Link to="/worker/$id" params={{ id: r.worker_id }}>View provider</Link></Button>{r.status === 'pending' && <Button size="sm" variant="ghost" onClick={() => cancelRequest(r.id)}>Cancel request</Button>}</div></CardContent></Card>) : <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Nothing waiting for approval. Requests you send appear here until the service provider confirms.</p>}</section>
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={Calendar} title="No bookings yet" description="Tell us what you need help with today and get matched in seconds." actionLabel="Find a service" actionHref="/search" />
      ) : (
        <div className="space-y-3">
          {data.map((b) => (
            <Card key={b.id} className="shadow-soft">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-display font-semibold">{b.worker?.full_name ?? "Service provider"}</div>
                    <Badge className={STATUS_COLOR[b.status] ?? ""}>{b.status.replaceAll("_", " ")}</Badge>
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">{new Date(b.scheduled_start).toLocaleString()} · {b.notes?.slice(0, 80) ?? ""}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-xs uppercase text-muted-foreground">Est.</div>
                    <div className="font-semibold">{b.price_estimate ? `AED ${Number(b.price_estimate).toFixed(2)}` : "To be agreed"}</div>
                  </div>
                  <Button asChild size="sm" variant="outline"><Link to="/worker/$id" params={{ id: b.worker_id }}>View</Link></Button>
                  {(b.status === "pending" || b.status === "accepted") && (
                    <Button size="sm" variant="ghost" onClick={() => cancel(b.id)}>Cancel</Button>
                  )}
                  {b.status === "completed" && !b.reviewed && (
                    <ReviewDialog bookingId={b.id} workerId={b.worker_id} onSubmitted={() => qc.invalidateQueries({ queryKey: ["client-bookings"] })} />
                  )}
                  <ReportDialog bookingId={b.id} />

                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
