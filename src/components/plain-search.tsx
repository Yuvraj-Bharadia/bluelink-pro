import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { AI_QUERY_MAX } from "@/lib/ai-search";

/** The home page search: one box for any words. The search page reads them and shows the options. */
export function PlainSearch({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");

  return (
    <form
      role="search"
      data-tour="home-search"
      onSubmit={(e) => {
        e.preventDefault();
        const ask = text.trim();
        void navigate({ to: "/search", search: ask ? { ask } : {} });
      }}
      className={
        "flex items-center gap-2 rounded-[2rem] bg-card p-2.5 text-card-foreground shadow-lifted focus-within:ring-2 focus-within:ring-ring " +
        className
      }
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={AI_QUERY_MAX}
        autoComplete="off"
        enterKeyHint="search"
        aria-label="What do you need help with?"
        placeholder="What do you need help with?"
        className="h-15 min-w-0 flex-1 bg-transparent px-4 text-lg outline-hidden placeholder:text-muted-foreground sm:px-5 sm:text-2xl"
      />
      <button
        type="submit"
        aria-label="Search"
        className="inline-flex h-15 min-w-15 shrink-0 items-center justify-center gap-2 rounded-[1.4rem] bg-ink px-4 text-lg font-semibold text-ink-foreground transition-colors hover:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-8"
      >
        <Search className="size-6 sm:size-5" aria-hidden />
        <span className="hidden sm:inline">Search</span>
      </button>
    </form>
  );
}
