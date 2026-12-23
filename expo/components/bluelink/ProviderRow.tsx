import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { ZoomLink } from "@/components/ui/ZoomLink";
import type { SearchProvidersOutput } from "@/lib/api.gen";
import { providerKind, ratingLabel } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

import { ProviderAvatar } from "./ProviderAvatar";

export type ProviderSummary = SearchProvidersOutput["providers"][number];

/** One provider in a list: who they are, where they work, how they are rated and what an hour costs. */
export function ProviderRow({ provider }: { provider: ProviderSummary }) {
  const c = useThemeColors();
  const title = provider.companyName ?? provider.name;
  const rated = provider.ratingCount > 0 && provider.ratingAvg !== null;
  const price = provider.hourlyRate !== null ? `, AED ${Math.round(provider.hourlyRate)} per hour` : "";
  return (
    <ZoomLink
      href={{ pathname: "/provider/[id]", params: { id: provider.id } }}
      accessibilityLabel={`${title}, ${providerKind(provider.providerType)}, ${ratingLabel(provider.ratingAvg, provider.ratingCount)}${price}`}
    >
      <View className="min-h-[96px] flex-row items-center gap-inset px-margin py-item active:bg-card">
        <ProviderAvatar name={provider.name} url={provider.avatarUrl} size={76} />
        <View className="flex-1 gap-inline">
          <View className="flex-row items-center gap-inline">
            <Text className="shrink text-[20px] font-semibold leading-[24px] text-foreground">{title}</Text>
            {provider.verified ? (
              <SymbolView {...symbolProps("checkmark.seal.fill", { android: "verified" })} size={16} tintColor={c.brand} />
            ) : null}
          </View>
          <Text className="text-[15px] text-muted-foreground" numberOfLines={1}>
            {[providerKind(provider.providerType), provider.areaName].filter(Boolean).join(" in ")}
          </Text>
          <View className="flex-row items-center gap-inline">
            {rated ? <SymbolView {...symbolProps("star.fill")} size={13} tintColor={c.star} /> : null}
            <Text className="flex-1 text-[13px] text-muted-foreground">
              {ratingLabel(provider.ratingAvg, provider.ratingCount)}
            </Text>
          </View>
        </View>
        {provider.hourlyRate !== null ? (
          <View className="items-end">
            <View className="flex-row items-baseline gap-inline">
              <Text className="text-[13px] font-medium text-muted-foreground">AED</Text>
              <Text className="text-[22px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {Math.round(provider.hourlyRate)}
              </Text>
            </View>
            <Text className="text-[13px] text-muted-foreground">per hour</Text>
          </View>
        ) : (
          <Text className="text-[13px] text-muted-foreground">Price on request</Text>
        )}
      </View>
    </ZoomLink>
  );
}
