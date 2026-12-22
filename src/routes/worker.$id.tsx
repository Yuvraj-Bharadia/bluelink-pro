import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { WorkersMap } from "@/components/workers-map";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Star, MapPin, MessageSquare, Phone, Heart, Share2, Clock, Loader2, CalendarClock } from "lucide-react";
import { Portrait, RatingText, Verified } from "@/components/provider-card";
import { providerTypeLabel } from "@/lib/provider-type";
import { toast } from "sonner";
import { BookingRequestDialog } from "@/components/booking-request-dialog";

export const Route = createFileRoute("/worker/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Service provider profile — BlueLink" },
      { name: "description", content: "View ratings, verified credentials, portfolio and open times, then book this service provider on BlueLink without creating an account." },
      { property: "og:title", content: "Service provider profile — BlueLink" },
      { property: "og:description", content: "Ratings, credentials, portfolio and booking for this BlueLink service provider." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkerProfile,

  errorComponent: () => (
    <div className="p-12 text-center text-muted-foreground">Couldn't load this service provider.</div>
  ),
  notFoundComponent: () => (
    <div className="p-12 text-center text-muted-foreground">Service provider not found.</div>
  ),
});

function WorkerProfile() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: favData } = useQuery({
    queryKey: ["fav", user?.id, id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("favorites").select("id").eq("client_id", user!.id).eq("worker_id", id).maybeSingle()).data,
  });
  const isFav = !!favData;

  const toggleFav = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (isFav) await supabase.from("favorites").delete().match({ client_id: user.id, worker_id: id });
    else await supabase.from("favorites").insert({ client_id: user.id, worker_id: id });
    qc.invalidateQueries({ queryKey: ["fav"] });
  };

  const startMessage = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    const { data: existing } = await supabase.from("conversations").select("id").eq("client_id", user.id).eq("worker_id", id).maybeSingle();
    let convId = existing?.id;
    if (!convId) {
      const { data: created, error } = await supabase.from("conversations").insert({ client_id: user.id, worker_id: id }).select("id").single();
      if (error) { toast.error(error.message); return; }
      convId = created.id;
    }
    navigate({ to: "/dashboard/client/messages" });
  };

  const requestCall = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (user.id === id) { toast.error("You can't request a call with yourself."); return; }
    const { error } = await supabase.rpc("request_call", { _worker: id });
    if (error) { toast.error("Your call request couldn't be sent. Please try again."); return; }
    toast.success("Call request sent");
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: "BlueLink service provider", url }); return; } catch { /* cancelled */ }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  };



  const { data, isLoading } = useQuery({
    queryKey: ["worker", id],
    queryFn: async () => {
      const { data: worker, error } = await supabase
        .from("workers")
        .select("*")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      if (!worker) throw notFound();
      const [{ data: profile }, { data: reviews }, { data: portfolio }, { data: wcats }, { data: wskills }, { data: custom }, { data: areas }, { data: whatsapp }] = await Promise.all([
        supabase.from("display_profiles").select("full_name, avatar_url").eq("id", id).maybeSingle(),
        supabase.from("reviews").select("*").eq("worker_id", id).order("created_at", { ascending: false }).limit(20),
        supabase.from("portfolio_items").select("*").eq("worker_id", id).order("sort_order").limit(12),
        supabase.from("worker_categories").select("category_id").eq("worker_id", id),
        supabase.from("worker_skills").select("skill_id").eq("worker_id", id),
        supabase.from("worker_custom_skills").select("id, name").eq("worker_id", id),
        supabase.from("service_areas").select("id, name, lat, lng, radius_km").eq("worker_id", id).eq("is_home_base", false),
        supabase.rpc("get_public_whatsapp", { _worker: id }),
      ]);
      const catIds = (wcats ?? []).map((c) => c.category_id);
      const skillIds = (wskills ?? []).map((s) => s.skill_id);
      const [{ data: cats }, { data: skills }] = await Promise.all([
        catIds.length ? supabase.from("categories").select("id, name").in("id", catIds) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
        skillIds.length ? supabase.from("skills").select("id, name").in("id", skillIds) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      ]);
      const gallery = await Promise.all(
        (portfolio ?? []).map(async (p) => {
          if (/^https?:\/\//.test(p.image_url)) return { ...p, src: p.image_url };
          const { data: signed } = await supabase.storage.from("portfolio").createSignedUrl(p.image_url, 3600);
          return { ...p, src: signed?.signedUrl ?? null };
        }),
      );
      return {
        worker, profile, reviews: reviews ?? [], portfolio: gallery, cats: cats ?? [], skills: skills ?? [],
        custom: custom ?? [], areas: areas ?? [], whatsapp: (whatsapp as string | null) ?? null,
      };

    },
  });

  if (isLoading) return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="flex items-center justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
    </div>
  );
  if (!data) return null;
  const { worker, profile, reviews, portfolio, cats, skills, custom, areas, whatsapp } = data;
  const waHref = whatsapp
    ? `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hi, I found you on BlueLink and would like to book you.")}`
    : null;

  const displayName = worker.company_name || profile?.full_name || "Service provider";
  const extras = [...skills.map((x) => x.name), ...custom.map((x) => x.name)].slice(0, 12);
  const booking = (trigger?: React.ReactNode) => (
    <BookingRequestDialog workerId={id} workerName={displayName} services={cats} extras={extras} trigger={trigger} />
  );

  return (
    <div className="min-h-screen bg-background pb-36 md:pb-0">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-4 text-[17px] sm:px-6 sm:pt-8 lg:px-8">
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[1fr_390px]">
          <div className="min-w-0">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-9">
              <div className="@container w-full max-w-[17.5rem] shrink-0 overflow-hidden rounded-[5.5rem] sm:w-72">
                <Portrait name={displayName} url={profile?.avatar_url} className="aspect-[0.92] w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[clamp(2.7rem,5.4vw,4.75rem)] font-semibold leading-[0.96] tracking-[-0.04em]">{displayName}<span className="sr-only"> — Service provider profile</span></h1>
                {worker.company_name && profile?.full_name && <div className="mt-2 text-lg text-muted-foreground">Managed by {profile.full_name}</div>}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-lg">
                  <RatingText avg={worker.rating_avg} count={worker.rating_count} />
                  {worker.verification_status === "verified" && <Verified />}
                  {worker.provider_type && <span>{providerTypeLabel(worker.provider_type, "label")}</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground">
                  {areas.length > 0 && <span className="flex items-center gap-1.5"><MapPin className="size-[1.1em]" /> {areas.slice(0, 2).map((x) => x.name).join(", ")}{areas.length > 2 ? ` +${areas.length - 2}` : ""}</span>}
                  {worker.response_time_minutes_avg ? <span className="flex items-center gap-1.5"><Clock className="size-[1.1em]" /> Replies in about {Math.round(Number(worker.response_time_minutes_avg))} min</span> : null}
                </div>
              </div>
            </div>

            <Tabs defaultValue="about" className="mt-10">
              <TabsList className="max-w-full justify-start overflow-x-auto">
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="services">Services</TabsTrigger>
                <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>
              <TabsContent value="about" className="mt-4">
                <div className="pt-5">
                  <p className="max-w-2xl text-xl leading-relaxed">{worker.bio ?? "This service provider hasn't added a bio yet."}</p>
                  <div className="mt-8 grid grid-cols-2 gap-5 rounded-[2rem] bg-surface p-6 sm:grid-cols-4">
                    <Stat label="Experience" value={worker.years_experience ? `${worker.years_experience} yr${worker.years_experience === 1 ? "" : "s"}` : "Ask me"} />
                    <Stat label="Languages" value={(worker.languages ?? []).join(", ") || "Ask me"} />
                    <Stat label="Hourly" value={worker.hourly_rate ? `AED ${worker.hourly_rate}` : "On request"} />
                    <Stat label="Daily" value={worker.daily_rate ? `AED ${worker.daily_rate}` : "On request"} />
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="services" className="mt-4">
                <div className="pt-5">
                  {cats.length === 0 && skills.length === 0 ? (
                    <p className="text-lg text-muted-foreground">This service provider hasn't listed services yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {cats.length > 0 && (
                        <div>
                          <div className="text-sm text-muted-foreground">Services</div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {cats.map((c) => <Badge key={c.id} variant="secondary">{c.name}</Badge>)}
                          </div>
                        </div>
                      )}
                      {skills.length > 0 && (
                        <div>
                          <div className="text-sm text-muted-foreground">Skills</div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {skills.map((s) => <Badge key={s.id} variant="outline">{s.name}</Badge>)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="portfolio" className="mt-4">
                <div className="pt-5">
                  {portfolio.length === 0 ? (
                    <p className="text-lg text-muted-foreground">Photos of past work will appear here. Ask for examples when you book.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {portfolio.map((p) => (
                        <figure key={p.id} className="overflow-hidden rounded-xl border">
                          {p.src ? (
                            <img src={p.src} alt={p.caption ?? "Portfolio work sample"} loading="lazy" className="aspect-square w-full object-cover" />
                          ) : (
                            <div className="aspect-square w-full bg-muted" />
                          )}
                          {p.caption && <figcaption className="p-2 text-xs text-muted-foreground">{p.caption}</figcaption>}
                        </figure>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="reviews" className="mt-4">
                <div className="space-y-4 pt-5">
                  {reviews.length > 0 && <ReviewBreakdown reviews={reviews} />}
                  {reviews.length === 0 ? (
                    <p className="text-lg text-muted-foreground">New on BlueLink. Book this service provider and be the first to leave a review.</p>

                  ) : reviews.map((r) => (
                    <div key={r.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={"size-3.5 " + (i < r.rating_overall ? "fill-warning text-warning" : "text-muted-foreground/40")} />
                          ))}
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                      {r.comment && <p className="mt-2 text-lg">{r.comment}</p>}
                      {r.worker_reply && <p className="mt-3 rounded-2xl bg-surface p-4"><span className="font-medium">Reply:</span> {r.worker_reply}</p>}
                    </div>
                  ))}
                </div>
              </TabsContent>

            </Tabs>
          </div>

          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <Card className="rounded-[2.75rem] bg-sky">
              <CardContent className="space-y-4 p-6 sm:p-7">
                <div>
                  <div className="text-sm text-muted-foreground">{worker.hourly_rate ? "From" : "Price"}</div>
                  <div className="font-display text-4xl font-semibold tracking-tight">{worker.hourly_rate ? <>AED {worker.hourly_rate}<span className="font-sans text-lg font-normal tracking-normal"> an hour</span></> : "On request"}</div>
                </div>
                {booking()}
                <p className="mt-3 text-center">No account needed. {worker.requires_approval ? "This service provider approves each request before it's confirmed." : "Open times are confirmed instantly."}</p>
                {waHref && (
                  <Button className="h-14 w-full sm:h-14" variant="secondary" asChild>
                    <a href={waHref} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
                  </Button>
                )}
                <div className="grid grid-cols-4 gap-1 border-t border-foreground/15 pt-3">
                  <Button size="icon" variant="ghost" className="w-full" aria-label="Send message" onClick={startMessage}><MessageSquare className="size-4" /></Button>
                  <Button size="icon" variant="ghost" className="w-full" aria-label="Request call" onClick={requestCall}><Phone className="size-4" /></Button>
                  <Button size="icon" variant="ghost" className="w-full" aria-label="Favorite" onClick={toggleFav}>
                    <Heart className={"size-4 " + (isFav ? "fill-destructive text-destructive" : "")} />
                  </Button>
                  <Button size="icon" variant="ghost" className="w-full" aria-label="Share" onClick={share}><Share2 className="size-4" /></Button>
                </div>
                {areas.length > 0 && (
                  <div className="border-t border-foreground/15 pt-4">
                    <div className="text-sm text-muted-foreground">Service areas</div>
                    <WorkersMap
                      className="mt-2 h-48 w-full"
                      showRadius
                      zoom={10}
                      workers={areas.map((a) => ({
                        id: a.id,
                        name: a.name,
                        lat: a.lat,
                        lng: a.lng,
                        radiusKm: Number(a.radius_km),
                        subtitle: `${Number(a.radius_km)} km radius`,
                      }))}
                    />
                    <div className="mt-2 space-y-1.5">
                      {areas.map((a) => (
                        <a
                          key={a.id}
                          href={`https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lng}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center justify-between text-sm hover:underline"
                        >
                          <span className="flex items-center gap-1"><MapPin className="size-3.5" />{a.name}</span>
                          <span className="text-xs text-muted-foreground">{Number(a.radius_km)} km</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {custom.length > 0 && (
                  <div className="border-t border-foreground/15 pt-4">
                    <div className="text-sm text-muted-foreground">Also offers</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {custom.map((c) => <Badge key={c.id} variant="outline">{c.name}</Badge>)}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
      {/* Phones: the price and Book button stay within thumb reach, above the bottom bar. */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 bg-card px-4 py-3 shadow-[0_-8px_30px_-18px_rgba(10,31,68,.45)] md:hidden">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{worker.hourly_rate ? `AED ${worker.hourly_rate}/hr` : "Price on request"}</div>
          <div className="truncate text-xs text-muted-foreground">{worker.requires_approval ? "Approves each request" : "Instant confirmation"}</div>
        </div>
        {booking(<Button><CalendarClock className="size-4" />Book</Button>)}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-display text-xl font-semibold leading-snug tracking-tight">{value}</div>
    </div>
  );
}

type ReviewRow = {
  rating_overall: number;
  rating_cleanliness: number | null;
  rating_professionalism: number | null;
  rating_punctuality: number | null;
  rating_communication: number | null;
};

function avg(values: (number | null)[]) {
  const nums = values.filter((v): v is number => typeof v === "number");
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
}

function ReviewBreakdown({ reviews }: { reviews: ReviewRow[] }) {
  const total = reviews.length;
  const overall = avg(reviews.map((r) => r.rating_overall)) ?? 0;
  const buckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating_overall) === star).length,
  }));
  const dims = [
    { label: "Cleanliness", value: avg(reviews.map((r) => r.rating_cleanliness)) },
    { label: "Professionalism", value: avg(reviews.map((r) => r.rating_professionalism)) },
    { label: "Punctuality", value: avg(reviews.map((r) => r.rating_punctuality)) },
    { label: "Communication", value: avg(reviews.map((r) => r.rating_communication)) },
  ];

  return (
    <div className="grid gap-6 border-b pb-6 sm:grid-cols-[auto_1fr]">
      <div className="text-center sm:text-start">
        <div className="font-display text-6xl font-semibold tracking-tight">{overall.toFixed(1)}</div>
        <div className="mt-1 flex items-center justify-center gap-0.5 sm:justify-start">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className={"size-4 " + (i < Math.round(overall) ? "fill-warning text-warning" : "text-muted-foreground/40")} />
          ))}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">{total} review{total === 1 ? "" : "s"}</div>
      </div>
      <div className="space-y-3">
        <div className="space-y-1.5">
          {buckets.map((b) => (
            <div key={b.star} className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-3 text-end">{b.star}</span>
              <Star className="size-3 fill-warning text-warning" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                <div className="h-full rounded-full bg-warning" style={{ width: `${total ? (b.count / total) * 100 : 0}%` }} />
              </div>
              <span className="w-6 text-end">{b.count}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 pt-1 text-xs">
          {dims.map((d) => (
            <div key={d.label} className="flex items-center justify-between">
              <span className="text-muted-foreground">{d.label}</span>
              <span className="font-medium">{d.value ? d.value.toFixed(1) : "—"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
