import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/site-header";
import {
  Search, Shield, Star, Zap, Wrench, Sparkles, Truck, Hammer, Paintbrush, Trees,
  Zap as ZapIcon, Refrigerator, Ruler, Wind, ArrowRight, CheckCircle2,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike,
  Home, MonitorSmartphone, Music, Briefcase, Package, Languages, Dumbbell,
  ClipboardList, ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset,
  Calculator, BookOpen, FlaskConical, Atom, Leaf, Palette, Video, Wallet, Tag,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BlueLink — Find a service" },
      { name: "description", content: "Find verified service providers near you, book a service and manage your jobs with BlueLink." },
      { property: "og:title", content: "BlueLink — Find a service" },
      { property: "og:description", content: "Find verified service providers near you, book a service and manage your jobs with BlueLink." },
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
  FlaskConical, Atom, Leaf, Palette, Video, Wallet,
};

/** Slug-keyed fallbacks so every service tile renders a real icon. */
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
};

export function categoryIcon(icon?: string | null, slug?: string | null) {
  return (icon ? ICON[icon] : undefined) ?? (slug ? SLUG_ICON[slug] : undefined) ?? Tag;
}

function Landing() {
  const { data: categories } = useQuery({
    queryKey: ["categories-home"],
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name, slug, icon")
        .is("parent_category_id", null)
        .order("sort_order")
        .limit(10);
      return data ?? [];
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, color-mix(in oklch, var(--color-primary) 22%, transparent) 0%, transparent 70%)",
          }}
        />
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
              <span className="inline-block size-1.5 rounded-full bg-success" />
              Verified service providers, secure payments
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
              Skilled help,{" "}
              <span className="bg-gradient-to-r from-primary to-[oklch(0.65_0.19_240)] bg-clip-text text-transparent">
                one tap away.
              </span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Book verified plumbers, electricians, cleaners, movers and more. Pay securely, track live, and review after the job.
            </p>

            <form
              className="mx-auto mt-8 flex w-full max-w-xl overflow-hidden rounded-2xl border bg-card p-1.5 shadow-lifted"
              onSubmit={(e) => {
                e.preventDefault();
                const q = (new FormData(e.currentTarget).get("q") as string) ?? "";
                window.location.href = `/search?q=${encodeURIComponent(q)}`;
              }}
            >
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="size-5 text-muted-foreground" />
                <Input
                  name="q"
                  placeholder="What do you need done? e.g. leaking sink"
                  className="border-0 shadow-none focus-visible:ring-0"
                />
              </div>
              <Button type="submit" size="lg" className="rounded-xl">
                Find a service
              </Button>
            </form>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2"><Shield className="size-4 text-primary" /> ID-verified</div>
              <div className="flex items-center gap-2"><Star className="size-4 text-primary" /> Rated by real clients</div>
              <div className="flex items-center gap-2"><Zap className="size-4 text-primary" /> Instant booking</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Popular services</h2>
            <p className="mt-1 text-sm text-muted-foreground">Trusted pros across every trade.</p>
          </div>
          <Link to="/search" className="hidden text-sm font-medium text-primary hover:underline sm:inline">See all →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {(categories ?? Array.from({ length: 10 }).map((_, i) => ({ id: String(i), name: "", slug: "", icon: null }))).map((c) => {
            const Icon = c.name ? categoryIcon(c.icon, c.slug) : null;
            return (
              <Link
                key={c.id}
                to="/search"
                search={{ category: c.slug || undefined }}
                className="group flex flex-col items-start gap-3 rounded-2xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lifted"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                  {Icon ? <Icon className="size-5" /> : <span className="block size-5 animate-pulse rounded bg-muted" />}
                </span>
                <span className="font-display font-semibold">
                  {c.name || <span className="inline-block h-4 w-24 animate-pulse rounded bg-muted" />}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-2xl font-bold sm:text-3xl">How BlueLink works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { t: "Search", d: "Browse verified service providers near you by trade, rating, and price." },
              { t: "Book", d: "Pick a time slot or request instant help. Pay securely — held in escrow." },
              { t: "Relax", d: "Track live status, chat, and release payment after you're happy." },
            ].map((s, i) => (
              <div key={s.t} className="rounded-2xl border bg-card p-6 shadow-soft">
                <div className="mb-4 grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground font-display font-bold">
                  {i + 1}
                </div>
                <h3 className="font-display text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust stats */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-3xl border bg-card p-8 shadow-lifted sm:grid-cols-3">
          {[
            { k: "10,000+", v: "Verified service providers" },
            { k: "150,000+", v: "Jobs completed" },
            { k: "4.9 / 5", v: "Average rating" },
          ].map((s) => (
            <div key={s.v} className="text-center">
              <div className="font-display text-3xl font-bold text-primary">{s.k}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Become a service provider */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-[oklch(0.5_0.2_260)] p-10 text-primary-foreground shadow-lifted">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold">Earn on your schedule</h2>
            <p className="mt-3 text-primary-foreground/85">
              Join thousands of skilled service providers on BlueLink. Set your own rates, choose your hours, get paid securely.
            </p>
            <ul className="mt-6 space-y-2 text-primary-foreground/90">
              {["Verified badge builds trust", "Weekly payouts", "Free to join"].map((f) => (
                <li key={f} className="flex items-center gap-2"><CheckCircle2 className="size-4" /> {f}</li>
              ))}
            </ul>
            <div className="mt-8">
              <Button asChild size="lg" variant="secondary" className="rounded-xl">
                <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
                  Become a service provider <ArrowRight className="ms-1 size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div>© {new Date().getFullYear()} BlueLink. All rights reserved.</div>
          <div className="flex flex-wrap justify-center gap-6">
            <Link to="/">Home</Link>
            <Link to="/search">Browse</Link>
            <Link to="/referrals">Refer &amp; win</Link>
            <Link to="/about">About us</Link>
            <Link to="/b2b">B2B</Link>
          </div>

        </div>
      </footer>
    </div>
  );
}
