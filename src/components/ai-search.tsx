import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { suggestServices } from "@/lib/ai-search.functions";
import { AI_QUERY_MAX, type ServiceSuggestion } from "@/lib/ai-search";
import { findArea } from "@/lib/uae-areas";
import { providerTypeLabel } from "@/lib/provider-type";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2, MapPin, Sparkles } from "lucide-react";

const EXAMPLES = ["AC leaking in Marina", "Need a math tutor twice a week", "Deep clean 2BR apartment"];

/**
 * "What do you need help with today?" Turns a plain sentence into suggested
 * services and filters, then opens the search with them filled in.
 */
export function AiSearch({ className = "", tour = "home-search" }: { className?: string; tour?: string }) {
  const navigate = useNavigate();
  const suggest = useServerFn(suggestServices);
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    staleTime: 10 * 60_000,
    queryFn: async () =>
      (await supabase.from("categories").select("id, name, slug, parent_category_id, sort_order").eq("is_active", true).order("sort_order")).data ?? [],
  });

  const keywordSearch = (q: string) => navigate({ to: "/search", search: { q } });

  const mutation = useMutation({
    mutationFn: (query: string) => suggest({ data: { query } }),
    onSuccess: (result, query) => {
      // Nothing recognised (or the assistant is unavailable): fall back to a plain keyword search.
      if (!result.suggestion || result.suggestion.categories.length === 0) void keywordSearch(query);
    },
    onError: (_error, query) => { void keywordSearch(query); },
  });

  const run = (value: string) => {
    const query = value.trim().slice(0, AI_QUERY_MAX);
    if (query.length < 3 || mutation.isPending) return;
    setAsked(query);
    mutation.mutate(query);
  };

  const suggestion: ServiceSuggestion | null =
    mutation.data?.suggestion && mutation.data.suggestion.categories.length > 0 ? mutation.data.suggestion : null;
  const nameOf = (slug: string) => categories?.find((c) => c.slug === slug)?.name ?? slug;
  const area = findArea(suggestion?.area);
  const filters = (category: string) => ({
    category,
    ...(suggestion?.area ? { near: suggestion.area, sort: "distance" as const } : {}),
    ...(suggestion?.providerType ? { type: suggestion.providerType } : {}),
    ...(suggestion?.verifiedOnly ? { verified: true } : {}),
  });

  return (
    <div className={className}>
      <form
        data-tour={tour}
        onSubmit={(e) => { e.preventDefault(); run(text); }}
        className="rounded-2xl border bg-card p-2 shadow-lifted focus-within:border-foreground/40"
      >
        <label htmlFor="ai-need" className="flex items-center gap-2 px-3 pt-2 text-xs font-medium text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" /> What do you need help with today?
        </label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <textarea
            id="ai-need"
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(text); } }}
            maxLength={AI_QUERY_MAX}
            placeholder="Describe it in your own words, e.g. “AC leaking in Marina”"
            className="min-h-14 flex-1 resize-none rounded-lg bg-transparent px-3 py-2 text-base outline-hidden placeholder:text-muted-foreground"
          />
          <Button type="submit" size="lg" className="shrink-0 rounded-xl" disabled={mutation.isPending || text.trim().length < 3}>
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {mutation.isPending ? "Matching…" : "Find services"}
          </Button>
        </div>
      </form>

      {!suggestion && !mutation.isPending && (
        <div className="scroll-row -mx-4 mt-3 gap-2 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <span className="hidden shrink-0 self-center text-sm text-muted-foreground sm:inline">Try:</span>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => { setText(example); run(example); }}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full border bg-card px-4 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground sm:min-h-9"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {mutation.isPending && <p className="mt-3 text-sm text-muted-foreground" role="status">Finding the right services for “{asked}”…</p>}

      {suggestion && (
        <div className="mt-3 rounded-2xl border bg-card p-4" role="status" aria-live="polite">
          <p className="text-sm font-medium">{suggestion.summary || `Here's what fits “${asked}”.`}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestion.categories.map((slug, i) => (
              <Link
                key={slug}
                to="/search"
                search={filters(slug)}
                className={"inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors sm:min-h-9 " + (i === 0 ? "border-primary bg-primary-soft text-primary" : "hover:border-foreground/30")}
              >
                {nameOf(slug)}
              </Link>
            ))}
          </div>
          {(area || suggestion.providerType || suggestion.verifiedOnly) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Filters filled in:</span>
              {area && <span className="inline-flex items-center gap-1"><MapPin className="size-3" /> Near {area.name}</span>}
              {suggestion.providerType && <span>{providerTypeLabel(suggestion.providerType, "label")}</span>}
              {suggestion.verifiedOnly && <span>Verified only</span>}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/search" search={filters(suggestion.categories[0] ?? "")}>
                Show matching services <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button variant="ghost" onClick={() => keywordSearch(asked)}>Search “{asked.length > 24 ? asked.slice(0, 24) + "…" : asked}” instead</Button>
          </div>
        </div>
      )}
    </div>
  );
}
