import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { detectLocation } from "@/lib/geo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, MapPin, Crosshair, X, User } from "lucide-react";
import { toast } from "sonner";
import { PROVIDER_TYPES, isProviderType } from "@/lib/provider-type";
import { CompanyEmailVerify } from "@/components/company-email-verify";

export const Route = createFileRoute("/_authenticated/dashboard/worker/profile")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Profile settings \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider profile settings." }, { property: "og:title", content: "Service provider Profile settings \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider profile settings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: WorkerProfileEdit,
});

type Category = { id: string; name: string; parent_category_id: string | null; sort_order: number };

function WorkerProfileEdit() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [confirmingCompany, setConfirmingCompany] = useState(false);
  const [form, setForm] = useState({ bio: "", hourly_rate: "", daily_rate: "", years_experience: 0, languages: "en", provider_type: "" as string, company_name: "" });
  const [profileForm, setProfileForm] = useState({ full_name: "", phone: "" });
  const [wa, setWa] = useState({ number: "", isPublic: false });
  const [selectedCats, setSelectedCats] = useState<Set<string>>(new Set());
  const [catFilter, setCatFilter] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [area, setArea] = useState({ name: "", lat: "", lng: "", radius_km: "10" });

  const { data, isLoading } = useQuery({
    queryKey: ["worker-me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: w }, { data: p }, { data: contact }, { data: cats }, { data: wcats }, { data: custom }, { data: areas }] =
        await Promise.all([
          supabase.from("workers").select("*").eq("user_id", user!.id).maybeSingle(),
          supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
          supabase.from("worker_contacts").select("whatsapp_number").eq("worker_id", user!.id).maybeSingle(),
          supabase.from("categories").select("id, name, parent_category_id, sort_order").eq("is_active", true).order("sort_order"),
          supabase.from("worker_categories").select("category_id").eq("worker_id", user!.id),
          supabase.from("worker_custom_skills").select("id, name").eq("worker_id", user!.id).order("created_at"),
          supabase.from("service_areas").select("*").eq("worker_id", user!.id).order("created_at"),
        ]);
      return { w, p, contact, cats: (cats ?? []) as Category[], wcats: wcats ?? [], custom: custom ?? [], areas: areas ?? [] };
    },
  });

  useEffect(() => {
    if (!data) return;
    if (data.w) {
      setForm({
        bio: data.w.bio ?? "",
        hourly_rate: data.w.hourly_rate?.toString() ?? "",
        daily_rate: data.w.daily_rate?.toString() ?? "",
        years_experience: data.w.years_experience ?? 0,
        languages: (data.w.languages ?? ["en"]).join(","),
        provider_type: data.w.provider_type ?? "",
        company_name: data.w.company_name ?? "",
      });
      setWa({ number: data.contact?.whatsapp_number ?? "", isPublic: !!data.w.whatsapp_public });
    }
    if (data.p) setProfileForm({ full_name: data.p.full_name ?? "", phone: data.p.phone ?? "" });
    setSelectedCats(new Set(data.wcats.map((c) => c.category_id)));
  }, [data]);

  const tree = useMemo(() => {
    const cats = data?.cats ?? [];
    const parents = cats.filter((c) => !c.parent_category_id);
    const needle = catFilter.trim().toLowerCase();
    return parents
      .map((p) => ({
        parent: p,
        children: cats.filter((c) => c.parent_category_id === p.id && (!needle || c.name.toLowerCase().includes(needle))),
      }))
      .filter((g) => g.children.length > 0 || (!needle && false) || (!needle ? true : g.parent.name.toLowerCase().includes(needle)));
  }, [data, catFilter]);

  const toggleCat = (id: string) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const existing = new Set((data?.wcats ?? []).map((c) => c.category_id));
    const toAdd = [...selectedCats].filter((id) => !existing.has(id));
    const toRemove = [...existing].filter((id) => !selectedCats.has(id));

    const results = await Promise.all([
      supabase.from("workers").update({
        bio: form.bio,
        hourly_rate: form.hourly_rate ? Number(form.hourly_rate) : null,
        daily_rate: form.daily_rate ? Number(form.daily_rate) : null,
        years_experience: Number(form.years_experience),
        languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
        whatsapp_public: wa.isPublic && !!wa.number.trim(),
        provider_type: isProviderType(form.provider_type) ? form.provider_type : null,
        company_name: form.provider_type === "company" && form.company_name.trim() ? form.company_name.trim().slice(0, 120) : null,
      }).eq("user_id", user.id),
      supabase.from("profiles").update({ full_name: profileForm.full_name, phone: profileForm.phone }).eq("id", user.id),
      wa.number.trim()
        ? supabase.from("worker_contacts").upsert({ worker_id: user.id, whatsapp_number: wa.number.trim() }, { onConflict: "worker_id" })
        : supabase.from("worker_contacts").delete().eq("worker_id", user.id),
      toAdd.length
        ? supabase.from("worker_categories").insert(toAdd.map((category_id) => ({ worker_id: user.id, category_id })))
        : Promise.resolve({ error: null }),
      toRemove.length
        ? supabase.from("worker_categories").delete().eq("worker_id", user.id).in("category_id", toRemove)
        : Promise.resolve({ error: null }),
    ]);
    setSaving(false);
    const err = results.find((r) => r && "error" in r && r.error)?.error;
    if (err) toast.error(err.message);
    else { toast.success("Profile saved"); qc.invalidateQueries(); }
  };

  const addSkill = async () => {
    const name = newSkill.trim();
    if (!name || !user) return;
    const { error } = await supabase.from("worker_custom_skills").insert({ worker_id: user.id, name });
    if (error) toast.error(error.message);
    else { setNewSkill(""); qc.invalidateQueries({ queryKey: ["worker-me"] }); }
  };

  const removeSkill = async (id: string) => {
    const { error } = await supabase.from("worker_custom_skills").delete().eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["worker-me"] });
  };

  const useMyLocation = async () => {
    try {
      const p = await detectLocation();
      setArea((a) => ({ ...a, lat: p.lat.toFixed(6), lng: p.lng.toFixed(6) }));
      toast.success("Location filled in");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const addArea = async () => {
    if (!user) return;
    if (!area.name.trim() || !area.lat || !area.lng) { toast.error("Add an area name and coordinates"); return; }
    const { error } = await supabase.from("service_areas").insert({
      worker_id: user.id,
      name: area.name.trim(),
      lat: Number(area.lat),
      lng: Number(area.lng),
      radius_km: Number(area.radius_km || 10),
      is_home_base: false,
    });
    if (error) toast.error(error.message);
    else { setArea({ name: "", lat: "", lng: "", radius_km: "10" }); qc.invalidateQueries({ queryKey: ["worker-me"] }); }
  };

  const removeArea = async (id: string) => {
    const { error } = await supabase.from("service_areas").delete().eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["worker-me"] });
  };

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><User className="size-5" /></span>Profile</h1>

      <Card className="shadow-soft" data-tour="pf-personal">
        <CardHeader><CardTitle>Personal</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div><Label>Full name</Label><Input value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company or independent?</CardTitle>
          <CardDescription>Shown as a badge on your profile. Clients can filter by it, so businesses and households find the right fit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Provider type">
            {PROVIDER_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={form.provider_type === t.value}
                onClick={() => {
                  // Company status needs a confirmed business email first.
                  if (t.value === "company" && !data?.w?.business_email_verified_at) { setConfirmingCompany(true); return; }
                  setConfirmingCompany(false);
                  setForm({ ...form, provider_type: t.value });
                }}
                className={"rounded-xl border p-4 text-left transition-colors " + (form.provider_type === t.value ? "border-primary bg-primary-soft" : "hover:border-foreground/30")}
              >
                <div className="text-sm font-semibold">{t.label}</div>
                <div className="mt-1 text-xs text-muted-foreground">{t.hint}</div>
              </button>
            ))}
          </div>
          {confirmingCompany && (
            <CompanyEmailVerify
              defaultCompanyName={form.company_name}
              onCancel={() => setConfirmingCompany(false)}
              onVerified={() => { setConfirmingCompany(false); void qc.invalidateQueries({ queryKey: ["worker-me", user?.id] }); }}
            />
          )}
          {data?.w?.business_email_verified_at && form.provider_type === "company" && (
            <p className="text-sm text-muted-foreground">Business email confirmed.</p>
          )}
          {form.provider_type === "company" && (
            <div><Label htmlFor="company-name">Company name</Label><Input id="company-name" value={form.company_name} maxLength={120} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="As clients should see it" /></div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Service provider details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div data-tour="pf-bio"><Label>Bio</Label><Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div data-tour="pf-rates" className="grid gap-4 sm:grid-cols-2">
            <div><Label>Hourly rate (AED)</Label><Input type="number" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} /></div>
            <div><Label>Daily rate (AED)</Label><Input type="number" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} /></div>
            <div><Label>Years experience</Label><Input type="number" value={form.years_experience} onChange={(e) => setForm({ ...form, years_experience: Number(e.target.value) })} /></div>
            <div><Label>Languages (comma-separated)</Label><Input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Services you offer</CardTitle>
          <CardDescription>Pick every task you can take on — customers filter by these. {selectedCats.size} selected.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input placeholder="Filter services…" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} />
          <div data-tour="pf-services" className="max-h-96 space-y-4 overflow-y-auto rounded-xl border p-4">
            {tree.map(({ parent, children }) => (
              <div key={parent.id}>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{parent.name}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[parent, ...children].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCat(c.id)}
                      className={
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " +
                        (selectedCats.has(c.id) ? "border-primary bg-primary-soft text-primary" : "text-muted-foreground hover:bg-muted")
                      }
                    >
                      {c.id === parent.id ? `All ${parent.name}` : c.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div data-tour="pf-custom">
            <Label>Custom skills</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {(data?.custom ?? []).map((s) => (
                <Badge key={s.id} variant="outline" className="gap-1">
                  {s.name}
                  <button type="button" aria-label={`Remove ${s.name}`} onClick={() => removeSkill(s.id)}><X className="size-3" /></button>
                </Badge>
              ))}
              {(data?.custom ?? []).length === 0 && <span className="text-sm text-muted-foreground">None yet.</span>}
            </div>
            <div className="mt-3 flex gap-2">
              <Input placeholder="e.g. Arabic tutoring" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} />
              <Button type="button" variant="outline" onClick={addSkill}><Plus className="size-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-soft" data-tour="pf-whatsapp">
        <CardHeader>
          <CardTitle>WhatsApp contact</CardTitle>
          <CardDescription>Your number stays private unless you turn this on.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div><Label>WhatsApp number</Label><Input placeholder="+971 50 123 4567" value={wa.number} onChange={(e) => setWa({ ...wa, number: e.target.value })} /></div>
          <div className="flex items-center justify-between rounded-xl border p-4">
            <div>
              <div className="text-sm font-medium">Show my WhatsApp on my profile</div>
              <p className="text-xs text-muted-foreground">Customers can start a prefilled chat with you.</p>
            </div>
            <Switch checked={wa.isPublic} onCheckedChange={(v) => setWa({ ...wa, isPublic: v })} />
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Service areas</CardTitle>
          <CardDescription>Only the area name and radius are public — never your exact address.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {(data?.areas ?? []).map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" />{a.name}</span>
                <span className="flex items-center gap-3 text-xs text-muted-foreground">
                  {Number(a.radius_km)} km
                  <button type="button" aria-label={`Remove ${a.name}`} onClick={() => removeArea(a.id)}><Trash2 className="size-4" /></button>
                </span>
              </div>
            ))}
            {(data?.areas ?? []).length === 0 && <p className="text-sm text-muted-foreground">No service areas yet — add one so nearby customers can find you.</p>}
          </div>
          <div data-tour="pf-areas" className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label>Area name</Label><Input placeholder="Downtown Dubai" value={area.name} onChange={(e) => setArea({ ...area, name: e.target.value })} /></div>
            <div><Label>Latitude</Label><Input value={area.lat} onChange={(e) => setArea({ ...area, lat: e.target.value })} /></div>
            <div><Label>Longitude</Label><Input value={area.lng} onChange={(e) => setArea({ ...area, lng: e.target.value })} /></div>
            <div><Label>Radius (km)</Label><Input type="number" value={area.radius_km} onChange={(e) => setArea({ ...area, radius_km: e.target.value })} /></div>
            <div className="flex items-end gap-2">
              <Button type="button" variant="outline" onClick={useMyLocation}><Crosshair className="me-2 size-4" /> Use my location</Button>
              <Button type="button" onClick={addArea}><Plus className="me-2 size-4" /> Add area</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-20 md:bottom-4" data-tour="pf-save">
        <Button size="lg" onClick={save} disabled={saving} className="w-full shadow-lifted">
          {saving && <Loader2 className="me-2 size-4 animate-spin" />}Save profile
        </Button>
      </div>
    </div>
  );
}
