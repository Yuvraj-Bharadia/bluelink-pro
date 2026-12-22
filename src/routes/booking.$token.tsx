import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { fmtDay, fmtTime } from "@/lib/availability";
import { rememberGuestToken } from "@/lib/guest-booking";
import { CalendarClock, CheckCircle2, Clock, Loader2, MapPin, UserPlus, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/booking/$token")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Your booking — BlueLink" },
      { name: "description", content: "Follow your BlueLink service request." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Your booking — BlueLink" },
      { property: "og:description", content: "Follow your BlueLink service request." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GuestBookingPage,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function GuestBookingPage() {
  const { token } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const valid = UUID.test(token);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["guest-request", token],
    enabled: valid,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data: rows, error } = await supabase.rpc("get_guest_request", { _token: token });
      if (error) throw error;
      return rows?.[0] ?? null;
    },
  });

  // Opening the link on another device keeps it available for "save to account".
  useEffect(() => { if (data) rememberGuestToken(token); }, [data, token]);

  const cancel = async () => {
    const { data: done, error } = await supabase.rpc("cancel_guest_request", { _token: token });
    if (error || !done) { toast.error("This request can no longer be cancelled here."); return; }
    toast.success("Request cancelled");
    qc.invalidateQueries({ queryKey: ["guest-request", token] });
  };

  const state = !data ? null
    : data.status === "pending" ? { icon: Clock, tone: "text-warning-foreground bg-warning/20", title: "Request sent", text: `${data.provider_name ?? "The service provider"} will confirm shortly and message you on WhatsApp.` }
    : data.status === "accepted" ? (
        data.booking_status === "completed" ? { icon: CheckCircle2, tone: "text-success bg-success/15", title: "Job completed", text: "Thanks for booking with BlueLink." }
        : data.booking_status === "cancelled" ? { icon: XCircle, tone: "text-muted-foreground bg-muted", title: "Booking cancelled", text: "This booking was cancelled." }
        : { icon: CheckCircle2, tone: "text-success bg-success/15", title: "Booking confirmed", text: `${data.provider_name ?? "Your service provider"} accepted. They'll contact you on WhatsApp with any details.` })
    : data.status === "declined" ? { icon: XCircle, tone: "text-muted-foreground bg-muted", title: "Not available this time", text: "The service provider couldn't take this request. You can book someone else in a minute." }
    : { icon: XCircle, tone: "text-muted-foreground bg-muted", title: "Request cancelled", text: "This request was cancelled." };

  return (
    <div className="min-h-screen bg-background pb-tabbar md:pb-0">
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        {!valid || isError || (!isLoading && !data) ? (
          <div className="rounded-xl border bg-card p-6 text-center">
            <h1 className="font-display text-xl font-semibold">We couldn't find this booking</h1>
            <p className="mt-2 text-sm text-muted-foreground">The link may be incomplete. Check the link you saved, or start a new booking.</p>
            <Button asChild className="mt-5"><Link to="/search">Find a service</Link></Button>
          </div>
        ) : isLoading || !data || !state ? (
          <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-6">
              <span className={"grid size-11 place-items-center rounded-full " + state.tone}><state.icon className="size-5" /></span>
              <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">{state.title}</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{state.text}</p>

              <dl className="mt-6 divide-y border-y text-sm">
                <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Service</dt><dd className="text-right font-medium">{data.service_label ?? "Service request"}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">With</dt><dd className="text-right font-medium">{data.provider_name ?? "Service provider"}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="flex items-center gap-1.5 text-muted-foreground"><CalendarClock className="size-4" /> When</dt><dd className="text-right font-medium">{fmtDay(new Date(data.starts_at))}<br />{fmtTime(new Date(data.starts_at))} – {fmtTime(new Date(data.ends_at))}</dd></div>
                {data.location_text && <div className="flex justify-between gap-4 py-3"><dt className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-4" /> Where</dt><dd className="text-right font-medium">{data.location_text}</dd></div>}
              </dl>

              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild variant="outline"><Link to="/worker/$id" params={{ id: data.worker_id }}>View service provider</Link></Button>
                {data.status === "pending" && !data.claimed && <Button variant="ghost" onClick={cancel}>Cancel request</Button>}
              </div>
            </div>

            {data.claimed ? (
              <div className="rounded-xl border bg-card p-5 text-sm">
                This booking is saved to an account.
                <Button asChild size="sm" className="mt-3"><Link to="/dashboard">Open my bookings</Link></Button>
              </div>
            ) : (
              <div className="rounded-xl border bg-card p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border bg-surface"><UserPlus className="size-4" /></span>
                  <div>
                    <h2 className="font-semibold">Keep this booking in one place</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Save it to a free account to rebook in a tap, message your service provider and leave a review. Your name and number are already filled in.</p>
                  </div>
                </div>
                <Button asChild className="mt-4 w-full sm:w-auto">
                  {user
                    ? <Link to="/dashboard">Save to my account</Link>
                    : <Link to="/auth" search={{ mode: "signup", role: "client", ref: "" }}>Save to an account</Link>}
                </Button>
                <p className="mt-3 text-xs text-muted-foreground">Prefer not to? Keep this page's link. It's the only way back to this booking without an account.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
