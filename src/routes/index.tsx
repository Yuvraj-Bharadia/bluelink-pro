import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import heroImg from "@/assets/hero-pro.jpg";
import providerImg from "@/assets/provider-pro.jpg";
import { Avatar } from "@/components/home-avatar";
import {
  Search, Shield, Star, Wrench, Sparkles, Truck, Hammer, Paintbrush, Trees,
  Zap as ZapIcon, Refrigerator, Ruler, Wind, ArrowRight, CheckCircle2,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike,
  Home, MonitorSmartphone, Music, Briefcase, Package, Languages, Dumbbell,
  ClipboardList, ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset,
  Calculator, BookOpen, FlaskConical, Atom, Leaf, Palette, Video, Wallet, Tag,
  ChefHat, UtensilsCrossed, MapPin, BadgeCheck, CalendarCheck, MessageSquare, Gift, Lock, Ticket,
} from "lucide-react";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "BlueLink — Book trusted service professionals in the UAE" },
      { name: "description", content: "Discover, compare and book verified plumbers, electricians, cleaners, cooks, tutors and more near you with BlueLink." },
      { property: "og:title", content: "BlueLink — Book trusted service professionals" },
      { property: "og:description", content: "Service providers, scheduled requests and honest reviews from completed bookings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  Wrench, Zap: ZapIcon, Sparkles, Truck, Hammer, Paintbrush, Trees, Refrigerator, Ruler, Wind,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike, Home,
  MonitorSmartphone, Music, Briefcase, Package, Languages, Dumbbell, ClipboardList,
  ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset, Calculator, BookOpen,
  FlaskConical, Atom, Leaf, Palette, Video, Wallet, UtensilsCrossed, ChefHat,
};

const SLUG_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  babysitting: Baby, childcare: Baby, "pet-sitting": Dog, "dog-walking": Dog,
  "event-assistance": PartyPopper, "event-staffing": Users, "fitness-coaching": Dumbbell,
  "tech-support-general": MonitorSmartphone, "computer-setup": Laptop, "device-setup": MonitorSmartphone,
  "cleaning-service": Sparkles, "elderly-assistance": HeartHandshake, "personal-assistance": HeartHandshake,
  "house-sitting": Home, "shopping-assistance": ShoppingBag, "driving-assistance": Car,
  "moving-assistance": Truck, delivery: Package, "delivery-errands": Bike,
  translation: Languages, photography: Camera, videography: Video, "music-lessons": Music,
  "art-lessons": Palette, "graphic-design": PenTool, "web-design": Globe,
  "marketing-assistance": Megaphone, "social-media": Megaphone, "content-creation": PenTool,
  "sales-assistance": Wallet, "customer-service": Headset, "data-entry": ClipboardList,
  "admin-assistance": ClipboardList, "virtual-assistance": Laptop, "freelance-professional": Briefcase,
  "academic-tutoring": GraduationCap, "maths-tutoring": Calculator, "physics-tutoring": Atom,
  "chemistry-tutoring": FlaskConical, "biology-tutoring": Leaf, "english-tutoring": BookOpen,
  "arabic-tutoring": Languages, "languages-tutoring": Languages, "cs-tutoring": Laptop,
  "business-tutoring": Briefcase, "accounting-tutoring": Calculator, "economics-tutoring": Wallet,
  "exam-prep": BookOpen, "homework-help": BookOpen, "research-assistance": Search,
  cooking: ChefHat,
};

export function categoryIcon(icon?: string | null, slug?: string | null) {
  return (icon ? ICON[icon] : undefined) ?? (slug ? SLUG_ICON[slug] : undefined) ?? Tag;
}

const SUGGESTIONS = ["Plumbing", "Electrical", "Cleaning", "Cooking", "Tutoring"];

