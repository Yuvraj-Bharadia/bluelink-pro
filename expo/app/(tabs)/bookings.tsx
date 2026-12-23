import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { TourTarget } from "@/components/bluelink/Tutorial";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  ApiError,
  cancelGuestRequest,
  cancelRequest,
  claimGuestRequests,
  getGuestRequest,
  listMyRequests,
  type ListMyRequestsOutput,
} from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { requestState, whenLabel } from "@/lib/format";
import { forgetGuestTokens, loadGuestTokens } from "@/lib/guest-requests";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { useSession } from "@/lib/supabase-auth";
import { useTabScreenPadding } from "@/lib/tab-insets";
import { useThemeColors } from "@/lib/theme";

type Request = ListMyRequestsOutput["requests"][number] & { guest: boolean };
type Status = "loading" | "ready" | "error";

export default function BookingsScreen() {
  const padding = useTabScreenPadding();
  const c = useThemeColors();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = Boolean(session);
  const [requests, setRequests] = useState<Request[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const run = useRef(0);
  const backend = isBackendAvailable();

  const load = useCallback(async () => {
    const id = ++run.current;
    try {
      const tokens = await loadGuestTokens();
      let next: Request[];
      if (signedIn) {
        // Bookings made before signing in move to the account.
        if (tokens.length) {
          await claimGuestRequests({ tokens })
            .then(() => forgetGuestTokens())
            .catch(() => undefined);
        }
        const page = await listMyRequests();
        next = page.requests.map((r) => ({ ...r, guest: false }));
      } else {
        const gone: string[] = [];
        const found = await Promise.all(
          tokens.map((token) =>
            getGuestRequest({ token }).catch((error: unknown) => {
              if (error instanceof ApiError && error.status === 404) {
                gone.push(token);
                return null;
              }
              throw error;
            }),
          ),
        );
        if (gone.length) await forgetGuestTokens(gone);
        next = found
          .filter((r): r is NonNullable<typeof r> => r !== null)
          .map((r) => ({ ...r, guest: true }))
          .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
      }
      if (id !== run.current) return;
      setRequests(next);
      setStatus("ready");
    } catch {
      if (id !== run.current) return;
      setStatus("error");
    }
  }, [signedIn]);

  useFocusEffect(
    useCallback(() => {
      if (backend && !sessionLoading) void load();
    }, [backend, sessionLoading, load]),
  );

  const cancel = async (request: Request) => {
    setConfirming(null);
    const before = requests;
    setRequests((current) => current.map((r) => (r.id === request.id ? { ...r, status: "cancelled" } : r)));
    try {
      if (request.guest) await cancelGuestRequest({ token: request.id });
      else await cancelRequest({ id: request.id });
      toast.show({ message: "Request cancelled" });
    } catch (error) {
      setRequests(before);
      toast.show({ message: problemText(error, "We couldn't cancel that request. Try again.") });
    }
  };

  const header = (
    <View className="gap-inline px-margin pb-inset">
      <TourTarget name="bookings" className="self-start">
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-[40px] tracking-tight text-foreground">
          Bookings
        </Text>
      </TourTarget>
      {!signedIn && !sessionLoading && requests.length ? (
        <Text className="text-[15px] text-muted-foreground">Made on this phone without an account.</Text>
      ) : null}
    </View>
  );

  let empty = (
    <View accessibilityLabel="Loading your bookings">
      {[0, 1, 2].map((i) => (
        <View key={i} className="gap-stack px-margin py-inset">
          <View className="h-[18px] w-1/2 rounded-full bg-muted" />
          <View className="h-[14px] w-2/3 rounded-full bg-muted" />
          <View className="h-[14px] w-1/3 rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
  if (!backend) {
    empty = <LoadProblem title="Bookings can't load here" detail="BlueLink isn't connected in this view of the app." />;
  } else if (status === "error") {
    empty = <LoadProblem title="We couldn't load your bookings" detail="Check your connection and try again." onRetry={() => void load()} />;
  } else if (status === "ready") {
    empty = (
      <View className="items-center gap-stack px-margin py-pause">
        <Text variant="subtitle" className="text-center">
          Your bookings will appear here
        </Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          Ask a service provider for a time and follow their reply here.
        </Text>
        <Button className="mt-item min-w-[200px]" onPress={() => router.navigate("/")}>
          Find a service provider
        </Button>
      </View>
    );
  }

  const footer =
    !signedIn && !sessionLoading && status === "ready" ? (
      <View className="mx-margin mt-group gap-item border-t-hairline border-border pt-group">
        <Text className="text-[15px] leading-[21px] text-muted-foreground">
          Sign in to see bookings made with your BlueLink account and keep these ones safe.
        </Text>
        <Button variant="tinted" onPress={() => router.push("/sign-in")}>
          Sign in or create an account
        </Button>
      </View>
    ) : undefined;

  return (
    <FlatList
      className="flex-1 bg-background"
      data={status === "ready" ? requests : []}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      ItemSeparatorComponent={Separator}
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
      contentContainerStyle={{ ...readable, ...padding }}
      renderItem={({ item }) => {
        const state = requestState(item.status, item.bookingStatus);
        const tone = state.tone === "good" ? "text-primary" : state.tone === "waiting" ? "text-foreground" : "text-muted-foreground";
        return (
          <View className="gap-inline px-margin py-inset">
            <View className="flex-row items-baseline gap-stack">
              <Text className="flex-1 text-[17px] font-semibold text-foreground">{item.providerName}</Text>
              <Text className={`text-[13px] font-semibold ${tone}`}>{state.label}</Text>
            </View>
            <Text className="text-[15px] text-foreground">{whenLabel(item.startsAt, item.endsAt)}</Text>
            <Text className="text-[15px] text-muted-foreground">
              {[item.serviceLabel, item.location].filter(Boolean).join(" · ") || "Service to be agreed"}
            </Text>
            {"canReview" in item && item.canReview ? (
              <Button
                variant="tinted"
                className="mt-stack self-start"
                onPress={() => router.push({ pathname: "/review/[id]", params: { id: item.id, name: item.providerName } })}
              >
                Leave a review
              </Button>
            ) : null}
            {item.status === "pending" ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => (confirming === item.id ? void cancel(item) : setConfirming(item.id))}
                className="min-h-[44px] self-start justify-center active:opacity-60"
              >
                <Text className="text-[15px] font-semibold text-destructive">
                  {confirming === item.id ? "Tap again to cancel this request" : "Cancel request"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        );
      }}
    />
  );
}

function Separator() {
  return <View className="ml-margin h-hairline bg-border" />;
}
