import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, fetchUserRole } from "@/lib/auth";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CalendarClock, Check, ArrowLeft, ArrowRight, Zap, Hourglass } from "lucide-react";
import { toast } from "sonner";
import { computeSlots, groupByDay, toIntervals, fmtTime, fmtDay, type Interval } from "@/lib/availability";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp-contact";
import { UAE_AREAS, findArea } from "@/lib/uae-areas";
import { loadGuestContact, rememberGuestContact, rememberGuestToken, requestMessage, validateGuestContact } from "@/lib/guest-booking";

const STEPS = ["Service", "Date & time", "Your details"] as const;
const EMIRATES = Array.from(new Set(UAE_AREAS.map((a) => a.emirate)));

function friendlyError(message: string) {
  if (message.includes("no longer available")) return "That time was just taken. Please pick another.";
  if (/already have a request waiting/.test(message)) return "You already have a request waiting with this service provider.";
  if (/several requests waiting/.test(message)) return "You have several requests waiting for a reply. Please wait for an answer first.";
  if (/valid time/.test(message)) return "Please choose a time at least 30 minutes from now.";
  if (/WhatsApp number/.test(message)) return "Enter your WhatsApp number with country code, for example +971 50 123 4567.";
  return "Your request couldn't be sent. Please try again.";
}

/**
 * Three-step booking: service and extras, date and time, then contact details.
 * Signed-in clients send the request from their account; everyone else books as a guest.
 */
