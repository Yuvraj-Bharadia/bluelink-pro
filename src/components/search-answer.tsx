import { Loader2 } from "lucide-react";
import type { ServiceSuggestion } from "@/lib/ai-search";

const option =
  "inline-flex min-h-12 items-center rounded-2xl px-5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ";

const wordLink =
  "min-h-12 px-1 text-[15px] font-semibold underline decoration-2 underline-offset-4 transition-colors hover:text-brand sm:px-3 sm:text-[17px]";

/** The assistant's reply on the search page: what it understood and the services to choose from. */
export function SearchAnswer({
  ask,
  reading,
  suggestion,
  category,
  nameOf,
  onPick,
  onWords,
  onBrowse,
}: {
  ask: string;
  reading: boolean;
  suggestion: ServiceSuggestion | null;
  category: string | undefined;
  nameOf: (slug: string) => string;
  onPick: (slug: string) => void;
  onWords: () => void;
  onBrowse: () => void;
}) {
  if (reading) {
    return (
      <p className="mt-6 flex items-center gap-3 px-2 text-lg" role="status">
        <Loader2 className="size-5 shrink-0 animate-spin" aria-hidden /> Finding the right people
        for “{ask}”…
      </p>
    );
  }
  // A shared or reloaded link already has its filters, so there is only the chosen service to show.
  const slugs = suggestion?.categories ?? [];
  const options = category && !slugs.includes(category) ? [category, ...slugs] : slugs;

  return (
    <div className="mt-6 px-2" role="status" aria-live="polite">
      <p className="max-w-3xl font-display text-2xl font-semibold leading-snug tracking-tight">
        {options.length === 0
          ? `We looked for “${ask}” in names, services and descriptions.`
          : suggestion?.summary || `Here's who can help with “${ask}”.`}
      </p>
      {options.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {options.map((slug) => (
            <button
              key={slug}
              type="button"
              aria-pressed={slug === category}
              onClick={() => onPick(slug)}
              className={
                option +
                (slug === category
                  ? "bg-ink text-ink-foreground"
                  : "bg-card text-card-foreground hover:bg-mango")
              }
            >
              {nameOf(slug)}
            </button>
          ))}
          <button type="button" onClick={onWords} aria-pressed={!category} className={wordLink}>
            Search these exact words
          </button>
          <button type="button" onClick={onBrowse} className={wordLink}>
            See all services
          </button>
        </div>
      )}
    </div>
  );
}
