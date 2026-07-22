import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/worker/profile")({
  component: WorkerProfileEdit,
});

function WorkerProfileEdit() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ bio: "", hourly_rate: "", daily_rate: "", years_experience: 0, languages: "en" });
  const [profileForm, setProfileForm] = useState({ full_name: "", phone: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["worker-me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: w }, { data: p }] = await Promise.all([
        supabase.from("workers").select("*").eq("user_id", user!.id).maybeSingle(),
        supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
      ]);
      return { w, p };
    },
  });

  useEffect(() => {
    if (data?.w) setForm({
      bio: data.w.bio ?? "",
      hourly_rate: data.w.hourly_rate?.toString() ?? "",
      daily_rate: data.w.daily_rate?.toString() ?? "",
      years_experience: data.w.years_experience ?? 0,
      languages: (data.w.languages ?? ["en"]).join(","),
    });
    if (data?.p) setProfileForm({ full_name: data.p.full_name ?? "", phone: data.p.phone ?? "" });
  }, [data]);

  const save = async () => {
    setSaving(true);
    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from("workers").update({
        bio: form.bio,
        hourly_rate: form.hourly_rate ? Number(form.hourly_rate) : null,
        daily_rate: form.daily_rate ? Number(form.daily_rate) : null,
        years_experience: Number(form.years_experience),
        languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
      }).eq("user_id", user!.id),
      supabase.from("profiles").update({ full_name: profileForm.full_name, phone: profileForm.phone }).eq("id", user!.id),
    ]);
    setSaving(false);
    if (e1 || e2) toast.error((e1 || e2)!.message); else { toast.success("Profile saved"); qc.invalidateQueries({ queryKey: ["worker-me"] }); }
  };

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-3xl font-bold">Profile</h1>
      <Card className="shadow-soft">
        <CardHeader><CardTitle>Personal</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div><Label>Full name</Label><Input value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></div>
        </CardContent>
      </Card>
      <Card className="shadow-soft">
        <CardHeader><CardTitle>Worker details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div><Label>Bio</Label><Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Hourly rate ($)</Label><Input type="number" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} /></div>
            <div><Label>Daily rate ($)</Label><Input type="number" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} /></div>
            <div><Label>Years experience</Label><Input type="number" value={form.years_experience} onChange={(e) => setForm({ ...form, years_experience: Number(e.target.value) })} /></div>
            <div><Label>Languages (comma-separated)</Label><Input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} /></div>
          </div>
          <Button onClick={save} disabled={saving}>{saving && <Loader2 className="me-2 size-4 animate-spin" />}Save profile</Button>
        </CardContent>
      </Card>
    </div>
  );
}
