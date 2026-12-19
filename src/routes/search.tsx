import { createFileRoute } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search as SearchIcon, MapPin, Star, Crosshair, X, Search, Map as MapIcon, List } from "lucide-react";
import { WorkersMap, type MapWorker } from "@/components/workers-map";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { detectLocation, formatKm, loadLocation, saveLocation, type Point } from "@/lib/geo";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  category: fallback(z.string().optional(), undefined).optional(),
  verified: fallback(z.boolean(), false).default(false),
  sort: fallback(z.enum(["rating", "price_low", "price_high", "distance"]), "rating").default("rating"),
});

export const Route = createFileRoute("/search")({
  staticData: { sitemap: true },
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Find a service — BlueLink" },
      { name: "description", content: "Find verified service providers on BlueLink by trade, rating, price, and distance from you." },
      { property: "og:title", content: "Find a service — BlueLink" },
      { property: "og:description", content: "Find verified service providers on BlueLink." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  distance_km: number | null;
  area_name: string | null;
  lat: number | null;
  lng: number | null;
  radius_km: number | null;
};

const PAGE_SIZE = 24;

function SearchPage() {
  const { q, category, verified, sort } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const [loc, setLoc] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => { setLoc(loadLocation()); }, []);

  type SearchParams = z.infer<typeof searchSchema>;
  const setParam = (patch: Partial<SearchParams>) =>
    navigate({ search: (prev: SearchParams) => ({ ...prev, ...patch }) });

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const p = await detectLocation();
      saveLocation(p);
      setLoc(p);
      setParam({ sort: "distance" });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLocating(false);
    }
  };

  const clearLocation = () => { saveLocation(null); setLoc(null); if (sort === "distance") setParam({ sort: "rating" }); };

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      (await supabase.from("categories").select("id, name, slug, parent_category_id, sort_order").eq("is_active", true).order("sort_order")).data ?? [],
  });

  const parents = useMemo(() => (categories ?? []).filter((c) => !c.parent_category_id), [categories]);
  const activeCat = useMemo(() => (categories ?? []).find((c) => c.slug === category), [categories, category]);
  const children = useMemo(() => {
    if (!activeCat) return [];
    const parentId = activeCat.parent_category_id ?? activeCat.id;
    return (categories ?? []).filter((c) => c.parent_category_id === parentId);
  }, [categories, activeCat]);

  const {
    data: pages, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["workers-search", q, category, verified, sort, loc?.lat, loc?.lng, categories?.length],
    enabled: !category || !!categories,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<WorkerRow[]> => {
      let categoryIds: string[] | null = null;
      if (category) {
        const cat = (categories ?? []).find((c) => c.slug === category);
        if (!cat) return [];
        // include sub-categories when a parent trade is selected
        categoryIds = [cat.id, ...(categories ?? []).filter((c) => c.parent_category_id === cat.id).map((c) => c.id)];
      }
      // Text, service, verified and distance filters all run in the database, one page at a time.
      const { data: rows, error } = await supabase.rpc("search_providers", {
        _q: q,
        ...(categoryIds ? { _category_ids: categoryIds } : {}),
        _verified: verified,
        _sort: sort === "distance" && !loc ? "rating" : sort,
        ...(loc ? { _lat: loc.lat, _lng: loc.lng } : {}),
        _limit: PAGE_SIZE,
        _offset: pageParam,
      });
      if (error) throw error;
      return rows ?? [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < PAGE_SIZE ? undefined : allPages.reduce((n, p) => n + p.length, 0),
  });
  const workers = useMemo(() => {
    if (!pages) return undefined;
    const seen = new Set<string>();
    return pages.pages.flat().filter((w) => (seen.has(w.user_id) ? false : (seen.add(w.user_id), true)));
  }, [pages]);

  const mapWorkers: MapWorker[] = useMemo(
    () =>
      (workers ?? [])
        .filter((w) => w.lat !== null && w.lng !== null)
        .map((w) => ({
          id: w.user_id,
          name: w.full_name ?? "Service provider",
          lat: w.lat as number,
          lng: w.lng as number,
          radiusKm: w.radius_km,
          subtitle: [w.area_name, w.hourly_rate ? `$${w.hourly_rate}/hr` : null].filter(Boolean).join(" · "),
        })),
    [workers],
  );

  const selected = useMemo(() => (workers ?? []).find((w) => w.user_id === selectedId) ?? null, [workers, selectedId]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Search className="size-5" /></span>Find a service</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {q ? <>Results for "<span className="font-medium text-foreground">{q}</span>"</> : "Browse verified pros near you."}
            </p>
          </div>
          <form
            data-tour="search-box"
            className="flex w-full max-w-md items-center gap-2 rounded-xl border bg-card p-1.5 shadow-soft sm:w-auto"
            onSubmit={(e) => {
              e.preventDefault();
              const value = new FormData(e.currentTarget).get("q");
              setParam({ q: typeof value === "string" ? value : "" });
            }}
          >
            <SearchIcon className="ms-2 size-4 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Search skills, keywords…" className="border-0 shadow-none focus-visible:ring-0" />
            <Button type="submit" size="sm">Search</Button>
          </form>
        </div>

        <div data-tour="search-filters" className="mb-3 flex flex-wrap items-center gap-2">
          <Chip active={!category} onClick={() => setParam({ category: undefined })}>All services</Chip>
          {parents.map((c) => (
            <Chip
              key={c.id}
              active={activeCat?.id === c.id || activeCat?.parent_category_id === c.id}
              onClick={() => setParam({ category: c.slug })}
            >
              {c.name}
            </Chip>
          ))}
        </div>

        {children.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 border-s-2 ps-3">
            {children.map((c) => (
              <Chip key={c.id} active={category === c.slug} onClick={() => setParam({ category: c.slug })}>{c.name}</Chip>
            ))}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Chip active={verified} onClick={() => setParam({ verified: !verified })}>Verified only</Chip>
          <Chip active={sort === "rating"} onClick={() => setParam({ sort: "rating" })}>Top rated</Chip>
          <Chip active={sort === "price_low"} onClick={() => setParam({ sort: "price_low" })}>Price ↑</Chip>
          <Chip active={sort === "price_high"} onClick={() => setParam({ sort: "price_high" })}>Price ↓</Chip>
          {loc ? (
            <>
              <Chip active={sort === "distance"} onClick={() => setParam({ sort: "distance" })}>Nearest first</Chip>
              <button
                type="button"
                onClick={clearLocation}
                className="flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
              >
                <X className="size-3" /> Clear location
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              <Crosshair className="size-3" /> {locating ? "Locating…" : "Use my location"}
            </button>
          )}
          <div className="ms-auto flex overflow-hidden rounded-full border">
            <button
              type="button"
              onClick={() => setView("list")}
              className={"flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors " + (view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}
            >
              <List className="size-3" /> List
            </button>
            <button
              type="button"
              onClick={() => setView("map")}
              className={"flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors " + (view === "map" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}
            >
              <MapIcon className="size-3" /> Map
            </button>
          </div>
        </div>

        {view === "map" && !isLoading && (
          <div className="mb-6">
            {mapWorkers.length === 0 ? (
              <EmptyState
                icon={MapIcon}
                title="Nothing to map yet"
                description="None of these service providers have published a service area. Switch to the list view to browse them."
              />
            ) : (
              <>
                <WorkersMap
                  workers={mapWorkers}
                  center={loc}
                  showRadius
                  className="h-[520px] w-full"
                  onSelect={(id) => setSelectedId(id)}
                />
                {selected && (
                  <Card className="mt-3">
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div>
                        <div className="font-display font-semibold">{selected.full_name ?? "Service provider"}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Star className="size-3 fill-warning text-warning" />{selected.rating_avg?.toFixed?.(1) ?? "New"}</span>
                          <span className="flex items-center gap-1"><MapPin className="size-3" />{selected.area_name}{selected.distance_km !== null ? ` · ${formatKm(selected.distance_km)}` : ""}</span>
                          {selected.hourly_rate && <span>AED {selected.hourly_rate}/hr</span>}
                        </div>
                      </div>
                      <Button asChild size="sm">
                        <Link to="/worker/$id" params={{ id: selected.user_id }}>View profile</Link>
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        )}



        {view === "map" ? null : isLoading ? (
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
        ) : isError ? (
          <EmptyState
            icon={SearchIcon}
            title="Search isn't working right now"
            description="We couldn't load service providers. Please try again in a moment."
          />
        ) : !workers || workers.length === 0 ? (
          <EmptyState
            icon={SearchIcon}
            title="No service providers found"
            description={
              sort === "distance"
                ? "No service providers have a service area near you yet. Try clearing the location filter."
                : "Try a different search term or clear filters. As BlueLink grows, more verified service providers will appear here."
            }
          />
        ) : (
          <div data-tour="search-results" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                          <span className="font-display font-semibold">{w.full_name ?? "Service provider"}</span>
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
                        <MapPin className="size-3" />
                        {w.distance_km !== null ? `${w.area_name} · ${formatKm(w.distance_km)}` : "Nearby"}
                      </div>
                      {w.hourly_rate && <div className="font-display text-sm font-semibold">AED {w.hourly_rate}/hr</div>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
        {hasNextPage && !isLoading && (
          <div className="mt-6 flex justify-center">
            <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
              {isFetchingNextPage ? "Loading…" : "Show more service providers"}
            </Button>
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " +
        (active ? "border-primary bg-primary-soft text-primary" : "text-muted-foreground hover:bg-muted")
      }
    >
      {children}
    </button>
  );
}
