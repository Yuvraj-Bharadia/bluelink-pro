import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/empty-state";
import { Loader2, Ticket } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/coupons")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Coupons \u2014 BlueLink" }, { name: "description", content: "BlueLink admin coupons." }, { property: "og:title", content: "Admin Coupons \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin coupons." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminCoupons,
});

function AdminCoupons() {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("10");
  const [limit, setLimit] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data: rows } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
      return rows ?? [];
    },
  });

  const add = async () => {
    if (!code.trim()) return;
    const { error } = await supabase.from("coupons").insert({
      code: code.trim().toUpperCase(),
      discount_type: type,
      discount_value: Number(value || 0),
      usage_limit: limit ? Number(limit) : null,
    });
    if (error) { toast.error(error.message); return; }
    setCode(""); setLimit("");
    toast.success("Coupon created");
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
  };

  const toggle = async (id: string, isActive: boolean) => {
    const { error } = await supabase.from("coupons").update({ is_active: !isActive }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Ticket className="size-5" /></span>Coupons</h1>
      <Card className="shadow-soft">
        <CardHeader><CardTitle className="text-base">Create coupon</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-[1fr_150px_120px_120px_auto] sm:items-end">
          <div className="space-y-2"><Label>Code</Label><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="WELCOME10" /></div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as "percent" | "fixed")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="percent">Percent</SelectItem>
                <SelectItem value="fixed">Fixed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Value</Label><Input type="number" value={value} onChange={(e) => setValue(e.target.value)} /></div>
          <div className="space-y-2"><Label>Limit</Label><Input type="number" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="∞" /></div>
          <Button onClick={add} disabled={!code.trim()}>Create</Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={Ticket} title="No coupons" description="Create a promo code to run a campaign." />
      ) : (
        <div className="space-y-3">
          {data.map((c) => (
            <Card key={c.id} className="shadow-soft"><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="font-display font-semibold">{c.code}</div>
                <div className="text-sm text-muted-foreground">
                  {c.discount_type === "percent" ? `${c.discount_value}% off` : `$${c.discount_value} off`} · used {c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={c.is_active ? "default" : "outline"}>{c.is_active ? "active" : "disabled"}</Badge>
                <Button size="sm" variant="outline" onClick={() => toggle(c.id, c.is_active)}>{c.is_active ? "Disable" : "Enable"}</Button>
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
