import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/empty-state";
import { Calendar, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard/client/overview")({
  staticData: { sitemap: false },
  component: ClientOverview,
});

function ClientOverview() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "there";
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Welcome back, {name}</h1>
          <p className="mt-1 text-muted-foreground">Here's what's happening with your bookings.</p>
        </div>
        <Button asChild size="lg"><Link to="/search">Find a service</Link></Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { k: "Upcoming", v: "0" },
          { k: "Completed", v: "0" },
          { k: "Favorites", v: "0" },
        ].map((s) => (
          <Card key={s.k} className="shadow-soft">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{s.k}</CardTitle></CardHeader>
            <CardContent><div className="font-display text-3xl font-bold">{s.v}</div></CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-4 font-display text-xl font-semibold">Upcoming bookings</h2>
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="Book a verified service provider to get started. Payments are held in escrow until you're happy."
          actionLabel="Find a service"
          actionHref="/search"
        />
      </div>

      <div>
        <h2 className="mb-4 font-display text-xl font-semibold">Recent activity</h2>
        <EmptyState
          icon={Search}
          title="Nothing here yet"
          description="Your searches and interactions will appear here."
        />
      </div>
    </div>
  );
}
