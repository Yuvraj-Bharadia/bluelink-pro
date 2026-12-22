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
    <div className="min-h-screen bg-background text-[17px]">
      <SiteHeader tone="sky" />

      <div className="mb-16 bg-sky">
      <section className="mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 sm:pb-20 lg:px-8">
        <h1 className="max-w-4xl font-display text-[clamp(2.9rem,6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.04em]">
          Bring a friend to BlueLink. Win AED 500.
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-snug">
          Every service provider on BlueLink has their own referral link. Each service provider who joins through it gives
          you a free ticket in our AED 500 raffle draw — and gives them one too.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" >
            <Link to="/dashboard/worker/referrals">Get my referral link</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }}>Join as a service provider</Link>
          </Button>
        </div>
      </section>
      </div>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Card key={s.t} className="shadow-soft">
              <CardContent className="p-7">
                <div className="flex items-center gap-3">
                  <s.icon className="size-8" strokeWidth={1.75} />
                  <span className="text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold">{s.t}</h2>
                <p className="mt-2 text-muted-foreground">{s.d}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="rounded-[2.25rem] bg-mango p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <Trophy className="size-6 " />
            <h2 className="font-display text-2xl font-semibold">The AED 500 raffle draw</h2>
          </div>
          <ul className="mt-4 space-y-2 ">
            <li>• One winner receives the AED 500 raffle prize.</li>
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
