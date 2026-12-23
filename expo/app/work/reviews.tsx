import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { View } from "react-native";

import { Block, ListScreen } from "@/components/bluelink/ListScreen";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listProviderReviews, replyToReview } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { reviewDate } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function ProviderReviewsScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const state = useLoad(listProviderReviews);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (id: string) => {
    if (saving) return;
    setSaving(true);
    try {
      const { reply } = await replyToReview({ id, reply: draft.trim() });
      state.setData((now) => (now ? { reviews: now.reviews.map((r) => (r.id === id ? { ...r, reply } : r)) } : now));
      setEditing(null);
      toast.show({ message: reply ? "Your reply is on your page" : "Reply removed" });
    } catch (error) {
      toast.show({ message: problemText(error, "Your reply couldn't be saved. Try again.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ListScreen
      title="Reviews"
      detail="What clients said after their bookings. Your replies show on your page."
      status={state.status}
      items={state.data?.reviews ?? []}
      keyOf={(item) => item.id}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      empty={{ title: "Your first review is on its way", detail: "Clients can review you after each finished job. Finish a booking and ask them how it went." }}
      renderItem={(item) => (
        <Block>
          <View className="flex-row items-center gap-stack">
            <Text className="flex-1 text-[17px] font-semibold text-foreground">{item.clientName}</Text>
            <View className="flex-row items-center gap-inline" accessibilityLabel={`${item.rating} out of 5 stars`}>
              <SymbolView {...symbolProps("star.fill")} size={15} tintColor={c.star} />
              <Text className="text-[17px] font-semibold text-foreground">{item.rating}</Text>
            </View>
          </View>
          {item.comment ? <Text className="text-[15px] leading-[21px] text-foreground">{item.comment}</Text> : null}
          <Text className="text-[13px] text-muted-foreground">{reviewDate(item.createdAt)}</Text>
          {editing === item.id ? (
            <View className="gap-stack pt-stack">
              <Input
                className="min-h-[88px] bg-background text-[17px]"
                value={draft}
                onChangeText={setDraft}
                placeholder="Thank them, or explain what happened"
                multiline
                maxLength={1000}
                accessibilityLabel="Your reply"
                style={{ textAlignVertical: "top" }}
              />
              <View className="flex-row gap-stack">
                <Button variant="tinted" className="flex-1" onPress={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button className="flex-1" disabled={saving} onPress={() => void save(item.id)}>
                  {saving ? "Saving…" : "Save reply"}
                </Button>
              </View>
            </View>
          ) : (
            <View className="gap-stack pt-stack">
              {item.reply ? (
                <View className="rounded-control bg-background p-item">
                  <Text className="text-[13px] font-semibold text-muted-foreground">Your reply</Text>
                  <Text className="text-[15px] leading-[21px] text-foreground">{item.reply}</Text>
                </View>
              ) : null}
              <Button
                variant="tinted"
                className="self-start"
                onPress={() => {
                  setDraft(item.reply ?? "");
                  setEditing(item.id);
                }}
              >
                {item.reply ? "Edit reply" : "Reply"}
              </Button>
            </View>
          )}
        </Block>
      )}
    />
  );
}
