import { createFileRoute } from "@tanstack/react-router";
import { DOCUMENT_ACCEPT, documentUploadError } from "@/lib/document-upload";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/empty-state";
import { FileText, Loader2, Upload, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type DocType = Database["public"]["Enums"]["document_type"];

export const Route = createFileRoute("/_authenticated/dashboard/worker/documents")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Verification \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider verification." }, { property: "og:title", content: "Service provider Verification \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider verification." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: WorkerDocuments,
});

const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: "id", label: "Government ID" },
  { value: "police_clearance", label: "Police clearance" },
  { value: "certificate", label: "Certificate" },
  { value: "license", label: "Trade license" },
  { value: "resume", label: "Résumé" },
];

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-warning/15 text-warning-foreground",
  approved: "bg-success/15 text-success-foreground",
  rejected: "bg-destructive/15 text-destructive",
};

function WorkerDocuments() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [type, setType] = useState<DocType>("id");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["worker-docs", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: docs }, { data: w }] = await Promise.all([
        supabase.from("worker_documents").select("*").eq("worker_id", user!.id).order("created_at", { ascending: false }),
        supabase.from("workers").select("verification_status").eq("user_id", user!.id).maybeSingle(),
      ]);
      return { docs: docs ?? [], verification: w?.verification_status ?? "unverified" };
    },
  });

  const upload = async () => {
    if (!file || !user) return;
    const problem = documentUploadError(file);
    if (problem) { toast.error(problem); return; }
    setUploading(true);
    const path = `${user.id}/${type}-${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
    const { error: upErr } = await supabase.storage.from("worker-documents").upload(path, file);
    if (upErr) { setUploading(false); toast.error(upErr.message); return; }
    const { error } = await supabase.from("worker_documents").insert({ worker_id: user.id, type, file_url: path });
    setUploading(false);
    if (error) { toast.error(error.message); return; }
    setFile(null);
    toast.success("Document submitted for review");
    qc.invalidateQueries({ queryKey: ["worker-docs"] });
  };

  const view = async (path: string) => {
    const { data: signed, error } = await supabase.storage.from("worker-documents").createSignedUrl(path, 60);
    if (error || !signed) { toast.error("Could not open file"); return; }
    window.open(signed.signedUrl, "_blank", "noopener");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><ShieldCheck className="size-5" /></span>Verification</h1>
        {data && (
          <Badge className={STATUS_STYLE[data.verification === "verified" ? "approved" : data.verification === "rejected" ? "rejected" : "pending"] ?? ""}>
            {data.verification}
          </Badge>
        )}
      </div>

      <Card className="shadow-soft">
        <CardHeader><CardTitle className="text-base">Upload a document</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-[220px_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as DocType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>File</Label>
            <Input type="file" accept={DOCUMENT_ACCEPT}
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                const problem = picked ? documentUploadError(picked) : null;
                if (problem) { toast.error(problem); e.target.value = ""; setFile(null); return; }
                setFile(picked);
              }} />
          </div>
          <Button onClick={upload} disabled={!file || uploading}>
            {uploading ? <Loader2 className="me-2 size-4 animate-spin" /> : <Upload className="me-2 size-4" />} Submit
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : !data || data.docs.length === 0 ? (
        <EmptyState icon={FileText} title="No documents yet" description="Upload your ID and certifications to get the verified badge." />
      ) : (
        <div className="space-y-3">
          {data.docs.map((d) => (
            <Card key={d.id} className="shadow-soft"><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="font-display font-semibold">{DOC_TYPES.find((t) => t.value === d.type)?.label ?? d.type}</div>
                <div className="text-sm text-muted-foreground">
                  Submitted {new Date(d.created_at).toLocaleDateString()}
                  {d.notes ? ` · ${d.notes}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge className={STATUS_STYLE[d.status] ?? ""}>{d.status}</Badge>
                <Button size="sm" variant="outline" onClick={() => view(d.file_url)}>View</Button>
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
