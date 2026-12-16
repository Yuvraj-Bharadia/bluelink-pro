import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, GraduationCap, Loader2, Square, Volume2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  TUTORIAL_LANGS,
  TUTORIAL_TOURS,
  TUTORIAL_UI,
  isTutorialLang,
  tutorialTourForPath,
  type TutorialLang,
  type TutorialStep,
  type TutorialTourId,
} from "@/lib/tutorial-content";

const START_EVENT = "bluelink:tutorial-start";
const LANG_KEY = "bluelink-tutorial-lang";

type Box = { top: number; left: number; width: number; height: number };

function visibleTarget(name: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

export function TutorialButton({ className }: { className?: string }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={className}
      onClick={() => window.dispatchEvent(new Event(START_EVENT))}
    >
      <GraduationCap className="size-4" />
      <span className="hidden sm:inline">Tutorial</span>
      <span className="sr-only sm:hidden">Tutorial</span>
    </Button>
  );
}

export function Tutorial() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [tour, setTour] = useState<TutorialTourId | null>(null);
  const [steps, setSteps] = useState<TutorialStep[]>([]);
  const [index, setIndex] = useState(0);
  const [lang, setLang] = useState<TutorialLang>("en");
  const [box, setBox] = useState<Box | null>(null);
  const [cardHeight, setCardHeight] = useState(220);
  const [audio, setAudio] = useState<"idle" | "loading" | "playing">("idle");
  const cardRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLAudioElement | null>(null);

  const step = tour ? steps[index] : undefined;
  const t = (key: keyof typeof TUTORIAL_UI) => TUTORIAL_UI[key][lang];
  const langInfo = TUTORIAL_LANGS.find((l) => l.code === lang) ?? TUTORIAL_LANGS[0];

  const stopAudio = useCallback(() => {
    const player = playerRef.current;
    if (player) {
      player.onended = null;
      player.onerror = null;
      player.onplaying = null;
      player.pause();
      playerRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setAudio("idle");
  }, []);

  const close = useCallback(() => {
    stopAudio();
    setTour(null);
    setBox(null);
  }, [stopAudio]);

  useEffect(() => {
    const stored = localStorage.getItem(LANG_KEY);
    if (isTutorialLang(stored)) setLang(stored);
  }, []);

  useEffect(() => {
    const start = () => {
      const id = tutorialTourForPath(window.location.pathname);
      const available = TUTORIAL_TOURS[id].filter((x) => visibleTarget(x.target));
      if (available.length === 0) return;
      setSteps(available);
      setIndex(0);
      setTour(id);
    };
    window.addEventListener(START_EVENT, start);
    return () => window.removeEventListener(START_EVENT, start);
  }, []);

  // Leaving the page ends the tutorial.
  useEffect(() => close, [pathname, close]);

  useEffect(() => {
    if (!tour) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tour, close]);

  // Bring the current target into view and keep the pointer attached to it.
  useEffect(() => {
    if (!step) return;
    stopAudio();
    const el = visibleTarget(step.target);
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", inline: "center", behavior: calm ? "auto" : "smooth" });
    let frame = 0;
    const track = () => {
      const r = el.getBoundingClientRect();
      setBox((prev) =>
        prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height
          ? prev
          : { top: r.top, left: r.left, width: r.width, height: r.height },
      );
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    return () => cancelAnimationFrame(frame);
  }, [step, stopAudio]);

  useLayoutEffect(() => {
    if (cardRef.current) setCardHeight(cardRef.current.offsetHeight);
  }, [step, lang, box]);

  if (!tour || !step || !box) return null;

  const changeLang = (value: string) => {
    if (!isTutorialLang(value)) return;
    stopAudio();
    setLang(value);
    localStorage.setItem(LANG_KEY, value);
  };

  const speakWithBrowser = (text: string) => {
    if (!("speechSynthesis" in window)) return false;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(langInfo.speech.slice(0, 2)) || (lang === "tl" && v.lang.toLowerCase().startsWith("tl")));
    if (!voice) return false;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => setAudio("idle");
    utterance.onerror = () => setAudio("idle");
    window.speechSynthesis.speak(utterance);
    setAudio("playing");
    return true;
  };

  const toggleAudio = () => {
    if (audio !== "idle") { stopAudio(); return; }
    const text = step.text[lang];
    const params = new URLSearchParams({ tour, step: step.id, lang });
    const player = new Audio(`/api/tutorial-audio?${params.toString()}`);
    playerRef.current = player;
    setAudio("loading");
    const fail = () => {
      if (playerRef.current !== player) return;
      playerRef.current = null;
      if (!speakWithBrowser(text)) { setAudio("idle"); toast.error(t("audioError")); }
    };
    player.onplaying = () => setAudio("playing");
    player.onended = () => { playerRef.current = null; setAudio("idle"); };
    player.onerror = fail;
    player.play().catch(fail);
  };

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 6;
  const ring = { top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 };
  const pointerX = Math.min(Math.max(box.left + box.width * 0.6, 8), vw - 40);
  const pointerY = Math.min(Math.max(box.top + Math.min(box.height * 0.6, 60), 8), vh - 48);
  const cardWidth = Math.min(380, vw - 24);
  const cardLeft = Math.min(Math.max(box.left + box.width / 2 - cardWidth / 2, 12), vw - cardWidth - 12);
  const below = ring.top + ring.height + 36;
  const above = ring.top - cardHeight - 16;
  const cardTop = below + cardHeight <= vh - 12 ? below : above >= 12 ? above : vh - cardHeight - 12;
  const last = index === steps.length - 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100]" role="dialog" aria-label={t("title")}>
      <div
        className="fixed rounded-xl ring-2 ring-primary transition-all duration-500 ease-out motion-reduce:transition-none"
        style={{ ...ring, boxShadow: "0 0 0 200vmax rgb(15 23 42 / 0.45)" }}
      />
      <div
        className="fixed left-0 top-0 transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translate(${pointerX}px, ${pointerY}px)` }}
        aria-hidden="true"
      >
        <svg width="34" height="34" viewBox="0 0 24 24" className="tour-hover drop-shadow-lg motion-reduce:animate-none">
          <path d="M4 2.5 20 11l-7 1.8L10.2 20 4 2.5Z" className="fill-primary stroke-primary-foreground" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>
      <div
        ref={cardRef}
        className="pointer-events-auto fixed rounded-2xl border bg-card p-4 text-card-foreground shadow-lifted transition-all duration-500 ease-out motion-reduce:transition-none"
        style={{ top: cardTop, left: cardLeft, width: cardWidth }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary">
            {t("title")} · {index + 1}/{steps.length}
          </span>
          <div className="flex items-center gap-1">
            <Select value={lang} onValueChange={changeLang}>
              <SelectTrigger className="h-8 w-32 text-xs" aria-label={t("language")}><SelectValue /></SelectTrigger>
              <SelectContent className="z-[110]">
                {TUTORIAL_LANGS.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="button" size="icon" variant="ghost" className="size-8" onClick={close} aria-label={t("close")}>
              <X className="size-4" />
            </Button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3" dir={langInfo.rtl ? "rtl" : "ltr"}>
          <p lang={lang} className="text-sm leading-relaxed" aria-live="polite">{step.text[lang]}</p>
          <Button type="button" size="icon" variant="secondary" className="shrink-0 rounded-full" onClick={toggleAudio} aria-label={audio === "idle" ? t("listen") : t("stop")}>
            {audio === "loading" ? <Loader2 className="size-4 animate-spin" /> : audio === "playing" ? <Square className="size-4" /> : <Volume2 className="size-4" />}
          </Button>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2" dir={langInfo.rtl ? "rtl" : "ltr"}>
          <Button type="button" size="sm" variant="ghost" disabled={index === 0} onClick={() => setIndex((i) => Math.max(i - 1, 0))}>
            <ChevronLeft className="size-4 rtl:rotate-180" /> {t("back")}
          </Button>
          <Button type="button" size="sm" onClick={() => (last ? close() : setIndex((i) => i + 1))}>
            {last ? t("done") : <>{t("next")} <ChevronRight className="size-4 rtl:rotate-180" /></>}
          </Button>
        </div>
      </div>
    </div>
  );
}
