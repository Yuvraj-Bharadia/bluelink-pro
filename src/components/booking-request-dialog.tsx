import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, fetchUserRole } from "@/lib/auth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { computeSlots, groupByDay, toIntervals, fmtTime, fmtDay, type Interval } from "@/lib/availability";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp-contact";

export function BookingRequestDialog({
  workerId,
  workerName,
  services,
  trigger,
}: {
  workerId: string;
  workerName: string;
  services: { id: string; name: string }[];
  trigger?: React.ReactNode;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<Interval | null>(null);
  const [categoryId, setCategoryId] = useState<string>(services[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [location, setLocation] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [customTime, setCustomTime] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [customStart, setCustomStart] = useState("10:00");
  const [customHours, setCustomHours] = useState("2");
  const { data: accountRole } = useQuery({ queryKey: ['user-role', user?.id], enabled: !!user, queryFn: () => user ? fetchUserRole(user.id) : null });

  const { data: slots, isLoading } = useQuery({
    queryKey: ["worker-slots", workerId, open],
    enabled: open,
    queryFn: async () => {
      const horizon = new Date(Date.now() + 21 * 86400000).toISOString();
      const [{ data: rules }, { data: exceptions }, { data: busy }, { data: pending }] = await Promise.all([
        supabase.from("availability_rules").select("day_of_week, start_time, end_time").eq("worker_id", workerId),
        supabase.from("availability_exceptions").select("date, is_blocked").eq("worker_id", workerId),
        supabase.from("provider_busy_times").select("starts_at, ends_at").eq("worker_id", workerId).lt("starts_at", horizon),
        supabase.from("booking_requests").select("starts_at, ends_at").eq("worker_id", workerId).eq("status", "pending"),
      ]);
      return computeSlots({
        rules: rules ?? [],
        exceptions: exceptions ?? [],
        busy: [...toIntervals((busy ?? []).filter((b): b is { starts_at: string; ends_at: string } => !!b.starts_at && !!b.ends_at)), ...toIntervals(pending ?? [])],
        days: 21,
      });
    },
  });

  // Reuse the number from the client's last request so repeat bookings are one tap.
  const { data: lastNumber } = useQuery({
    queryKey: ['client-last-whatsapp', user?.id],
    enabled: open && !!user,
    queryFn: async () => {
      const { data } = await supabase.from('booking_requests').select('client_whatsapp_number')
        .eq('client_id', user!.id).not('client_whatsapp_number', 'is', null)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      return data?.client_whatsapp_number ?? null;
    },
  });
  useEffect(() => { if (lastNumber && !whatsappNumber) setWhatsappNumber(lastNumber); }, [lastNumber, whatsappNumber]);

  const grouped = groupByDay(slots ?? []).slice(0, 10);
  const noSlots = !isLoading && grouped.length === 0;
  const useCustom = customTime || noSlots;

  const chosenInterval = (): Interval | null => {
    if (!useCustom) return slot;
    if (!customDate || !customStart) return null;
    const start = new Date(`${customDate}T${customStart}`);
    if (Number.isNaN(start.getTime())) return null;
    return { start, end: new Date(start.getTime() + Number(customHours) * 3600000) };
  };

  const submit = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (accountRole !== 'client') { toast.error('Switch to your client account to book a service.'); return; }
    if (user.id === workerId) { toast.error('You cannot book your own service.'); return; }
    const interval = chosenInterval();
    if (!interval) { toast.error(useCustom ? "Choose a date and start time" : "Pick a time slot"); return; }
    if (interval.start.getTime() <= Date.now() + 30 * 60000) { toast.error("Choose a time at least 30 minutes from now"); return; }
    const clientWhatsappNumber = normalizeWhatsAppNumber(whatsappNumber);
    if (!clientWhatsappNumber) { toast.error("Enter your WhatsApp number with country code, for example +971 50 123 4567"); return; }
    setSubmitting(true);
    const serviceLabel = services.find((s) => s.id === categoryId)?.name ?? null;
    const { data: created, error } = await supabase.from("booking_requests").insert({
      worker_id: workerId,
      client_id: user.id,
      category_id: categoryId || null,
      service_label: serviceLabel,
      starts_at: interval.start.toISOString(),
      ends_at: interval.end.toISOString(),
      message: message.trim().slice(0, 1000) || null,
      location_text: location.trim().slice(0, 200) || null,
      client_whatsapp_number: clientWhatsappNumber,
    }).select("id").single();
    if (error) { setSubmitting(false); toast.error(error.message.includes('no longer available') ? 'That time was just taken — please pick another.' : error.message); return; }

    setSubmitting(false);
    setOpen(false);
    setSlot(null);
    setMessage("");
    setCustomTime(false);
    toast.success("Request sent — the provider will accept it and message you on WhatsApp");
    qc.invalidateQueries();
    navigate({ to: '/dashboard/client/bookings' });
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? <Button className="w-full" size="lg"><CalendarClock className="me-2 size-4" />Contact provider</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request a time with {workerName}</DialogTitle>
          <DialogDescription>Choose a time and add your WhatsApp number. Once they accept, they can message you directly.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!user && <Button asChild variant="outline"><Link to="/auth" search={{ mode: 'signup', role: 'client' }}>Sign in or create a client account</Link></Button>}
          {user && accountRole !== 'client' && <Button asChild variant="outline"><Link to="/dashboard">Open dashboard to book as a client</Link></Button>}
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label>{useCustom ? "When do you need it?" : "Available times"}</Label>
              {!noSlots && (
                <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => { setCustomTime(!customTime); setSlot(null); }}>
                  {customTime ? "Show available times" : "Need a different time?"}
                </button>
              )}
            </div>
            {isLoading ? (
              <div className="py-6 text-center"><Loader2 className="mx-auto size-4 animate-spin" /></div>
            ) : useCustom ? (
              <div className="mt-2 space-y-2">
                {noSlots && <p className="text-xs text-muted-foreground">No open times are published yet — suggest a time and the provider will confirm.</p>}
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-3 sm:col-span-1">
                    <Label htmlFor="req-date" className="text-xs text-muted-foreground">Date</Label>
                    <Input id="req-date" type="date" min={today} value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
                  </div>
                  <div className="col-span-3 sm:col-span-1">
                    <Label htmlFor="req-time" className="text-xs text-muted-foreground">Start time</Label>
                    <Input id="req-time" type="time" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
                  </div>
                  <div className="col-span-3 sm:col-span-1">
                    <Label htmlFor="req-hours" className="text-xs text-muted-foreground">How long</Label>
                    <select id="req-hours" className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={customHours} onChange={(e) => setCustomHours(e.target.value)}>
                      {["1", "2", "3", "4", "6", "8"].map((h) => <option key={h} value={h}>{h} hour{h === "1" ? "" : "s"}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-2 max-h-56 space-y-3 overflow-y-auto rounded-lg border p-3">
                {grouped.map(([day, items]) => (
                  <div key={day}>
                    <div className="text-xs font-medium text-muted-foreground">{fmtDay(items[0].start)}</div>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {items.map((s) => {
                        const active = slot?.start.getTime() === s.start.getTime();
                        return (
                          <button
                            key={s.start.toISOString()}
                            type="button"
                            onClick={() => setSlot(s)}
                            className={
                              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " +
                              (active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")
                            }
                          >
                            {fmtTime(s.start)} – {fmtTime(s.end)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {services.length > 0 && (
            <div>
              <Label>Service</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}

          <div>
            <Label>Where</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Area or address" />
          </div>

          <div>
            <Label htmlFor="client-whatsapp">Your WhatsApp number <span className="text-muted-foreground">(required)</span></Label>
            <Input id="client-whatsapp" type="tel" autoComplete="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="+971 50 123 4567" maxLength={30} required aria-describedby="client-whatsapp-privacy" />
            <p id="client-whatsapp-privacy" className="mt-1 text-xs text-muted-foreground">Shared with this service provider so they can contact you about your request.</p>
          </div>

          <div>
            <Label>What do you need? <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell them what you need…" maxLength={1000} />
          </div>

          <Button className="w-full" onClick={submit} disabled={submitting || (!useCustom && !slot)}>
            {submitting && <Loader2 className="me-2 size-4 animate-spin" />}Send request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
