import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, transcribeVoice } from "@/lib/api.gen";
import { impact, tick } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { startVoice, stopVoice, VOICE_MAX_SECONDS } from "@/lib/voice";

import { TourTarget } from "./Tutorial";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  /** Runs when the person sends what they typed or said. */
  onAsk: (text: string) => void;
  onClear: () => void;
  /** True while BlueLink is working out which service matches. */
  thinking: boolean;
};

/** The "What do you need help with today?" box: type a need in your own words, or tap the microphone and say it. */
export function AssistantBox({ value, onChangeText, onAsk, onClear, thinking }: Props) {
  const c = useThemeColors();
  const toast = useToast();
  const [voice, setVoice] = useState<"idle" | "recording" | "writing">("idle");
  const [seconds, setSeconds] = useState(0);
  const finishing = useRef(false);
  const starting = useRef(false);

  const finish = async () => {
    if (finishing.current) return;
    finishing.current = true;
    setVoice("writing");
    try {
      const clip = await stopVoice();
      if (!clip) throw new Error("no recording");
      const heard = await transcribeVoice(clip);
      if (!heard.text) {
        toast.show({
          message: "We couldn't hear any words. Check the microphone isn't muted or covered, then try again a little closer to the phone.",
        });
        return;
      }
      onChangeText(heard.text);
      onAsk(heard.text);
    } catch (error) {
      toast.show({
        message:
          error instanceof ApiError && error.status < 500 && error.status !== 426
            ? error.message
            : "We couldn't hear that. Please try again or type it instead.",
      });
    } finally {
      finishing.current = false;
      setVoice("idle");
    }
  };

  // Count the seconds and stop by itself at the limit.
  useEffect(() => {
    if (voice !== "recording") return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [voice]);
  useEffect(() => {
    if (voice === "recording" && seconds >= VOICE_MAX_SECONDS) void finish();
    // `finish` reads only refs and stable setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, voice]);

  // Leaving the screen mid-recording lets go of the microphone.
  useEffect(() => () => void stopVoice(), []);

  const speak = async () => {
    // One recording at a time: a second tap while the phone asks for permission must not start another.
    if (starting.current || voice !== "idle") return;
    starting.current = true;
    impact();
    const started = await startVoice().finally(() => {
      starting.current = false;
    });
    if (started === "recording") return setVoice("recording");
    toast.show({
      message:
        started === "denied"
          ? "To speak your request, allow BlueLink to use the microphone in your phone's settings."
          : "The microphone isn't available on this phone right now. You can type instead.",
    });
  };

  const send = () => {
    const text = value.trim();
    if (!text || thinking) return;
    tick();
    onAsk(text);
  };

  if (voice !== "idle") {
    const listening = voice === "recording";
    return (
      <View className="min-h-[56px] flex-row items-center gap-item rounded-full bg-primary/15 pl-margin pr-stack">
        <Text className="flex-1 text-[17px] font-semibold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
          {listening ? `Listening… 0:${String(seconds).padStart(2, "0")}` : "Writing it down…"}
        </Text>
        {listening ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Stop and send"
            onPress={() => void finish()}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:bg-primary/90"
          >
            <SymbolView {...symbolProps("stop.fill")} size={18} tintColor={c.primaryForeground} />
          </Pressable>
        ) : (
          <View className="min-h-[44px] min-w-[44px] items-center justify-center">
            <ActivityIndicator color={c.primary} />
          </View>
        )}
      </View>
    );
  }

  return (
    <TourTarget name="assistant">
      <View className="min-h-[56px] flex-row items-center rounded-full bg-input pl-inset pr-stack">
        <SymbolView {...symbolProps("magnifyingglass")} size={20} tintColor={c.mutedForeground} />
        <Input
          className="min-w-0 flex-1 bg-transparent px-stack text-[17px]"
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={send}
          placeholder="My AC is leaking in Marina"
          returnKeyType="search"
          maxLength={300}
          accessibilityLabel="What do you need help with today?"
        />
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear"
            onPress={onClear}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
          >
            <SymbolView {...symbolProps("xmark.circle.fill")} size={20} tintColor={c.mutedForeground} />
          </Pressable>
        ) : null}
        {thinking ? (
          <View className="min-h-[44px] min-w-[44px] items-center justify-center">
            <ActivityIndicator color={c.primary} />
          </View>
        ) : value.trim() ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Find help"
            onPress={send}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:bg-primary/90"
          >
            <SymbolView {...symbolProps("arrow.up")} size={20} tintColor={c.primaryForeground} />
          </Pressable>
        ) : (
          <TourTarget name="mic">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Say what you need"
              onPress={() => void speak()}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary/15 active:bg-primary/20"
            >
              <SymbolView {...symbolProps("mic.fill")} size={20} tintColor={c.primary} />
            </Pressable>
          </TourTarget>
        )}
      </View>
    </TourTarget>
  );
}
