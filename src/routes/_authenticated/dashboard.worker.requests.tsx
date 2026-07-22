import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Briefcase, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/worker/requests")({
  component: Requests,
});

function Requests() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["worker-requests", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: bookings } = await supabase
        .from("bookings").select("*")
        .eq("worker_id", user!.id).eq("status", "pending")
        .order("created_at", { ascending: false });
      const ids = Array.from(new Set((bookings ?? []).map((b) => b.client_id)));
      const { data: profs } = ids.length ? await supabase.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return (bookings ?? []).map((b) => ({ ...b, client: map.get(b.client_id) }));
    },
  });

  const transition = async (id: string, status: "accepted" | "rejected", clientId: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await supabase.from("notifications").insert({
      user_id: clientId, type: `booking_${status}`,
      title: status === "accepted" ? "Booking accepted" : "Booking rejected",
      related_entity_type: "booking", related_entity_id: id,
    });
    toast.success(status);
    qc.invalidateQueries({ queryKey: ["worker-requests"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Requests</h1>
      {isLoading ? <Loader2 className="mx-auto size-5 animate-spin" /> :
        !data || data.length === 0 ? (
          <EmptyState icon={Briefcase} title="No pending requests" description="You'll be notified when a client sends a request." />
        ) : (
          <div className="space-y-3">
            {data.map((b) => (
              <Card key={b.id} className="shadow-soft"><CardContent className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-semibold">{b.client?.full_name ?? "Client"}</div>
                    <div className="text-sm text-muted-foreground">{new Date(b.scheduled_start).toLocaleString()}</div>
                    <p className="mt-2 text-sm">{b.notes}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase text-muted-foreground">Estimate</div>
                    <div className="font-semibold">${Number(b.price_estimate ?? 0).toFixed(2)}</div>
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
