import { router } from "expo-router";
import { View } from "react-native";

import { ListScreen } from "@/components/bluelink/ListScreen";
import { ProviderRow } from "@/components/bluelink/ProviderRow";
import { listFavorites } from "@/lib/api.gen";
import { useLoad } from "@/lib/use-load";

export default function SavedScreen() {
  const state = useLoad(listFavorites);
  return (
    <ListScreen
      title="Saved providers"
      status={state.status}
      items={state.data?.providers ?? []}
      keyOf={(item) => item.id}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      empty={{
        title: "Save the service providers you like",
        detail: "Tap Save on a service provider's page to find them here next time.",
        action: "Find a service provider",
        onAction: () => router.navigate("/"),
      }}
      renderItem={(item) => (
        <View className="-mx-margin">
          <ProviderRow provider={item} />
        </View>
      )}
    />
  );
}
