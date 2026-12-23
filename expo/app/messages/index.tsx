import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { ListScreen } from "@/components/bluelink/ListScreen";
import { ProviderAvatar } from "@/components/bluelink/ProviderAvatar";
import { Text } from "@/components/ui/Text";
import { listConversations } from "@/lib/api.gen";
import { stamp } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

export default function MessagesScreen() {
  const state = useLoad(listConversations);
  return (
    <ListScreen
      title="Messages"
      status={state.status}
      items={state.data?.conversations ?? []}
      keyOf={(item) => item.id}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      empty={{
        title: "Your conversations will appear here",
        detail: "Open a service provider's page and tap Message to ask them a question.",
        action: "Find a service provider",
        onAction: () => router.navigate("/"),
      }}
      renderItem={(item) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Conversation with ${item.otherName}`}
          onPress={() => router.push({ pathname: "/messages/[id]", params: { id: item.id, name: item.otherName } })}
          className="min-h-[76px] flex-row items-center gap-item rounded-card bg-card p-item active:opacity-70"
        >
          <ProviderAvatar name={item.otherName} url={null} size={52} />
          <View className="flex-1 gap-inline">
            <View className="flex-row items-baseline gap-stack">
              <Text className="flex-1 text-[17px] font-semibold text-foreground">{item.otherName}</Text>
              <Text className="text-[13px] text-muted-foreground">{stamp(item.lastAt)}</Text>
            </View>
            <Text className="text-[15px] text-muted-foreground" numberOfLines={1}>
              {item.lastMessage ?? "No messages yet. Say hello."}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}
