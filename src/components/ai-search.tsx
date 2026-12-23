import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AI_QUERY_MAX } from "@/lib/ai-search";
import { UAE_AREAS, findArea } from "@/lib/uae-areas";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VoiceButton, VoiceStatus, spokenLanguage, useVoiceRequest } from "@/components/voice-request";
import { Button } from "@/components/ui/button";
import { Languages, Loader2 } from "lucide-react";

const EMIRATES = Array.from(new Set(UAE_AREAS.map((a) => a.emirate)));
const EXAMPLES = ["AC leaking in Marina", "Need a math tutor twice a week", "Deep clean 2BR apartment"];

/**
 * "What do you need help with today?" Takes typed or spoken words and an area, then
 * opens the search page, where the assistant picks the services (see `asked-services`).
 */
export function AiSearch({ className = "", tour, ask = "", near, busy = false }: {
  className?: string;
  tour: string;
  /** What was asked already, when this box sits on the search page. */
  ask?: string;
  near?: string | undefined;
  /** The assistant is still reading the last request. */
  busy?: boolean;
}) {
  const navigate = useNavigate();
  const [text, setText] = useState(ask);
  const [where, setWhere] = useState(findArea(near)?.slug ?? "");
  useEffect(() => { setText(ask); }, [ask]);
  useEffect(() => { setWhere(findArea(near)?.slug ?? ""); }, [near]);

  const run = (value: string) => {
    const words = value.trim().slice(0, AI_QUERY_MAX);
    if (busy) return;
    if (!words && !where) { document.getElementById(`${tour}-need`)?.focus(); return; }
    void navigate({
      to: "/search",
      search: { ...(words ? { ask: words } : {}), ...(where ? { near: where, sort: "distance" as const } : {}) },
    });
  };

  const voice = useVoiceRequest({ busy, onHeard: (words) => { setText(words); run(words); } });
  const heardIn = spokenLanguage(ask);
  return (
    <div className={className}>
      <form
        data-tour={tour}
        onSubmit={(e) => { e.preventDefault(); run(text); }}
        className="flex flex-col gap-1 rounded-[2rem] bg-card p-2.5 text-card-foreground shadow-lifted md:flex-row md:items-center"
      >
        <label htmlFor={`${tour}-need`} className="min-w-0 cursor-text rounded-[1.4rem] px-5 py-3 transition-colors focus-within:bg-surface md:flex-[5]">
          <span className="block text-[15px] font-semibold">What do you need help with today?</span>
          <input
            id={`${tour}-need`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={AI_QUERY_MAX}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="AC leaking, math tutor"
            className="mt-0.5 w-full bg-transparent text-xl outline-hidden placeholder:text-muted-foreground"
          />
        </label>
        <div className="min-w-0 rounded-[1.4rem] px-5 py-3 transition-colors focus-within:bg-surface md:flex-[2.4]">
          <label htmlFor={`${tour}-where`} className="block text-[15px] font-semibold">Where?</label>
          <Select value={where || "any"} onValueChange={(v) => setWhere(v === "any" ? "" : v)}>
            <SelectTrigger id={`${tour}-where`} className="mt-0.5 h-auto rounded-none border-0 bg-transparent p-0 text-xl focus:ring-0"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="any">Anywhere</SelectItem>
              {EMIRATES.map((e) => (
                <SelectGroup key={e}>
                  <SelectLabel>{e}</SelectLabel>
                  {UAE_AREAS.filter((a) => a.emirate === e).map((a) => <SelectItem key={a.slug} value={a.slug}>{a.name}</SelectItem>)}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex shrink-0 gap-2">
          <VoiceButton voice={voice} />
          <Button type="submit" size="lg" className="h-15 flex-1 rounded-[1.4rem] sm:h-15 md:flex-none" disabled={busy || voice.voice !== "idle"}>
            {busy && <Loader2 className="size-5 animate-spin" />}
            {busy ? "Searching…" : "Find services"}
          </Button>
        </div>
      </form>

      <VoiceStatus voice={voice} />

      {!ask && voice.voice === "idle" && (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 px-2">
          <span>Try</span>
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => { setText(example); run(example); }} className="min-h-10 font-semibold underline decoration-2 underline-offset-4 transition-colors hover:text-brand">
              {example}
            </button>
          ))}
        </div>
      )}

      {heardIn && <p className="mt-4 inline-flex items-center gap-1.5 px-2"><Languages className="size-4" /> Heard in {heardIn}</p>}
    </div>
  );
}
