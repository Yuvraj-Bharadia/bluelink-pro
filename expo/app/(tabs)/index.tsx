import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { AssistantBox } from "@/components/bluelink/AssistantBox";
import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { ProviderRow, type ProviderSummary } from "@/components/bluelink/ProviderRow";
import { TourTarget, useTutorial } from "@/components/bluelink/Tutorial";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, askAssistant, listServices, searchProviders, type ListServicesOutput, type SearchProvidersInput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { serviceIcon } from "@/lib/services";
import { symbolProps } from "@/lib/symbols";
import { useTabScreenPadding } from "@/lib/tab-insets";
import { useThemeColors } from "@/lib/theme";

type Service = ListServicesOutput["services"][number];
type Status = "loading" | "ready" | "error";
// What the list is narrowed to: a typed name, a tapped service, or what the assistant understood.
type Filters = Pick<SearchProvidersInput, "q" | "serviceId" | "areaSlug" | "providerType" | "verifiedOnly">;
type Understood = { summary: string; areaName: string | null; heardIn: string | null };
const NO_FILTERS: Filters = {};

function SkeletonRows() {
  return (
    <View accessibilityLabel="Loading service providers">
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} className="min-h-[88px] flex-row items-center gap-item px-margin py-item">
          <View className="h-[64px] w-[64px] rounded-full bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[16px] w-3/5 rounded-full bg-muted" />
            <View className="h-[12px] w-2/5 rounded-full bg-muted" />
            <View className="h-[12px] w-1/4 rounded-full bg-muted" />
          </View>
          <View className="h-[22px] w-[56px] rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
}

