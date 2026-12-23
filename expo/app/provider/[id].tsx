import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { ProviderAvatar } from "@/components/bluelink/ProviderAvatar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, getFavorite, getProvider, removeFavorite, requestCall, saveFavorite, startConversation, type GetProviderOutput } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { useSession } from "@/lib/supabase-auth";
import { providerKind, ratingLabel, reviewDate } from "@/lib/format";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type State = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ready"; provider: GetProviderOutput };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-item pb-group">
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
  const toast = useToast();
  const { session } = useSession();
  const signedIn = Boolean(session);
  const [saved, setSaved] = useState(false);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    if (!signedIn) return setSaved(false);
    getFavorite({ id })
      .then((result) => setSaved(result.saved))
      .catch(() => undefined);
  }, [id, signedIn]);

  // Saving, messaging and asking for a call belong to an account; booking still works without one.
  const withAccount = (work: () => Promise<void>, failure: string) => {
    if (!signedIn) {
      toast.show({ message: "Sign in to do that. You can still book without an account." });
      router.push("/sign-in");
      return;
    }
    if (acting) return;
    setActing(true);
    work()
      .catch((error: unknown) => toast.show({ message: problemText(error, failure) }))
      .finally(() => setActing(false));
  };

  // Saving answers at once and never holds up the other buttons.
  const toggleSaved = () => {
    if (!signedIn) return withAccount(async () => undefined, "");
    const next = !saved;
    setSaved(next);
    (next ? saveFavorite({ id }) : removeFavorite({ id }))
      .then(() => toast.show({ message: next ? "Saved. Find them under Saved providers." : "Removed from saved providers" }))
      .catch((error: unknown) => {
        setSaved(!next);
        toast.show({ message: problemText(error, "That couldn't be saved. Try again.") });
      });
  };

  const message = (name: string) =>
    withAccount(async () => {
      const conversation = await startConversation({ providerId: id });
      router.push({ pathname: "/messages/[id]", params: { id: conversation.id, name } });
    }, "The conversation couldn't be opened. Try again.");

  const askForCall = () =>
    withAccount(async () => {
      await requestCall({ id });
      toast.show({ message: "They've been asked to call you back", symbol: "checkmark.circle.fill" });
    }, "The call request couldn't be sent. Try again.");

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
          {p.verified ? (
            <View className="flex-row items-center gap-inline">
              <SymbolView {...symbolProps("checkmark.seal.fill", { android: "verified" })} size={16} tintColor={c.brand} />
              <Text className="text-[15px] font-medium text-foreground">Verified by BlueLink</Text>
            </View>
          ) : null}
          <View
            className="mt-stack flex-row rounded-card bg-card py-inset"
            accessibilityLabel={ratingLabel(p.ratingAvg, p.ratingCount)}
          >
            <Fact
              value={rated && p.ratingAvg !== null ? p.ratingAvg.toFixed(1) : "New"}
              label={rated ? (p.ratingCount === 1 ? "1 review" : `${p.ratingCount} reviews`) : "on BlueLink"}
              star={rated}
            />
            {p.yearsExperience ? (
              <Fact value={String(p.yearsExperience)} label={p.yearsExperience === 1 ? "year of experience" : "years of experience"} divided />
            ) : null}
            <Fact value={p.providerType === "company" ? "Company" : "Independent"} label="service provider" divided />
          </View>
        </View>

        <View className="flex-row gap-stack pb-group">
          <Button variant="tinted" className="flex-1 px-stack" onPress={() => message(title)}>
            Message
          </Button>
          <Button variant="tinted" className="flex-1 px-stack" onPress={askForCall}>
            Ask for a call
          </Button>
          <Button variant="tinted" className="flex-1 px-stack" onPress={toggleSaved}>
            {saved ? "Saved" : "Save"}
          </Button>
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
                  <SymbolView {...symbolProps("star.fill")} size={13} tintColor={c.star} />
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
          className="flex-row items-center gap-item border-t-hairline border-border bg-background px-margin pt-item"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View className="flex-1 gap-inline">
            {ready.hourlyRate !== null ? (
              <View className="flex-row items-baseline gap-inline">
                <Text className="text-[13px] font-medium text-muted-foreground">AED</Text>
                <Text className="text-[22px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {Math.round(ready.hourlyRate)}
                </Text>
                <Text className="text-[15px] text-muted-foreground">per hour</Text>
              </View>
            ) : (
              <Text className="text-[17px] font-semibold text-foreground">Price on request</Text>
            )}
            <Text className="text-[13px] leading-[17px] text-muted-foreground">
              {ready.requiresApproval ? "They confirm each request" : "Open times confirmed at once"}
            </Text>
          </View>
          <Button className="px-margin" onPress={() => router.push({ pathname: "/book/[id]", params: { id: ready.id } })}>
            Request a booking
          </Button>
        </View>
      ) : null}
    </>
  );
}

// One figure in the strip under the provider's name: what it is, and what it counts.
function Fact({ value, label, star, divided }: { value: string; label: string; star?: boolean; divided?: boolean }) {
  const c = useThemeColors();
  return (
    <View className={divided ? "flex-1 items-center gap-inline border-l-hairline border-border px-stack" : "flex-1 items-center gap-inline px-stack"}>
      <View className="flex-row items-center gap-inline">
        {star ? <SymbolView {...symbolProps("star.fill")} size={14} tintColor={c.star} /> : null}
        <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {value}
        </Text>
      </View>
      <Text className="text-center text-[13px] leading-[17px] text-muted-foreground">{label}</Text>
    </View>
  );
}
