import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BookingRequestDialog } from '@/components/booking-request-dialog';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
export const Route = createFileRoute('/book/$workerId')({
 staticData: { sitemap: false },
 head: () => ({ meta: [{ title: 'Request a service booking — BlueLink' }, { name: 'description', content: 'Choose an available time and request a service provider on BlueLink.' }, { property: 'og:title', content: 'Request a service booking — BlueLink' }, { property: 'og:description', content: 'Choose a time for your service request.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
 component: BookPage,
});
function BookPage() {
 const { workerId } = Route.useParams();
 const { data, isLoading, error } = useQuery({ queryKey: ['worker-book', workerId], queryFn: async () => {
  const profile = await supabase.from('display_profiles').select('full_name').eq('id',workerId).single();
  const cats = await supabase.from('worker_categories').select('category_id').eq('worker_id',workerId);
  if (profile.error) throw profile.error; if (cats.error) throw cats.error;
  const ids = (cats.data ?? []).map(c => c.category_id);
  const services = ids.length ? await supabase.from('categories').select('id,name').in('id',ids) : { data: [], error: null };
  if (services.error) throw services.error;
  return { name: profile.data.full_name ?? 'Service provider', services: services.data ?? [] };
 }});
 return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-2xl space-y-6 px-4 py-12"><h1 className="text-3xl font-bold">Request {data?.name ?? 'a service'}</h1>{isLoading ? <Loader2 className="size-6 animate-spin" /> : error ? <p role="alert">Could not load this provider.</p> : data && <BookingRequestDialog workerId={workerId} workerName={data.name} services={data.services} trigger={<Button size="lg">Choose a time and request service</Button>} />}<div><Button asChild variant="outline"><Link to="/worker/$id" params={{ id:workerId }}>Back to provider</Link></Button></div></main></div>;
}