function SectionHead({ title, sub, label }: { title: string; sub: string; label: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
        <p className="mt-2 text-muted-foreground">{sub}</p>
      </div>
      <Link to="/search" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        {label} <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

function Landing() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["categories-home"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("id, name, slug, icon").eq("is_active", true).is("parent_category_id", null).order("sort_order").limit(30);
      return data ?? [];
    },
  });

  const { data: featured } = useQuery({
    queryKey: ["featured-providers"],
    queryFn: async () => {
      const { data: ws } = await supabase
        .from("workers")
        .select("user_id, bio, hourly_rate, rating_avg, rating_count, verification_status")
        .eq("is_listed", true)
        .order("rating_avg", { ascending: false })
        .limit(4);
      if (!ws?.length) return [];
      const ids = ws.map((w) => w.user_id);
      const [{ data: ps }, { data: areas }] = await Promise.all([
        supabase.from("display_profiles").select("id, full_name, avatar_url").in("id", ids),
        supabase.from("service_areas").select("worker_id, name").in("worker_id", ids),
      ]);
      return ws.map((w) => ({ ...w, p: ps?.find((p) => p.id === w.user_id), area: areas?.find((a) => a.worker_id === w.user_id)?.name }));
    },
  });

  const go = (term: string) => navigate({ to: "/search", search: { q: term } as never });
  const top = featured?.[0];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <section className="bg-hero">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pb-24 lg:pt-14">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              <BadgeCheck className="size-3.5" /> Trusted help for everyday life
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
              Your next trusted professional is <span className="text-primary">just a tap away.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Discover, compare and book verified service professionals near you — from plumbers and electricians to cleaners, cooks and tutors.
            </p>
            <form data-tour="home-search" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border bg-card p-2 shadow-lifted sm:flex-row" onSubmit={(e) => { e.preventDefault(); go(q); }}>
              <label className="flex flex-1 items-center gap-2 px-3">
                <Search className="size-5 shrink-0 text-muted-foreground" />
                <span className="sr-only">Service or task</span>
                <Input value={q} onChange={(e) => setQ(e.target.value)} list="service-suggestions" placeholder="What do you need help with?" className="h-12 border-0 px-0 text-base shadow-none focus-visible:ring-0" />
                <datalist id="service-suggestions">{(categories ?? []).map((c) => <option key={c.id} value={c.name} />)}</datalist>
              </label>
              <Button type="submit" size="lg" className="press h-12 rounded-xl px-6">Find a Professional</Button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Popular:</span>
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => go(s)} className="press rounded-full border bg-card px-3 py-1 text-muted-foreground hover:border-primary/40 hover:text-foreground">{s}</button>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Shield className="size-4 text-success" /> ID-verified providers</span>
              <span className="flex items-center gap-1.5"><Lock className="size-4 text-success" /> Payment held until job done</span>
              <span className="flex items-center gap-1.5"><Star className="size-4 text-success" /> Reviews from real bookings</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="overflow-hidden rounded-3xl shadow-lifted">
              <img src={heroImg} alt="A BlueLink plumber repairing a kitchen tap" width={1024} height={1280} className="aspect-[4/5] w-full object-cover lg:aspect-[5/6]" />
            </div>
            {top?.p?.full_name && (
              <Link to="/worker/$id" params={{ id: top.user_id }} className="glass absolute -left-4 bottom-8 flex w-64 items-center gap-3 rounded-2xl border p-3 shadow-lifted transition-transform hover:-translate-y-0.5 sm:-left-8">
                <Avatar name={top.p.full_name} url={top.p.avatar_url} size="size-11" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 truncate text-sm font-semibold">
                    {top.p.full_name}
                    {top.verification_status === "verified" && <BadgeCheck className="size-4 shrink-0 text-primary" />}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    {top.rating_count ? (<><Star className="size-3 fill-warning text-warning" /> {Number(top.rating_avg).toFixed(1)} · {top.rating_count} reviews</>) : "New on BlueLink"}
                  </div>
                </div>
              </Link>
            )}
            <div className="glass absolute -right-3 top-8 hidden items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium shadow-lifted sm:flex">
              <CalendarCheck className="size-4 text-success" /> Book a time that suits you
            </div>
          </div>
        </div>
      </section>

      <section className="border-y bg-secondary/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            { i: BadgeCheck, t: "Verified providers", d: "Documents checked by our team" },
            { i: Lock, t: "Secure payments", d: "Released after completion" },
            { i: Star, t: "Honest reviews", d: "Only from real bookings" },
            { i: MessageSquare, t: "Live updates", d: "Chat and booking alerts" },
          ].map(({ i: I, t, d }) => (
            <div key={t} className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-soft"><I className="size-5" /></span>
              <div><div className="text-sm font-semibold">{t}</div><div className="text-xs text-muted-foreground">{d}</div></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead title="What do you need help with?" sub="Find the right professional for every task." label="Explore all services" />
        <div data-tour="home-categories" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {(categories ?? Array.from({ length: 8 }).map((_, i) => ({ id: String(i), name: "", slug: "", icon: null as string | null }))).map((c, idx) => {
            const Icon = c.name ? categoryIcon(c.icon, c.slug) : null;
            const big = idx === 0;
            return (
              <Link key={c.id} to="/search" search={{ category: c.slug || undefined } as never}
                className={"group flex flex-col justify-between gap-6 rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lifted " + (big ? "bg-brand-gradient text-primary-foreground sm:row-span-2" : "bg-card")}>
                <span className={"grid size-11 place-items-center rounded-xl " + (big ? "bg-primary-foreground/15" : "bg-primary-soft text-primary")}>
                  {Icon ? <Icon className="size-5" /> : <span className="block size-5 animate-pulse rounded bg-muted" />}
                </span>
                <div>
                  <div className={"font-display font-semibold " + (big ? "text-xl" : "")}>{c.name || <span className="inline-block h-4 w-24 animate-pulse rounded bg-muted" />}</div>
                  {c.name && (
                    <div className={"mt-1 flex items-center gap-1 text-xs " + (big ? "text-primary-foreground/80" : "text-muted-foreground")}>
                      Browse providers <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="bg-secondary/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionHead title="Professionals people trust." sub="Highly rated providers available on BlueLink." label="See all providers" />
          {featured && featured.length === 0 ? (
            <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">Providers are joining now — check back soon.</p>
          ) : (
            <div data-tour="home-providers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured
                ? featured.map((w) => (
                    <Link key={w.user_id} to="/worker/$id" params={{ id: w.user_id }} className="rounded-2xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lifted">
                      <div className="flex items-center gap-3">
                        <Avatar name={w.p?.full_name ?? "Provider"} url={w.p?.avatar_url} size="size-14" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 truncate font-semibold">
                            {w.p?.full_name ?? "Service provider"}
                            {w.verification_status === "verified" && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified" />}
                          </div>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            {w.rating_count ? (<><Star className="size-3.5 fill-warning text-warning" /> {Number(w.rating_avg).toFixed(1)} ({w.rating_count})</>) : "New provider"}
                          </div>
                        </div>
                      </div>
                      {w.bio && <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{w.bio}</p>}
                      <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
                        <span className="flex items-center gap-1 truncate text-muted-foreground"><MapPin className="size-3.5" /> {w.area ?? "UAE"}</span>
                        {w.hourly_rate ? <span className="font-semibold">AED {w.hourly_rate}<span className="font-normal text-muted-foreground">/hr</span></span> : null}
                      </div>
                    </Link>
                  ))
                : Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl border bg-card" />)}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">How BlueLink works</h2>
            <p className="mt-3 text-muted-foreground">From request to review in three simple steps — with your payment protected the whole way.</p>
            <Button asChild className="press mt-6"><Link to="/search">Start a search <ArrowRight className="size-4" /></Link></Button>
          </div>
          <ol data-tour="home-how" className="grid gap-4 sm:grid-cols-3">
            {[
              { i: Search, t: "Find your service", d: "Describe what you need and discover relevant professionals nearby." },
              { i: CalendarCheck, t: "Choose and book", d: "Compare profiles, pick an open time slot and send your request." },
              { i: Star, t: "Track and review", d: "Chat, follow your booking, then release payment and leave a review." },
            ].map(({ i: I, t, d }, n) => (
              <li key={t} className="rounded-2xl border bg-card p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"><I className="size-5" /></span>
                  <span className="font-display text-3xl font-extrabold text-muted-foreground/30">0{n + 1}</span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-3xl border bg-card lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <h2 className="font-display text-3xl font-bold tracking-tight">Book with confidence.</h2>
            <p className="mt-3 text-muted-foreground">Inviting someone into your home takes trust. Here’s how BlueLink earns it.</p>
            <ul className="mt-8 space-y-5">
              {[
                { i: Shield, t: "Identity & document checks", d: "Providers upload ID and certificates, reviewed by our team before earning a verified badge." },
                { i: CalendarCheck, t: "Confirmed booking times", d: "Choose an available time and receive confirmation from your service provider. Agree payment directly; online payments are not available yet." },
                { i: Star, t: "Reviews you can rely on", d: "Only customers with a completed booking can leave a review." },
                { i: Headset, t: "Disputes handled by people", d: "Report a problem from any booking and our team will step in." },
              ].map(({ i: I, t, d }) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><I className="size-5" /></span>
                  <div><div className="font-semibold">{t}</div><p className="mt-0.5 text-sm text-muted-foreground">{d}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <img src={providerImg} alt="A verified BlueLink electrician checking a job on a tablet" width={1280} height={960} loading="lazy" className="h-full min-h-72 w-full object-cover" />
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-24 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:px-8">
        <div data-tour="home-provider-cta" className="bg-brand-gradient rounded-3xl p-8 text-primary-foreground shadow-lifted sm:p-12">
          <div className="max-w-lg">
            <div className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/75">For service providers</div>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Grow your business with BlueLink.</h2>
            <p className="mt-3 text-primary-foreground/85">Reach customers directly, set your own rates and hours, and build a reputation that follows you — with no agency fees.</p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {["Free to join", "Manage bookings & calendar", "Verified badge", "Get paid securely"].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4" /> {f}</li>
              ))}
            </ul>
            <Button asChild size="lg" variant="secondary" className="press mt-8 rounded-xl">
              <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" } as never}>Become a Provider <ArrowRight className="size-4" /></Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-3xl border bg-card p-8 shadow-soft">
          <div>
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary"><Gift className="size-6" /></span>
            <h3 className="mt-5 font-display text-2xl font-bold">Refer &amp; win AED 500</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Every provider gets a personal referral link. When a new provider joins with it, you <strong>both</strong> get a free entry into the AED 500 raffle draw.
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-medium"><Ticket className="size-4 text-primary" /> One entry per successful referral</div>
          </div>
          <Button asChild variant="outline" className="press mt-6"><Link to="/referrals">How it works <ArrowRight className="size-4" /></Link></Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
