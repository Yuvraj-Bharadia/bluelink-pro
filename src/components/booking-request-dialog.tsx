import { useState } from "react";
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
  const { data: accountRole } = useQuery({ queryKey: ['user-role', user?.id], enabled: !!user, queryFn: () => user ? fetchUserRole(user.id) : null });

  const { data: slots, isLoading } = useQuery({
    queryKey: ["worker-slots", workerId, open],
    enabled: open,
    queryFn: async () => {
      const horizon = new Date(Date.now() + 21 * 86400000).toISOString();
      const [{ data: rules }, { data: exceptions }, { data: busy }, { data: pending }] = await Promise.all([
        supabase.from("availability_rules").select("day_of_week, start_time, end_time").eq("worker_id", workerId),
        supabase.from("availability_exceptions").select("date, is_blocked").eq("worker_id", workerId),
        supabase.from("calendar_entries").select("starts_at, ends_at").eq("worker_id", workerId).lt("starts_at", horizon),
        supabase.from("booking_requests").select("starts_at, ends_at").eq("worker_id", workerId).eq("status", "pending"),
      ]);
      return computeSlots({
        rules: rules ?? [],
        exceptions: exceptions ?? [],
        busy: [...toIntervals(busy ?? []), ...toIntervals(pending ?? [])],
        days: 21,
      });
    },
  });

  const submit = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (accountRole !== 'client') { toast.error('Switch to your client account to book a service.'); return; }
    if (user.id === workerId) { toast.error('You cannot book your own service.'); return; }
    if (!slot) { toast.error("Pick a time slot"); return; }
    if (message.trim().length < 5) { toast.error("Add a short message"); return; }
    const clientWhatsappNumber = normalizeWhatsAppNumber(whatsappNumber);
    if (!clientWhatsappNumber) { toast.error("Enter your WhatsApp number with country code, for example +971 50 123 4567"); return; }
    setSubmitting(true);
    const serviceLabel = services.find((s) => s.id === categoryId)?.name ?? null;
    const { data: created, error } = await supabase.from("booking_requests").insert({
      worker_id: workerId,
      client_id: user.id,
      category_id: categoryId || null,
      service_label: serviceLabel,
      starts_at: slot.start.toISOString(),
      ends_at: slot.end.toISOString(),
      message: message.trim().slice(0, 1000),
      location_text: location.trim().slice(0, 200) || null,
      client_whatsapp_number: clientWhatsappNumber,
    }).select("id").single();
    if (error) { setSubmitting(false); toast.error(error.message); return; }

    setSubmitting(false);
    setOpen(false);
    setSlot(null);
    setMessage("");
    setWhatsappNumber("");
    toast.success("Request sent — the service provider will confirm shortly");
    qc.invalidateQueries();
    navigate({ to: '/dashboard/client/bookings' });
  };

  const grouped = groupByDay(slots ?? []).slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? <Button className="w-full" size="lg"><CalendarClock className="me-2 size-4" />Contact provider</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request a time with {workerName}</DialogTitle>
          <DialogDescription>Pick one of their available slots and send your details. Their contact details stay private.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!user && <Button asChild variant="outline"><Link to="/auth" search={{ mode: 'signup', role: 'client' }}>Sign in or create a client account</Link></Button>}
          {user && accountRole !== 'client' && <Button asChild variant="outline"><Link to="/dashboard">Open dashboard to book as a client</Link></Button>}
          <div>
            <Label>Available times</Label>
            {isLoading ? (
              <div className="py-6 text-center"><Loader2 className="mx-auto size-4 animate-spin" /></div>
            ) : grouped.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">This service provider hasn't published availability yet. Try messaging them instead.</p>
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
            <Label>Message</Label>
            <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell them what you need…" maxLength={1000} />
          </div>

          <Button className="w-full" onClick={submit} disabled={submitting || !slot}>
            {submitting && <Loader2 className="me-2 size-4 animate-spin" />}Send request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
