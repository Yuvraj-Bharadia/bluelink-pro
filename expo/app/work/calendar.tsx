import { useState } from "react";
import { Pressable, View } from "react-native";

import { Block, ListScreen } from "@/components/bluelink/ListScreen";
import { DateField, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addCalendarEntry, listCalendar, removeCalendarEntry } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { whenLabel } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

const WEEKS_SHOWN = 8;
const nextHour = () => {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
};

/** The provider's coming weeks: BlueLink bookings and jobs from elsewhere, so times never clash. */
export default function CalendarScreen() {
  const toast = useToast();
  const state = useLoad(() => {
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const to = new Date(from.getTime() + WEEKS_SHOWN * 7 * 86400000);
    return listCalendar({ from: from.toISOString(), to: to.toISOString() });
  });
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(nextHour);
  const [hours, setHours] = useState(2);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  const add = async () => {
    if (saving || !title.trim()) return;
    setSaving(true);
    try {
      await addCalendarEntry({ title: title.trim(), startsAt: start.toISOString(), endsAt: new Date(start.getTime() + hours * 3600000).toISOString() });
      setTitle("");
      setAdding(false);
      toast.show({ message: "Added to your calendar" });
      void state.load();
    } catch (error) {
      toast.show({ message: problemText(error, "That couldn't be added. Try again.") });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setRemoving(null);
    try {
      await removeCalendarEntry({ id });
      state.setData((now) => (now ? { entries: now.entries.filter((e) => e.id !== id) } : now));
      toast.show({ message: "Removed from your calendar" });
    } catch (error) {
      toast.show({ message: problemText(error, "That couldn't be removed. Try again.") });
    }
  };

  return (
    <ListScreen
      title="Calendar"
      detail={`Your next ${WEEKS_SHOWN} weeks. Add jobs you take outside BlueLink so clients can't book over them.`}
      status={state.status}
      items={state.data?.entries ?? []}
      keyOf={(item) => item.id}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      top={
        <View className="gap-item px-margin pb-group">
          {adding ? (
            <View className="gap-item rounded-hero bg-sky p-margin">
              <Input
                className="min-h-[52px] bg-background text-[17px]"
                value={title}
                onChangeText={setTitle}
                placeholder="What is it? e.g. Cleaning for Mrs Khan"
                maxLength={120}
                accessibilityLabel="What is the job"
              />
              <DateField label="Day" value={start} onChange={setStart} />
              <DateField label="Start time" mode="time" value={start} onChange={setStart} />
              <Stepper label="How long" value={hours} min={1} max={12} onChange={setHours} format={(v) => (v === 1 ? "1 hour" : `${v} hours`)} />
              <View className="flex-row gap-stack">
                <Button variant="ghost" className="flex-1" onPress={() => setAdding(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" disabled={saving || !title.trim()} onPress={() => void add()}>
                  {saving ? "Saving…" : "Add"}
                </Button>
              </View>
            </View>
          ) : (
            <Button variant="tinted" onPress={() => setAdding(true)}>
              Add a job from elsewhere
            </Button>
          )}
        </View>
      }
      empty={{ title: "Nothing booked in the next weeks", detail: "Accepted BlueLink bookings appear here on their own." }}
      renderItem={(item) => (
        <Block tone={item.kind === "booking" ? "bg-mint" : "bg-card"}>
          <Text className="text-[13px] font-semibold text-muted-foreground">{item.kind === "booking" ? "BlueLink booking" : "Added by you"}</Text>
          <Text className="text-[17px] font-semibold text-foreground">{item.title}</Text>
          <Text className="text-[15px] text-foreground">{whenLabel(item.startsAt, item.endsAt)}</Text>
          {item.customerName || item.location ? (
            <Text className="text-[15px] text-muted-foreground">{[item.customerName, item.location].filter(Boolean).join(" · ")}</Text>
          ) : null}
          {item.removable ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => (removing === item.id ? void remove(item.id) : setRemoving(item.id))}
              className="min-h-[44px] self-start justify-center active:opacity-60"
            >
              <Text className="text-[15px] font-semibold text-destructive">{removing === item.id ? "Tap again to remove" : "Remove"}</Text>
            </Pressable>
          ) : null}
        </Block>
      )}
    />
  );
}
