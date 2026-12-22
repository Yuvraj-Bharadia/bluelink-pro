import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { ChatButton, Hairline, RowsSkeleton, WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listIncomingRequests, respondToRequest, type ListIncomingRequestsOutput } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { whenLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Request = ListIncomingRequestsOutput["requests"][number];

export default function IncomingRequestsScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const [requests, setRequests] = useState<Request[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [declining, setDeclining] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const run = useRef(0);

  const load = useCallback(async () => {
    const id = ++run.current;
    try {
      const page = await listIncomingRequests();
      if (id !== run.current) return;
      setRequests(page.requests);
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

  const respond = async (request: Request, accept: boolean) => {
    if (busy) return;
    setDeclining(null);
    setBusy(request.id);
    try {
      await respondToRequest({ id: request.id, accept });
      setRequests((current) => current.filter((r) => r.id !== request.id));
      toast.show({ message: accept ? "Accepted. It's now in your jobs." : "Request declined" });
    } catch (error) {
      toast.show({ message: problemText(error, "We couldn't save your answer. Try again.") });
      void load();
    } finally {
      setBusy(null);
    }
  };

  let empty = <RowsSkeleton label="Loading requests" />;
  if (status === "error") {
    empty = <LoadProblem title="We couldn't load your requests" detail="Check your connection and try again." onRetry={() => void load()} />;
  } else if (status === "ready") {
    empty = (
      <View className="items-center gap-stack px-margin py-pause">
        <Text variant="subtitle" className="text-center">
          New requests will appear here
        </Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          Clients find you faster when your working hours are up to date.
        </Text>
        <Button variant="tinted" className="mt-item min-w-[200px]" onPress={() => router.push("/work/hours")}>
          Check working hours
        </Button>
      </View>
    );
  }

  return (
    <>
      <WorkHeader />
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={status === "ready" ? requests : []}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<WorkTitle title="Booking requests" detail="Clients waiting for your answer." />}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={Hairline}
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
              <Text className="text-[13px] font-semibold text-muted-foreground">{item.clientNote}</Text>
            </View>
            <Text className="text-[15px] text-foreground">{whenLabel(item.startsAt, item.endsAt)}</Text>
            <Text className="text-[15px] text-muted-foreground">
              {[item.serviceLabel, item.location].filter(Boolean).join(" · ") || "Service to be agreed"}
            </Text>
            {item.message ? <Text className="text-[15px] leading-[21px] text-foreground">“{item.message}”</Text> : null}
            {item.chatUrl ? <ChatButton url={item.chatUrl} /> : null}
            <View className="flex-row gap-item pt-inline">
              <Pressable
                accessibilityRole="button"
                disabled={busy === item.id}
                onPress={() => (declining === item.id ? void respond(item, false) : setDeclining(item.id))}
                className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-secondary px-inset active:opacity-70"
              >
                <Text className="text-center font-semibold text-destructive">
                  {declining === item.id ? "Tap again to decline" : "Decline"}
                </Text>
              </Pressable>
              <Button className="flex-1" disabled={busy === item.id} onPress={() => void respond(item, true)}>
                {busy === item.id ? "Saving…" : "Accept"}
              </Button>
            </View>
          </View>
        )}
      />
    </>
  );
}
