import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Copy, Gift, Share2, Ticket, Trophy, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/worker/referrals")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: 'Service provider referrals — BlueLink' },
    { name: 'description', content: 'Your BlueLink service provider referral link and entries.' },
    { property: 'og:title', content: 'Service provider referrals — BlueLink' },
    { property: 'og:description', content: 'Your BlueLink service provider referral link and entries.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: WorkerReferralsPage,
});

function WorkerReferralsPage() {
  const { user } = useAuth();

  const { data: code, isLoading: codeLoading } = useQuery({
    queryKey: ["my-referral-code", user?.id],
    enabled: !!user,
    staleTime: 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_referral_code");
      if (error) throw error;
      return data as string;
    },
  });

  const { data: referrals, isLoading: refLoading } = useQuery({
    queryKey: ["my-referrals", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_referrals");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: entries } = useQuery({
    queryKey: ["my-raffle-entries", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { count } = await supabase
        .from("raffle_entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id);
      return count ?? 0;
    },
  });

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const link = code ? `${origin}/auth?mode=signup&role=worker&ref=${code}` : "";

  async function copy() {
    await navigator.clipboard.writeText(link);
    toast.success("Referral link copied");
  }

  async function share() {
    const text = `Join me on BlueLink and find fair, verified work in the UAE: ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Join BlueLink", text, url: link });
        return;
      } catch {
        /* user cancelled */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="shrink-0 grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Gift className="size-5" /></div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Refer & win</h1>
          <p className="text-sm text-muted-foreground">Share your link — every service provider who joins gets you a ticket in the AED 500 draw.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="shadow-soft"><CardContent className="p-6">
          <Users className="size-5 text-primary" />
          <div className="mt-3 font-display text-3xl font-semibold">{referrals?.length ?? 0}</div>
          <div className="text-sm text-muted-foreground">Service providers referred</div>
        </CardContent></Card>
        <Card className="shadow-soft"><CardContent className="p-6">
          <Ticket className="size-5 text-primary" />
          <div className="mt-3 font-display text-3xl font-semibold">{entries ?? 0}</div>
          <div className="text-sm text-muted-foreground">Raffle entries</div>
        </CardContent></Card>
        <Card className="shadow-soft"><CardContent className="p-6">
          <Trophy className="size-5 text-primary" />
          <div className="mt-3 font-display text-3xl font-semibold">AED 500</div>
          <div className="text-sm text-muted-foreground">Prize for one winner</div>
        </CardContent></Card>
      </div>

      <Card className="shadow-soft">
        <CardContent className="p-6">
          <h2 className="font-display text-lg font-semibold">Your referral link</h2>
          {codeLoading ? (
            <Skeleton className="mt-4 h-10 w-full" />
          ) : (
            <>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Input readOnly value={link} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
                <div className="flex gap-2">
                  <Button onClick={copy}><Copy className="me-2 size-4" /> Copy</Button>
                  <Button variant="outline" onClick={share}><Share2 className="me-2 size-4" /> Share</Button>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Your code: <span className="font-mono font-semibold text-foreground">{code}</span> — new service providers can also type it during sign-up.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-soft">
        <CardContent className="p-6">
          <h2 className="font-display text-lg font-semibold">People you referred</h2>
          {refLoading ? (
            <div className="mt-4 space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : !referrals || referrals.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No referrals yet. Share your link to get your first raffle entry.</p>
          ) : (
            <div className="mt-4 divide-y">
              {referrals.map((r, i) => (
                <div key={i} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium">{r.referee_name}</div>
                    <div className="text-xs text-muted-foreground">Joined {new Date(r.joined_at).toLocaleDateString()}</div>
                  </div>
                  <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">1 entry</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
