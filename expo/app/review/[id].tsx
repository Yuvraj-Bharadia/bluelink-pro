import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RatingInput } from "@/components/ui/RatingInput";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reviewProvider } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { readable } from "@/lib/layout";

type Key = "overall" | "cleanliness" | "professionalism" | "punctuality" | "communication";
const ROWS: { key: Key; label: string }[] = [
  { key: "overall", label: "Overall" },
  { key: "cleanliness", label: "Cleanliness" },
  { key: "professionalism", label: "Quality of work" },
  { key: "punctuality", label: "Punctuality" },
  { key: "communication", label: "Communication" },
];

/** A client reviews the service provider after a finished booking. */
export default function ReviewProviderScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [ratings, setRatings] = useState<Record<Key, number>>({ overall: 5, cleanliness: 5, professionalism: 5, punctuality: 5, communication: 5 });
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const text = comment.trim();
      await reviewProvider({ id, ...ratings, ...(text ? { comment: text } : {}) });
      toast.show({ message: "Thanks. Your review is now on their page." });
      router.back();
    } catch (error) {
      toast.show({ message: problemText(error, "Your review couldn't be saved. Try again.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <WorkHeader />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
      >
        <WorkTitle title={name ? `Review ${name}` : "Leave a review"} detail="Your review appears on their BlueLink page and helps other clients choose." />
        <View className="gap-group px-margin">
          {ROWS.map((row) => (
            <View key={row.key} className="gap-inline">
              <Text className="text-[15px] font-semibold text-foreground">{row.label}</Text>
              <RatingInput
                value={ratings[row.key]}
                onChange={(value) => setRatings((now) => ({ ...now, [row.key]: Math.max(1, value) }))}
                accessibilityLabel={row.label}
              />
            </View>
          ))}
          <View className="gap-item">
            <Text className="text-[15px] font-semibold text-foreground">Comment (optional)</Text>
            <Input
              value={comment}
              onChangeText={setComment}
              placeholder="What went well, and what could be better"
              multiline
              maxLength={1000}
              accessibilityLabel="Comment"
              className="min-h-[96px] text-[17px]"
              style={{ textAlignVertical: "top" }}
            />
          </View>
          <Button disabled={saving} onPress={() => void submit()}>
            {saving ? "Saving…" : "Post review"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
