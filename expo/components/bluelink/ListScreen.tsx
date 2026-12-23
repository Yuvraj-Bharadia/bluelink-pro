import type { ReactElement } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { RowsSkeleton, WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import type { LoadStatus } from "@/lib/use-load";

type Props<T> = {
  title: string;
  detail?: string;
  status: LoadStatus;
  items: T[];
  keyOf: (item: T) => string;
  renderItem: (item: T, index: number) => ReactElement;
  refreshing: boolean;
  onRefresh: () => void;
  onRetry: () => void;
  // What the screen says before it has anything: what will appear, and the step that fills it.
  empty: { title: string; detail: string; action?: string; onAction?: () => void };
  top?: ReactElement;
  bottom?: ReactElement;
};

/** A titled list of filled blocks with its loading, failed and empty states, shared by the phone's list screens. */
export function ListScreen<T>({ title, detail, status, items, keyOf, renderItem, refreshing, onRefresh, onRetry, empty, top, bottom }: Props<T>) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  let none = <RowsSkeleton label={`Loading ${title.toLowerCase()}`} />;
  if (status === "error") {
    none = <LoadProblem title={`We couldn't load ${title.toLowerCase()}`} detail="Check your connection and try again." onRetry={onRetry} />;
  } else if (status === "ready") {
    none = (
      <View className="items-center gap-stack px-margin py-pause">
        <Text variant="subtitle" className="text-center">
          {empty.title}
        </Text>
        <Text className="text-center text-[15px] leading-[21px] text-muted-foreground">{empty.detail}</Text>
        {empty.action && empty.onAction ? (
          <Button variant="tinted" className="mt-item min-w-[200px]" onPress={empty.onAction}>
            {empty.action}
          </Button>
        ) : null}
      </View>
    );
  }
  return (
    <>
      <WorkHeader />
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={status === "ready" ? items : []}
        keyExtractor={keyOf}
        renderItem={({ item, index }) => <View className="px-margin pb-item">{renderItem(item, index)}</View>}
        ListHeaderComponent={
          <View>
            <WorkTitle title={title} {...(detail ? { detail } : {})} />
            {top}
          </View>
        }
        ListEmptyComponent={none}
        ListFooterComponent={bottom}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.primary} onRefresh={onRefresh} />}
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
      />
    </>
  );
}

/** One filled block in a list. */
export function Block({ children, tone = "bg-card" }: { children: React.ReactNode; tone?: string }) {
  return <View className={`gap-inline rounded-card p-inset ${tone}`}>{children}</View>;
}
