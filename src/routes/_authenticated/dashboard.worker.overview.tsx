import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/stat-tile";
import { useAuth } from "@/lib/auth";
import { CalendarDays, Briefcase, CheckCircle, Share2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/worker/overview")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: 'Service provider dashboard — BlueLink' }, { name: 'description', content: 'Manage your BlueLink requests, calendar and completed jobs.' }, { property: 'og:title', content: 'Service provider dashboard — BlueLink' }, { property: 'og:description', content: 'Your service provider workspace.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: WorkerOverview,
});

function WorkerOverview() {
  const { user } = useAuth();
  const name = user?.user_metadata?.["full_name"] ?? 'there';
  const { data, isLoading, error } = useQuery({
    queryKey: ['worker-overview', user?.id], enabled: !!user, refetchInterval: 15000,
    queryFn: async () => {
      if (!user) throw new Error('Sign in required');
      const [requests, jobs, profile, rules, services] = await Promise.all([
        supabase.from('booking_requests').select('id, service_label, starts_at, message').eq('worker_id', user.id).eq('status', 'pending').gt('starts_at', new Date().toISOString()).order('starts_at'),
        supabase.from('bookings').select('id, status, scheduled_start').eq('worker_id', user.id).order('scheduled_start'),
        supabase.from('workers').select('bio, hourly_rate, rating_avg, rating_count, provider_type').eq('user_id', user.id).single(),
        supabase.from('availability_rules').select('id', { count: 'exact', head: true }).eq('worker_id', user.id),
        supabase.from('worker_categories').select('category_id', { count: 'exact', head: true }).eq('worker_id', user.id),
      ]);
      for (const result of [requests, jobs, profile, rules, services]) if (result.error) throw result.error;
      return { requests: requests.data ?? [], jobs: jobs.data ?? [], profile: profile.data, hours: rules.count ?? 0, services: services.count ?? 0 };
    },
  });

  const shareLink = async () => {
    if (!user) return;
    const url = `${window.location.origin}/worker/${user.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Book me on BlueLink", url }); return; } catch { /* cancelled */ }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Your service link is copied. Paste it anywhere to share.");
  };
  const share = <Button size="sm" variant="outline" onClick={shareLink}><Share2 className="size-4" />Share my service link</Button>;

  const upcoming = data?.jobs.filter(j => !['completed', 'cancelled', 'rejected', 'refunded', 'pending'].includes(j.status)) ?? [];
  const completed = data?.jobs.filter(j => j.status === 'completed').length ?? 0;
  const todo = data ? [
    !data.services && { label: "Choose the services you offer", to: "/dashboard/worker/profile" as const },
    (!data.profile?.bio || !data.profile.hourly_rate) && { label: "Add a description and price", to: "/dashboard/worker/profile" as const },
    !data.profile?.provider_type && { label: "Say if you're a company or an independent freelancer", to: "/dashboard/worker/profile" as const },
    !data.hours && { label: "Set your working hours", to: "/dashboard/worker/availability" as const },
  ].filter((x): x is { label: string; to: "/dashboard/worker/profile" | "/dashboard/worker/availability" } => !!x) : [];

  return <div className="space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Good day, {name}</h1><p className="mt-1 text-muted-foreground">Here's what's happening with your services.</p></div>
      <div className="flex flex-wrap gap-2">{share}<Button asChild variant="outline" size="sm"><Link to="/dashboard/worker/profile">Edit service profile</Link></Button></div>
    </div>
    {error && <p role="alert" className="text-destructive">We couldn't load your jobs. Please try again.</p>}

    <div data-tour="ov-stats" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile label="Requests to answer" value={data?.requests.length} loading={isLoading} empty="You're all caught up. New requests appear here the moment a client books." />
      <StatTile label="Scheduled jobs" value={upcoming.length} loading={isLoading} empty="Your calendar is open. Share your service link to fill it." action={share} />
      <StatTile label="Completed jobs" value={completed} loading={isLoading} empty="Your storefront is ready. Complete your first booking to start building your reputation." />
      <StatTile label="Rating" value={data?.profile?.rating_count ? Number(data.profile.rating_avg).toFixed(1) : null} loading={isLoading} empty="Stars appear after your first review. Ask each client to rate the job." />
    </div>

    {todo.length > 0 && (
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Finish setting up to get booked</h2>
        <p className="mt-1 text-sm text-muted-foreground">{todo.length === 1 ? "One step left." : `${todo.length} quick steps left.`} Complete profiles get chosen more often.</p>
        <ul className="mt-3 divide-y border-t">
          {todo.map((t) => (
            <li key={t.label}><Link to={t.to} className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium hover:text-primary">{t.label}<ArrowRight className="size-4 shrink-0" /></Link></li>
          ))}
        </ul>
      </section>
    )}

    <section className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-semibold"><Briefcase className="size-5" />Requests to answer</h2><Button asChild variant="ghost" size="sm"><Link to="/dashboard/worker/requests">View all</Link></Button></div>
      {data?.requests.length ? <div className="divide-y rounded-xl border bg-card">{data.requests.slice(0, 5).map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="font-medium">{r.service_label ?? 'Service request'}</p><p className="text-sm text-muted-foreground">{new Date(r.starts_at).toLocaleString()}</p>{r.message && <p className="mt-1 line-clamp-2 text-sm">{r.message}</p>}</div><Button asChild size="sm"><Link to="/dashboard/worker/requests">Review</Link></Button></div>)}</div>
        : <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Nothing waiting for you. When a client books, you'll get a notification and see it here.</p>}
    </section>

    <section className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays className="size-5" />Upcoming jobs</h2><Button asChild variant="ghost" size="sm"><Link to="/dashboard/worker/calendar">Open calendar</Link></Button></div>
      {upcoming.length ? <div className="divide-y rounded-xl border bg-card">{upcoming.slice(0, 5).map(j => <div key={j.id} className="flex items-center justify-between gap-3 p-4"><p className="text-sm font-medium">{new Date(j.scheduled_start).toLocaleString()}</p><Button asChild size="sm" variant="outline"><Link to="/dashboard/worker/jobs">Manage job</Link></Button></div>)}</div>
        : <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Confirmed bookings appear here and in your calendar.</p>}
      <Button asChild variant="outline" size="sm"><Link to="/dashboard/worker/jobs"><CheckCircle className="size-4" />Active and completed jobs</Link></Button>
    </section>
  </div>;
}