export default function ExploreScreen() {
  const padding = useTabScreenPadding();
  const c = useThemeColors();
  const [services, setServices] = useState<Service[]>([]);
  const [text, setText] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [understood, setUnderstood] = useState<Understood | null>(null);
  const [widened, setWidened] = useState(false);
  const [thinking, setThinking] = useState(false);
  const tutorial = useTutorial();
  const toast = useToast();
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const request = useRef(0);
  const asking = useRef(0);
  const backend = isBackendAvailable();

  const load = useCallback(
    async (mode: "replace" | "refresh") => {
      const id = ++request.current;
      if (mode === "replace") setStatus("loading");
      try {
        let page = await searchProviders(filters);
        let anywhere = false;
        if (!page.providers.length && filters.areaSlug) {
          // BlueLink is young: when nobody covers the area yet, show who offers the service elsewhere.
          const { areaSlug: _area, ...rest } = filters;
          page = await searchProviders(rest);
          anywhere = page.providers.length > 0;
        }
        if (id !== request.current) return;
        setWidened(anywhere);
        setProviders(page.providers);
        setNextOffset(page.nextOffset);
        setStatus("ready");
      } catch {
        if (id !== request.current) return;
        setStatus("error");
      }
    },
    [filters],
  );

  useEffect(() => {
    if (backend) void load("replace");
  }, [backend, load]);

  useEffect(() => {
    if (!backend) return;
    // The services strip is a convenience: without it people can still search by typing.
    listServices()
      .then((result) => setServices(result.services))
      .catch(() => setServices([]));
  }, [backend]);

  const loadMore = async () => {
    if (nextOffset === null || loadingMore || status !== "ready") return;
    const id = request.current;
    setLoadingMore(true);
    try {
      const { areaSlug, ...rest } = filters;
      const page = await searchProviders({ ...(widened ? rest : { ...rest, ...(areaSlug ? { areaSlug } : {}) }), offset: nextOffset });
      if (id !== request.current) return;
      setProviders((current) => {
        const seen = new Set(current.map((p) => p.id));
        return [...current, ...page.providers.filter((p) => !seen.has(p.id))];
      });
      setNextOffset(page.nextOffset);
    } catch {
      // The list already shown stays; reaching the end again retries.
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    await load("refresh");
    setRefreshing(false);
  };

  const filtered = filters !== NO_FILTERS;
  const clearFilters = () => {
    asking.current += 1;
    setThinking(false);
    setText("");
    setUnderstood(null);
    setFilters(NO_FILTERS);
  };

  // Works out which service a typed or spoken need is about; a provider's name falls through to a name search.
  const ask = async (need: string) => {
    const byName = () => {
      setUnderstood(null);
      setFilters({ q: need.slice(0, 80) });
    };
    const id = ++asking.current;
    if (need.length < 3) return byName();
    setThinking(true);
    try {
      const answer = await askAssistant({ query: need });
      // Cleared or replaced while BlueLink was thinking: the newer choice stands.
      if (id !== asking.current) return;
      const service = answer.services[0];
      if (!service) return byName();
      setUnderstood({
        summary: answer.summary || `Showing ${service.name}`,
        areaName: answer.area?.name ?? null,
        heardIn: answer.languageName && answer.languageName !== "English" ? answer.languageName : null,
      });
      setFilters({
        serviceId: service.id,
        ...(answer.area ? { areaSlug: answer.area.slug } : {}),
        ...(answer.providerType === "company" || answer.providerType === "freelancer" ? { providerType: answer.providerType } : {}),
        ...(answer.verifiedOnly ? { verifiedOnly: true } : {}),
      });
    } catch (error) {
      if (id !== asking.current) return;
      if (error instanceof ApiError && error.status === 429) toast.show({ message: error.message });
      byName();
    } finally {
      if (id === asking.current) setThinking(false);
    }
  };

  const chooseService = (id: string | null) => {
    asking.current += 1;
    setThinking(false);
    setText("");
    setUnderstood(null);
    setFilters(id ? { serviceId: id } : NO_FILTERS);
  };

  const header = (
    <View className="pb-stack">
      <View className="gap-item px-margin pb-inset">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-stack">
            <Image source={require("../../assets/icon.png")} style={{ width: 32, height: 32, borderRadius: 8 }} accessible={false} />
            <Text className="text-[17px] font-bold tracking-tight text-foreground">BlueLink</Text>
          </View>
          <TourTarget name="tutorial">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutorial"
              disabled={tutorial.starting}
              onPress={tutorial.start}
              className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-secondary px-item active:opacity-60"
            >
              <SymbolView {...symbolProps("questionmark.circle")} size={18} tintColor={c.foreground} />
              <Text className="text-[15px] font-semibold text-foreground">Tutorial</Text>
            </Pressable>
          </TourTarget>
        </View>
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-[40px] tracking-tight text-foreground">
          What do you need help with today?
        </Text>
        <AssistantBox value={text} onChangeText={setText} onAsk={(need) => void ask(need)} onClear={clearFilters} thinking={thinking} />
        {understood ? (
          <Text accessibilityLiveRegion="polite" className="text-[15px] leading-[21px] text-muted-foreground">
            {understood.heardIn ? `Heard in ${understood.heardIn}. ` : ""}
            {understood.summary}
            {widened && understood.areaName ? ` No one covers ${understood.areaName} yet, so here is everyone who offers it.` : ""}
          </Text>
        ) : null}
      </View>
      {services.length ? (
        <TourTarget name="services">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}
          >
            {services.map((service) => {
              const selected = service.id === filters.serviceId;
              const icon = serviceIcon(service.slug);
              return (
                <Pressable
                  key={service.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={service.name}
                  onPress={() => chooseService(selected ? null : service.id)}
                  className="min-h-[72px] min-w-[76px] items-center justify-end gap-inline px-stack pt-stack active:opacity-60"
                >
                  <SymbolView
                    {...symbolProps(icon.sf, { android: icon.android })}
                    size={26}
                    tintColor={selected ? c.primary : c.mutedForeground}
                  />
                  <Text
                    className={
                      selected ? "text-[13px] font-semibold text-primary" : "text-[13px] font-medium text-muted-foreground"
                    }
                  >
                    {service.name}
                  </Text>
                  <View className={selected ? "h-[3px] w-full rounded-full bg-primary" : "h-[3px] w-full"} />
                </Pressable>
              );
            })}
          </ScrollView>
        </TourTarget>
      ) : null}
      {status === "ready" && !thinking && providers.length ? (
        <Text accessibilityRole="header" className="px-margin pt-inset text-[22px] font-bold tracking-tight text-foreground">
          {filtered ? "Who can help" : "Service providers"}
        </Text>
      ) : null}
    </View>
  );

  let empty = <SkeletonRows />;
  if (!backend) {
    empty = <LoadProblem title="Service providers can't load here" detail="BlueLink isn't connected in this view of the app." />;
  } else if (status === "error") {
    empty = (
      <LoadProblem
        title="We couldn't load service providers"
        detail="Check your connection and try again."
        onRetry={() => void load("replace")}
      />
    );
  } else if (status === "ready" && !thinking) {
    empty = filtered ? (
      <View className="items-center gap-stack px-margin py-pause">
        <Text variant="subtitle" className="text-center">
          No one matches that yet
        </Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          BlueLink is growing in the UAE. Try another service or see everyone.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={clearFilters}
          className="mt-item min-h-[44px] min-w-[140px] items-center justify-center rounded-control bg-primary/15 px-inset active:bg-primary/20"
        >
          <Text className="font-semibold text-primary">See all providers</Text>
        </Pressable>
      </View>
    ) : (
      <LoadProblem
        title="Service providers are joining soon"
        detail="BlueLink is launching in the UAE. Pull down to check again."
        onRetry={() => void load("replace")}
      />
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={status === "ready" && !thinking ? providers : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) =>
          index === 0 ? (
            <TourTarget name="provider">
              <ProviderRow provider={item} />
            </TourTarget>
          ) : (
            <ProviderRow provider={item} />
          )
        }
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={loadingMore ? <ActivityIndicator className="py-inset" color={c.primary} /> : undefined}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={c.primary} />}
        contentContainerStyle={{ ...readable, ...padding }}
      />
    </KeyboardAvoidingView>
  );
}

// The line between two providers starts at the text, past the photo.
function Separator() {
  return <View className="ml-[96px] mr-margin h-hairline bg-border" />;
}
