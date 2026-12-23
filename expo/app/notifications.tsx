import { useEffect } from "react";

import { Block, ListScreen } from "@/components/bluelink/ListScreen";
import { Text } from "@/components/ui/Text";
import { listNotifications, markNotificationsRead } from "@/lib/api.gen";
import { stamp } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

export default function NotificationsScreen() {
  const state = useLoad(listNotifications);
  const unread = state.data?.unread ?? 0;

  // Opening the list is reading it; the new ones stay highlighted until the next visit.
  useEffect(() => {
    if (unread > 0) void markNotificationsRead().catch(() => undefined);
  }, [unread]);

  return (
    <ListScreen
      title="Notifications"
      status={state.status}
      items={state.data?.notifications ?? []}
      keyOf={(item) => item.id}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      empty={{ title: "News about your bookings will appear here", detail: "You'll hear when a request is answered or a job moves on." }}
      renderItem={(item) => (
        <Block tone={item.read ? "bg-card" : "bg-sky"}>
          <Text className="text-[17px] font-semibold text-foreground">{item.title}</Text>
          {item.body ? <Text className="text-[15px] leading-[21px] text-foreground">{item.body}</Text> : null}
          <Text className="text-[13px] text-muted-foreground">{stamp(item.createdAt)}</Text>
        </Block>
      )}
    />
  );
}
