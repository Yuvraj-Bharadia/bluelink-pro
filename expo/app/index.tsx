import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { ProviderRow, type ProviderSummary } from "@/components/bluelink/ProviderRow";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listServices, searchProviders, type ListServicesOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { serviceIcon } from "@/lib/services";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Service = ListServicesOutput["services"][number];
type Status = "loading" | "ready" | "error";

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
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const request = useRef(0);
  const backend = isBackendAvailable();

  // Search as people type, a moment after they pause.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const load = useCallback(
    async (mode: "replace" | "refresh") => {
      const id = ++request.current;
      if (mode === "replace") setStatus("loading");
      try {
        const page = await searchProviders({ ...(query ? { q: query } : {}), ...(serviceId ? { serviceId } : {}) });
        if (id !== request.current) return;
        setProviders(page.providers);
        setNextOffset(page.nextOffset);
        setStatus("ready");
      } catch {
        if (id !== request.current) return;
        setStatus("error");
      }
    },
    [query, serviceId],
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
      const page = await searchProviders({
        ...(query ? { q: query } : {}),
        ...(serviceId ? { serviceId } : {}),
        offset: nextOffset,
      });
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

  const filtered = Boolean(query || serviceId);
  const clearFilters = () => {
    setText("");
    setQuery("");
    setServiceId(null);
  };

  const header = (
    <View className="pb-stack">
      <View className="gap-inset px-margin pb-inset">
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-[40px] tracking-tight text-foreground">
          What do you need help with?
        </Text>
        <View className="min-h-[52px] flex-row items-center gap-stack rounded-full bg-input px-inset">
          <SymbolView {...symbolProps("magnifyingglass")} size={20} tintColor={c.mutedForeground} />
          <Input
            className="flex-1 bg-transparent px-0 text-[17px]"
            value={text}
            onChangeText={setText}
            placeholder="A service or a provider's name"
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search services and providers"
          />
          {text ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setText("")}
              className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
            >
              <SymbolView {...symbolProps("xmark.circle.fill")} size={20} tintColor={c.mutedForeground} />
            </Pressable>
          ) : null}
        </View>
      </View>
      {services.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}
        >
          {services.map((service) => {
            const selected = service.id === serviceId;
            const icon = serviceIcon(service.slug);
            return (
              <Pressable
                key={service.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={service.name}
                onPress={() => setServiceId(selected ? null : service.id)}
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
      ) : null}
      <View className="h-hairline bg-border" />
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
  } else if (status === "ready") {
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
        data={status === "ready" ? providers : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ProviderRow provider={item} />}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={loadingMore ? <ActivityIndicator className="py-inset" color={c.primary} /> : undefined}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={c.primary} />}
        contentContainerStyle={{ ...readable, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }}
      />
    </KeyboardAvoidingView>
  );
}

// The line between two providers starts at the text, past the photo.
function Separator() {
  return <View className="ml-[96px] mr-margin h-hairline bg-border" />;
}
