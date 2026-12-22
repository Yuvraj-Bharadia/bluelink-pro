import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Bike, Globe2, HeartHandshake, ShieldCheck, Target, Users } from "lucide-react";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "About BlueLink — Fair, direct work for UAE service providers" },
      { name: "description", content: "BlueLink connects blue-collar and migrant service providers in the UAE directly to fair, verified employment. Meet the founders, Yuvraj Bharadia and Aditya Rathi, and our mission." },
      { property: "og:title", content: "About BlueLink — Fair, direct work for UAE service providers" },
      { property: "og:description", content: "Our mission, our goals, and the founder behind BlueLink." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const VALUES = [
  { icon: ShieldCheck, t: "Verified, not filtered", d: "Identity and document checks help clients choose service providers with confidence." },
  { icon: HeartHandshake, t: "No middlemen", d: "Clients and service providers connect directly and discuss the work together." },
  { icon: Globe2, t: "Built for migrants", d: "Multilingual, mobile-first, and designed for people offering local services." },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-[17px]">
      <SiteHeader tone="sky" />

      <div className="mb-16 bg-sky">
      <section className="mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 sm:pb-20 lg:px-8">
        <h1 className="max-w-4xl font-display text-[clamp(2.9rem,6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.04em]">
          Dignity in work begins with fair access to it.
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-snug">
          BlueLink is a UAE platform that connects blue-collar and migrant service providers directly to
          local service opportunities — making it easier for this workforce to find clients directly.
        </p>
      </section>
      </div>

      {/* Mission & goals */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="rounded-[2.25rem] bg-surface">
            <CardContent className="p-8">
              <Target className="size-8" strokeWidth={1.75} />
              <h2 className="mt-4 font-display text-2xl font-semibold">Our mission</h2>
              <p className="mt-3 text-muted-foreground">
                To give every blue-collar and migrant service provider in the UAE a direct, dignified route to
                employment — one where they are found on merit and connect directly with the people who need their services.
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-[2.25rem] bg-surface">
            <CardContent className="p-8">
              <ArrowRight className="size-8" strokeWidth={1.75} />
              <h2 className="mt-4 font-display text-2xl font-semibold">Our goals</h2>
              <ul className="mt-3 space-y-2 text-muted-foreground">
                <li>• Onboard and verify service providers across every trade in the UAE.</li>
                <li>• Keep the platform free for service providers, forever.</li>
                <li>• Make finding and arranging local services simple and transparent.</li>
                <li>• Partner with employers and NGOs to reach service providers offline too.</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <h2 className="sr-only">Our values</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.t} className="rounded-[2.25rem] bg-mint p-7">
              <v.icon className="size-5 " />
              <h3 className="mt-3 font-display text-lg font-semibold">{v.t}</h3>
              <p className="mt-2 text-muted-foreground">{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Founders */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">Meet the founders</h2>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <Card className="rounded-[2.25rem] bg-surface">
            <CardContent className="p-8">
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-[1.75rem] bg-sky font-display text-2xl font-semibold text-foreground">
                  YB
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold">Yuvraj Bharadia</h3>
                  <div className="text-muted-foreground">Founder</div>
                </div>
              </div>
              <div className="mt-6 space-y-4 text-muted-foreground">
                <p>
                  Yuvraj Bharadia is the founder of BlueLink, a platform built to connect blue-collar and
                  migrant service providers in the UAE directly to fair, verified employment — making it easier for this workforce to find clients directly.
                </p>
                <p>
                  His commitment to these service providers runs across everything he builds: he also founded
                  <span className="font-medium text-foreground"> Bikeford</span>, a grassroots initiative
                  that has repaired and donated over 80 bicycles to blue-collar service providers in the UAE to
                  ease their daily commute.
                </p>
                <p>
                  A Dubai-based student whose background spans economics and finance research — from
                  quantitative modelling to causal inference — Yuvraj is also the co-founder of the
                  <span className="font-medium text-foreground"> Youth Economy Lab</span>, a nonprofit
                  that has grown to over 7,500 members across 100+ countries.
                </p>
                <p className="text-foreground">
                  He builds BlueLink on a single conviction: that dignity in work begins with fair access
                  to it.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <div className="flex items-center gap-2 rounded-2xl bg-card px-4 py-2.5">
                    <Bike className="size-4 " /> 80+ bicycles donated via Bikeford
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl bg-card px-4 py-2.5">
                    <Globe2 className="size-4 " /> 7,500+ members, 100+ countries
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2.25rem] bg-surface">
            <CardContent className="p-8">
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-[1.75rem] bg-mango font-display text-2xl font-semibold text-foreground">
                  AR
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold">Aditya Rathi</h3>
                  <div className="text-muted-foreground">Founder</div>
                </div>
              </div>
              <p className="mt-6 rounded-2xl bg-card p-5 text-muted-foreground">
                Aditya's full profile is on its way — his story, role and photo will appear here as
                soon as they're ready.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0b5cff] p-8 text-white sm:p-12">
          <div>
            <h2 className="font-display text-2xl font-semibold">Want to build this with us?</h2>
            <p className="mt-2 ">Partner, invest, or hire through BlueLink.</p>
          </div>
          <Button asChild size="lg" variant="secondary" >
            <Link to="/b2b">Partner with us <ArrowRight className="ms-1 size-4" /></Link>
          </Button>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
