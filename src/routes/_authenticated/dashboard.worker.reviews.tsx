import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { Star, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/worker/reviews")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Reviews \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider reviews." }, { property: "og:title", content: "Service provider Reviews \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider reviews." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Reviews,
});

function Reviews() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["worker-reviews", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("reviews").select("*").eq("worker_id", user!.id).order("created_at", { ascending: false })).data ?? [],
  });

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Star className="size-5" /></span>Reviews</h1>
      {!data || data.length === 0 ? (
        <EmptyState icon={Star} title="Your first review is on its way" description="Clients can review you after each completed job. Finish a booking and ask them to share how it went." actionLabel="See my jobs" actionHref="/dashboard/worker/jobs" />
      ) : (
        <div className="space-y-3">
          {data.map((r) => (
            <Card key={r.id} className="shadow-soft"><CardContent className="p-5">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={"size-4 " + (i < r.rating_overall ? "fill-warning text-warning" : "text-muted-foreground")} />
                ))}
              </div>
              {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
              <div className="mt-2 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
