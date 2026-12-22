import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { HardHat, Star } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/workers")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Service providers \u2014 BlueLink" }, { name: "description", content: "BlueLink admin service providers." }, { property: "og:title", content: "Admin Service providers \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin service providers." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminWorkersPage,
});

function AdminWorkersPage() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-workers"],
    queryFn: async () => {
      const { data: workers } = await supabase
        .from("workers")
        .select("user_id, hourly_rate, rating_avg, rating_count, verification_status, is_available_now, created_at")
        .order("created_at", { ascending: false });
      const ids = (workers ?? []).map((w) => w.user_id);
      const { data: profiles } = ids.length
        ? await supabase.from("profiles").select("id, full_name, email, phone, is_active").in("id", ids)
        : { data: [] as { id: string; full_name: string | null; email: string | null; phone: string | null; is_active: boolean }[] };
      const map = new Map((profiles ?? []).map((p) => [p.id, p]));
      return (workers ?? []).map((w) => ({ ...w, profile: map.get(w.user_id) }));
    },
  });

  const rows = (data ?? []).filter((w) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return `${w.profile?.full_name ?? ""} ${w.profile?.email ?? ""}`.toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><HardHat className="size-5" /></div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Service providers</h1>
          <p className="text-sm text-muted-foreground">{data?.length ?? 0} service provider accounts on BlueLink.</p>
        </div>
      </div>

      <Input placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm bg-card" />

      <Card className="shadow-soft"><CardContent className="p-6">
        {isLoading ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No service providers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr><th className="py-2">Name</th><th>Email</th><th>Rate</th><th>Rating</th><th>Verification</th><th>Joined</th></tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((w) => (
                  <tr key={w.user_id}>
                    <td className="py-2.5 font-medium">{w.profile?.full_name ?? "—"}</td>
                    <td className="text-muted-foreground">{w.profile?.email ?? "—"}</td>
                    <td>{w.hourly_rate ? `AED ${w.hourly_rate}/hr` : "—"}</td>
                    <td><span className="inline-flex items-center gap-1"><Star className="size-3.5 text-primary" />{Number(w.rating_avg).toFixed(1)} ({w.rating_count})</span></td>
                    <td>
                      <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (w.verification_status === "verified" ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>
                        {w.verification_status}
                      </span>
                    </td>
                    <td className="text-muted-foreground">{new Date(w.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent></Card>
    </div>
  );
}
