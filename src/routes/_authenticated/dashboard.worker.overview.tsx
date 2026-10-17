import { createFileRoute, Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/empty-state";
import { Briefcase } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard/worker/overview")({
  staticData: { sitemap: false },
  component: WorkerOverview,
});

function WorkerOverview() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "there";
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Good day, {name}</h1>
          <p className="mt-1 text-muted-foreground">Manage your jobs and grow your business.</p>
        </div>
        <Button asChild variant="outline"><Link to="/dashboard/worker/profile">Edit profile</Link></Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { k: "Today", v: "0" },
          { k: "Pending", v: "0" },
          { k: "This week", v: "$0" },
          { k: "Rating", v: "—" },
        ].map((s) => (
          <Card key={s.k} className="shadow-soft">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{s.k}</CardTitle></CardHeader>
            <CardContent><div className="font-display text-3xl font-bold">{s.v}</div></CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-4 font-display text-xl font-semibold">Job requests</h2>
        <EmptyState
          icon={Briefcase}
          title="No requests yet"
          description="Complete your profile and get verified — clients will start finding you."
          actionLabel="Complete profile"
          actionHref="/dashboard/worker/profile"
        />
      </div>
    </div>
  );
}
