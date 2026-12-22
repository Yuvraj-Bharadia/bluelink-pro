import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { StatTile } from "@/components/stat-tile";
import { Loader2, BarChart3 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/worker/analytics")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Analytics \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider analytics." }, { property: "og:title", content: "Service provider Analytics \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider analytics." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Analytics,
});

function Analytics() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["worker-analytics", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: bookings }, { data: payments }, { data: reviews }] = await Promise.all([
        supabase.from("bookings").select("status").eq("worker_id", user!.id),
        supabase.from("payments").select("worker_payout").eq("worker_id", user!.id),
        supabase.from("reviews").select("rating_overall").eq("worker_id", user!.id),
      ]);
      const total = bookings?.length ?? 0;
      const completed = bookings?.filter((b) => b.status === "completed").length ?? 0;
      const earnings = (payments ?? []).reduce((s, p) => s + Number(p.worker_payout ?? 0), 0);
      const avg = (reviews ?? []).length ? (reviews!.reduce((s, r) => s + r.rating_overall, 0) / reviews!.length) : 0;
      return { total, completed, earnings, avg, reviewCount: reviews?.length ?? 0 };
    },
  });

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  const stats = [
    { k: "Total bookings", v: data?.total ?? 0, empty: "Your storefront is ready. Share your service link to get your first booking." },
    { k: "Completed", v: data?.completed ?? 0, empty: "Complete your first job to start building your track record." },
    { k: "Earnings", v: data?.earnings ? `AED ${data.earnings.toFixed(2)}` : 0, empty: "Earnings appear here once online payments are switched on. For now, agree payment with each client." },
    { k: "Average rating", v: data?.avg ? data.avg.toFixed(1) : 0, empty: "Ask happy clients for a review after each job to earn your first stars." },
  ];

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><BarChart3 className="size-5" /></span>Analytics</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => <StatTile key={s.k} label={s.k} value={s.v} empty={s.empty} />)}
      </div>
    </div>
  );
}
