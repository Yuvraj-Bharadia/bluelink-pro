import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Trash2, Plus, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/worker/availability")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Availability \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider availability." }, { property: "og:title", content: "Service provider Availability \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider availability." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Availability,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function Availability() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [newDay, setNewDay] = useState(1);
  const [newStart, setNewStart] = useState("09:00");
  const [newEnd, setNewEnd] = useState("17:00");
  const [exDate, setExDate] = useState("");

  const { data: rules, isLoading } = useQuery({
    queryKey: ["availability-rules", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (await supabase.from("availability_rules").select("*").eq("worker_id", user!.id).order("day_of_week")).data ?? [],
  });

  const { data: exceptions } = useQuery({
    queryKey: ["availability-exceptions", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (await supabase.from("availability_exceptions").select("*").eq("worker_id", user!.id).order("date")).data ?? [],
  });

  const addRule = async () => {
    if (newEnd <= newStart) { toast.error("End must be after start"); return; }
    const { error } = await supabase.from("availability_rules").insert({
      worker_id: user!.id, day_of_week: newDay, start_time: newStart, end_time: newEnd, is_recurring: true,
    });
    if (error) toast.error(error.message);
    else { toast.success("Added"); qc.invalidateQueries({ queryKey: ["availability-rules"] }); }
  };

  const removeRule = async (id: string) => {
    await supabase.from("availability_rules").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["availability-rules"] });
  };

  const addException = async () => {
    if (!exDate) return;
    const { error } = await supabase.from("availability_exceptions").insert({
      worker_id: user!.id, date: exDate, is_blocked: true, reason: "Day off",
    });
    if (error) toast.error(error.message);
    else { setExDate(""); qc.invalidateQueries({ queryKey: ["availability-exceptions"] }); }
  };

  const removeException = async (id: string) => {
    await supabase.from("availability_exceptions").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["availability-exceptions"] });
  };

  const { data: approval } = useQuery({
    queryKey: ["worker-approval", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("workers").select("requires_approval").eq("user_id", user!.id).maybeSingle()).data?.requires_approval ?? false,
  });
  const setApproval = async (value: boolean) => {
    const { error } = await supabase.from("workers").update({ requires_approval: value }).eq("user_id", user!.id);
    if (error) { toast.error("That setting couldn't be saved. Please try again."); return; }
    toast.success(value ? "You'll approve each request before it's confirmed." : "Open times are now confirmed instantly.");
    qc.invalidateQueries({ queryKey: ["worker-approval"] });
  };

  if (isLoading) return <Loader2 className="mx-auto size-5 animate-spin" />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Clock className="size-5" /></span>Availability</h1>
        <p className="text-muted-foreground">Set your recurring hours and block off specific dates.</p>
      </div>

      <div className="flex items-start justify-between gap-4 rounded-xl border bg-card p-5">
        <div>
          <label htmlFor="approve-first" className="font-medium">Approve each request first</label>
          <p className="mt-1 text-sm text-muted-foreground">
            {approval
              ? "On: nothing is confirmed until you accept it. Clients see this before they book."
              : "Off: when a client picks one of your open times below, it is confirmed instantly and added to your jobs. Times they suggest outside your hours still wait for you."}
          </p>
        </div>
        <Switch id="approve-first" checked={!!approval} onCheckedChange={setApproval} />
      </div>

      <Card data-tour="av-weekly">
        <CardHeader><CardTitle>Weekly hours</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {!rules || rules.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add your first working hours below and clients can start booking those times.</p>
          ) : (
            <ul className="divide-y">
              {rules.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium">{DAYS[r.day_of_week]}</div>
                    <div className="text-sm text-muted-foreground">{r.start_time.slice(0, 5)} – {r.end_time.slice(0, 5)}</div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeRule(r.id)}><Trash2 className="size-4" /></Button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <div>
              <Label>Day</Label>
              <select className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" value={newDay} onChange={(e) => setNewDay(Number(e.target.value))}>
                {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div><Label>Start</Label><Input type="time" value={newStart} onChange={(e) => setNewStart(e.target.value)} /></div>
            <div><Label>End</Label><Input type="time" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} /></div>
            <div className="flex items-end"><Button onClick={addRule}><Plus className="me-2 size-4" />Add</Button></div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-soft" data-tour="av-blocked">
        <CardHeader><CardTitle>Blocked dates</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {!exceptions || exceptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No blocked dates.</p>
          ) : (
            <ul className="divide-y">
              {exceptions.map((e) => (
                <li key={e.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium">{new Date(e.date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div>
                    {e.reason && <div className="text-sm text-muted-foreground">{e.reason}</div>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeException(e.id)}><Trash2 className="size-4" /></Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-end gap-3 rounded-lg border p-4">
            <div className="flex-1"><Label>Block a date</Label><Input type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} /></div>
            <Button onClick={addException}><Plus className="me-2 size-4" />Block</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
