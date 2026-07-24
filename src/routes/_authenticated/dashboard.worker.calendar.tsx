import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/worker/calendar")({
  component: WorkerCalendar,
});

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
function addMonths(d: Date, n: number) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function WorkerCalendar() {
  const { user } = useAuth();
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));

  const rangeStart = startOfMonth(cursor).toISOString();
  const rangeEnd = new Date(endOfMonth(cursor).getTime() + 24 * 3600 * 1000).toISOString();

  const { data: bookings, isLoading } = useQuery({
    queryKey: ["worker-cal", user?.id, cursor.toISOString()],
    enabled: !!user,
    queryFn: async () =>
      (await supabase.from("bookings").select("id, scheduled_start, status, client_id, notes")
        .eq("worker_id", user!.id)
        .gte("scheduled_start", rangeStart).lt("scheduled_start", rangeEnd)
        .order("scheduled_start")).data ?? [],
  });

  const cells = useMemo(() => {
    const first = startOfMonth(cursor);
    const last = endOfMonth(cursor);
    const startPad = first.getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startPad; i++) days.push(null);
    for (let d = 1; d <= last.getDate(); d++) days.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (days.length % 7 !== 0) days.push(null);
    return days;
  }, [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, typeof bookings>();
    (bookings ?? []).forEach((b) => {
      const key = new Date(b.scheduled_start).toDateString();
      const arr = map.get(key) ?? [];
      arr.push(b);
      map.set(key, arr);
    });
    return map;
  }, [bookings]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">Calendar</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCursor((c) => addMonths(c, -1))}><ChevronLeft className="size-4" /></Button>
          <div className="w-40 text-center font-display font-semibold">
            {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </div>
          <Button variant="outline" size="icon" onClick={() => setCursor((c) => addMonths(c, 1))}><ChevronRight className="size-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setCursor(startOfMonth(new Date()))}>Today</Button>
        </div>
      </div>

      {isLoading ? <Loader2 className="mx-auto size-5 animate-spin" /> : (
        <Card className="shadow-soft">
          <CardContent className="p-3">
            <div className="grid grid-cols-7 gap-1 border-b pb-2 text-center text-xs font-medium text-muted-foreground">
              {WEEKDAYS.map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1 pt-2">
              {cells.map((d, i) => {
                if (!d) return <div key={i} className="min-h-24" />;
                const items = byDay.get(d.toDateString()) ?? [];
                const isToday = d.toDateString() === new Date().toDateString();
                return (
                  <div key={i} className={"min-h-24 rounded-md border p-1.5 text-xs " + (isToday ? "border-primary bg-primary/5" : "")}>
                    <div className={"mb-1 font-semibold " + (isToday ? "text-primary" : "")}>{d.getDate()}</div>
                    <div className="space-y-1">
                      {items.slice(0, 3).map((b) => (
                        <div key={b.id} className="truncate rounded bg-secondary px-1.5 py-0.5">
                          {new Date(b.scheduled_start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                        </div>
                      ))}
                      {items.length > 3 && <div className="text-muted-foreground">+{items.length - 3} more</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-soft">
        <CardContent className="p-5">
          <h2 className="mb-3 font-display font-semibold">This month's jobs</h2>
          {!bookings || bookings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No jobs scheduled.</p>
          ) : (
            <ul className="divide-y">
              {bookings.map((b) => (
                <li key={b.id} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <div className="font-medium">{new Date(b.scheduled_start).toLocaleString()}</div>
                    <div className="text-muted-foreground">{b.notes?.slice(0, 60) ?? ""}</div>
                  </div>
                  <Badge variant="outline">{b.status.replaceAll("_", " ")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
