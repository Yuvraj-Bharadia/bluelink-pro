// Client-safe limits and helpers for speaking a request instead of typing it.
export const VOICE_MAX_SECONDS = 30;
export const VOICE_SAMPLE_RATE = 16_000;
/** Below this a recording is an empty or instant take. */
export const VOICE_MIN_BYTES = 1024;
/** 30 seconds of 16 kHz mono 16-bit audio is just under 1 MB. */
export const VOICE_MAX_BYTES = 1_200_000;

/** A clip whose loudest moment stays below this (about -54 dB) holds no sound a microphone picked up. */
export const VOICE_SILENCE_PEAK = 0.002;

/** The loudest moment in the samples, 0 (silence) to 1. */
export function peakLevel(samples: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i] ?? 0);
    if (v > peak) peak = v;
  }
  return peak;
}

/** Why a recording can't be sent, or null when it can. */
export function voiceClipError(size: number, type: string): string | null {
  if (type !== "audio/wav") return "That recording format isn't supported.";
  if (size < VOICE_MIN_BYTES) return "That was too short to hear. Hold on a little longer and try again.";
  if (size > VOICE_MAX_BYTES) return `Please keep it under ${VOICE_MAX_SECONDS} seconds.`;
  return null;
}

/** Packs mono samples (-1..1) into a 16-bit WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const ascii = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  ascii(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); ascii(8, "WAVE");
  ascii(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ascii(36, "data"); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return new Blob([view], { type: "audio/wav" });
}

/** Browser only: turns whatever the microphone recorded into a small mono WAV every speech model reads. */
export async function recordingToWav(recording: Blob): Promise<{ wav: Blob; peak: number }> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await recording.arrayBuffer());
    const length = Math.min(Math.ceil(decoded.duration * VOICE_SAMPLE_RATE), VOICE_MAX_SECONDS * VOICE_SAMPLE_RATE);
    const offline = new OfflineAudioContext(1, Math.max(length, 1), VOICE_SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const samples = rendered.getChannelData(0);
    return { wav: encodeWav(samples, VOICE_SAMPLE_RATE), peak: peakLevel(samples) };
  } finally {
    void context.close();
  }
}

/** Browser only: reports how loud the microphone is ten times a second, until the returned function is called. */
export function watchLevel(stream: MediaStream, onLevel: (peak: number) => void): () => void {
  try {
    const context = new AudioContext();
    void context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    const timer = setInterval(() => { analyser.getFloatTimeDomainData(data); onLevel(peakLevel(data)); }, 100);
    return () => { clearInterval(timer); void context.close(); };
  } catch {
    // No meter in this browser; recording still works.
    return () => {};
  }
}

/** "hi" or "hi-IN" → "Hindi"; null when the code is unknown. */
export function languageName(code: string | null | undefined): string | null {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code.split("-")[0] ?? code) ?? null;
  } catch {
    return null;
  }
}
