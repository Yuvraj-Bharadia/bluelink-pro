import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Zap } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/book/$workerId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Book a service provider — BlueLink" },
      { name: "description", content: "Book a verified service provider on BlueLink." },
      { property: "og:title", content: "Book a service provider — BlueLink" },
      { property: "og:description", content: "Schedule and confirm your booking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookPage,
});

function BookPage() {
  const { workerId } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(2);
  const [notes, setNotes] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [instant, setInstant] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: worker } = useQuery({
    queryKey: ["worker-book", workerId],
    queryFn: async () => {
      const { data: w } = await supabase.from("workers").select("*").eq("user_id", workerId).maybeSingle();
      const { data: p } = await supabase.from("profiles").select("full_name, avatar_url").eq("id", workerId).maybeSingle();
      return { w, p };
    },
  });

  if (loading) return <Center><Loader2 className="size-6 animate-spin text-muted-foreground" /></Center>;
  if (!user) {
    return (
      <div className="min-h-screen"><SiteHeader />
        <div className="mx-auto max-w-md py-16 text-center">
          <h1 className="font-display text-2xl font-bold">Sign in to book</h1>
          <p className="mt-2 text-muted-foreground">Create an account or sign in to continue.</p>
          <Button className="mt-6" asChild><Link to="/auth" search={{ mode: "login", redirect: `/book/${workerId}` } as never}>Sign in</Link></Button>
        </div>
      </div>
    );
  }

  const hourly = worker?.w?.hourly_rate ? Number(worker.w.hourly_rate) : 0;
  const estimate = hourly * duration;

  const submit = async () => {
    if (!start || !line1) { toast.error("Please fill start time and address"); return; }
    setSubmitting(true);
    try {
      const startDt = new Date(start);
      const endDt = new Date(startDt.getTime() + duration * 3600_000);

      const { data: addr, error: addrErr } = await supabase
        .from("addresses")
        .insert({ owner_id: user.id, line1, city, is_default: false })
        .select("id").single();
      if (addrErr) throw addrErr;

      const { data: booking, error } = await supabase
        .from("bookings")
        .insert({
          client_id: user.id,
          worker_id: workerId,
          status: instant ? "pending" : "pending",
          scheduled_start: startDt.toISOString(),
          scheduled_end: endDt.toISOString(),
          address_id: addr.id,
          notes,
          price_estimate: estimate,
          is_instant_booking: instant,
          photo_urls: [],
        })
        .select("id").single();
      if (error) throw error;

      await supabase.from("notifications").insert({
        user_id: workerId,
        type: "booking_request",
        title: "New booking request",
        body: notes?.slice(0, 120) ?? "",
        related_entity_type: "booking",
        related_entity_id: booking.id,
      });

      toast.success("Booking sent");
      navigate({ to: "/dashboard/client/bookings" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to book");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Book {worker?.p?.full_name ?? "service provider"}</h1>
        <p className="mt-1 text-muted-foreground">Set a time and describe the job.</p>

        <Card className="mt-6 shadow-soft">
          <CardHeader><CardTitle>Job details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="start">Start time</Label>
                <Input id="start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="dur">Duration (hours)</Label>
                <Input id="dur" type="number" min={1} max={12} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label htmlFor="line1">Address</Label>
              <Input id="line1" value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="Street address" />
            </div>
            <div>
              <Label htmlFor="city">City</Label>
              <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            </div>
            <div>
              <Label htmlFor="notes">What needs to be done?</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Describe the job clearly…" />
            </div>
            <label className="flex items-center gap-2 rounded-lg border p-3 text-sm">
              <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} className="size-4" />
              <Zap className="size-4 text-warning" /> Request as instant booking
            </label>

            <div className="flex items-center justify-between rounded-lg bg-primary-soft p-4">
              <div>
                <div className="text-xs uppercase text-muted-foreground">Estimate</div>
                <div className="font-display text-2xl font-bold">${estimate.toFixed(2)}</div>
              </div>
              <Button size="lg" onClick={submit} disabled={submitting}>
                {submitting && <Loader2 className="me-2 size-4 animate-spin" />}
                Confirm booking
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center">{children}</div>;
}
