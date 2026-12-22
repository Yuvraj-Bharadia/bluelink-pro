import { describe, it, expect } from 'bun:test';
import { VOICE_MAX_SECONDS, VOICE_SAMPLE_RATE, VOICE_SILENCE_PEAK, encodeWav, peakLevel, languageName, voiceClipError } from './voice-input.ts';

describe("voice input", () => {
  it("accepts a full-length recording and refuses empty, oversized or non-WAV clips", () => {
    const full = encodeWav(new Float32Array(VOICE_MAX_SECONDS * VOICE_SAMPLE_RATE), VOICE_SAMPLE_RATE);
    expect(voiceClipError(full.size, full.type)).toBeNull();
    expect(voiceClipError(500, "audio/wav")).toMatch(/too short/);
    expect(voiceClipError(full.size * 2, "audio/wav")).toMatch(/30 seconds/);
    expect(voiceClipError(full.size, "audio/webm")).toMatch(/format/);
  });

  it("writes a valid WAV header", async () => {
    const wav = encodeWav(new Float32Array([0, 1, -1]), VOICE_SAMPLE_RATE);
    const view = new DataView(await wav.arrayBuffer());
    expect(wav.size).toBe(50);
    expect(view.getUint32(24, true)).toBe(VOICE_SAMPLE_RATE);
    expect(view.getInt16(46, true)).toBe(32767);
    expect(view.getInt16(48, true)).toBe(-32768);
  });

  it("tells a silent microphone from quiet speech", () => {
    expect(peakLevel(new Float32Array(1600))).toBeLessThan(VOICE_SILENCE_PEAK);
    expect(peakLevel(new Float32Array([0, 0.0005, -0.001]))).toBeLessThan(VOICE_SILENCE_PEAK);
    expect(peakLevel(new Float32Array([0, 0.01, -0.02]))).toBeGreaterThan(VOICE_SILENCE_PEAK);
  });

  it("names the detected language", () => {
    expect(languageName("hi-IN")).toBe("Hindi");
    expect(languageName(null)).toBeNull();
  });
});