export function BookingRequestDialog({
  workerId,
  workerName,
  services,
  extras = [],
  trigger,
}: {
  workerId: string;
  workerName: string;
  services: { id: string; name: string }[];
  /** Skills the provider lists, offered as optional add-ons. */
  extras?: string[];
  trigger?: React.ReactNode;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [slot, setSlot] = useState<Interval | null>(null);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string>(services[0]?.id ?? "");
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [detail, setDetail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("+971 ");
  const [submitting, setSubmitting] = useState(false);
  const [customTime, setCustomTime] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [customStart, setCustomStart] = useState("10:00");
  const [customHours, setCustomHours] = useState("2");
  const { data: accountRole } = useQuery({ queryKey: ["user-role", user?.id], enabled: !!user, queryFn: () => (user ? fetchUserRole(user.id) : null) });
  const isGuest = !user;
  const blockedAsProvider = !!user && accountRole !== undefined && accountRole !== "client";

  useEffect(() => { if (!categoryId && services[0]) setCategoryId(services[0].id); }, [services, categoryId]);

  // Providers choose whether open times confirm at once or wait for their approval.
  const { data: needsApproval } = useQuery({
    queryKey: ["worker-approval", workerId],
    enabled: open,
    queryFn: async () => (await supabase.from("workers").select("requires_approval").eq("user_id", workerId).maybeSingle()).data?.requires_approval ?? true,
  });

  const { data: slots, isLoading } = useQuery({
    queryKey: ["worker-slots", workerId, open],
    enabled: open,
    queryFn: async () => {
      const horizon = new Date(Date.now() + 21 * 86400000).toISOString();
      const [{ data: rules }, { data: exceptions }, { data: busy }, { data: pending }] = await Promise.all([
        supabase.from("availability_rules").select("day_of_week, start_time, end_time").eq("worker_id", workerId),
        supabase.from("availability_exceptions").select("date, is_blocked").eq("worker_id", workerId),
        supabase.from("provider_busy_times").select("starts_at, ends_at").eq("worker_id", workerId).lt("starts_at", horizon),
        user
          ? supabase.from("booking_requests").select("starts_at, ends_at").eq("worker_id", workerId).eq("status", "pending")
          : Promise.resolve({ data: [] as { starts_at: string; ends_at: string }[] }),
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
    queryKey: ["client-last-whatsapp", user?.id],
    enabled: open && !!user,
    queryFn: async () => {
      const { data } = await supabase.from("booking_requests").select("client_whatsapp_number")
        .eq("client_id", user!.id).not("client_whatsapp_number", "is", null)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      return data?.client_whatsapp_number ?? null;
    },
  });
  useEffect(() => { if (lastNumber && whatsappNumber.trim() === "+971") setWhatsappNumber(lastNumber); }, [lastNumber, whatsappNumber]);

  // Guests who booked before on this device get their details filled in.
  useEffect(() => {
    if (!open || user) return;
    const saved = loadGuestContact();
    if (!saved) return;
    setName((v) => v || saved.name);
    setWhatsappNumber((v) => (v.trim() === "+971" ? saved.whatsapp : v));
  }, [open, user]);

  const grouped = useMemo(() => groupByDay(slots ?? []).slice(0, 14), [slots]);
  const noSlots = !isLoading && grouped.length === 0;
  const useCustom = customTime || noSlots;
  const activeDay = grouped.find(([key]) => key === dayKey) ?? grouped[0];

  const chosenInterval = (): Interval | null => {
    if (!useCustom) return slot;
    if (!customDate || !customStart) return null;
    const start = new Date(`${customDate}T${customStart}`);
    if (Number.isNaN(start.getTime())) return null;
    return { start, end: new Date(start.getTime() + Number(customHours) * 3600000) };
  };

  const reset = () => { setStep(0); setSlot(null); setMessage(""); setPicked([]); setCustomTime(false); };

  const next = () => {
    if (step === 1) {
      const interval = chosenInterval();
      if (!interval) { toast.error(useCustom ? "Choose a date and start time" : "Pick a time"); return; }
      if (interval.start.getTime() <= Date.now() + 30 * 60000) { toast.error("Choose a time at least 30 minutes from now"); return; }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = async () => {
    if (blockedAsProvider) { toast.error("Switch to your client account to book a service."); return; }
    if (user?.id === workerId) { toast.error("You cannot book your own service."); return; }
    const interval = chosenInterval();
    if (!interval) { setStep(1); return; }
    const note = requestMessage(message, picked);
    const serviceLabel = services.find((s) => s.id === categoryId)?.name ?? null;

    if (isGuest) {
      const contact = validateGuestContact({ name, whatsapp: whatsappNumber, area, detail });
      if (!contact.ok) { toast.error(contact.error); return; }
      setSubmitting(true);
      const { data: token, error } = await supabase.rpc("create_guest_request", {
        _worker: workerId,
        // The database accepts "no service chosen"; the generated type only lists the uuid form.
        _category: (categoryId || null) as unknown as string,
        _starts: interval.start.toISOString(),
        _ends: interval.end.toISOString(),
        _name: contact.value.name,
        _whatsapp: contact.value.whatsapp,
        _location: contact.value.location,
        ...(note ? { _message: note } : {}),
      });
      setSubmitting(false);
      if (error || !token) { toast.error(friendlyError(error?.message ?? "")); return; }
      rememberGuestToken(token);
      rememberGuestContact({ name: contact.value.name, whatsapp: contact.value.whatsapp });
      setOpen(false);
      reset();
      await navigate({ to: "/booking/$token", params: { token } });
      return;
    }

    const clientWhatsappNumber = normalizeWhatsAppNumber(whatsappNumber);
    if (!clientWhatsappNumber) { toast.error("Enter your WhatsApp number with country code, for example +971 50 123 4567"); return; }
    const areaName = findArea(area)?.name;
    if (!areaName) { toast.error("Please choose your area"); return; }
    setSubmitting(true);
    const { data: created, error } = await supabase.from("booking_requests").insert({
      worker_id: workerId,
      client_id: user.id,
      category_id: categoryId || null,
      service_label: serviceLabel,
      starts_at: interval.start.toISOString(),
      ends_at: interval.end.toISOString(),
      message: note,
      location_text: (detail.trim() ? `${areaName} · ${detail.trim()}` : areaName).slice(0, 200),
      client_whatsapp_number: clientWhatsappNumber,
    }).select("id").single();
    if (error) { setSubmitting(false); toast.error(friendlyError(error.message)); return; }
    // Open times can be confirmed at once; read back what happened.
    const { data: after } = await supabase.from("booking_requests").select("status").eq("id", created.id).maybeSingle();
    setSubmitting(false);
    setOpen(false);
    reset();
    toast.success(after?.status === "accepted"
      ? "Booking confirmed. Your service provider will message you on WhatsApp."
      : "Request sent. The service provider will confirm and message you on WhatsApp.");
    qc.invalidateQueries();
    navigate({ to: "/dashboard/client/bookings" });
  };

  const today = new Date().toISOString().slice(0, 10);
  const interval = chosenInterval();
  const serviceName = services.find((s) => s.id === categoryId)?.name;

  // Instant only for a published open time with a provider who hasn't asked to approve first.
  const instant = needsApproval === false && !useCustom;
  const confirmNote = needsApproval === undefined ? null
    : needsApproval ? `${workerName} approves each request before it's confirmed.`
    : useCustom ? `Suggested times need ${workerName}'s approval. Open times are confirmed instantly.`
    : "This time is confirmed instantly.";

  const footer = (
    <div className="flex items-center gap-2">
      {step > 0 && (
        <Button variant="outline" onClick={() => setStep(step - 1)} disabled={submitting}>
          <ArrowLeft className="size-4" /> Back
        </Button>
      )}
      {step < STEPS.length - 1 ? (
        <Button className="flex-1" onClick={next} disabled={step === 1 && !useCustom && !slot}>
          Continue <ArrowRight className="size-4" />
        </Button>
      ) : (
        <Button className="flex-1" onClick={submit} disabled={submitting || blockedAsProvider}>
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {instant ? "Confirm booking" : "Send request"}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {trigger ?? <Button className="w-full" size="lg"><CalendarClock className="size-4" />Book this service</Button>}
      </span>
      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title={`Book ${workerName}`}
        description={needsApproval ? "No account needed. This service provider approves each request." : "No account needed. Three short steps."}
        footer={footer}
      >
        <ol className="mb-5 grid grid-cols-3 gap-2" aria-label="Booking steps">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined}>
              <div className={"h-1 rounded-full " + (i <= step ? "bg-primary" : "bg-border")} />
              <div className={"mt-1.5 text-xs " + (i === step ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {i + 1}. {label}
              </div>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <div className="space-y-5">
            {services.length > 0 ? (
              <fieldset>
                <legend className="text-sm font-medium">Which service do you need?</legend>
                <div className="mt-2 grid gap-2">
                  {services.map((s) => {
                    const active = s.id === categoryId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setCategoryId(s.id)}
                        className={"flex min-h-12 items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-left text-sm font-medium transition-colors " + (active ? "border-primary bg-primary-soft" : "hover:border-foreground/30")}
                      >
                        {s.name}
                        <span className={"grid size-5 shrink-0 place-items-center rounded-full border " + (active ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                          {active && <Check className="size-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : (
              <p className="rounded-lg border bg-surface p-3 text-sm text-muted-foreground">Tell {workerName} what you need in the note below.</p>
            )}

            {extras.length > 0 && (
              <fieldset>
                <legend className="text-sm font-medium">Add-ons <span className="font-normal text-muted-foreground">(optional)</span></legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {extras.map((x) => {
                    const active = picked.includes(x);
                    return (
                      <button
                        key={x}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPicked(active ? picked.filter((p) => p !== x) : [...picked, x])}
                        className={"inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors sm:min-h-9 " + (active ? "border-primary bg-primary-soft font-medium text-primary" : "text-muted-foreground hover:border-foreground/30 hover:text-foreground")}
                      >
                        {active && <Check className="size-3.5" />} {x}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div>
              <Label htmlFor="req-note">Anything they should know? <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Textarea id="req-note" className="mt-1.5 text-base sm:text-sm" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="For example: 2-bedroom apartment, AC in the living room is leaking" maxLength={800} />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {confirmNote && <p className="flex items-center gap-1.5 rounded-lg border bg-surface px-3 py-2 text-xs text-muted-foreground">{instant ? <Zap className="size-3.5 shrink-0 text-primary" /> : <Hourglass className="size-3.5 shrink-0" />} {confirmNote}</p>}
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium">{useCustom ? "When do you need it?" : "Pick a day"}</div>
              {!noSlots && (
                <button type="button" className="min-h-11 text-sm font-medium text-primary hover:underline sm:min-h-0" onClick={() => { setCustomTime(!customTime); setSlot(null); }}>
                  {customTime ? "Show open times" : "Suggest another time"}
                </button>
              )}
            </div>
            {isLoading ? (
              <div className="py-8 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></div>
            ) : useCustom ? (
              <div className="space-y-3">
                {noSlots && <p className="rounded-lg border bg-surface p-3 text-sm text-muted-foreground">{workerName} hasn't published open times yet. Suggest a time and they'll confirm.</p>}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="req-date">Date</Label>
                    <Input id="req-date" className="mt-1.5" type="date" min={today} value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="req-time">Start time</Label>
                    <Input id="req-time" className="mt-1.5" type="time" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="req-hours">How long</Label>
                    <Select value={customHours} onValueChange={setCustomHours}>
                      <SelectTrigger id="req-hours" className="mt-1.5"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["1", "2", "3", "4", "6", "8"].map((h) => <SelectItem key={h} value={h}>{h} hour{h === "1" ? "" : "s"}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="scroll-row -mx-5 gap-2 px-5 sm:-mx-6 sm:px-6" role="tablist" aria-label="Available days">
                  {grouped.map(([key, items]) => {
                    const first = items[0]?.start;
                    if (!first) return null;
                    const active = key === activeDay?.[0];
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => { setDayKey(key); setSlot(null); }}
                        className={"flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-lg border px-3 transition-colors " + (active ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground/30")}
                      >
                        <span className="text-xs">{first.toLocaleDateString(undefined, { weekday: "short" })}</span>
                        <span className="text-lg font-semibold leading-tight">{first.getDate()}</span>
                        <span className="text-[11px] opacity-80">{first.toLocaleDateString(undefined, { month: "short" })}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(activeDay?.[1] ?? []).map((s) => {
                    const active = slot?.start.getTime() === s.start.getTime();
                    return (
                      <button
                        key={s.start.toISOString()}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSlot(s)}
                        className={"min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors " + (active ? "border-primary bg-primary-soft text-primary" : "hover:border-foreground/30")}
                      >
                        {fmtTime(s.start)}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg border bg-surface p-3 text-sm">
              <div className="font-medium">{serviceName ?? "Service request"}{picked.length > 0 && <span className="font-normal text-muted-foreground"> + {picked.length} add-on{picked.length === 1 ? "" : "s"}</span>}</div>
              {interval && <div className="mt-0.5 text-muted-foreground">{fmtDay(interval.start)} · {fmtTime(interval.start)} – {fmtTime(interval.end)}</div>}
              {confirmNote && <div className="mt-2 flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground">{instant ? <Zap className="size-3.5 text-primary" /> : <Hourglass className="size-3.5" />} {confirmNote}</div>}
            </div>

            {blockedAsProvider && (
              <div className="rounded-lg border p-3 text-sm">
                You're signed in as a service provider. Switch to your client side to book.
                <Button asChild variant="outline" size="sm" className="mt-2"><Link to="/dashboard">Open my dashboard</Link></Button>
              </div>
            )}

            {isGuest && (
              <div>
                <Label htmlFor="guest-name">Your name</Label>
                <Input id="guest-name" className="mt-1.5" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Full name" />
              </div>
            )}

            <div>
              <Label htmlFor="client-whatsapp">Mobile / WhatsApp number</Label>
              <Input id="client-whatsapp" className="mt-1.5" type="tel" inputMode="tel" autoComplete="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="+971 50 123 4567" maxLength={30} aria-describedby="client-whatsapp-privacy" />
              <p id="client-whatsapp-privacy" className="mt-1 text-xs text-muted-foreground">Only shared with {workerName}, so they can confirm with you.</p>
            </div>

            <div>
              <Label htmlFor="req-area">Area</Label>
              <Select value={area} onValueChange={setArea}>
                <SelectTrigger id="req-area" className="mt-1.5"><SelectValue placeholder="Choose your area" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {EMIRATES.map((e) => (
                    <SelectGroup key={e}>
                      <SelectLabel>{e}</SelectLabel>
                      {UAE_AREAS.filter((a) => a.emirate === e).map((a) => <SelectItem key={a.slug} value={a.slug}>{a.name}</SelectItem>)}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="req-detail">Building or street <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Input id="req-detail" className="mt-1.5" value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={150} placeholder="Tower, villa number or street" />
            </div>

            {isGuest && (
              <p className="text-xs text-muted-foreground">
                You'll get a private link to follow your booking, and you can save it to an account afterwards.{" "}
                <Link to="/auth" search={{ mode: "login", role: "", ref: "" }} className="font-medium text-primary hover:underline">Already have an account? Sign in</Link>
              </p>
            )}
          </div>
        )}
      </ResponsiveSheet>
    </>
  );
}
