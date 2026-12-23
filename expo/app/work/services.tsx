import { SymbolView } from "expo-symbols";
import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { RowsSkeleton, WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addProviderArea, getProviderServices, listAreas, removeProviderArea, setProviderServices, type GetProviderServicesOutput } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Choices = GetProviderServicesOutput;

function Chip({ label, selected, onPress, busy }: { label: string; selected: boolean; onPress: () => void; busy?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, busy: Boolean(busy) }}
      aria-checked={selected}
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      className={`min-h-[44px] flex-row items-center gap-inline rounded-control px-inset active:opacity-70 ${selected ? "bg-primary" : "bg-card"}`}
    >
      {selected ? <SymbolView {...symbolProps("checkmark")} size={14} tintColor={c.primaryForeground} /> : null}
      <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] font-medium text-foreground"}>{label}</Text>
    </Pressable>
  );
}

/** The services a provider offers and the areas they cover. Each tap is saved at once. */
export default function ServicesScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const state = useLoad(async () => {
    const [choices, areas] = await Promise.all([getProviderServices(), listAreas()]);
    return { choices, areas: areas.areas };
  });
  const [busy, setBusy] = useState<string | null>(null);
  const choices = state.data?.choices;

  const groups = useMemo(() => {
    const byGroup = new Map<string, Choices["services"]>();
    for (const service of choices?.services ?? []) {
      // A main service heads its own group; its sub-services follow it.
      const key = service.group ?? service.name;
      byGroup.set(key, [...(byGroup.get(key) ?? []), service]);
    }
    // The main service leads its own group.
    return [...byGroup.entries()].map(([group, list]) => [group, [...list].sort((x, y) => Number(y.group === null) - Number(x.group === null))] as const);
  }, [choices]);

  // Taps are saved one after another, so a second tap during a save is never lost.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const wanted = useRef<Set<string> | null>(null);
  const apply = (key: string, change: () => Promise<Choices>, failure: string) => {
    tick();
    setBusy(key);
    queue.current = queue.current.then(async () => {
      try {
        const next = await change();
        state.setData((now) => (now ? { ...now, choices: next } : now));
      } catch (error) {
        wanted.current = null;
        toast.show({ message: problemText(error, failure) });
        await state.load();
      } finally {
        setBusy((now) => (now === key ? null : now));
      }
    });
  };

  const toggleService = (id: string) => {
    if (!choices) return;
    const chosen = wanted.current ?? new Set(choices.services.filter((s) => s.selected).map((s) => s.id));
    if (chosen.has(id)) chosen.delete(id);
    else chosen.add(id);
    wanted.current = chosen;
    // Shown as chosen straight away; the server's answer then confirms it.
    state.setData((now) =>
      now ? { ...now, choices: { ...now.choices, services: now.choices.services.map((s) => ({ ...s, selected: chosen.has(s.id) })) } } : now,
    );
    apply(id, () => setProviderServices({ serviceIds: [...chosen] }), "That service couldn't be saved. Try again.");
  };

  const covered = new Map((choices?.areas ?? []).map((a) => [a.name, a.id]));
  const count = choices?.services.filter((s) => s.selected).length ?? 0;

  return (
    <>
      <WorkHeader />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
      >
        <WorkTitle title="Services and areas" detail="Clients find you by what you offer and where. Tap to add or remove; each change is saved at once." />
        {state.status === "loading" ? <RowsSkeleton label="Loading your services" /> : null}
        {state.status === "error" ? (
          <LoadProblem title="We couldn't load your services" detail="Check your connection and try again." onRetry={() => void state.load()} />
        ) : null}
        {choices ? (
          <View className="gap-group px-margin">
            <View className="rounded-hero bg-mint p-margin">
              <Text className="text-[17px] font-semibold text-foreground">
                {count === 0
                  ? "Choose your first service to appear in search"
                  : `${count === 1 ? "1 service" : `${count} services`} in ${covered.size === 1 ? "1 area" : `${covered.size} areas`}`}
              </Text>
            </View>
            {groups.map(([group, services]) => (
              <View key={group} className="gap-item">
                <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
                  {group}
                </Text>
                <View className="flex-row flex-wrap gap-stack">
                  {services.map((service) => (
                    <Chip key={service.id} label={service.name} selected={service.selected} onPress={() => toggleService(service.id)} />
                  ))}
                </View>
              </View>
            ))}
            <View className="gap-item">
              <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
                Areas you cover
              </Text>
              <View className="flex-row flex-wrap gap-stack">
                {(state.data?.areas ?? []).map((area) => {
                  const id = covered.get(area.name);
                  return (
                    <Chip
                      key={area.name}
                      label={area.name}
                      selected={Boolean(id)}
                      busy={busy === area.name}
                      onPress={() =>
                        apply(
                          area.name,
                          () => (id ? removeProviderArea({ id }) : addProviderArea({ name: area.name })),
                          "That area couldn't be saved. Try again.",
                        )
                      }
                    />
                  );
                })}
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </>
  );
}
