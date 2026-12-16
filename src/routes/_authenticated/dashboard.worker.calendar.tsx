import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Loader2, Plus, Ban, Trash2, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { computeSlots, toIntervals, fmtTime, type Interval } from "@/lib/availability";

export const Route = createFileRoute("/_authenticated/dashboard/worker/calendar")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Calendar \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider calendar." }, { property: "og:title", content: "Service provider Calendar \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider calendar." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: WorkerCalendar,
});

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfWeek(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - x.getDay());
  return x;
}
function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function WorkerCalendar() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const weekEnd = addDays(weekStart, 7);

  const { data, isLoading } = useQuery({
    queryKey: ["worker-calendar", user?.id, weekStart.toISOString()],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: entries }, { data: rules }, { data: exceptions }, { data: requests }] = await Promise.all([
        supabase.from("calendar_entries").select("*").eq("worker_id", user!.id)
          .gte("starts_at", weekStart.toISOString()).lt("starts_at", weekEnd.toISOString()).order("starts_at"),
        supabase.from("availability_rules").select("day_of_week, start_time, end_time").eq("worker_id", user!.id),
        supabase.from("availability_exceptions").select("date, is_blocked").eq("worker_id", user!.id),
        supabase.from("booking_requests").select("id, starts_at, ends_at, service_label").eq("worker_id", user!.id).eq("status", "pending")
          .gte("starts_at", weekStart.toISOString()).lt("starts_at", weekEnd.toISOString()),
      ]);
      return { entries: entries ?? [], rules: rules ?? [], exceptions: exceptions ?? [], requests: requests ?? [] };
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("worker-calendar-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "calendar_entries", filter: `worker_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ["worker-calendar"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "booking_requests", filter: `worker_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ["worker-calendar"] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, qc]);

  const freeSlots = useMemo<Interval[]>(() => {
    if (!data) return [];
    return computeSlots({
      rules: data.rules,
      exceptions: data.exceptions,
      busy: [...toIntervals(data.entries), ...toIntervals(data.requests)],
      days: 7,
      from: weekStart > new Date() ? weekStart : new Date(),
    }).filter((s) => s.start < weekEnd);
  }, [data, weekStart, weekEnd]);

  const removeEntry = async (id: string) => {
    const { error } = await supabase.from("calendar_entries").delete().eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["worker-calendar"] });
  };

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><CalendarDays className="size-5" /></span>Calendar</h1>
          <p className="text-sm text-muted-foreground">Green is bookable, red is booked, grey is blocked, amber is a pending request.</p>
        </div>
        <div data-tour="cal-actions" className="flex items-center gap-2">
          <ExternalJobDialog workerId={user?.id} onDone={() => qc.invalidateQueries({ queryKey: ["worker-calendar"] })} />
          <BlockTimeDialog workerId={user?.id} onDone={() => qc.invalidateQueries({ queryKey: ["worker-calendar"] })} />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setWeekStart((w) => addDays(w, -7))}><ChevronLeft className="size-4" /></Button>
          <div className="min-w-52 text-center font-display font-semibold">
            {weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {addDays(weekStart, 6).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </div>
          <Button variant="outline" size="icon" onClick={() => setWeekStart((w) => addDays(w, 7))}><ChevronRight className="size-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setWeekStart(startOfWeek(new Date()))}>This week</Button>
        </div>
        <Legend />
      </div>

      {isLoading || !data ? (
        <Loader2 className="mx-auto size-5 animate-spin" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {days.map((day) => {
            const key = day.toDateString();
            const entries = data.entries.filter((e) => new Date(e.starts_at).toDateString() === key);
            const requests = data.requests.filter((r) => new Date(r.starts_at).toDateString() === key);
            const free = freeSlots.filter((s) => s.start.toDateString() === key);
            const blockedDay = data.exceptions.some((e) => e.is_blocked && e.date === isoDate(day));
            const isToday = key === new Date().toDateString();
            return (
              <Card key={key} className={"shadow-soft " + (isToday ? "border-primary" : "")}>
                <CardContent className="space-y-2 p-3">
                  <div className={"text-sm font-semibold " + (isToday ? "text-primary" : "")}>
                    {WEEKDAYS[day.getDay()]} {day.getDate()}
                  </div>
                  {blockedDay && <div className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">Day off</div>}

                  {requests.map((r) => (
                    <div key={r.id} className="rounded-md border border-warning/40 bg-warning/10 px-2 py-1 text-xs">
                      <div className="font-medium">{fmtTime(new Date(r.starts_at))} – {fmtTime(new Date(r.ends_at))}</div>
                      <div className="text-muted-foreground">Pending · {r.service_label ?? "Request"}</div>
                    </div>
                  ))}

                  {entries.map((e) => (
                    <div
                      key={e.id}
                      className={
                        "group rounded-md border px-2 py-1 text-xs " +
                        (e.kind === "block" ? "border-border bg-muted" : "border-destructive/40 bg-destructive/10")
                      }
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <div className="font-medium">{fmtTime(new Date(e.starts_at))} – {fmtTime(new Date(e.ends_at))}</div>
                          <div className="truncate text-muted-foreground">{e.title}</div>
                          {e.source !== "platform" && <div className="text-[10px] uppercase text-muted-foreground">{e.source}</div>}
                        </div>
                        {e.kind !== "booking" && (
                          <button aria-label="Remove" onClick={() => removeEntry(e.id)} className="opacity-0 transition-opacity group-hover:opacity-100">
                            <Trash2 className="size-3.5 text-muted-foreground" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {free.slice(0, 6).map((s) => (
                    <div key={s.start.toISOString()} className="rounded-md border border-success/40 bg-success/10 px-2 py-1 text-xs text-success-foreground">
                      {fmtTime(s.start)} – {fmtTime(s.end)}
                    </div>
                  ))}
                  {free.length > 6 && <div className="text-xs text-muted-foreground">+{free.length - 6} more free</div>}
                  {!blockedDay && entries.length === 0 && requests.length === 0 && free.length === 0 && (
                    <div className="text-xs text-muted-foreground">No hours set</div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Legend() {
  return (
    <div className="hidden items-center gap-3 text-xs text-muted-foreground md:flex">
      <span className="flex items-center gap-1"><i className="size-2.5 rounded-full bg-success" />Available</span>
      <span className="flex items-center gap-1"><i className="size-2.5 rounded-full bg-destructive" />Booked</span>
      <span className="flex items-center gap-1"><i className="size-2.5 rounded-full bg-muted-foreground/40" />Unavailable</span>
      <span className="flex items-center gap-1"><i className="size-2.5 rounded-full bg-warning" />Pending</span>
    </div>
  );
}

function combine(date: string, time: string) {
  return new Date(`${date}T${time}:00`);
}

function ExternalJobDialog({ workerId, onDone }: { workerId?: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", customer: "", service: "", date: "", start: "09:00", end: "10:00", location: "", notes: "", source: "whatsapp" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!workerId || !f.title || !f.date) { toast.error("Title and date are required"); return; }
    const starts = combine(f.date, f.start);
    const ends = combine(f.date, f.end);
    if (ends <= starts) { toast.error("End must be after start"); return; }
    setSaving(true);
    const { error } = await supabase.from("calendar_entries").insert({
      worker_id: workerId, kind: "external", title: f.title, customer_name: f.customer || null,
      service_label: f.service || null, location_text: f.location || null, notes: f.notes || null,
      source: f.source, starts_at: starts.toISOString(), ends_at: ends.toISOString(),
    });
    setSaving(false);
    if (error) { toast.error(error.message.includes("overlap") || error.message.includes("exclusion") ? "That time clashes with another entry" : error.message); return; }
    toast.success("Added to your calendar");
    setOpen(false);
    setF({ ...f, title: "", customer: "", service: "", notes: "" });
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="me-2 size-4" />Add external job</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add an external job</DialogTitle>
          <DialogDescription>Jobs agreed over WhatsApp or elsewhere. The time is blocked for platform bookings.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div><Label>Job title</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Mathematics tutoring" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Customer (optional)</Label><Input value={f.customer} onChange={(e) => setF({ ...f, customer: e.target.value })} /></div>
            <div><Label>Service</Label><Input value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>Date</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
            <div><Label>Start</Label><Input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></div>
            <div><Label>End</Label><Input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></div>
          </div>
          <div><Label>Location</Label><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></div>
          <div><Label>Notes</Label><Textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
          <div>
            <Label>Source</Label>
            <select className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
              <option value="whatsapp">WhatsApp</option>
              <option value="external">External / other</option>
            </select>
          </div>
          <Button className="w-full" onClick={save} disabled={saving}>{saving && <Loader2 className="me-2 size-4 animate-spin" />}Add to calendar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BlockTimeDialog({ workerId, onDone }: { workerId?: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ date: "", start: "09:00", end: "17:00", reason: "Time off", allDay: true });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!workerId || !f.date) { toast.error("Pick a date"); return; }
    setSaving(true);
    if (f.allDay) {
      const { error } = await supabase.from("availability_exceptions").insert({ worker_id: workerId, date: f.date, is_blocked: true, reason: f.reason });
      setSaving(false);
      if (error) { toast.error(error.message); return; }
    } else {
      const starts = combine(f.date, f.start);
      const ends = combine(f.date, f.end);
      if (ends <= starts) { setSaving(false); toast.error("End must be after start"); return; }
      const { error } = await supabase.from("calendar_entries").insert({
        worker_id: workerId, kind: "block", title: f.reason || "Unavailable", source: "manual",
        starts_at: starts.toISOString(), ends_at: ends.toISOString(),
      });
      setSaving(false);
      if (error) { toast.error("That time clashes with another entry"); return; }
    }
    toast.success("Time blocked");
    setOpen(false);
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><Ban className="me-2 size-4" />Block time</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Block time off</DialogTitle>
          <DialogDescription>Blocked time never appears as bookable to customers.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div><Label>Date</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.allDay} onChange={(e) => setF({ ...f, allDay: e.target.checked })} />
            Block the whole day
          </label>
          {!f.allDay && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label>Start</Label><Input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></div>
              <div><Label>End</Label><Input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></div>
            </div>
          )}
          <div><Label>Reason</Label><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
          <Button className="w-full" onClick={save} disabled={saving}>{saving && <Loader2 className="me-2 size-4 animate-spin" />}Block</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
