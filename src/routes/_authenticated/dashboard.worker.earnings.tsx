import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { Wallet, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/worker/earnings")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Earnings \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider earnings." }, { property: "og:title", content: "Service provider Earnings \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider earnings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Earnings,
});

function Earnings() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["worker-earnings", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: payments } = await supabase.from("payments").select("*").eq("worker_id", user!.id).order("created_at", { ascending: false });
      const total = (payments ?? []).reduce((s, p) => s + Number(p.worker_payout ?? 0), 0);
      return { payments: payments ?? [], total };
    },
  });

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Wallet className="size-5" /></span>Earnings</h1>
      {data && data.total > 0 && (
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Total earned</CardTitle></CardHeader>
          <CardContent><div className="font-display text-4xl font-semibold tracking-tight">AED {data.total.toFixed(2)}</div></CardContent>
        </Card>
      )}
      {!data || data.payments.length === 0 ? (
        <EmptyState icon={Wallet} title="Your earnings will add up here" description="Online payments aren't switched on yet, so for now you agree payment with each client directly. Complete jobs to build the reviews that bring more bookings." actionLabel="See my jobs" actionHref="/dashboard/worker/jobs" />
      ) : (
        <div className="space-y-2">
          {data.payments.map((p) => (
            <Card key={p.id} className="shadow-soft"><CardContent className="flex items-center justify-between p-4">
              <div className="text-sm text-muted-foreground">{new Date(p.created_at).toLocaleString()}</div>
              <div className="font-semibold">+AED {Number(p.worker_payout).toFixed(2)}</div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
