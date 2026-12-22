import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { ProviderAvatar } from "@/components/bluelink/ProviderAvatar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ApiError, getProvider, type GetProviderOutput } from "@/lib/api.gen";
import { providerKind, ratingLabel, reviewDate } from "@/lib/format";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type State = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ready"; provider: GetProviderOutput };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-item border-t-hairline border-border py-group">
      <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Price({ amount, unit }: { amount: number; unit: string }) {
  return (
    <View className="flex-1">
      <View className="flex-row items-baseline gap-inline">
        <Text className="text-[15px] font-medium text-muted-foreground">AED</Text>
        <Text className="text-[28px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {Math.round(amount)}
        </Text>
      </View>
      <Text className="text-[15px] text-muted-foreground">{unit}</Text>
    </View>
  );
}

export default function ProviderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      setState({ status: "ready", provider: await getProvider({ id }) });
    } catch (error) {
      const gone = error instanceof ApiError && (error.status === 404 || error.status === 400);
      setState({ status: gone ? "missing" : "error" });
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const ready = state.status === "ready" ? state.provider : null;
  let body: React.ReactNode;
  if (state.status === "loading") {
    body = (
      <View className="gap-inset pt-inset" accessibilityLabel="Loading this service provider">
        <View className="h-[96px] w-[96px] rounded-full bg-muted" />
        <View className="h-[28px] w-3/5 rounded-full bg-muted" />
        <View className="h-[16px] w-2/5 rounded-full bg-muted" />
        <View className="mt-group h-[16px] w-full rounded-full bg-muted" />
        <View className="h-[16px] w-4/5 rounded-full bg-muted" />
      </View>
    );
  } else if (state.status === "missing") {
    body = <LoadProblem title="This provider isn't listed any more" detail="Go back to see who is available." />;
  } else if (state.status === "error") {
    body = (
      <LoadProblem
        title="We couldn't load this provider"
        detail="Check your connection and try again."
        onRetry={() => void load()}
      />
    );
  } else {
    const p = state.provider;
    const title = p.companyName ?? p.name;
    const rated = p.ratingCount > 0 && p.ratingAvg !== null;
    body = (
      <>
        <View className="gap-item pb-group pt-inset">
          <ProviderAvatar name={p.name} url={p.avatarUrl} size={96} />
          <View className="gap-inline">
            <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] tracking-tight text-foreground">
              {title}
            </Text>
            <Text className="text-[17px] text-muted-foreground">
              {p.companyName ? `${providerKind(p.providerType)}, run by ${p.name}` : providerKind(p.providerType)}
            </Text>
          </View>
          <View className="flex-row flex-wrap items-center gap-x-inset gap-y-stack">
            <View className="flex-row items-center gap-inline">
              {rated ? <SymbolView {...symbolProps("star.fill")} size={15} tintColor={c.primary} /> : null}
              <Text className="text-[15px] font-medium text-foreground">{ratingLabel(p.ratingAvg, p.ratingCount)}</Text>
            </View>
            {p.verified ? (
              <View className="flex-row items-center gap-inline">
                <SymbolView {...symbolProps("checkmark.seal.fill", { android: "verified" })} size={16} tintColor={c.primary} />
                <Text className="text-[15px] font-medium text-foreground">Verified by BlueLink</Text>
              </View>
            ) : null}
            {p.yearsExperience ? (
              <Text className="text-[15px] text-muted-foreground">
                {p.yearsExperience} {p.yearsExperience === 1 ? "year" : "years"} of experience
              </Text>
            ) : null}
          </View>
        </View>

        <Section title="Hiring prices">
          {p.hourlyRate !== null || p.dailyRate !== null ? (
            <View className="flex-row gap-inset">
              {p.hourlyRate !== null ? <Price amount={p.hourlyRate} unit="per hour" /> : null}
              {p.dailyRate !== null ? <Price amount={p.dailyRate} unit="per day" /> : null}
            </View>
          ) : (
            <Text className="text-[17px] leading-[22px] text-muted-foreground">Shared when you ask for a booking.</Text>
          )}
        </Section>

        {p.bio ? (
          <Section title="About">
            <Text className="text-[17px] leading-[24px] text-foreground">{p.bio}</Text>
          </Section>
        ) : null}

        {p.services.length ? (
          <Section title="Services">
            <View className="flex-row flex-wrap gap-stack">
              {p.services.map((name) => (
                <View key={name} className="rounded-full bg-secondary px-item py-stack">
                  <Text className="text-[15px] font-medium text-foreground">{name}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {p.areas.length ? (
          <Section title="Where they work">
            <Text className="text-[17px] leading-[24px] text-foreground">{p.areas.join(", ")}</Text>
          </Section>
        ) : null}

        {p.languages.length ? (
          <Section title="Languages">
            <Text className="text-[17px] leading-[24px] text-foreground">{p.languages.join(", ")}</Text>
          </Section>
        ) : null}

        <Section title="Reviews">
          {p.reviews.length ? (
            p.reviews.map((review) => (
              <View key={review.id} className="gap-inline pb-item">
                <View className="flex-row items-center gap-inline">
                  <SymbolView {...symbolProps("star.fill")} size={13} tintColor={c.primary} />
                  <Text className="text-[15px] font-semibold text-foreground">{review.rating} out of 5</Text>
                  <Text className="flex-1 text-right text-[13px] text-muted-foreground">{reviewDate(review.createdAt)}</Text>
                </View>
                {review.comment ? <Text className="text-[17px] leading-[24px] text-foreground">{review.comment}</Text> : null}
                {review.reply ? (
                  <Text className="text-[15px] leading-[22px] text-muted-foreground">Reply: {review.reply}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text className="text-[17px] leading-[22px] text-muted-foreground">
              No reviews yet. {title} is new on BlueLink.
            </Text>
          )}
        </Section>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "", headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingBottom: 32 + (ready ? 0 : insets.bottom) }}
      >
        {body}
      </ScrollView>
      {ready ? (
        <View
          className="gap-stack border-t-hairline border-border bg-background px-margin pt-item"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <Text className="text-center text-[13px] text-muted-foreground">
            {ready.requiresApproval
              ? "They confirm each request before it's booked."
              : "Open times are confirmed straight away."}
          </Text>
          <Button onPress={() => router.push({ pathname: "/book/[id]", params: { id: ready.id } })}>Request a booking</Button>
        </View>
      ) : null}
    </>
  );
}
