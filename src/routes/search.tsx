import { createFileRoute } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "@tanstack/react-router";
import { Search as SearchIcon, MapPin, Star } from "lucide-react";
import { Input } from "@/components/ui/input";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  category: fallback(z.string().optional(), undefined).optional(),
});

export const Route = createFileRoute("/search")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Browse workers — BlueLink" },
      { name: "description", content: "Search verified workers on BlueLink by trade, rating, and location." },
      { property: "og:title", content: "Browse workers — BlueLink" },
      { property: "og:description", content: "Search verified workers on BlueLink." },
    ],
  }),
  component: SearchPage,
});

type WorkerRow = {
  user_id: string;
  bio: string | null;
  hourly_rate: number | null;
  rating_avg: number | null;
  rating_count: number | null;
  verification_status: string | null;
  full_name: string | null;
  avatar_url: string | null;
};

function SearchPage() {
  const { q, category } = Route.useSearch();

  const { data: workers, isLoading } = useQuery({
    queryKey: ["workers-search", q, category],
    queryFn: async (): Promise<WorkerRow[]> => {
      let query = supabase
        .from("workers")
        .select("user_id, bio, hourly_rate, rating_avg, rating_count, verification_status")
        .limit(24);
      if (q) query = query.ilike("bio", `%${q}%`);
      const { data: ws } = await query;
      if (!ws || ws.length === 0) return [];
      const ids = ws.map((w) => w.user_id);
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", ids);
      const map = new Map((profs ?? []).map((p) => [p.id, p]));
      return ws.map((w) => ({
        ...w,
        full_name: map.get(w.user_id)?.full_name ?? null,
        avatar_url: map.get(w.user_id)?.avatar_url ?? null,
      }));
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold">Find a worker</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {q ? <>Results for "<span className="font-medium text-foreground">{q}</span>"</> : "Browse verified pros near you."}
            </p>
          </div>
          <form className="flex w-full max-w-md items-center gap-2 rounded-xl border bg-card p-1.5 shadow-soft sm:w-auto">
            <SearchIcon className="ms-2 size-4 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Search skills, keywords…" className="border-0 shadow-none focus-visible:ring-0" />
          </form>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="size-12 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/2 rounded bg-muted" />
                      <div className="h-3 w-1/3 rounded bg-muted" />
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-3 w-full rounded bg-muted" />
                    <div className="h-3 w-4/5 rounded bg-muted" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !workers || workers.length === 0 ? (
          <EmptyState
            icon={SearchIcon}
            title="No workers found"
            description="Try a different search term or clear filters. As BlueLink grows, more verified workers will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workers.map((w) => (
              <Link key={w.user_id} to="/worker/$id" params={{ id: w.user_id }}>
                <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-lifted">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3">
                      <div className="grid size-12 place-items-center rounded-full bg-primary-soft font-display font-bold text-primary">
                        {(w.full_name ?? "?").slice(0, 1).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-semibold">{w.full_name ?? "Worker"}</span>
                          {w.verification_status === "verified" && <Badge variant="secondary" className="text-xs">Verified</Badge>}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <Star className="size-3 fill-warning text-warning" />
                          {w.rating_avg?.toFixed?.(1) ?? "New"} · {w.rating_count ?? 0} reviews
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{w.bio ?? "No bio yet."}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" /> Nearby
                      </div>
                      {w.hourly_rate && <div className="font-display text-sm font-semibold">${w.hourly_rate}/hr</div>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
