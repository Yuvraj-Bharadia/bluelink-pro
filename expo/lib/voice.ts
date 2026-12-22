import { requireOptionalNativeModule } from "expo";
import type { AudioRecorder } from "expo-audio";
import { Platform } from "react-native";

import { toBase64 } from "./base64";

/** The longest spoken request, in seconds; the screen stops the recording itself at this point. */
export const VOICE_MAX_SECONDS = 30;

// A phone whose installed app was built before sound was added has no audio module: say so instead of crashing.
export const soundAvailable = Platform.OS === "web" || requireOptionalNativeModule("ExpoAudio") !== null;

const audio = () => require("expo-audio") as typeof import("expo-audio");

export type VoiceClip = { audio: string; format: "audio/mp4" | "audio/webm" };
export type VoiceStart = "recording" | "denied" | "unavailable";

let recorder: AudioRecorder | null = null;

/** Asks for the microphone if needed and starts recording a short spoken request. */
export async function startVoice(): Promise<VoiceStart> {
  if (!soundAvailable) return "unavailable";
  // A recording that was never stopped would keep the microphone on: end it before starting another.
  if (recorder) await stopVoice();
  try {
    const a = audio();
    const permission = await a.requestRecordingPermissionsAsync();
    if (!permission.granted) return "denied";
    await a.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    // Small mono speech: thirty seconds stay far below the upload limit. The recorder takes one flat set of
    // options per platform, the shape expo-audio's own hook builds.
    const common = { extension: ".m4a", sampleRate: 16000, numberOfChannels: 1, bitRate: 32000, isMeteringEnabled: false };
    type Recorders = { AudioRecorder: new (options: object) => AudioRecorder; AudioRecorderWeb?: new (options: object) => AudioRecorder };
    const module = a.AudioModule as unknown as Recorders;
    let next: AudioRecorder;
    if (Platform.OS === "web") {
      if (!module.AudioRecorderWeb) return "unavailable";
      next = new module.AudioRecorderWeb({ ...common, mimeType: "audio/webm", bitsPerSecond: 32000 });
    } else if (Platform.OS === "ios") {
      next = new module.AudioRecorder({ ...common, outputFormat: a.IOSOutputFormat.MPEG4AAC, audioQuality: a.AudioQuality.MEDIUM });
    } else {
      next = new module.AudioRecorder({ ...common, outputFormat: "mpeg4", audioEncoder: "aac" });
    }
    await next.prepareToRecordAsync();
    next.record();
    recorder = next;
    return "recording";
  } catch (error) {
    console.warn("BlueLink voice: could not start recording", error);
    recorder = null;
    return "unavailable";
  }
}

async function readClip(uri: string): Promise<VoiceClip> {
  if (Platform.OS === "web") {
    const response = await fetch(uri);
    const type = response.headers.get("content-type") ?? "";
    return {
      audio: toBase64(new Uint8Array(await response.arrayBuffer())),
      format: type.includes("mp4") ? "audio/mp4" : "audio/webm",
    };
  }
  const { File } = require("expo-file-system") as typeof import("expo-file-system");
  return { audio: toBase64(new Uint8Array(await new File(uri).arrayBuffer())), format: "audio/mp4" };
}

/** Stops the recording and returns it ready to send, or null when there is nothing usable. */
export async function stopVoice(): Promise<VoiceClip | null> {
  const current = recorder;
  recorder = null;
  if (!current) return null;
  try {
    await current.stop();
    const uri = current.uri;
    await audio().setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    return uri ? await readClip(uri) : null;
  } catch {
    return null;
  } finally {
    try {
      current.release();
    } catch {
      // Already released with its recording.
    }
  }
}

/** Plays a sound from a link once. Returns a function that stops it; `onEnd` runs when it finishes or fails. */
export function playClip(url: string, onEnd: (failed: boolean) => void): () => void {
  if (!soundAvailable) {
    onEnd(true);
    return () => {};
  }
  let done = false;
  const finish = (failed: boolean) => {
    if (done) return;
    done = true;
    try {
      player.remove();
    } catch {
      // Already gone.
    }
    onEnd(failed);
  };
  const a = audio();
  void a.setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  const player = a.createAudioPlayer(url);
  player.addListener("playbackStatusUpdate", (status) => {
    if (status.didJustFinish) finish(false);
  });
  try {
    player.play();
  } catch {
    finish(true);
  }
  return () => {
    if (done) return;
    done = true;
    try {
      player.pause();
      player.remove();
    } catch {
      // Already gone.
    }
  };
}
