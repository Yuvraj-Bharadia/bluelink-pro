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
  { icon: ShieldCheck, t: "Verified, not filtered", d: "Every service provider is identity-checked so trust doesn't cost a commission." },
  { icon: HeartHandshake, t: "No middlemen", d: "Service providers keep what they earn. Clients pay a fair, transparent price." },
  { icon: Globe2, t: "Built for migrants", d: "Multilingual, mobile-first, and designed for people paid by the hour." },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <Users className="size-3.5" /> About us
        </span>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Dignity in work begins with fair access to it.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          BlueLink is a UAE platform that connects blue-collar and migrant service providers directly to
          verified, fairly-paid jobs — removing the opaque, fee-charging intermediaries that
          dominate how this workforce finds work.
        </p>
      </section>

      {/* Mission & goals */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-soft">
            <CardContent className="p-8">
              <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Target className="size-5" /></div>
              <h2 className="mt-4 font-display text-2xl font-bold">Our mission</h2>
              <p className="mt-3 text-muted-foreground">
                To give every blue-collar and migrant service provider in the UAE a direct, dignified route to
                employment — one where they are found on merit, paid on time, and never charged a
                fee for the right to work.
              </p>
            </CardContent>
          </Card>
          <Card className="shadow-soft">
            <CardContent className="p-8">
              <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><ArrowRight className="size-5" /></div>
              <h2 className="mt-4 font-display text-2xl font-bold">Our goals</h2>
              <ul className="mt-3 space-y-2 text-muted-foreground">
                <li>• Onboard and verify service providers across every trade in the UAE.</li>
                <li>• Keep the platform free for service providers, forever.</li>
                <li>• Make transparent, on-time payment the default, not a promise.</li>
                <li>• Partner with employers and NGOs to reach service providers offline too.</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <h2 className="sr-only">Our values</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.t} className="rounded-2xl border bg-card p-6 shadow-soft">
              <v.icon className="size-5 text-primary" />
              <h3 className="mt-3 font-display text-lg font-semibold">{v.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Founders */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-bold">Meet the founders</h2>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <Card className="shadow-lifted">
            <CardContent className="p-8">
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-[oklch(0.5_0.2_260)] font-display text-2xl font-bold text-primary-foreground">
                  YB
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold">Yuvraj Bharadia</h3>
                  <div className="text-sm text-primary">Founder</div>
                </div>
              </div>
              <div className="mt-6 space-y-4 text-muted-foreground">
                <p>
                  Yuvraj Bharadia is the founder of BlueLink, a platform built to connect blue-collar and
                  migrant service providers in the UAE directly to fair, verified employment — reducing their
                  dependence on the opaque, fee-charging intermediaries who dominate how this workforce
                  finds jobs.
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
                  <div className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
                    <Bike className="size-4 text-primary" /> 80+ bicycles donated via Bikeford
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
                    <Globe2 className="size-4 text-primary" /> 7,500+ members, 100+ countries
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lifted">
            <CardContent className="p-8">
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted/50 font-display text-2xl font-bold text-muted-foreground">
                  AR
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold">Aditya Rathi</h3>
                  <div className="text-sm text-primary">Founder</div>
                </div>
              </div>
              <p className="mt-6 rounded-2xl border border-dashed bg-muted/40 p-5 text-sm text-muted-foreground">
                Aditya's full profile is on its way — his story, role and photo will appear here as
                soon as they're ready.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-br from-primary to-[oklch(0.5_0.2_260)] p-10 text-primary-foreground shadow-lifted">
          <div>
            <h2 className="font-display text-2xl font-bold">Want to build this with us?</h2>
            <p className="mt-2 text-primary-foreground/85">Partner, invest, or hire through BlueLink.</p>
          </div>
          <Button asChild size="lg" variant="secondary" className="rounded-xl">
            <Link to="/b2b">Partner with us <ArrowRight className="ms-1 size-4" /></Link>
          </Button>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
