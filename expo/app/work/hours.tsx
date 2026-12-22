import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { Hairline, RowsSkeleton, WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { DateField } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  addDayOff,
  addWorkingHours,
  getWorkingHours,
  removeDayOff,
  removeWorkingHours,
  type GetWorkingHoursOutput,
} from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { at, clock, clockLabel, dayKey, dayLabel, DAYS, SHORT_DAYS } from "@/lib/hours";
import { readable } from "@/lib/layout";

type Slot = GetWorkingHoursOutput["hours"][number];

function Heading({ children }: { children: string }) {
  return <Text className="text-[20px] font-bold text-foreground">{children}</Text>;
}

function Remove({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
    >
      <Text className="text-[15px] font-semibold text-destructive">Remove</Text>
    </Pressable>
  );
}

export default function WorkingHoursScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [data, setData] = useState<GetWorkingHoursOutput>({ hours: [], daysOff: [] });
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [day, setDay] = useState(1);
  const [start, setStart] = useState(() => at(9));
  const [end, setEnd] = useState(() => at(17));
  const [off, setOff] = useState(() => new Date());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      setData(await getWorkingHours());
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const change = async (work: () => Promise<GetWorkingHoursOutput>, done: string, fallback: string) => {
    if (saving) return;
    setSaving(true);
    try {
      setData(await work());
      toast.show({ message: done });
    } catch (error) {
      toast.show({ message: problemText(error, fallback) });
    } finally {
      setSaving(false);
    }
  };

  const addHours = () => {
    if (clock(end) <= clock(start)) {
      toast.show({ message: "The end time must be after the start time" });
      return;
    }
    void change(
      () => addWorkingHours({ day, start: clock(start), end: clock(end) }),
      `${DAYS[day]} hours added`,
      "We couldn't add those hours. Try again.",
    );
  };

  // Removing is undone by adding the same hours back.
  const removeHours = (slot: Slot) => {
    void change(
      async () => {
        await removeWorkingHours({ id: slot.id });
        return getWorkingHours();
      },
      "Hours removed",
      "We couldn't remove those hours. Try again.",
    );
  };

  const header = (
    <View>
      <WorkTitle title="Working hours" detail="When clients can book you. Times are in UAE time." />
      {status === "ready" ? (
        <View className="gap-item px-margin pb-group">
          <Heading>Add hours</Heading>
          <View className="flex-row flex-wrap gap-stack" accessibilityRole="radiogroup">
            {SHORT_DAYS.map((name, i) => (
              <Pressable
                key={name}
                accessibilityRole="radio"
                accessibilityLabel={DAYS[i]}
                accessibilityState={{ selected: day === i }}
                onPress={() => setDay(i)}
                className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-[12px] active:opacity-70 ${day === i ? "bg-primary" : "bg-secondary"}`}
              >
                <Text className={`text-[15px] font-semibold ${day === i ? "text-primary-foreground" : "text-foreground"}`}>{name}</Text>
              </Pressable>
            ))}
          </View>
          <DateField label="From" mode="time" value={start} onChange={setStart} />
          <DateField label="Until" mode="time" value={end} onChange={setEnd} />
          <Button disabled={saving} onPress={addHours}>
            {`Add ${DAYS[day]} hours`}
          </Button>
          <View className="pt-inset">
            <Heading>Your week</Heading>
          </View>
        </View>
      ) : undefined}
    </View>
  );

  let empty = <RowsSkeleton label="Loading working hours" />;
  if (status === "error") {
    empty = <LoadProblem title="We couldn't load your working hours" detail="Check your connection and try again." onRetry={() => void load()} />;
  } else if (status === "ready") {
    empty = (
      <Text className="px-margin text-[15px] leading-[21px] text-muted-foreground">
        Your working hours will appear here. Add your first day above so clients know when to book you.
      </Text>
    );
  }

  const footer =
    status === "ready" ? (
      <View className="gap-item px-margin pt-group">
        <Heading>Days off</Heading>
        <DateField label="Day" value={off} onChange={setOff} />
        <Button
          variant="tinted"
          disabled={saving}
          onPress={() => void change(() => addDayOff({ date: dayKey(off) }), "Day off added", "We couldn't add that day off. Try again.")}
        >
          Add day off
        </Button>
        {data.daysOff.length ? (
          data.daysOff.map((d) => (
            <View key={d.id} className="min-h-[44px] flex-row items-center gap-stack">
              <Text className="flex-1 text-[17px] text-foreground">{dayLabel(d.date)}</Text>
              <Remove
                label={`Remove day off ${dayLabel(d.date)}`}
                onPress={() =>
                  void change(
                    async () => {
                      await removeDayOff({ id: d.id });
                      return getWorkingHours();
                    },
                    "Day off removed",
                    "We couldn't remove that day off. Try again.",
                  )
                }
              />
            </View>
          ))
        ) : (
          <Text className="text-[15px] leading-[21px] text-muted-foreground">Holidays and days you can't work will appear here.</Text>
        )}
      </View>
    ) : undefined;

  return (
    <>
      <WorkHeader />
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={status === "ready" ? data.hours : []}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        ItemSeparatorComponent={Hairline}
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
        renderItem={({ item }) => (
          <View className="min-h-[56px] flex-row items-center gap-stack px-margin">
            <View className="flex-1">
              <Text className="text-[17px] font-semibold text-foreground">{DAYS[item.day] ?? "Other"}</Text>
              <Text className="text-[15px] text-muted-foreground">
                {clockLabel(item.start)} to {clockLabel(item.end)}
              </Text>
            </View>
            <Remove label={`Remove ${DAYS[item.day] ?? ""} ${clockLabel(item.start)} to ${clockLabel(item.end)}`} onPress={() => removeHours(item)} />
          </View>
        )}
      />
    </>
  );
}
