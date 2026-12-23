import { Share, View } from "react-native";

import { Block, ListScreen } from "@/components/bluelink/ListScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getReferrals } from "@/lib/api.gen";
import { reviewDate } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

export default function ReferralsScreen() {
  const toast = useToast();
  const state = useLoad(getReferrals);
  const data = state.data;

  const share = () => {
    if (!data) return;
    Share.share({ message: data.shareText }).catch(() => toast.show({ message: "Sharing isn't available here. Copy your code instead." }));
  };

  return (
    <ListScreen
      title="Refer a friend"
      detail="Share your link. When someone joins BlueLink with it, they appear here."
      status={state.status}
      items={data?.referrals ?? []}
      keyOf={(item) => `${item.name}-${item.joinedAt}`}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      top={
        data ? (
          <View className="gap-item px-margin pb-group">
            <View className="gap-stack rounded-hero bg-mango p-margin">
              <Text className="text-[15px] font-medium text-foreground">Your code</Text>
              <Text selectable className="text-[34px] font-bold leading-[42px] text-foreground">
                {data.code}
              </Text>
              <Text selectable className="text-[13px] leading-[18px] text-foreground">
                {data.link}
              </Text>
            </View>
            <Button onPress={share}>Share my link</Button>
            {data.raffleEntries > 0 ? (
              <Text className="text-[15px] text-muted-foreground">
                {data.raffleEntries === 1 ? "You have 1 entry in the BlueLink draw." : `You have ${data.raffleEntries} entries in the BlueLink draw.`}
              </Text>
            ) : null}
            {data.referrals.length ? <Text className="pt-inset text-[22px] font-bold text-foreground">People who joined</Text> : null}
          </View>
        ) : undefined
      }
      empty={{ title: "Your first referral is one share away", detail: "Send your link to a friend, neighbour or colleague in the UAE." }}
      renderItem={(item) => (
        <Block>
          <Text className="text-[17px] font-semibold text-foreground">{item.name}</Text>
          <Text className="text-[15px] text-muted-foreground">Joined {reviewDate(item.joinedAt)}</Text>
        </Block>
      )}
    />
  );
}
