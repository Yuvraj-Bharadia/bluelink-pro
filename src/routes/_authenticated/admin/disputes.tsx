import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/empty-state";
import { Loader2, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/disputes")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Disputes \u2014 BlueLink" }, { name: "description", content: "BlueLink admin disputes." }, { property: "og:title", content: "Admin Disputes \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin disputes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminDisputes,
});

function AdminDisputes() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["admin-disputes"],
    queryFn: async () => {
      const { data: rows } = await supabase.from("reports_disputes").select("*")
        .order("created_at", { ascending: false }).limit(200);
      const ids = Array.from(new Set((rows ?? []).map((r) => r.raised_by)));
      const { data: profs } = ids.length
        ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
        : { data: [] as { id: string; full_name: string | null; email: string | null }[] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return (rows ?? []).map((r) => ({ ...r, raiser: map.get(r.raised_by) }));
    },
  });

  const setStatus = async (id: string, status: "under_review" | "resolved") => {
    const { error } = await supabase.from("reports_disputes")
      .update({ status, resolution_notes: notes[id] ?? null }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Marked ${status.replaceAll("_", " ")}`);
    qc.invalidateQueries({ queryKey: ["admin-disputes"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><ShieldAlert className="size-5" /></span>Disputes</h1>
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={ShieldAlert} title="No disputes" description="Reports raised by clients or service providers land here." />
      ) : (
        <div className="space-y-3">
          {data.map((r) => (
            <Card key={r.id} className="shadow-soft"><CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display font-semibold">{r.raiser?.full_name ?? r.raiser?.email ?? "User"}</div>
                  <div className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleString()}</div>
                </div>
                <Badge variant="outline">{r.status.replaceAll("_", " ")}</Badge>
              </div>
              <p className="text-sm">{r.reason}</p>
              {r.status !== "resolved" && (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Resolution notes"
                    value={notes[r.id] ?? r.resolution_notes ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                  />
                  <div className="flex gap-2">
                    {r.status === "open" && <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "under_review")}>Start review</Button>}
                    <Button size="sm" onClick={() => setStatus(r.id, "resolved")}>Resolve</Button>
                  </div>
                </div>
              )}
              {r.status === "resolved" && r.resolution_notes && (
                <p className="text-sm text-muted-foreground">Resolution: {r.resolution_notes}</p>
              )}
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
