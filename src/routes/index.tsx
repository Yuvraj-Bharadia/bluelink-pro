import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PlainSearch } from "@/components/plain-search";
import { ProviderCard } from "@/components/provider-card";
import { ServiceArt, type ServicePicture } from "@/components/brand/service-art";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import plumberImg from "@/assets/hero-plumber.jpg";
import electricianImg from "@/assets/hero-electrician.jpg";
import providerImg from "@/assets/provider-pro.jpg";
import {
  Search, Wrench, SprayCan, Truck, Hammer, Paintbrush, Trees, Zap as ZapIcon, Refrigerator, Ruler, Wind, ArrowRight, Check,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike, Home, MonitorSmartphone, Music, Briefcase, Package,
  Languages, Dumbbell, ClipboardList, ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset, Calculator, BookOpen, FlaskConical,
  Atom, Leaf, Palette, Video, Wallet, Tag, ChefHat, UtensilsCrossed,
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
  Wrench, Zap: ZapIcon, Sparkles: SprayCan, Truck, Hammer, Paintbrush, Trees, Refrigerator, Ruler, Wind,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike, Home,
  MonitorSmartphone, Music, Briefcase, Package, Languages, Dumbbell, ClipboardList,
  ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset, Calculator, BookOpen,
  FlaskConical, Atom, Leaf, Palette, Video, Wallet, UtensilsCrossed, ChefHat,
};

const SLUG_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  babysitting: Baby, childcare: Baby, "pet-sitting": Dog, "dog-walking": Dog,
  "event-assistance": PartyPopper, "event-staffing": Users, "fitness-coaching": Dumbbell,
  "tech-support-general": MonitorSmartphone, "computer-setup": Laptop, "device-setup": MonitorSmartphone,
  "cleaning-service": SprayCan, "elderly-assistance": HeartHandshake, "personal-assistance": HeartHandshake,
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

// The six services people ask for most get a picture; every other service follows as a link.
const PICTURED: { slug: string; title: string; sub: string; picture: ServicePicture; tint: string; wide?: boolean }[] = [
  { slug: "ac-hvac", title: "Fix the AC", sub: "Leaks, servicing and repairs", picture: "ac", tint: "bg-sky", wide: true },
  { slug: "cleaning", title: "Clean", sub: "Homes and offices", picture: "clean", tint: "bg-mint" },
  { slug: "academic-tutoring", title: "Learn", sub: "Tutors and exam prep", picture: "learn", tint: "bg-mango" },
  { slug: "childcare-family", title: "Childcare", sub: "Babysitting and family help", picture: "childcare", tint: "bg-rose" },
  { slug: "moving", title: "Move", sub: "Moving and delivery", picture: "move", tint: "bg-mint" },
  { slug: "creative-media", title: "Take photos", sub: "Photography, video and design", picture: "photos", tint: "bg-rose", wide: true },
];

