import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Gift, Ticket, Trophy, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/referrals")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Referrals \u2014 BlueLink" }, { name: "description", content: "BlueLink admin referrals." }, { property: "og:title", content: "Admin Referrals \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin referrals." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminReferralsPage,
});

function AdminReferralsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-referrals"],
    queryFn: async () => {
      const [{ data: refs }, { data: entries }] = await Promise.all([
        supabase.from("referrals").select("*").order("created_at", { ascending: false }),
        supabase.from("raffle_entries").select("id, user_id, reason, created_at"),
      ]);
      const ids = Array.from(new Set((refs ?? []).flatMap((r) => [r.referrer_id, r.referee_id])));
      const { data: profiles } = ids.length
        ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
        : { data: [] as { id: string; full_name: string | null; email: string | null }[] };
      const map = new Map((profiles ?? []).map((p) => [p.id, p]));
      const counts = new Map<string, number>();
      for (const r of refs ?? []) counts.set(r.referrer_id, (counts.get(r.referrer_id) ?? 0) + 1);
      const leaderboard = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([id, n]) => ({ id, n, name: map.get(id)?.full_name ?? map.get(id)?.email ?? "Unknown" }));
      return { refs: refs ?? [], entries: entries ?? [], map, leaderboard };
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Gift className="size-5" /></div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Referrals & raffle</h1>
          <p className="text-sm text-muted-foreground">Who referred whom, and every entry in the AED 500 draw.</p>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="shadow-soft"><CardContent className="p-6">
              <Users className="size-5 text-primary" />
              <div className="mt-3 font-display text-3xl font-semibold">{data!.refs.length}</div>
              <div className="text-sm text-muted-foreground">Total referrals</div>
            </CardContent></Card>
            <Card className="shadow-soft"><CardContent className="p-6">
              <Ticket className="size-5 text-primary" />
              <div className="mt-3 font-display text-3xl font-semibold">{data!.entries.length}</div>
              <div className="text-sm text-muted-foreground">Raffle entries</div>
            </CardContent></Card>
            <Card className="shadow-soft"><CardContent className="p-6">
              <Trophy className="size-5 text-primary" />
              <div className="mt-3 font-display text-3xl font-semibold">{data!.leaderboard[0]?.name ?? "—"}</div>
              <div className="text-sm text-muted-foreground">Top referrer</div>
            </CardContent></Card>
          </div>

          <Card className="shadow-soft"><CardContent className="p-6">
            <h2 className="font-display text-lg font-semibold">Leaderboard</h2>
            {data!.leaderboard.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No referrals yet.</p>
            ) : (
              <div className="mt-3 divide-y">
                {data!.leaderboard.map((l, i) => (
                  <div key={l.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span><span className="me-3 text-muted-foreground">#{i + 1}</span>{l.name}</span>
                    <span className="font-semibold">{l.n} referral{l.n === 1 ? "" : "s"}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent></Card>

          <Card className="shadow-soft"><CardContent className="p-6">
            <h2 className="font-display text-lg font-semibold">All referrals</h2>
            {data!.refs.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing tracked yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr><th className="py-2">Referrer</th><th>New service provider</th><th>Code</th><th>Status</th><th>Date</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {data!.refs.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5">{data!.map.get(r.referrer_id)?.full_name ?? "—"}</td>
                        <td>{data!.map.get(r.referee_id)?.full_name ?? "—"}</td>
                        <td className="font-mono text-xs">{r.code ?? "—"}</td>
                        <td>{r.reward_status}</td>
                        <td className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent></Card>
        </>
      )}
    </div>
  );
}
