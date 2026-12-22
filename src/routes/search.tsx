import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EmptyState } from "@/components/empty-state";
import { AiSearch } from "@/components/ai-search";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { ProviderTypeBadge } from "@/components/provider-type-badge";
import { Avatar } from "@/components/home-avatar";
import { Search as SearchIcon, MapPin, Star, Crosshair, X, Map as MapIcon, List, SlidersHorizontal, BadgeCheck } from "lucide-react";
import { WorkersMap, type MapWorker } from "@/components/workers-map";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { detectLocation, formatKm, loadLocation, saveLocation, type Point } from "@/lib/geo";
import { UAE_AREAS, findArea } from "@/lib/uae-areas";
import { PROVIDER_TYPES, isProviderType } from "@/lib/provider-type";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  category: fallback(z.string().optional(), undefined).optional(),
  verified: fallback(z.boolean(), false).default(false),
  sort: fallback(z.enum(["rating", "price_low", "price_high", "distance"]), "rating").default("rating"),
  near: fallback(z.string().optional(), undefined).optional(),
  type: fallback(z.string().optional(), undefined).optional(),
});

export const Route = createFileRoute("/search")({
  staticData: { sitemap: true },
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Find a service — BlueLink" },
      { name: "description", content: "Describe what you need and find service providers across the UAE by service, area, rating, price and provider type." },
      { property: "og:title", content: "Find a service — BlueLink" },
      { property: "og:description", content: "Find companies and independent service providers across the UAE on BlueLink." },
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
  provider_type: string | null;
  company_name: string | null;
};

const PAGE_SIZE = 24;
const EMIRATES = Array.from(new Set(UAE_AREAS.map((a) => a.emirate)));
const SORTS = [
  { value: "rating", label: "Top rated" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "distance", label: "Nearest first" },
] as const;

function SearchPage() {
  const { q, category, verified, sort, near, type } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const [myLoc, setMyLoc] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => { setMyLoc(loadLocation()); }, []);

  const nearArea = findArea(near);
  // A chosen area wins over the device location.
  const loc: Point | null = nearArea ? { lat: nearArea.lat, lng: nearArea.lng } : myLoc;
  const providerType = isProviderType(type) ? type : null;

  type SearchParams = z.infer<typeof searchSchema>;
  const setParam = (patch: Partial<SearchParams>) =>
    navigate({ search: (prev: SearchParams) => ({ ...prev, ...patch }) });

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const p = await detectLocation();
      saveLocation(p);
      setMyLoc(p);
      setParam({ sort: "distance", near: undefined });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLocating(false);
    }
  };

  const clearLocation = () => {
    saveLocation(null);
    setMyLoc(null);
    setParam({ near: undefined, ...(sort === "distance" ? { sort: "rating" as const } : {}) });
  };

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    staleTime: 10 * 60_000,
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
    queryKey: ["workers-search", q, category, verified, sort, providerType, loc?.lat, loc?.lng, categories?.length],
    enabled: !category || !!categories,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<WorkerRow[]> => {
      let categoryIds: string[] | null = null;
      if (category) {
        const cat = (categories ?? []).find((c) => c.slug === category);
        if (!cat) return [];
        // include sub-categories when a parent service is selected
        categoryIds = [cat.id, ...(categories ?? []).filter((c) => c.parent_category_id === cat.id).map((c) => c.id)];
      }
      // Text, service, type, verified and distance filters all run in the database, one page at a time.
      const { data: rows, error } = await supabase.rpc("search_providers", {
        _q: q,
        ...(categoryIds ? { _category_ids: categoryIds } : {}),
        _verified: verified,
        _sort: sort === "distance" && !loc ? "rating" : sort,
        ...(loc ? { _lat: loc.lat, _lng: loc.lng } : {}),
        ...(providerType ? { _provider_type: providerType } : {}),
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
          name: w.company_name || w.full_name || "Service provider",
          lat: w.lat as number,
          lng: w.lng as number,
          radiusKm: w.radius_km,
          subtitle: [w.area_name, w.hourly_rate ? `AED ${w.hourly_rate}/hr` : null].filter(Boolean).join(" · "),
        })),
    [workers],
  );

  const selected = useMemo(() => (workers ?? []).find((w) => w.user_id === selectedId) ?? null, [workers, selectedId]);
  const activeFilters = [verified, !!providerType, !!loc, sort !== "rating"].filter(Boolean).length;

  const filterControls = (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-sm font-medium">Provider type</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip active={!providerType} onClick={() => setParam({ type: undefined })}>Any</Chip>
          {PROVIDER_TYPES.map((t) => (
            <Chip key={t.value} active={providerType === t.value} onClick={() => setParam({ type: t.value })}>{t.label}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium">Area</legend>
        <div className="mt-2 space-y-2">
          <AreaSelect value={near} onChange={(slug) => setParam({ near: slug, sort: "distance" })} />
          <div className="flex flex-wrap gap-2">
            <Chip active={!nearArea && !!myLoc} onClick={useMyLocation}><Crosshair className="size-3.5" /> {locating ? "Locating…" : "Use my location"}</Chip>
            {loc && <Chip active={false} onClick={clearLocation}><X className="size-3.5" /> Clear area</Chip>}
          </div>
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium">Sort by</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SORTS.filter((s) => s.value !== "distance" || loc).map((s) => (
            <Chip key={s.value} active={sort === s.value} onClick={() => setParam({ sort: s.value })}>{s.label}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium">Trust</legend>
        <div className="mt-2"><Chip active={verified} onClick={() => setParam({ verified: !verified })}><BadgeCheck className="size-3.5" /> Verified only</Chip></div>
      </fieldset>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-tabbar md:pb-0">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Find a service</h1>
          <p className="mt-2 text-muted-foreground">Describe the job, or browse services below. Companies and independent service providers across the UAE.</p>
          <AiSearch className="mt-5" tour="search-box" />
        </div>

        <div data-tour="search-filters" className="mt-8">
          <div className="scroll-row -mx-4 gap-2 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0" aria-label="Services">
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
            <div className="scroll-row -mx-4 mt-2 gap-2 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0" aria-label="More specific services">
              {children.map((c) => (
                <Chip key={c.id} subtle active={category === c.slug} onClick={() => setParam({ category: c.slug })}>{c.name}</Chip>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
            {/* Phones: one Filters button opening a bottom sheet. */}
            <Button variant="outline" size="sm" className="md:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal className="size-4" /> Filters{activeFilters > 0 ? ` · ${activeFilters}` : ""}
            </Button>
            {/* Larger screens: the same filters inline. */}
            <div className="hidden flex-wrap items-center gap-2 md:flex">
              <Chip active={!providerType} onClick={() => setParam({ type: undefined })}>Any provider</Chip>
              {PROVIDER_TYPES.map((t) => (
                <Chip key={t.value} active={providerType === t.value} onClick={() => setParam({ type: t.value })}>{t.short === "Company" ? "Companies" : "Independent freelancers"}</Chip>
              ))}
              <span className="mx-1 h-5 w-px bg-border" />
              <Chip active={verified} onClick={() => setParam({ verified: !verified })}><BadgeCheck className="size-3.5" /> Verified only</Chip>
              <div className="w-48"><AreaSelect value={near} compact onChange={(slug) => setParam({ near: slug, sort: "distance" })} /></div>
              {!nearArea && (
                <Chip active={!!myLoc} onClick={useMyLocation}><Crosshair className="size-3.5" /> {locating ? "Locating…" : myLoc ? "Near me" : "Use my location"}</Chip>
              )}
              {loc && <Chip active={false} onClick={clearLocation}><X className="size-3.5" /> Clear area</Chip>}
              <div className="w-44">
                <Select value={sort === "distance" && !loc ? "rating" : sort} onValueChange={(v) => setParam({ sort: v as SearchParams["sort"] })}>
                  <SelectTrigger className="h-9 rounded-full text-sm sm:h-9" aria-label="Sort by"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SORTS.filter((s) => s.value !== "distance" || loc).map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {q && (
              <Chip active onClick={() => setParam({ q: "" })}><X className="size-3.5" /> “{q.length > 28 ? q.slice(0, 28) + "…" : q}”</Chip>
            )}
            <div className="ms-auto flex overflow-hidden rounded-full border bg-card" role="group" aria-label="View">
              <button
                type="button"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={"flex min-h-11 items-center gap-1.5 px-4 text-sm font-medium transition-colors sm:min-h-9 " + (view === "list" ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <List className="size-4" /> List
              </button>
              <button
                type="button"
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
                className={"flex min-h-11 items-center gap-1.5 px-4 text-sm font-medium transition-colors sm:min-h-9 " + (view === "map" ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <MapIcon className="size-4" /> Map
              </button>
            </div>
          </div>
        </div>

        <ResponsiveSheet
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          title="Filters"
          footer={<Button className="w-full" onClick={() => setFiltersOpen(false)}>Show services</Button>}
        >
          {filterControls}
        </ResponsiveSheet>

        <div className="mt-6">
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
                    className="h-[60dvh] w-full overflow-hidden rounded-xl border md:h-[520px]"
                    onSelect={(id) => setSelectedId(id)}
                  />
                  {selected && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
                      <div>
                        <div className="font-semibold">{selected.company_name || selected.full_name || "Service provider"}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <Rating avg={selected.rating_avg} count={selected.rating_count} />
                          <span className="flex items-center gap-1"><MapPin className="size-3" />{selected.area_name}{selected.distance_km !== null ? ` · ${formatKm(selected.distance_km)}` : ""}</span>
                          {selected.hourly_rate && <span>AED {selected.hourly_rate}/hr</span>}
                        </div>
                      </div>
                      <Button asChild size="sm">
                        <Link to="/worker/$id" params={{ id: selected.user_id }}>View and book</Link>
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {view === "map" ? null : isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-xl border bg-card p-4">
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
                </div>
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
              title="No one matches all of that yet"
              description={
                loc && sort === "distance"
                  ? "No service providers cover that area yet. Clear the area to see everyone, or try a nearby one."
                  : "BlueLink is growing every week. Loosen a filter or try another service, and you'll likely find someone who can help."
              }
            >
              <Button variant="outline" onClick={() => navigate({ search: { q: "", sort: "rating", verified: false } })}>Clear all filters</Button>
            </EmptyState>
          ) : (
            <div data-tour="search-results" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map((w) => (
                <Link
                  key={w.user_id}
                  to="/worker/$id"
                  params={{ id: w.user_id }}
                  className="group flex flex-col rounded-xl border bg-card p-4 transition-colors hover:border-foreground/30"
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={w.full_name ?? "Service provider"} url={w.avatar_url} size="size-12" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold">{w.company_name || w.full_name || "Service provider"}</span>
                        {w.verification_status === "verified" && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified" />}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground"><Rating avg={w.rating_avg} count={w.rating_count} /></div>
                      <ProviderTypeBadge type={w.provider_type} className="mt-2" />
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {w.bio?.trim() || "Message this service provider to ask what they can do for you."}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3 text-sm">
                    <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" />
                      <span className="truncate">{w.area_name ? (w.distance_km !== null ? `${w.area_name} · ${formatKm(w.distance_km)}` : w.area_name) : "UAE"}</span>
                    </span>
                    {w.hourly_rate
                      ? <span className="shrink-0 font-semibold">AED {w.hourly_rate}<span className="font-normal text-muted-foreground">/hr</span></span>
                      : <span className="shrink-0 text-muted-foreground">Price on request</span>}
                  </div>
                </Link>
              ))}
            </div>
          )}
          {hasNextPage && !isLoading && view === "list" && (
            <div className="mt-6 flex justify-center">
              <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                {isFetchingNextPage ? "Loading…" : "Show more service providers"}
              </Button>
            </div>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

function Rating({ avg, count }: { avg: number | null; count: number | null }) {
  // New providers have no reviews: say so instead of showing "0.0 · 0 reviews".
  if (!count) return <span>New on BlueLink</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="size-3 fill-warning text-warning" /> {Number(avg ?? 0).toFixed(1)} · {count} review{count === 1 ? "" : "s"}
    </span>
  );
}

function AreaSelect({ value, onChange, compact = false }: { value: string | undefined; onChange: (slug: string) => void; compact?: boolean }) {
  return (
    <Select value={findArea(value)?.slug ?? ""} onValueChange={onChange}>
      <SelectTrigger className={compact ? "h-9 rounded-full text-sm sm:h-9" : ""} aria-label="Area"><SelectValue placeholder="Any area" /></SelectTrigger>
      <SelectContent className="max-h-72">
        {EMIRATES.map((e) => (
          <SelectGroup key={e}>
            <SelectLabel>{e}</SelectLabel>
            {UAE_AREAS.filter((a) => a.emirate === e).map((a) => <SelectItem key={a.slug} value={a.slug}>{a.name}</SelectItem>)}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

function Chip({ active, subtle = false, onClick, children }: { active: boolean; subtle?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors sm:min-h-9 " +
        (active
          ? subtle ? "border-primary bg-primary-soft text-primary" : "border-ink bg-ink text-ink-foreground"
          : "bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground")
      }
    >
      {children}
    </button>
  );
}
