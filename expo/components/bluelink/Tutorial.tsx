import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type LayoutChangeEvent, type ViewInstance } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getTutorial, getTutorialAudio, type GetTutorialOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { tempo, useReduceMotion } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { playClip, soundAvailable } from "@/lib/voice";

type Rect = { x: number; y: number; w: number; h: number };
type Screen = "explore" | "bookings" | "account";

const LANG_KEY = "bluelink.tutorial.lang";
const RING_PAD = 6;
const routes = { explore: "/", bookings: "/bookings", account: "/account" } as const;

// The parts of the screens a tour step can point at, by name.
const targets = new Map<string, RefObject<ViewInstance | null>>();

function measure(ref: RefObject<ViewInstance | null> | undefined): Promise<Rect | null> {
  return new Promise((resolve) => {
    const node = ref?.current;
    if (!node) return resolve(null);
    node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
  });
}

/** Wraps a part of a screen the tutorial points at. */
export function TourTarget({ name, children, className }: { name: string; children: ReactNode; className?: string }) {
  const ref = useRef<ViewInstance>(null);
  useEffect(() => {
    targets.set(name, ref);
    return () => {
      if (targets.get(name) === ref) targets.delete(name);
    };
  }, [name]);
  return (
    <View ref={ref} collapsable={false} className={className}>
      {children}
    </View>
  );
}

const TutorialContext = createContext<{ start: () => void; starting: boolean }>({ start: () => {}, starting: false });

/** `start()` opens the guided tour from any screen. */
export function useTutorial() {
  return useContext(TutorialContext);
}

export function TutorialProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [tour, setTour] = useState<GetTutorialOutput | null>(null);
  const [index, setIndex] = useState(0);
  const [starting, setStarting] = useState(false);

  const load = useCallback(
    async (lang: string) => {
      try {
        const next = await getTutorial({ lang });
        setTour(next);
        void AsyncStorage.setItem(LANG_KEY, next.lang).catch(() => {});
        return true;
      } catch {
        toast.show({ message: "The tutorial couldn't load. Check your connection and try again." });
        return false;
      }
    },
    [toast],
  );

  const start = useCallback(() => {
    if (starting || tour) return;
    setStarting(true);
    void (async () => {
      const saved = await AsyncStorage.getItem(LANG_KEY).catch(() => null);
      setIndex(0);
      await load(saved ?? "en");
      setStarting(false);
    })();
  }, [load, starting, tour]);

  const value = useMemo(() => ({ start, starting }), [start, starting]);

  return (
    <TutorialContext.Provider value={value}>
      {children}
      {tour ? (
        <TutorialOverlay
          tour={tour}
          index={index}
          onIndex={setIndex}
          onLanguage={(lang) => void load(lang)}
          onClose={() => setTour(null)}
        />
      ) : null}
    </TutorialContext.Provider>
  );
}

type OverlayProps = {
  tour: GetTutorialOutput;
  index: number;
  onIndex: (index: number) => void;
  onLanguage: (lang: string) => void;
  onClose: () => void;
};

