import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, Handshake, HeartHandshake, Mail, TrendingUp, Users, Sparkles } from "lucide-react";

const CONTACT_EMAIL = "yuvrajbharadia0@gmail.com";

export const Route = createFileRoute("/b2b")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "B2B & Partnerships — Join BlueLink" },
      { name: "description", content: "Partner with BlueLink: hire verified UAE service providers at scale, sponsor our mission, or invest in fair access to work for blue-collar and migrant service providers." },
      { property: "og:title", content: "B2B & Partnerships — Join BlueLink" },
      { property: "og:description", content: "Hire at scale, sponsor, or invest in BlueLink." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: B2BPage,
});

const TRACKS = [
  {
    icon: Building2,
    t: "Businesses hiring at scale",
    d: "Facilities, hospitality, construction, retail and events teams — source verified service providers on demand, with clear hourly rates and direct contact.",
    points: ["Bulk and recurring bookings", "Verified IDs and trade certifications", "Direct coordination with service providers"],
  },
  {
    icon: Handshake,
    t: "NGOs & community partners",
    d: "We work with labour-welfare groups, camps and community organisations to onboard service providers who would never find these jobs online.",
    points: ["Free onboarding drives", "Multilingual support", "Offline sign-up assistance"],
  },
  {
    icon: TrendingUp,
    t: "Investors & sponsors",
    d: "Back a platform tackling recruitment-fee exploitation in one of the world's largest migrant labour markets.",
    points: ["Marketplace connecting clients and service providers", "Mission-aligned unit economics", "UAE-first, GCC-scalable"],
  },
];

function B2BPage() {
  return (
    <div className="min-h-screen bg-background text-[17px]">
      <SiteHeader tone="sky" />

      <div className="mb-16 bg-sky">
      <section className="mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 sm:pb-20 lg:px-8">
        <h1 className="max-w-4xl font-display text-[clamp(2.9rem,6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.04em]">
          Join us in making work fair.
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-snug">
          BlueLink removes the middlemen between UAE service providers and the people who need them. Whether
          you hire at scale, run a community programme, or want to invest in the cause — there's a
          way in.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" >
            <a href={`mailto:${CONTACT_EMAIL}?subject=BlueLink%20partnership`}>
              <Mail className="me-2 size-4" /> Reach out to us
            </a>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to="/about">Our mission</Link>
          </Button>
        </div>
      </section>
      </div>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {TRACKS.map((t) => (
            <Card key={t.t} className="shadow-soft">
              <CardContent className="p-7">
                <t.icon className="size-8" strokeWidth={1.75} />
                <h2 className="mt-4 font-display text-xl font-semibold">{t.t}</h2>
                <p className="mt-2 text-muted-foreground">{t.d}</p>
                <ul className="mt-4 space-y-2 text-muted-foreground">
                  {t.points.map((p) => (
                    <li key={p} className="flex gap-2"><span aria-hidden>•</span> {p}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-[2.25rem] bg-mango p-8 sm:p-10 sm:grid-cols-3">
          {[
            { i: Users, k: "Verified workforce", v: "Identity and trade checks on every service provider" },
            { i: HeartHandshake, k: "Zero provider fees", v: "Service providers never pay to find a job" },
            { i: TrendingUp, k: "Transparent pricing", v: "Hourly rates set by service providers, visible upfront" },
          ].map((s) => (
            <div key={s.k}>
              <s.i className="size-5 " />
              <div className="mt-3 font-display text-lg font-semibold">{s.k}</div>
              <div className="mt-1 text-muted-foreground">{s.v}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-24 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">Let's talk</h2>
        <p className="mt-3 text-muted-foreground">
          Tell us who you are and what you're looking for. We reply to every serious enquiry.
        </p>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=BlueLink%20partnership`}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-4 text-lg font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
        >
          <Mail className="size-4" /> {CONTACT_EMAIL}
        </a>
        <p className="mt-3 text-xs text-muted-foreground">
          We'll move to a BlueLink domain address soon — this inbox is monitored in the meantime.
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}
