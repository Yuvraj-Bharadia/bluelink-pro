import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { CalendarDays, Briefcase, CheckCircle, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/worker/overview")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: 'Service provider dashboard — BlueLink' }, { name: 'description', content: 'Manage your BlueLink requests, calendar and completed jobs.' }, { property: 'og:title', content: 'Service provider dashboard — BlueLink' }, { property: 'og:description', content: 'Your service provider workspace.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: WorkerOverview,
});
function WorkerOverview() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name ?? 'there';
  const { data, isLoading, error } = useQuery({
    queryKey: ['worker-overview', user?.id], enabled: !!user, refetchInterval: 15000,
    queryFn: async () => {
      if (!user) throw new Error('Sign in required');
      const [requests, jobs, profile, rules] = await Promise.all([
        supabase.from('booking_requests').select('id, service_label, starts_at, message').eq('worker_id', user.id).eq('status', 'pending').order('starts_at'),
        supabase.from('bookings').select('id, status, scheduled_start').eq('worker_id', user.id).order('scheduled_start'),
        supabase.from('workers').select('bio, hourly_rate, rating_avg, rating_count').eq('user_id', user.id).single(),
        supabase.from('availability_rules').select('id', { count: 'exact', head: true }).eq('worker_id', user.id),
      ]);
      for (const result of [requests, jobs, profile, rules]) if (result.error) throw result.error;
      return { requests: requests.data ?? [], jobs: jobs.data ?? [], profile: profile.data, hours: rules.count ?? 0 };
    },
  });
  const upcoming = data?.jobs.filter(j => !['completed', 'cancelled', 'rejected', 'refunded', 'pending'].includes(j.status)) ?? [];
  const stats = [{ label: 'Requests to approve', value: data?.requests.length ?? 0 }, { label: 'Scheduled jobs', value: upcoming.length }, { label: 'Completed jobs', value: data?.jobs.filter(j => j.status === 'completed').length ?? 0 }, { label: 'Rating', value: data?.profile?.rating_count ? Number(data.profile.rating_avg).toFixed(1) : 'New' }];
  return <div className="space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-3xl font-bold">Service provider dashboard</h1><p className="mt-2 text-muted-foreground">Good day, {name}</p></div><Button asChild variant="outline"><Link to="/dashboard/worker/profile">Edit service profile</Link></Button></div>
    {error && <p role="alert" className="text-destructive">Could not load your jobs. Please try again.</p>}
    <div data-tour="ov-stats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(s => <Card key={s.label}><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle></CardHeader><CardContent className="text-3xl font-bold">{isLoading ? <Loader2 className="size-6 animate-spin" /> : s.value}</CardContent></Card>)}</div>
    {data && (!data.profile?.bio || !data.profile.hourly_rate || !data.hours) && <section className="space-y-3 border-y py-5"><h2 className="text-lg font-semibold">Ready to take bookings?</h2><div className="flex flex-wrap gap-3"><Button asChild variant="outline"><Link to="/dashboard/worker/profile">Set services, area and price</Link></Button><Button asChild><Link to="/dashboard/worker/availability">Set available hours</Link></Button></div></section>}
    <section className="space-y-4"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-xl font-semibold"><Briefcase className="size-5" />Requests to approve</h2><Button asChild variant="ghost"><Link to="/dashboard/worker/requests">View requests</Link></Button></div>{data?.requests.length ? data.requests.slice(0,5).map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><div><p className="font-medium">{r.service_label ?? 'Service request'}</p><p className="text-sm text-muted-foreground">{new Date(r.starts_at).toLocaleString()}</p><p className="text-sm">{r.message}</p></div><Button asChild size="sm"><Link to="/dashboard/worker/requests">Review request</Link></Button></div>) : <p className="text-muted-foreground">No pending requests.</p>}</section>
    <section className="space-y-4"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-xl font-semibold"><CalendarDays className="size-5" />Upcoming jobs</h2><Button asChild variant="ghost"><Link to="/dashboard/worker/calendar">Open calendar</Link></Button></div>{upcoming.length ? upcoming.slice(0,5).map(j => <div key={j.id} className="flex items-center justify-between border-b py-3"><p>{new Date(j.scheduled_start).toLocaleString()}</p><Button asChild size="sm" variant="outline"><Link to="/dashboard/worker/jobs">Manage job</Link></Button></div>) : <p className="text-muted-foreground">Accepted requests appear here and in your calendar.</p>}<Button asChild variant="outline"><Link to="/dashboard/worker/jobs"><CheckCircle className="size-4" />Active and completed jobs</Link></Button></section>
  </div>;
}
