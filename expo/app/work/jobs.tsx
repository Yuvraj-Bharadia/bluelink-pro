import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { RefreshControl, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { ChatButton, Hairline, RowsSkeleton, WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { advanceJob, listProviderJobs, type ListProviderJobsOutput } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { whenLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Job = ListProviderJobsOutput["upcoming"][number];

export default function JobsScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const [jobs, setJobs] = useState<ListProviderJobsOutput>({ upcoming: [], finished: [] });
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const run = useRef(0);

  const load = useCallback(async () => {
    const id = ++run.current;
    try {
      const next = await listProviderJobs();
      if (id !== run.current) return;
      setJobs(next);
      setStatus("ready");
    } catch {
      if (id === run.current) setStatus("error");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const advance = async (job: Job) => {
    if (busy) return;
    setBusy(job.id);
    try {
      const moved = await advanceJob({ id: job.id });
      toast.show({ message: moved.status === "completed" ? "Job marked as done" : moved.statusLabel });
      await load();
    } catch (error) {
      toast.show({ message: problemText(error, "We couldn't update that job. Try again.") });
    } finally {
      setBusy(null);
    }
  };

  const sections =
    status !== "ready"
      ? []
      : [
          { title: "Coming up", data: jobs.upcoming },
          { title: "Finished", data: jobs.finished },
        ].filter((s) => s.data.length);

  let empty = <RowsSkeleton label="Loading jobs" />;
  if (status === "error") {
    empty = <LoadProblem title="We couldn't load your jobs" detail="Check your connection and try again." onRetry={() => void load()} />;
  } else if (status === "ready") {
    empty = (
      <View className="items-center gap-stack px-margin py-pause">
        <Text variant="subtitle" className="text-center">
          Accepted bookings become jobs
        </Text>
        <Text className="text-center text-[15px] text-muted-foreground">Accept a booking request and it will appear here.</Text>
        <Button variant="tinted" className="mt-item min-w-[200px]" onPress={() => router.replace("/work/requests")}>
          See booking requests
        </Button>
      </View>
    );
  }

  return (
    <>
      <WorkHeader />
      <SectionList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={<WorkTitle title="Jobs" detail="Update each job as you go, so your client knows where you are." />}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={Hairline}
        renderSectionHeader={({ section }) => (
          <Text className="px-margin pb-inline pt-group text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
            {section.title}
          </Text>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={c.primary}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
          />
        }
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
        renderItem={({ item }) => (
          <View className="gap-inline px-margin py-inset">
            <View className="flex-row items-baseline gap-stack">
              <Text className="flex-1 text-[17px] font-semibold text-foreground">{item.clientName}</Text>
              <Text className={`text-[13px] font-semibold ${item.status === "completed" ? "text-muted-foreground" : "text-primary"}`}>
                {item.statusLabel}
              </Text>
            </View>
            <Text className="text-[15px] text-foreground">{whenLabel(item.startsAt, item.endsAt)}</Text>
            <Text className="text-[15px] text-muted-foreground">
              {[item.serviceLabel, item.location].filter(Boolean).join(" · ") || "Service to be agreed"}
            </Text>
            {item.chatUrl ? <ChatButton url={item.chatUrl} /> : null}
            {item.canRateClient ? (
              <Button
                variant="tinted"
                className="mt-inline self-start min-w-[160px]"
                onPress={() => router.push({ pathname: "/work/rate/[id]", params: { id: item.id, name: item.clientName } })}
              >
                Rate client
              </Button>
            ) : null}
            {item.nextAction ? (
              <Button className="mt-inline self-start min-w-[160px]" disabled={busy === item.id} onPress={() => void advance(item)}>
                {busy === item.id ? "Saving…" : item.nextAction}
              </Button>
            ) : null}
          </View>
        )}
      />
    </>
  );
}
