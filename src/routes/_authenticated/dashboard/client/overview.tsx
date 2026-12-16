import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Search, Calendar, Loader2 } from "lucide-react";
export const Route = createFileRoute("/_authenticated/dashboard/client/overview")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: 'Client dashboard — BlueLink' }, { name: 'description', content: 'Find professionals and track your BlueLink requests and bookings.' }, { property: 'og:title', content: 'Client dashboard — BlueLink' }, { property: 'og:description', content: 'Your client booking workspace.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ClientOverview,
});
function ClientOverview() {
 const { user } = useAuth();
 const { data, isLoading, error } = useQuery({ queryKey: ['client-overview', user?.id], enabled: !!user, refetchInterval: 15000, queryFn: async () => {
  if (!user) throw new Error('Sign in required');
  const [bookings, requests, favorites] = await Promise.all([
   supabase.from('bookings').select('id, status, scheduled_start, notes').eq('client_id', user.id).order('scheduled_start'),
   supabase.from('booking_requests').select('id', { count: 'exact', head: true }).eq('client_id', user.id).eq('status', 'pending'),
   supabase.from('favorites').select('id', { count: 'exact', head: true }).eq('client_id', user.id),
  ]);
  for (const result of [bookings, requests, favorites]) if (result.error) throw result.error;
  return { bookings: bookings.data ?? [], requests: requests.count ?? 0, favorites: favorites.count ?? 0 };
 }});
 const upcoming = data?.bookings.filter(b => ['pending','accepted','worker_on_the_way','arrived','in_progress'].includes(b.status)) ?? [];
 const stats = [{ label: 'Awaiting provider approval', value: data?.requests ?? 0 }, { label: 'Upcoming bookings', value: upcoming.length }, { label: 'Completed bookings', value: data?.bookings.filter(b => b.status === 'completed').length ?? 0 }, { label: 'Saved professionals', value: data?.favorites ?? 0 }];
 return <div className="space-y-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-3xl font-bold">Client dashboard</h1><p className="mt-2 text-muted-foreground">Welcome back, {user?.user_metadata?.full_name ?? 'there'}</p></div><Button asChild size="lg" data-tour="cl-find"><Link to="/search"><Search className="size-4" />Find professionals</Link></Button></div>
 {error && <p role="alert" className="text-destructive">Could not load your bookings. Please try again.</p>}
 <div data-tour="cl-stats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(s => <Card key={s.label}><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle></CardHeader><CardContent className="text-3xl font-bold">{isLoading ? <Loader2 className="size-6 animate-spin" /> : s.value}</CardContent></Card>)}</div>
 <section data-tour="cl-request" className="space-y-4 border-y py-5"><h2 className="text-xl font-semibold">Request a service</h2><div className="flex flex-wrap gap-3"><Button asChild><Link to="/search"><Search className="size-4" />Choose a professional</Link></Button><Button asChild variant="outline"><Link to="/dashboard/client/bookings"><Calendar className="size-4" />Bookings and requests</Link></Button></div></section>
 <section className="space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Upcoming bookings</h2><Button asChild variant="ghost"><Link to="/dashboard/client/bookings">View all</Link></Button></div>{upcoming.length ? upcoming.slice(0,5).map(b => <div key={b.id} className="flex flex-wrap justify-between gap-3 border-b py-3"><div><p className="font-medium">{new Date(b.scheduled_start).toLocaleString()}</p><p className="text-sm text-muted-foreground">{b.notes}</p></div><p className="text-sm">{b.status.replaceAll('_',' ')}</p></div>) : <p className="text-muted-foreground">No upcoming bookings yet.</p>}</section>
 </div>;
}
