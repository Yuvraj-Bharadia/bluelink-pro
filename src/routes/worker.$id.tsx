import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Star, MapPin, Shield, MessageSquare, Phone, Heart, Share2, Clock, Loader2 } from "lucide-react";

export const Route = createFileRoute("/worker/$id")({
  component: WorkerProfile,
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-muted-foreground">Couldn't load this worker.</div>
  ),
  notFoundComponent: () => (
    <div className="p-12 text-center text-muted-foreground">Worker not found.</div>
  ),
});

function WorkerProfile() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["worker", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workers")
        .select("*, profiles!inner(full_name, avatar_url), reviews(*), portfolio_items(*)")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

  if (isLoading) return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="flex items-center justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
    </div>
  );
  if (!data) return null;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="flex items-start gap-5">
              <div className="grid size-24 place-items-center rounded-2xl bg-primary-soft font-display text-3xl font-bold text-primary">
                {(data.profiles?.full_name ?? "?").slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-3xl font-bold">{data.profiles?.full_name ?? "Worker"}</h1>
                  {data.verification_status === "verified" && (
                    <Badge className="gap-1"><Shield className="size-3" /> Verified</Badge>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Star className="size-4 fill-warning text-warning" /> {data.rating_avg?.toFixed?.(1) ?? "New"} · {data.rating_count ?? 0} reviews</span>
                  <span className="flex items-center gap-1"><MapPin className="size-4" /> Nearby</span>
                  <span className="flex items-center gap-1"><Clock className="size-4" /> Responds in {data.response_time_minutes_avg ?? "—"} min</span>
                </div>
              </div>
            </div>

            <Tabs defaultValue="about" className="mt-8">
              <TabsList>
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="services">Services</TabsTrigger>
                <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>
              <TabsContent value="about" className="mt-4">
                <Card><CardContent className="p-6">
                  <p className="text-sm leading-relaxed text-muted-foreground">{data.bio ?? "This worker hasn't added a bio yet."}</p>
                  <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                    <Stat label="Experience" value={`${data.years_experience ?? 0} yrs`} />
                    <Stat label="Languages" value={(data.languages ?? []).join(", ") || "—"} />
                    <Stat label="Hourly" value={data.hourly_rate ? `$${data.hourly_rate}` : "—"} />
                    <Stat label="Daily" value={data.daily_rate ? `$${data.daily_rate}` : "—"} />
                  </div>
                </CardContent></Card>
              </TabsContent>
              <TabsContent value="services" className="mt-4">
                <Card><CardContent className="p-6 text-sm text-muted-foreground">Service catalog coming soon.</CardContent></Card>
              </TabsContent>
              <TabsContent value="portfolio" className="mt-4">
                <Card><CardContent className="p-6 text-sm text-muted-foreground">
                  {(data.portfolio_items ?? []).length === 0 ? "No portfolio items yet." : "Gallery"}
                </CardContent></Card>
              </TabsContent>
              <TabsContent value="reviews" className="mt-4">
                <Card><CardContent className="p-6 text-sm text-muted-foreground">
                  {(data.reviews ?? []).length === 0 ? "No reviews yet." : `${(data.reviews as unknown[]).length} reviews`}
                </CardContent></Card>
              </TabsContent>
            </Tabs>
          </div>

          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <Card className="shadow-lifted">
              <CardContent className="space-y-3 p-6">
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Starting at</div>
                  <div className="font-display text-2xl font-bold">${data.hourly_rate ?? "—"}<span className="text-sm font-normal text-muted-foreground">/hr</span></div>
                </div>
                <Button className="w-full" size="lg">Book now</Button>
                <Button className="w-full" size="lg" variant="outline">Send request</Button>
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <Button size="icon" variant="ghost" aria-label="Message"><MessageSquare className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Request call"><Phone className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Favorite"><Heart className="size-4" /></Button>
                </div>
                <Button size="sm" variant="ghost" className="w-full"><Share2 className="me-2 size-4" /> Share</Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-display font-semibold">{value}</div>
    </div>
  );
}
