import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/stat-tile";
import { AiSearch } from "@/components/ai-search";
import { clientTrustBadge } from "@/lib/client-trust";
import { useAuth } from "@/lib/auth";
import { Search, Calendar, Star } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/client/overview")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: 'Client dashboard — BlueLink' }, { name: 'description', content: 'Find services and track your BlueLink requests and bookings.' }, { property: 'og:title', content: 'Client dashboard — BlueLink' }, { property: 'og:description', content: 'Your client booking workspace.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ClientOverview,
});

function ClientOverview() {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ['client-overview', user?.id], enabled: !!user, refetchInterval: 15000,
    queryFn: async () => {
      if (!user) throw new Error('Sign in required');
      const [bookings, requests, favorites, trust] = await Promise.all([
        supabase.from('bookings').select('id, status, scheduled_start, notes').eq('client_id', user.id).order('scheduled_start'),
        supabase.from('booking_requests').select('id', { count: 'exact', head: true }).eq('client_id', user.id).eq('status', 'pending'),
        supabase.from('favorites').select('id', { count: 'exact', head: true }).eq('client_id', user.id),
        supabase.rpc('client_trust', { _client_ids: [user.id] }),
      ]);
      for (const result of [bookings, requests, favorites]) if (result.error) throw result.error;
      return { bookings: bookings.data ?? [], requests: requests.count ?? 0, favorites: favorites.count ?? 0, trust: trust.data?.[0] ?? null };
    },
  });
  const upcoming = data?.bookings.filter(b => ['pending', 'accepted', 'worker_on_the_way', 'arrived', 'in_progress'].includes(b.status)) ?? [];
  const completed = data?.bookings.filter(b => b.status === 'completed').length ?? 0;
  const find = <Button asChild size="sm" variant="outline"><Link to="/search"><Search className="size-4" />Find a service</Link></Button>;
  const rating = data ? clientTrustBadge(data.trust, false) : null;

  return <div className="space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">Welcome back, {user?.user_metadata?.["full_name"] ?? 'there'}</h1>
        {rating?.rating != null && <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><Star className="size-4 fill-warning text-warning" /> Your client rating: {rating.label}</p>}
      </div>
      <Button asChild data-tour="cl-find"><Link to="/search"><Search className="size-4" />Find a service</Link></Button>
    </div>
    {error && <p role="alert" className="text-destructive">We couldn't load your bookings. Please try again.</p>}

    <div data-tour="cl-stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label="Waiting for approval" value={data?.requests} loading={isLoading} empty="Nothing waiting. Requests you send appear here until the service provider confirms." />
      <StatTile label="Upcoming bookings" value={upcoming.length} loading={isLoading} empty="No bookings yet. Tell us what you need help with today and get matched in seconds." action={find} />
      <StatTile label="Completed bookings" value={completed} loading={isLoading} empty="After your first job is done, you can review it and rebook in a tap." />
      <StatTile label="Saved services" value={data?.favorites} loading={isLoading} empty="Tap the heart on any service provider to keep them here for next time." />
    </div>

    <section data-tour="cl-request" className="space-y-4 rounded-[2.25rem] bg-sky p-5 sm:p-7">
      <h2 className="font-display text-2xl font-semibold tracking-tight">What do you need help with today?</h2>
      <AiSearch tour="cl-ai" />
    </section>

    <section className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-display text-2xl font-semibold tracking-tight">Upcoming bookings</h2><Button asChild variant="ghost" size="sm"><Link to="/dashboard/client/bookings"><Calendar className="size-4" />View all</Link></Button></div>
      {upcoming.length ? <div className="divide-y rounded-3xl bg-card">{upcoming.slice(0, 5).map(b => <div key={b.id} className="flex flex-wrap justify-between gap-3 p-4"><div className="min-w-0"><p className="font-medium">{new Date(b.scheduled_start).toLocaleString()}</p>{b.notes && <p className="line-clamp-2 text-sm text-muted-foreground">{b.notes}</p>}</div><p className="text-sm capitalize">{b.status.replaceAll('_', ' ')}</p></div>)}</div>
        : <p className="rounded-3xl bg-card p-4 text-sm text-muted-foreground">Your next booking will show up here with its date, time and status.</p>}
    </section>
  </div>;
}
