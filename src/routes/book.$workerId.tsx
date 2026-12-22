import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BookingRequestDialog } from "@/components/booking-request-dialog";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/book/$workerId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Book a service — BlueLink" }, { name: "description", content: "Choose a service, a time and add your contact details to book on BlueLink. No account needed." }, { property: "og:title", content: "Book a service — BlueLink" }, { property: "og:description", content: "Book a BlueLink service provider in three steps." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: BookPage,
});

function BookPage() {
  const { workerId } = Route.useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["worker-book", workerId],
    queryFn: async () => {
      const [profile, worker, cats] = await Promise.all([
        supabase.from("display_profiles").select("full_name").eq("id", workerId).single(),
        supabase.from("workers").select("company_name").eq("user_id", workerId).maybeSingle(),
        supabase.from("worker_categories").select("category_id").eq("worker_id", workerId),
      ]);
      if (profile.error) throw profile.error;
      if (cats.error) throw cats.error;
      const ids = (cats.data ?? []).map((c) => c.category_id);
      const services = ids.length ? await supabase.from("categories").select("id,name").in("id", ids) : { data: [], error: null };
      if (services.error) throw services.error;
      return { name: worker.data?.company_name || profile.data.full_name || "Service provider", services: services.data ?? [] };
    },
  });
  return (
    <div className="min-h-screen pb-tabbar md:pb-0">
      <SiteHeader />
      <main className="mx-auto max-w-lg space-y-5 px-4 py-10">
        <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.035em]">Book {data?.name ?? "a service"}</h1>
        <p className="text-xl text-muted-foreground">Three short steps: the service, a date and time, then your contact details. No account needed.</p>
        {isLoading ? <Loader2 className="size-6 animate-spin text-muted-foreground" />
          : error ? <p role="alert">We couldn't load this service provider.</p>
          : data && <BookingRequestDialog workerId={workerId} workerName={data.name} services={data.services} trigger={<Button size="lg" className="w-full sm:w-auto">Start booking</Button>} />}
        <div><Button asChild variant="ghost"><Link to="/worker/$id" params={{ id: workerId }}>Back to service provider</Link></Button></div>
      </main>
    </div>
  );
}
