import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/client/favorites")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Client Favorites \u2014 BlueLink" }, { name: "description", content: "BlueLink client favorites." }, { property: "og:title", content: "Client Favorites \u2014 BlueLink" }, { property: "og:description", content: "BlueLink client favorites." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Favorites,
});

function Favorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: favs } = await supabase.from("favorites").select("*").eq("client_id", user!.id);
      const ids = (favs ?? []).map((f) => f.worker_id);
      if (!ids.length) return [];
      const [{ data: profs }, { data: workers }] = await Promise.all([
        supabase.from("display_profiles").select("id, full_name, avatar_url").in("id", ids),
        supabase.from("workers").select("user_id, hourly_rate, rating_avg, rating_count").in("user_id", ids),
      ]);
      const pmap = new Map((profs ?? []).map((p) => [p.id, p]));
      return (workers ?? []).map((w) => ({ ...w, profile: pmap.get(w.user_id) }));
    },
  });

  const remove = async (workerId: string) => {
    const { error } = await supabase.from("favorites").delete().match({ client_id: user!.id, worker_id: workerId });
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["favorites"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Heart className="size-5" /></span>Favorites</h1>
      {isLoading ? <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /> :
        !data || data.length === 0 ? (
          <EmptyState icon={Heart} title="Save the services you love" description="Tap the heart on any service provider and they'll be here, ready to book again." actionLabel="Find a service" actionHref="/search" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((w) => (
              <Card key={w.user_id} className="shadow-soft">
                <CardContent className="p-5">
                  <div className="font-display font-semibold">{w.profile?.full_name ?? "Service provider"}</div>
                  <div className="mt-1 text-sm text-muted-foreground">AED {w.hourly_rate ?? "—"}/hr · ★ {w.rating_avg?.toFixed?.(1) ?? "New"}</div>
                  <div className="mt-4 flex gap-2">
                    <Button asChild size="sm" className="flex-1"><Link to="/worker/$id" params={{ id: w.user_id }}>View</Link></Button>
                    <Button size="sm" variant="outline" onClick={() => remove(w.user_id)}>Remove</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
    </div>
  );
}
