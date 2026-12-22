import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Briefcase } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/jobs")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Jobs \u2014 BlueLink" }, { name: "description", content: "BlueLink admin jobs." }, { property: "og:title", content: "Admin Jobs \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin jobs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminJobsPage,
});

const STATUSES = ["all", "pending", "accepted", "in_progress", "completed", "cancelled"] as const;

function AdminJobsPage() {
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-jobs"],
    queryFn: async () => {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, status, scheduled_start, price_estimate, price_final, client_id, worker_id, category_id")
        .order("scheduled_start", { ascending: false })
        .limit(300);
      const ids = Array.from(new Set((bookings ?? []).flatMap((b) => [b.client_id, b.worker_id]).filter((id): id is string => !!id)));
      const [{ data: profiles }, { data: categories }] = await Promise.all([
        ids.length
          ? supabase.from("profiles").select("id, full_name").in("id", ids)
          : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
        supabase.from("categories").select("id, name"),
      ]);
      const pmap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));
      const cmap = new Map((categories ?? []).map((c) => [c.id, c.name]));
      return (bookings ?? []).map((b) => ({
        ...b,
        clientName: b.client_id ? pmap.get(b.client_id) ?? "—" : "Guest",
        workerName: pmap.get(b.worker_id) ?? "—",
        category: b.category_id ? cmap.get(b.category_id) ?? "—" : "—",
      }));
    },
  });

  const rows = (data ?? []).filter((b) => status === "all" || b.status === status);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Briefcase className="size-5" /></div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Jobs & tasks</h1>
          <p className="text-sm text-muted-foreground">Every booking on the platform.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={"rounded-full px-3 py-1.5 text-sm font-medium transition-colors " + (status === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent")}
          >
            {s.replace("_", " ")}
          </button>
        ))}
      </div>

      <Card className="shadow-soft"><CardContent className="p-6">
        {isLoading ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No jobs in this view.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr><th className="py-2">Date</th><th>Service</th><th>Customer</th><th>Service provider</th><th>Status</th><th>Price</th></tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 text-muted-foreground">{new Date(b.scheduled_start).toLocaleString()}</td>
                    <td>{b.category}</td>
                    <td>{b.clientName}</td>
                    <td>{b.workerName}</td>
                    <td>
                      <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (b.status === "completed" ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>
                        {b.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td>{b.price_final ?? b.price_estimate ? `AED ${b.price_final ?? b.price_estimate}` : "—"}</td>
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
