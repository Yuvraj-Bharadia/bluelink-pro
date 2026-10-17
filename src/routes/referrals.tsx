import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Gift, Link2, Share2, Ticket, Trophy, UserPlus } from "lucide-react";

export const Route = createFileRoute("/referrals")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Refer a service provider, win AED 500 — BlueLink" },
      { name: "description", content: "BlueLink service providers get a personal referral link. Every service provider who joins with it earns you a free entry into the AED 500 raffle draw." },
      { property: "og:title", content: "Refer a service provider, win AED 500 — BlueLink" },
      { property: "og:description", content: "Share your link, earn raffle entries, win AED 500." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReferralsPage,
});

const STEPS = [
  { icon: Link2, t: "Get your link", d: "Every verified BlueLink service provider gets a personal referral link in their dashboard." },
  { icon: Share2, t: "Share it", d: "Send it on WhatsApp to friends and colleagues looking for work." },
  { icon: UserPlus, t: "They join", d: "When they sign up as a service provider using your link, we track it automatically." },
  { icon: Ticket, t: "You get an entry", d: "Each successful referral is one free ticket into the AED 500 raffle draw." },
];

function ReferralsPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <Gift className="size-3.5" /> Service provider referral programme
        </span>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Bring a friend to BlueLink. Win AED 500.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Every service provider on BlueLink has their own referral link. Each service provider who joins through it gives
          you a free ticket in our AED 500 raffle draw — and gives them one too.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="rounded-xl">
            <Link to="/dashboard/worker/referrals">Get my referral link</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-xl">
            <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }}>Join as a service provider</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Card key={s.t} className="shadow-soft">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><s.icon className="size-5" /></div>
                  <span className="text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold">{s.t}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="rounded-3xl border bg-card p-8 shadow-lifted">
          <div className="flex items-center gap-3">
            <Trophy className="size-6 text-primary" />
            <h2 className="font-display text-2xl font-bold">The AED 500 raffle draw</h2>
          </div>
          <ul className="mt-4 space-y-2 text-muted-foreground">
            <li>• One winner takes AED 500, paid into their BlueLink wallet.</li>
            <li>• Unlimited entries — every service provider you refer is another ticket.</li>
            <li>• Referred service providers get one entry too, just for joining.</li>
            <li>• Referrals only count when the new service provider signs up with your link and creates a service provider account.</li>
            <li>• BlueLink is always free for service providers — referrals never cost anything.</li>
          </ul>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
