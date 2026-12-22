import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { transcribeSpokenNeed } from "@/lib/ai-search.functions";
import { AI_QUERY_MAX } from "@/lib/ai-search";
import { UAE_AREAS, findArea } from "@/lib/uae-areas";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VOICE_MAX_SECONDS, VOICE_SILENCE_PEAK, languageName, recordingToWav, voiceClipError, watchLevel } from "@/lib/voice-input";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Languages, Loader2, Mic, Square } from "lucide-react";

const EMIRATES = Array.from(new Set(UAE_AREAS.map((a) => a.emirate)));
const EXAMPLES = ["AC leaking in Marina", "Need a math tutor twice a week", "Deep clean 2BR apartment"];

// The last spoken request, kept while moving from another page to the search page.
let lastSpoken: { text: string; language: string | null } | null = null;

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

  // Speaking instead of typing: record up to 30 seconds, write it down, then match it like typed text.
  const transcribe = useServerFn(transcribeSpokenNeed);
  const [voice, setVoice] = useState<"idle" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const microphone = useRef<MediaStream | null>(null);
  const starting = useRef(false);
  const stopGuard = useRef<number | null>(null);
  const discard = useRef(false);
  // How loud the microphone is right now, and whether it has picked up anything in this recording.
  const [level, setLevel] = useState(0);
  const [heardSound, setHeardSound] = useState(false);
  const stopMeter = useRef<(() => void) | null>(null);

  const releaseMicrophone = () => {
    microphone.current?.getTracks().forEach((track) => track.stop());
    microphone.current = null;
    stopMeter.current?.();
    stopMeter.current = null;
    if (stopGuard.current !== null) { window.clearTimeout(stopGuard.current); stopGuard.current = null; }
  };

  // Stopping always ends the listening state at once, even if the browser's recorder misbehaves.
  const stopRecording = () => {
    const current = recorder.current;
    if (!current) { releaseMicrophone(); setVoice((state) => (state === "recording" ? "idle" : state)); return; }
    setVoice("working");
    try {
      if (current.state !== "inactive") current.stop();
    } catch {
      // Already stopped; the fallback below tidies up.
    }
    // If the browser never reports the recording as finished, give up rather than listen forever.
    if (stopGuard.current === null) {
      stopGuard.current = window.setTimeout(() => {
        stopGuard.current = null;
        if (recorder.current !== current) return;
        recorder.current = null;
        releaseMicrophone();
        setVoice("idle");
        if (!discard.current) toast.error("We couldn't hear that. Please try again or type it instead.");
      }, 4000);
    }
  };

  useEffect(() => {
    if (voice !== "recording") return;
    const timer = window.setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [voice]);
  // `stopRecording` reads only refs and stable setters.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (voice === "recording" && seconds >= VOICE_MAX_SECONDS) stopRecording(); }, [voice, seconds]);
  // Leaving the page mid-recording switches the microphone off without sending anything.
  useEffect(() => {
    discard.current = false;
    return () => {
      discard.current = true;
      try { if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop(); } catch { /* already stopped */ }
      recorder.current = null;
      releaseMicrophone();
    };
  }, []);

  const sendRecording = async (recording: Blob) => {
    setVoice("working");
    try {
      const { wav, peak } = await recordingToWav(recording);
      console.info("Voice request recorded", { type: recording.type, bytes: recording.size, seconds: Math.round(wav.size / 3200) / 10, peak: Number(peak.toFixed(4)) });
      // A muted or wrong microphone records pure silence: say so instead of sending it.
      if (peak < VOICE_SILENCE_PEAK) {
        toast.error("Your microphone didn't pick up any sound. Check it isn't muted, or choose another microphone in your browser's settings, then try again.", { duration: 9000 });
        return;
      }
      const problem = voiceClipError(wav.size, wav.type);
      if (problem) { toast.error(problem); return; }
      const form = new FormData();
      form.append("audio", wav, "request.wav");
      const heard = await transcribe({ data: form });
      if (heard.error || heard.text.trim().length < 3) {
        toast.error(heard.error ?? "We heard sound but couldn't make out any words. Speak a little closer to the microphone, or type it instead.");
        return;
      }
      setText(heard.text);
      lastSpoken = { text: heard.text.trim(), language: heard.language };
      run(heard.text);
    } catch {
      toast.error("We couldn't hear that. Please try again or type it instead.");
    } finally {
      setVoice("idle");
    }
  };

  const startRecording = async () => {
    // One recording at a time: a second tap while the browser asks for permission must not open a second microphone.
    if (voice !== "idle" || busy || starting.current || recorder.current) return;
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("This browser can't record your voice. Please type your request instead.");
      return;
    }
    let stream: MediaStream;
    starting.current = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error("Allow microphone access in your browser to speak your request.");
      return;
    } finally {
      starting.current = false;
    }
    // The page was left while the browser was asking for permission.
    if (discard.current) { stream.getTracks().forEach((track) => track.stop()); return; }
    microphone.current = stream;
    setLevel(0);
    setHeardSound(false);
    stopMeter.current = watchLevel(stream, (peak) => {
      setLevel(peak);
      if (peak >= VOICE_SILENCE_PEAK) setHeardSound(true);
    });
    const chunks: Blob[] = [];
    try {
      const next = new MediaRecorder(stream);
      next.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      next.onstop = () => {
        if (recorder.current !== next) return;
        recorder.current = null;
        releaseMicrophone();
        if (discard.current) { setVoice("idle"); return; }
        void sendRecording(new Blob(chunks, { type: next.mimeType }));
      };
      next.onerror = () => stopRecording();
      recorder.current = next;
      next.start();
      setSeconds(0);
      setVoice("recording");
    } catch {
      recorder.current = null;
      releaseMicrophone();
      setVoice("idle");
      toast.error("This browser can't record your voice. Please type your request instead.");
    }
  };

  const run = (value: string) => {
    const words = value.trim().slice(0, AI_QUERY_MAX);
    if (busy) return;
    if (!words && !where) { document.getElementById(`${tour}-need`)?.focus(); return; }
    void navigate({
      to: "/search",
      search: { ...(words ? { ask: words } : {}), ...(where ? { near: where, sort: "distance" as const } : {}) },
    });
  };

  const heardIn = ask && lastSpoken?.text === ask ? languageName(lastSpoken.language) : null;
  const listening = voice === "recording";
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
          <button
            type="button"
            className={"flex h-15 min-w-15 items-center justify-center gap-2 rounded-[1.4rem] px-4 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 " + (listening ? "bg-destructive text-destructive-foreground" : "bg-sky text-foreground hover:bg-mango")}
            disabled={voice === "working" || busy}
            aria-pressed={listening}
            aria-label={listening ? "Stop and send" : "Speak your request"}
            title={listening ? "Stop and send" : "Speak your request in any language"}
            onClick={() => { if (listening) stopRecording(); else void startRecording(); }}
          >
            {voice === "working" ? <Loader2 className="size-6 animate-spin" /> : listening ? <Square className="size-5 fill-current" /> : <Mic className="size-6" />}
            {listening && <span className="tabular-nums">0:{String(seconds).padStart(2, "0")}</span>}
          </button>
          <Button type="submit" size="lg" className="h-15 flex-1 rounded-[1.4rem] sm:h-15 md:flex-none" disabled={busy || voice !== "idle"}>
            {busy && <Loader2 className="size-5 animate-spin" />}
            {busy ? "Searching…" : "Find services"}
          </Button>
        </div>
      </form>

      {voice !== "idle" && (
        <div className="px-5 pt-3">
          {listening && (
            <div className="mb-2 h-2 max-w-sm overflow-hidden rounded-full bg-card" aria-hidden="true" data-testid="voice-level">
              <div className="h-full rounded-full bg-brand transition-[width] duration-100" style={{ width: `${Math.min(100, Math.round(Math.sqrt(level) * 100))}%` }} />
            </div>
          )}
          <p className={listening && !heardSound && seconds >= 2 ? "font-medium text-destructive" : ""} role="status" aria-live="polite">
            {!listening
              ? "Writing down what you said…"
              : !heardSound && seconds >= 2
                ? "We can't hear anything yet. Check your microphone isn't muted, or choose another one in your browser's settings."
                : `Listening… speak in any language, then tap stop. Up to ${VOICE_MAX_SECONDS} seconds.`}
          </p>
        </div>
      )}

      {!ask && voice === "idle" && (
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
