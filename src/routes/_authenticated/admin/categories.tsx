import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Trash2, Tags } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/categories")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Categories \u2014 BlueLink" }, { name: "description", content: "BlueLink admin categories." }, { property: "og:title", content: "Admin Categories \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin categories." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminCategories,
});

function AdminCategories() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data: rows } = await supabase.from("categories").select("*").order("sort_order");
      return rows ?? [];
    },
  });

  const add = async () => {
    if (!name.trim()) return;
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const { error } = await supabase.from("categories").insert({
      name: name.trim(), slug, icon: icon.trim() || null, sort_order: (data?.length ?? 0) + 1,
    });
    if (error) { toast.error(error.message); return; }
    setName(""); setIcon("");
    toast.success("Category added");
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Tags className="size-5" /></span>Categories</h1>
      <Card className="shadow-soft">
        <CardHeader><CardTitle className="text-base">Add category</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Carpentry" /></div>
          <div className="space-y-2"><Label>Icon (emoji)</Label><Input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="🔨" /></div>
          <Button onClick={add} disabled={!name.trim()}>Add</Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {(data ?? []).map((c) => (
            <Card key={c.id} className="shadow-soft"><CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-3">
                <span className="text-lg">{c.icon ?? "🛠"}</span>
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.slug}</div>
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="size-4" /></Button>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
