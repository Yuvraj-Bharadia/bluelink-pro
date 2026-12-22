import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { UserRound } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/customers")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin Customers \u2014 BlueLink" }, { name: "description", content: "BlueLink admin customers." }, { property: "og:title", content: "Admin Customers \u2014 BlueLink" }, { property: "og:description", content: "BlueLink admin customers." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminCustomersPage,
});

function AdminCustomersPage() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data: clients } = await supabase
        .from("clients")
        .select("user_id, created_at")
        .order("created_at", { ascending: false });
      const ids = (clients ?? []).map((c) => c.user_id);
      const [{ data: profiles }, { data: bookings }] = await Promise.all([
        ids.length
          ? supabase.from("profiles").select("id, full_name, email, phone, is_active").in("id", ids)
          : Promise.resolve({ data: [] as { id: string; full_name: string | null; email: string | null; phone: string | null; is_active: boolean }[] }),
        supabase.from("bookings").select("client_id, status"),
      ]);
      const pmap = new Map((profiles ?? []).map((p) => [p.id, p]));
      const counts = new Map<string, number>();
      for (const b of bookings ?? []) if (b.client_id) counts.set(b.client_id, (counts.get(b.client_id) ?? 0) + 1);
      return (clients ?? []).map((c) => ({ ...c, profile: pmap.get(c.user_id), bookings: counts.get(c.user_id) ?? 0 }));
    },
  });

  const rows = (data ?? []).filter((c) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return `${c.profile?.full_name ?? ""} ${c.profile?.email ?? ""}`.toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><UserRound className="size-5" /></div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Customers</h1>
          <p className="text-sm text-muted-foreground">{data?.length ?? 0} household accounts.</p>
        </div>
      </div>

      <Input placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm bg-card" />

      <Card className="shadow-soft"><CardContent className="p-6">
        {isLoading ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No customers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Bookings</th><th>Joined</th></tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((c) => (
                  <tr key={c.user_id}>
                    <td className="py-2.5 font-medium">{c.profile?.full_name ?? "—"}</td>
                    <td className="text-muted-foreground">{c.profile?.email ?? "—"}</td>
                    <td className="text-muted-foreground">{c.profile?.phone ?? "—"}</td>
                    <td>{c.bookings}</td>
                    <td className="text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</td>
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