const h2 = "font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] sm:text-5xl lg:text-6xl";
const wrap = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const more = "inline-flex min-h-11 items-center gap-1.5 text-lg font-semibold underline decoration-2 underline-offset-[6px] transition-colors hover:text-brand";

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

  const others = (categories ?? []).filter((c) => !PICTURED.some((p) => p.slug === c.slug));

  return (
    <div className="min-h-screen bg-background text-[17px]">
      <SiteHeader tone="sky" />

      <section className="bg-sky pb-12 sm:pb-14">
        <div className={wrap}>
          <div className="flex items-center gap-10">
            <div className="min-w-0 flex-1 pb-9 pt-7 sm:pt-10 lg:pb-12">
              <h1 className="font-display text-[clamp(3.1rem,7.2vw,5.9rem)] font-semibold leading-[0.95] tracking-[-0.045em]">
                Tell us the job. You choose who comes.
              </h1>
              <p className="mt-6 max-w-[31rem] text-xl leading-snug sm:text-[1.35rem]">
                Companies and independent service providers across the UAE, for your home, family and business. Book in three steps, with no account needed.
              </p>
            </div>
            <div className="relative hidden h-[29.5rem] w-[31.5rem] shrink-0 lg:block">
              <img src={plumberImg} alt="A plumber at work" width={550} height={530} fetchPriority="high" className="absolute left-0 top-0 h-[20.6rem] w-[17rem] rounded-[5.75rem] object-cover object-right" />
              <img src={electricianImg} alt="An electrician at work" width={520} height={480} className="absolute -bottom-3 -right-3 box-content h-[20.6rem] w-[17rem] rounded-[6.25rem] border-[12px] border-sky object-cover object-[38%_50%]" />
            </div>
          </div>
          <PlainSearch className="relative z-10" />
          <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-1 px-2">
            <li className="font-semibold">We are launching soon</li>
            <li>Verified badges after document checks</li>
            <li>Reviews only from completed bookings</li>
          </ul>
        </div>
      </section>

      <section className={wrap + " pt-16 sm:pt-24"}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 className={h2}>What's the job?</h2>
            <p className="mt-3 text-lg text-muted-foreground">Not sure what it's called? Describe it above instead.</p>
          </div>
          <Link to="/search" className={more}>All services</Link>
        </div>
        <div data-tour="home-categories">
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {PICTURED.map((p) => (
              <Link
                key={p.slug}
                to="/search"
                search={{ category: p.slug }}
                className={`group flex min-h-56 gap-4 rounded-[2.1rem] p-5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-60 sm:p-6 ${p.tint} ${p.wide ? "col-span-2 flex-row-reverse items-center" : "flex-col"}`}
              >
                <ServiceArt picture={p.picture} className={"transition-transform duration-300 ease-out group-hover:scale-[1.07] " + (p.wide ? "min-w-0 flex-1" : "h-32 w-full")} />
                <span className={"min-w-0 " + (p.wide ? "flex-1 self-end" : "mt-auto")}>
                  <span className="block font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{p.title}</span>
                  <span className="mt-1 block leading-snug">{p.sub}</span>
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {others.map((c) => {
              const Icon = categoryIcon(c.icon, c.slug);
              return (
                <Link key={c.id} to="/search" search={{ category: c.slug }} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-surface px-4 font-medium transition-colors hover:bg-sky">
                  <Icon className="size-[1.15em]" aria-hidden /> {c.name}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className={wrap + " pt-20 sm:pt-28"}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 className={h2}>Service providers people trust</h2>
            <p className="mt-3 text-lg text-muted-foreground">Rated by clients after completed bookings.</p>
          </div>
          <Link to="/search" className={more}>See all service providers</Link>
        </div>
        {featured && featured.length === 0 ? (
          <div className="mt-8 rounded-[2.5rem] bg-mango p-8 sm:p-12">
            <p className="font-display text-3xl font-semibold tracking-tight">The first service providers are setting up their profiles.</p>
            <p className="mt-2 max-w-xl text-lg">Offer a service yourself and be one of the first people clients see.</p>
            <Button asChild size="lg" className="mt-6"><Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }}>Offer your services</Link></Button>
          </div>
        ) : (
          <div data-tour="home-providers" className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {featured
              ? featured.map((w) => (
                  <ProviderCard key={w.user_id} provider={{ ...w, full_name: w.p?.full_name, avatar_url: w.p?.avatar_url, place: w.area ?? "UAE" }} />
                ))
              : Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-[2.5rem] bg-surface" />)}
          </div>
        )}
      </section>

      <section className="mt-20 bg-[#0b5cff] text-white sm:mt-28">
        <div className={wrap + " py-16 sm:py-24"}>
          <h2 className={h2}>Booked in three steps</h2>
          <p className="mt-4 max-w-2xl text-lg">No sign-up wall. Add an account later if you want to keep your bookings in one place.</p>
          <ol data-tour="home-how" className="mt-10">
            {[
              { q: "What?", t: "Pick the service", d: "Describe the job or browse, then choose the service and any add-ons you need." },
              { q: "When?", t: "Choose a date and time", d: "See the open times a service provider has published, or suggest your own." },
              { q: "Who and where?", t: "Add your details", d: "Your name, WhatsApp number and area. The service provider confirms and messages you." },
            ].map(({ q, t, d }) => (
              <li key={q} className="grid gap-x-10 gap-y-2 border-t-2 border-white/35 py-6 sm:py-7 md:grid-cols-[5fr_7fr] md:items-center">
                <span className="font-display text-[clamp(2.6rem,5vw,4rem)] font-semibold leading-none tracking-[-0.04em]">{q}</span>
                <span>
                  <span className="block font-display text-2xl font-medium leading-tight tracking-tight text-[#ffc866] sm:text-[2rem]">{t}</span>
                  <span className="mt-1.5 block max-w-xl text-lg">{d}</span>
                </span>
              </li>
            ))}
          </ol>
          <Button asChild size="lg" className="mt-6 bg-white text-[#0a1f44] hover:bg-[#ffc866] dark:hover:text-[#0a1f44]"><Link to="/search">Start a booking</Link></Button>
        </div>
      </section>

      <section className={wrap + " py-20 sm:py-28"}>
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 className={h2}>Know who you're booking</h2>
            <p className="mt-4 text-lg text-muted-foreground">Every service provider says whether they're a registered company or an independent freelancer, so households and businesses can choose what suits them.</p>
          </div>
          <div>
            {[
              { type: "company", t: "Registered companies and agencies", d: "Licensed maintenance, cleaning, tutoring and other service businesses with their own teams.", cta: "Browse companies" },
              { type: "freelancer", t: "Independent freelancers", d: "Individuals offering their skills in their own time, including dependent-visa holders doing permitted freelance work.", cta: "Browse independent freelancers" },
            ].map(({ type, t, d, cta }) => (
              <Link key={type} to="/search" search={{ type }} className="group block border-t-2 py-7 first:border-t-0 first:pt-1 lg:first:pt-2">
                <h3 className="font-display text-3xl font-semibold tracking-tight">{t}</h3>
                <p className="mt-2 max-w-xl text-lg text-muted-foreground">{d}</p>
                <span className="mt-3 inline-flex items-center gap-2 text-lg font-semibold underline decoration-2 underline-offset-[6px] group-hover:text-brand">{cta} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </div>
        <img src={providerImg} alt="A verified BlueLink electrician checking a job on a tablet" width={1280} height={960} loading="lazy" className="mt-12 aspect-[4/3] w-full rounded-[3.25rem] object-cover object-[50%_22%] sm:aspect-[21/9]" />

        <div className="mt-20 sm:mt-28">
          <h2 className={h2}>Trust that goes both ways</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Inviting someone into your home takes trust. So does turning up at a stranger's door.</p>
          <div className="mt-9 grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col rounded-[3.25rem] bg-sky p-7 sm:p-12">
              <h3 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">When you open the door</h3>
              <ul className="mt-6 grid gap-5 text-lg">
                {[
                  { t: "Identity and document checks", d: "Service providers upload ID and certificates. Our team reviews them before a verified badge appears." },
                  { t: "Clients rate services, services rate clients", d: "After a completed booking both sides leave a rating, so good clients and good service providers find each other." },
                  { t: "Confirmed times", d: "Your service provider confirms the time before the job, so you both know when to expect it." },
                  { t: "Problems handled by people", d: "Report an issue from any booking and our team steps in." },
                ].map(({ t, d }) => <Tick key={t}><strong className="font-semibold">{t}.</strong> {d}</Tick>)}
              </ul>
            </div>
            <div data-tour="home-provider-cta" className="flex flex-col items-start overflow-hidden rounded-[3.25rem] bg-mango">
              <div className="flex flex-1 flex-col items-start p-7 sm:p-12">
                <h3 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Your skills, your hours, your clients.</h3>
                <p className="mt-4 text-lg">Whether you run a company or freelance in your spare time, list your services, set your price and areas, and take bookings directly. No agency fees.</p>
                <ul className="mt-5 grid gap-x-6 gap-y-2.5 text-lg sm:grid-cols-2">
                  {["Free to join", "Bookings and calendar in one place", "Verified badge", "See each client's rating first"].map((f) => <Tick key={f}>{f}</Tick>)}
                </ul>
                <Button asChild size="lg" className="mt-8 lg:mt-auto"><Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }}>Offer your services</Link></Button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Refer &amp; win AED 500</h2>
            <p className="mt-2 text-lg text-muted-foreground">
              Every service provider gets a personal referral link. When a new service provider joins with it, you <strong className="font-semibold text-foreground">both</strong> get a free entry into the AED 500 raffle draw. One entry per successful referral.
            </p>
          </div>
          <Link to="/referrals" className={more}>How it works</Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Tick({ children }: { children: React.ReactNode }) {
  return <li className="flex gap-3"><Check className="mt-1 size-5 shrink-0" strokeWidth={2.75} aria-hidden /><span>{children}</span></li>;
}