function TutorialOverlay({ tour, index, onIndex, onLanguage, onClose }: OverlayProps) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const rootRef = useRef<ViewInstance>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [rect, setRect] = useState<Rect | null>(null);
  const [choosingLanguage, setChoosingLanguage] = useState(false);
  const [sound, setSound] = useState<"idle" | "loading" | "playing">("idle");
  const [audioProblem, setAudioProblem] = useState(false);
  const stopSound = useRef<(() => void) | null>(null);
  const soundRequest = useRef(0);
  // Once someone has listened, the next caption's clip link is fetched as soon as it shows.
  const listener = useRef(false);
  const clipLinks = useRef(new Map<string, Promise<string>>());
  const clipLink = useCallback((stepId: string, lang: string) => {
    const key = `${lang}:${stepId}`;
    let link = clipLinks.current.get(key);
    if (!link) {
      link = getTutorialAudio({ step: stepId, lang }).then((answer) => answer.url);
      link.catch(() => clipLinks.current.delete(key));
      clipLinks.current.set(key, link);
    }
    return link;
  }, []);
  const screen = useRef<Screen | null>(null);
  const step = tour.steps[index];
  const last = index === tour.steps.length - 1;

  const silence = useCallback(() => {
    soundRequest.current += 1;
    stopSound.current?.();
    stopSound.current = null;
    setSound("idle");
  }, []);

  // Open the step's tab, then find the part it points at; a part that isn't on screen leaves a caption-only step.
  useEffect(() => {
    if (!step || !size.height) return;
    let cancelled = false;
    const wanted = (step.screen in routes ? step.screen : "explore") as Screen;
    if (screen.current !== wanted) {
      screen.current = wanted;
      router.navigate(routes[wanted]);
    }
    setRect(null);
    if (!step.target) return;
    void (async () => {
      for (let attempt = 0; attempt < 14 && !cancelled; attempt++) {
        const [origin, found] = await Promise.all([measure(rootRef), measure(targets.get(step.target))]);
        if (cancelled) return;
        if (found && origin) {
          const local = { ...found, x: found.x - origin.x, y: found.y - origin.y };
          const visible = local.y >= 0 && local.y + Math.min(local.h, 60) <= size.height;
          if (visible) {
            // A long part, such as a list row group, is pointed at by its top.
            setRect({ ...local, h: Math.min(local.h, 160) });
            return;
          }
        }
        await new Promise<void>((resolve) => setTimeout(() => resolve(), 150));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [step, size.height, size.width]);

  // A caption that changes stops the voice reading the old one.
  useEffect(() => {
    setAudioProblem(false);
    return silence;
  }, [index, tour.lang, silence]);

  const stepId = step?.id;
  useEffect(() => {
    if (stepId && listener.current) void clipLink(stepId, tour.lang).catch(() => {});
  }, [stepId, tour.lang, clipLink]);

  const listen = async () => {
    if (!step) return;
    if (sound !== "idle") return silence();
    const request = ++soundRequest.current;
    setSound("loading");
    try {
      listener.current = true;
      const url = await clipLink(step.id, tour.lang);
      if (request !== soundRequest.current) return;
      setSound("playing");
      stopSound.current = playClip(url, (failed) => {
        if (request !== soundRequest.current) return;
        stopSound.current = null;
        setSound("idle");
        if (failed) setAudioProblem(true);
      });
    } catch {
      if (request !== soundRequest.current) return;
      setSound("idle");
      setAudioProblem(true);
    }
  };

  // The pointer glides to each new part.
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const shown = useSharedValue(0);
  useEffect(() => {
    if (!rect) {
      shown.value = withTiming(0, { duration: 120 });
      return;
    }
    const toX = Math.min(rect.x + rect.w * 0.5, size.width - 44);
    const toY = rect.y + Math.min(rect.h, 60) - 14;
    if (reduceMotion || shown.value === 0) {
      x.value = toX;
      y.value = toY;
    } else {
      x.value = withSpring(toX, { dampingRatio: 1, duration: tempo.screen });
      y.value = withSpring(toY, { dampingRatio: 1, duration: tempo.screen });
    }
    shown.value = withTiming(1, { duration: 160 });
  }, [rect, size.width, reduceMotion, x, y, shown]);
  const pointerStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const go = (next: number) => {
    tick();
    setChoosingLanguage(false);
    if (next >= tour.steps.length) return close();
    onIndex(Math.max(0, next));
  };
  const close = () => {
    silence();
    onClose();
  };

  if (!step) return null;
  const hole = rect
    ? { x: rect.x - RING_PAD, y: rect.y - RING_PAD, w: rect.w + RING_PAD * 2, h: rect.h + RING_PAD * 2 }
    : null;
  const captionOnTop = hole ? hole.y + hole.h / 2 > size.height / 2 : false;
  const shade = "absolute bg-black/50 dark:bg-black/65";
  const direction = tour.rtl ? ("rtl" as const) : ("ltr" as const);
  const language = tour.languages.find((l) => l.code === tour.lang)?.label ?? tour.lang;

  return (
    <View ref={rootRef} collapsable={false} onLayout={onLayout} style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      {/* The shade is four panels around the highlighted part, so the part itself shows through untouched. */}
      {hole ? (
        <>
          <View className={shade} style={{ left: 0, right: 0, top: 0, height: Math.max(hole.y, 0) }} />
          <View className={shade} style={{ left: 0, right: 0, top: hole.y + hole.h, bottom: 0 }} />
          <View className={shade} style={{ left: 0, width: Math.max(hole.x, 0), top: hole.y, height: hole.h }} />
          <View className={shade} style={{ left: hole.x + hole.w, right: 0, top: hole.y, height: hole.h }} />
          <View
            pointerEvents="none"
            className="absolute rounded-[6px] border-2 border-primary"
            style={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }}
          />
          {/* Touches on the highlighted part wait until the tour is closed. */}
          <View className="absolute" style={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }} />
        </>
      ) : (
        <View className={shade} style={StyleSheet.absoluteFill} />
      )}

      <Animated.View pointerEvents="none" style={[styles.pointer, pointerStyle]}>
        <SymbolView {...symbolProps("hand.point.up.left.fill", { android: "touch_app" })} size={40} tintColor={c.primary} />
      </Animated.View>

      <View
        className="absolute left-0 right-0 px-inset"
        style={captionOnTop ? { top: insets.top + 12 } : { bottom: insets.bottom + 12 }}
        pointerEvents="box-none"
      >
        <View className="w-full max-w-[520px] self-center rounded-card bg-card p-inset shadow-lg">
          <View className="flex-row items-center">
            <Text className="flex-1 text-[13px] font-semibold text-muted-foreground" style={styles.numbers}>
              {tour.labels.title} · {index + 1}/{tour.steps.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${tour.labels.language}: ${language}`}
              accessibilityState={{ expanded: choosingLanguage }}
              onPress={() => setChoosingLanguage((open) => !open)}
              className="min-h-[44px] flex-row items-center gap-inline rounded-full px-item active:bg-secondary"
            >
              <SymbolView {...symbolProps("globe")} size={18} tintColor={c.primary} />
              <Text className="text-[15px] font-semibold text-primary">{language}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tour.labels.close}
              onPress={close}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
            >
              <SymbolView {...symbolProps("xmark")} size={18} tintColor={c.mutedForeground} />
            </Pressable>
          </View>

          {choosingLanguage ? (
            <View accessibilityRole="radiogroup" className="pt-inline">
              {tour.languages.map((option) => {
                const selected = option.code === tour.lang;
                return (
                  <Pressable
                    key={option.code}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setChoosingLanguage(false);
                      if (!selected) onLanguage(option.code);
                    }}
                    className="min-h-[44px] flex-row items-center gap-item rounded-control px-stack active:bg-secondary"
                  >
                    <Text className={selected ? "flex-1 text-[17px] font-semibold text-primary" : "flex-1 text-[17px] text-foreground"}>
                      {option.label}
                    </Text>
                    {selected ? <SymbolView {...symbolProps("checkmark")} size={18} tintColor={c.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <>
              <Text
                accessibilityLiveRegion="polite"
                className="pb-item pt-inline text-[17px] leading-[25px] text-foreground"
                style={{ writingDirection: direction, textAlign: tour.rtl ? "right" : "left" }}
              >
                {step.text}
              </Text>
              {audioProblem ? (
                <Text className="pb-stack text-[13px] text-destructive" style={{ writingDirection: direction }}>
                  {tour.labels.audioError}
                </Text>
              ) : null}
              <View className="flex-row items-center gap-stack">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={sound === "idle" ? tour.labels.listen : tour.labels.stop}
                  disabled={!soundAvailable}
                  onPress={() => void listen()}
                  className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-primary/15 px-item active:bg-primary/20 disabled:opacity-50"
                >
                  {sound === "loading" ? (
                    <ActivityIndicator color={c.primary} />
                  ) : (
                    <SymbolView
                      {...symbolProps(sound === "playing" ? "stop.fill" : "speaker.wave.2.fill")}
                      size={20}
                      tintColor={c.primary}
                    />
                  )}
                  <Text className="font-semibold text-primary">{sound === "idle" ? tour.labels.listen : tour.labels.stop}</Text>
                </Pressable>
                <View className="flex-1" />
                {index > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => go(index - 1)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control px-item active:bg-secondary"
                  >
                    <Text className="font-semibold text-foreground">{tour.labels.back}</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => go(index + 1)}
                  className="min-h-[44px] min-w-[88px] items-center justify-center rounded-control bg-primary px-inset active:bg-primary/90"
                >
                  <Text className="font-semibold text-primary-foreground">{last ? tour.labels.done : tour.labels.next}</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pointer: { position: "absolute", left: 0, top: 0 },
  numbers: { fontVariant: ["tabular-nums"] },
});
