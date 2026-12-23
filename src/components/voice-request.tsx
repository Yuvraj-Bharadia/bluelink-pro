import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { transcribeSpokenNeed } from "@/lib/ai-search.functions";
import { VOICE_MAX_SECONDS, VOICE_SILENCE_PEAK, languageName, recordingToWav, voiceClipError, watchLevel } from "@/lib/voice-input";

// The last spoken request, kept while moving from another page to the search page.
let lastSpoken: { text: string; language: string | null } | null = null;

/** The language a request was spoken in, when these exact words came from the microphone. */
export function spokenLanguage(ask: string): string | null {
  return ask && lastSpoken?.text === ask ? languageName(lastSpoken.language) : null;
}

/**
 * Speaking instead of typing: records up to 30 seconds, has it written down, and hands the
 * words to `onHeard`. Shared by every search box that has a microphone.
 */
export function useVoiceRequest({ busy = false, onHeard }: { busy?: boolean; onHeard: (text: string) => void }) {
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
  const heard = useRef(onHeard);
  heard.current = onHeard;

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
      const result = await transcribe({ data: form });
      const words = result.text.trim();
      if (result.error || words.length < 3) {
        toast.error(result.error ?? "We heard sound but couldn't make out any words. Speak a little closer to the microphone, or type it instead.");
        return;
      }
      if (discard.current) return;
      lastSpoken = { text: words, language: result.language };
      heard.current(words);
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

  const listening = voice === "recording";
  return {
    voice, seconds, level, heardSound, listening, busy,
    toggle: () => { if (listening) stopRecording(); else void startRecording(); },
  };
}

type Voice = ReturnType<typeof useVoiceRequest>;

/** The microphone button: tap to speak, tap again to stop and send. */
export function VoiceButton({ voice: v }: { voice: Voice }) {
  return (
    <button
      type="button"
      className={"flex h-15 min-w-15 shrink-0 items-center justify-center gap-2 rounded-[1.4rem] px-4 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 " + (v.listening ? "bg-destructive text-destructive-foreground" : "bg-sky text-foreground hover:bg-mango")}
      disabled={v.voice === "working" || v.busy}
      aria-pressed={v.listening}
      aria-label={v.listening ? "Stop and send" : "Speak your request"}
      title={v.listening ? "Stop and send" : "Speak your request in any language"}
      onClick={v.toggle}
    >
      {v.voice === "working" ? <Loader2 className="size-6 animate-spin" /> : v.listening ? <Square className="size-5 fill-current" /> : <Mic className="size-6" />}
      {v.listening && <span className="tabular-nums">0:{String(v.seconds).padStart(2, "0")}</span>}
    </button>
  );
}

/** The sound bar and the line under a search box while it listens or writes the words down. */
export function VoiceStatus({ voice: v }: { voice: Voice }) {
  if (v.voice === "idle") return null;
  const silent = v.listening && !v.heardSound && v.seconds >= 2;
  return (
    <div className="px-5 pt-3">
      {v.listening && (
        <div className="mb-2 h-2 max-w-sm overflow-hidden rounded-full bg-card" aria-hidden="true" data-testid="voice-level">
          <div className="h-full rounded-full bg-brand transition-[width] duration-100" style={{ width: `${Math.min(100, Math.round(Math.sqrt(v.level) * 100))}%` }} />
        </div>
      )}
      <p className={silent ? "font-medium text-destructive" : ""} role="status" aria-live="polite">
        {!v.listening
          ? "Writing down what you said…"
          : silent
            ? "We can't hear anything yet. Check your microphone isn't muted, or choose another one in your browser's settings."
            : `Listening… speak in any language, then tap stop. Up to ${VOICE_MAX_SECONDS} seconds.`}
      </p>
    </div>
  );
}
