import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AiSearch } from "@/components/ai-search";
import { ProviderTypeBadge } from "@/components/provider-type-badge";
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
  ChefHat, UtensilsCrossed, MapPin, BadgeCheck, CalendarCheck, Gift, Ticket, Building2, UserRound,
} from "lucide-react";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "BlueLink — Book trusted local services in the UAE" },
      { name: "description", content: "Tell BlueLink what you need and book companies or independent service providers near you: AC repair, cleaning, tutoring and more. No account needed." },
      { property: "og:title", content: "BlueLink — Book trusted local services in the UAE" },
      { property: "og:description", content: "Describe the job, compare service providers and book in three steps, with reviews from completed bookings." },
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

function SectionHead({ title, sub, label, children }: { title: string; sub: string; label?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
      <div className="max-w-xl">
        <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
        <p className="mt-2 text-muted-foreground">{sub}</p>
      </div>
      {children ?? (label && (
        <Link to="/search" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline sm:min-h-0">
          {label} <ArrowRight className="size-4" />
        </Link>
      ))}
    </div>
  );
}

function Landing() {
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
        .select("user_id, bio, hourly_rate, rating_avg, rating_count, verification_status, provider_type, company_name")
        .eq("is_listed", true)
        .order("rating_avg", { ascending: false })
        .limit(4);
      if (!ws?.length) return [];
      const ids = ws.map((w) => w.user_id);
      const [{ data: ps }, { data: areas }] = await Promise.all([
        supabase.from("display_profiles").select("id, full_name, avatar_url").in("id", ids),
        supabase.from("service_areas").select("worker_id, name").in("worker_id", ids).eq("is_home_base", false),
      ]);
      return ws.map((w) => ({ ...w, p: ps?.find((p) => p.id === w.user_id), area: areas?.find((a) => a.worker_id === w.user_id)?.name }));
    },
  });

  const top = featured?.[0];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <aside aria-label="Launch announcement" className="border-b border-primary/20 bg-primary/10 px-4 py-4 text-center text-primary">
        <p className="text-base font-semibold sm:text-lg">We are launching soon</p>
      </aside>

      <section className="border-b">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-8 lg:pb-20 lg:pt-16">
          <div>
            <p className="text-sm font-medium text-primary">Local services across the UAE</p>
            <h1 className="mt-3 font-display text-[2.5rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              Tell us the job.<br />We'll find the right service.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Companies and independent service providers for your home, family and business. Book in three steps, with no account needed.
            </p>
            <AiSearch className="mt-7 max-w-xl" />
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5"><BadgeCheck className="size-4 text-foreground" /> Verified badges after document checks</li>
              <li className="flex items-center gap-1.5"><Star className="size-4 text-foreground" /> Reviews only from completed bookings</li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="overflow-hidden rounded-2xl border">
              <img src={heroImg} alt="A BlueLink plumber repairing a kitchen tap" width={1024} height={1280} fetchPriority="high" className="aspect-[4/3] w-full object-cover sm:aspect-[4/5] lg:aspect-[5/6]" />
            </div>
            {top?.p?.full_name && (
              <Link to="/worker/$id" params={{ id: top.user_id }} className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-foreground/30 sm:right-auto sm:w-72">
                <Avatar name={top.p.full_name} url={top.p.avatar_url} size="size-11" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 truncate text-sm font-semibold">
                    {top.company_name || top.p.full_name}
                    {top.verification_status === "verified" && <BadgeCheck className="size-4 shrink-0 text-primary" />}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    {top.rating_count ? (<><Star className="size-3 fill-warning text-warning" /> {Number(top.rating_avg).toFixed(1)} · {top.rating_count} review{top.rating_count === 1 ? "" : "s"}</>) : "New on BlueLink"}
                  </div>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead title="Browse by service" sub="Not sure what it's called? Describe it above instead." label="All services" />
        {/* Phones: one row of pills you swipe. Larger screens: a calm grid. */}
        <div data-tour="home-categories">
          <div className="scroll-row -mx-4 gap-2 px-4 sm:hidden">
            {(categories ?? []).map((c) => {
              const Icon = categoryIcon(c.icon, c.slug);
              return (
                <Link key={c.id} to="/search" search={{ category: c.slug }} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium">
                  <Icon className="size-4 text-muted-foreground" /> {c.name}
                </Link>
              );
            })}
          </div>
          <div className="hidden grid-cols-3 overflow-hidden rounded-xl border bg-border sm:grid lg:grid-cols-4 xl:grid-cols-6" style={{ gap: "1px" }}>
            {(categories ?? Array.from({ length: 12 }).map((_, i) => ({ id: String(i), name: "", slug: "", icon: null as string | null }))).map((c) => {
              const Icon = c.name ? categoryIcon(c.icon, c.slug) : null;
              return (
                <Link key={c.id} to="/search" search={c.slug ? { category: c.slug } : {}} className="group flex items-center gap-3 bg-card p-4 transition-colors hover:bg-surface">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border text-foreground">
                    {Icon ? <Icon className="size-4" /> : <span className="block size-4 animate-pulse rounded bg-muted" />}
                  </span>
                  <span className="min-w-0 truncate text-sm font-medium">{c.name || <span className="inline-block h-4 w-24 animate-pulse rounded bg-muted" />}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <SectionHead title="Service providers people trust" sub="Rated by clients after completed bookings." label="See all service providers" />
          {featured && featured.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center">
              <p className="font-medium">The first service providers are setting up their profiles.</p>
              <p className="mt-1 text-sm text-muted-foreground">Offer a service yourself and be one of the first people clients see.</p>
              <Button asChild className="mt-4"><Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }}>Offer your services</Link></Button>
            </div>
          ) : (
            <div data-tour="home-providers" className="scroll-row -mx-4 gap-3 px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {featured
                ? featured.map((w) => (
                    <Link key={w.user_id} to="/worker/$id" params={{ id: w.user_id }} className="flex w-[78vw] max-w-xs shrink-0 flex-col rounded-xl border bg-card p-4 transition-colors hover:border-foreground/30 sm:w-auto sm:max-w-none">
                      <div className="flex items-start gap-3">
                        <Avatar name={w.p?.full_name ?? "Provider"} url={w.p?.avatar_url} size="size-12" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 font-semibold">
                            <span className="truncate">{w.company_name || w.p?.full_name || "Service provider"}</span>
                            {w.verification_status === "verified" && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified" />}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            {w.rating_count ? (<><Star className="size-3 fill-warning text-warning" /> {Number(w.rating_avg).toFixed(1)} · {w.rating_count} review{w.rating_count === 1 ? "" : "s"}</>) : "New on BlueLink"}
                          </div>
                          <ProviderTypeBadge type={w.provider_type} className="mt-2" />
                        </div>
                      </div>
                      <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">{w.bio?.trim() || "Message this service provider to ask what they can do for you."}</p>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3 text-sm">
                        <span className="flex min-w-0 items-center gap-1 text-muted-foreground"><MapPin className="size-3.5 shrink-0" /> <span className="truncate">{w.area ?? "UAE"}</span></span>
                        {w.hourly_rate ? <span className="shrink-0 font-semibold">AED {w.hourly_rate}<span className="font-normal text-muted-foreground">/hr</span></span> : <span className="shrink-0 text-muted-foreground">Price on request</span>}
                      </div>
                    </Link>
                  ))
                : Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-44 w-[78vw] max-w-xs shrink-0 animate-pulse rounded-xl border bg-card sm:w-auto sm:max-w-none" />)}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead title="Booked in three steps" sub="No sign-up wall. Add an account later if you want to keep your bookings in one place.">
          <Button asChild variant="outline"><Link to="/search">Start a booking <ArrowRight className="size-4" /></Link></Button>
        </SectionHead>
        <ol data-tour="home-how" className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          {[
            { i: Search, t: "Pick the service", d: "Describe the job or browse, then choose the service and any add-ons you need." },
            { i: CalendarCheck, t: "Choose a date and time", d: "See the open times a service provider has published, or suggest your own." },
            { i: Star, t: "Add your details", d: "Your name, WhatsApp number and area. The service provider confirms and messages you." },
          ].map(({ i: I, t, d }, n) => (
            <li key={t} className="bg-card p-6">
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-semibold tabular-nums text-muted-foreground">0{n + 1}</span>
                <span className="h-px flex-1 bg-border" />
                <I className="size-5 text-foreground" />
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <SectionHead title="Know who you're booking" sub="Every service provider says whether they're a registered company or an independent freelancer, so households and businesses can choose what suits them." />
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { type: "company", i: Building2, t: "Registered companies and agencies", d: "Licensed maintenance, cleaning, tutoring and other service businesses with their own teams.", cta: "Browse companies" },
              { type: "freelancer", i: UserRound, t: "Independent freelancers", d: "Individuals offering their skills in their own time, including dependent-visa holders doing permitted freelance work.", cta: "Browse independent freelancers" },
            ].map(({ type, i: I, t, d, cta }) => (
              <Link key={type} to="/search" search={{ type }} className="group flex flex-col rounded-xl border bg-card p-6 transition-colors hover:border-foreground/30">
                <span className="grid size-10 place-items-center rounded-lg border"><I className="size-5" /></span>
                <h3 className="mt-4 font-display text-lg font-semibold">{t}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium">{cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid overflow-hidden rounded-2xl border bg-card lg:grid-cols-2">
          <div className="p-6 sm:p-10">
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Trust that goes both ways</h2>
            <p className="mt-3 text-muted-foreground">Inviting someone into your home takes trust. So does turning up at a stranger's door.</p>
            <ul className="mt-8 divide-y border-y">
              {[
                { i: Shield, t: "Identity and document checks", d: "Service providers upload ID and certificates. Our team reviews them before a verified badge appears." },
                { i: Star, t: "Clients rate services, services rate clients", d: "After a completed booking both sides leave a rating, so good clients and good service providers find each other." },
                { i: CalendarCheck, t: "Confirmed times", d: "Your service provider confirms the time before the job. You agree payment with them directly." },
                { i: Headset, t: "Problems handled by people", d: "Report an issue from any booking and our team steps in." },
              ].map(({ i: I, t, d }) => (
                <li key={t} className="flex gap-4 py-4">
                  <I className="mt-0.5 size-5 shrink-0" />
                  <div><div className="font-medium">{t}</div><p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{d}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <img src={providerImg} alt="A verified BlueLink electrician checking a job on a tablet" width={1280} height={960} loading="lazy" className="h-full min-h-64 w-full object-cover" />
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-3 px-4 pb-16 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:px-8 lg:pb-24">
        <div data-tour="home-provider-cta" className="rounded-2xl bg-ink p-6 text-ink-foreground sm:p-10">
          <div className="max-w-lg">
            <div className="text-xs font-medium uppercase tracking-wider text-ink-foreground/60">For service providers</div>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-4xl">Your skills, your hours, your clients.</h2>
            <p className="mt-3 text-ink-foreground/75">Whether you run a company or freelance in your spare time, list your services, set your price and areas, and take bookings directly. No agency fees.</p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {["Free to join", "Bookings and calendar in one place", "Verified badge", "See each client's rating first"].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 shrink-0" /> {f}</li>
              ))}
            </ul>
            <Button asChild size="lg" variant="secondary" className="mt-8">
              <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }}>Offer your services <ArrowRight className="size-4" /></Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-2xl border bg-card p-6 sm:p-8">
          <div>
            <span className="grid size-10 place-items-center rounded-lg border"><Gift className="size-5" /></span>
            <h3 className="mt-5 font-display text-xl font-semibold">Refer &amp; win AED 500</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Every service provider gets a personal referral link. When a new service provider joins with it, you <strong className="text-foreground">both</strong> get a free entry into the AED 500 raffle draw.
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-medium"><Ticket className="size-4" /> One entry per successful referral</div>
          </div>
          <Button asChild variant="outline" className="mt-6"><Link to="/referrals">How it works <ArrowRight className="size-4" /></Link></Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
