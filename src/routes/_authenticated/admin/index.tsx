import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Verification queue \u2014 BlueLink" }, { name: "description", content: "BlueLink admin verification queue." }, { property: "og:title", content: "Admin Verification queue \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin verification queue." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminVerifications,
});

function AdminVerifications() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-docs"],
    queryFn: async () => {
      const { data: docs } = await supabase
        .from("worker_documents").select("*")
        .order("status", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(200);
      const ids = Array.from(new Set((docs ?? []).map((d) => d.worker_id)));
      const { data: profs } = ids.length
        ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
        : { data: [] as { id: string; full_name: string | null; email: string | null }[] };
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return (docs ?? []).map((d) => ({ ...d, worker: map.get(d.worker_id) }));
    },
  });

  const review = async (id: string, workerId: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("worker_documents")
      .update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await supabase.from("workers")
      .update({ verification_status: status === "approved" ? "verified" : "rejected" })
      .eq("user_id", workerId);
    await supabase.from("notifications").insert({
      user_id: workerId,
      type: `verification_${status}`,
      title: status === "approved" ? "You are verified" : "Document rejected",
      body: status === "approved" ? "Your verification badge is now active." : "Please re-upload a clearer document.",
    });
    toast.success(`Document ${status}`);
    qc.invalidateQueries({ queryKey: ["admin-docs"] });
  };

  const view = async (path: string) => {
    const { data: signed, error } = await supabase.storage.from("worker-documents").createSignedUrl(path, 60);
    if (error || !signed) { toast.error("Could not open file"); return; }
    window.open(signed.signedUrl, "_blank", "noopener");
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><ShieldCheck className="size-5" /></span>Verification queue</h1>
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Nothing to review" description="Service provider documents appear here as soon as they are submitted." />
      ) : (
        <div className="space-y-3">
          {data.map((d) => (
            <Card key={d.id} className="shadow-soft"><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="font-display font-semibold">{d.worker?.full_name ?? d.worker?.email ?? "Service provider"}</div>
                <div className="text-sm text-muted-foreground">{d.type.replaceAll("_", " ")} · {new Date(d.created_at).toLocaleDateString()}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{d.status}</Badge>
                <Button size="sm" variant="outline" onClick={() => view(d.file_url)}>View file</Button>
                {d.status === "pending" && (
                  <>
                    <Button size="sm" onClick={() => review(d.id, d.worker_id, "approved")}>Approve</Button>
                    <Button size="sm" variant="ghost" onClick={() => review(d.id, d.worker_id, "rejected")}>Reject</Button>
                  </>
                )}
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
