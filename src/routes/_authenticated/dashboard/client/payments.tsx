import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Wallet, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/client/payments")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Client Payments \u2014 BlueLink" }, { name: "description", content: "BlueLink client payments." }, { property: "og:title", content: "Client Payments \u2014 BlueLink" }, { property: "og:description", content: "BlueLink client payments." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Payments,
});

function Payments() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["client-payments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("payments").select("*").eq("client_id", user!.id).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Wallet className="size-5" /></span>Payments</h1>
      {isLoading ? <Loader2 className="mx-auto size-5 animate-spin" /> :
        !data || data.length === 0 ? (
          <EmptyState icon={Wallet} title="No recorded payments" description="Online payment is not available yet. Agree payment directly with your service provider." />
        ) : (
          <div className="space-y-3">
            {data.map((p) => (
              <Card key={p.id} className="shadow-soft"><CardContent className="flex items-center justify-between p-5">
                <div>
                  <div className="font-semibold">AED {Number(p.amount).toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()} · {p.method}</div>
                </div>
                <Badge variant="outline">{p.status}</Badge>
              </CardContent></Card>
            ))}
          </div>
        )}
    </div>
  );
}
