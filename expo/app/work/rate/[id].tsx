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
import { rateJobClient } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { readable } from "@/lib/layout";

type Key = "overall" | "punctuality" | "instructions" | "respect";
const ROWS: { key: Key; label: string; hint: string }[] = [
  { key: "overall", label: "Overall", hint: "How was working with this client?" },
  { key: "punctuality", label: "Punctuality", hint: "Ready and available at the agreed time" },
  { key: "instructions", label: "Clear instructions", hint: "The job matched what was requested" },
  { key: "respect", label: "Respectful environment", hint: "Safe, polite and fair" },
];

/** A service provider rates the client after a finished job. */
export default function RateClientScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [ratings, setRatings] = useState<Record<Key, number>>({ overall: 5, punctuality: 5, instructions: 5, respect: 5 });
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const text = comment.trim();
      await rateJobClient({ id, ...ratings, ...(text ? { comment: text } : {}) });
      toast.show({ message: "Thanks. Your rating helps other service providers." });
      router.back();
    } catch (error) {
      toast.show({ message: problemText(error, "Your rating couldn't be saved. Try again.") });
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
        <WorkTitle
          title={name ? `Rate ${name}` : "Rate this client"}
          detail="Other service providers see the average when this client sends a request. Your comment is only seen by BlueLink."
        />
        <View className="gap-group px-margin">
          {ROWS.map((row) => (
            <View key={row.key} className="gap-inline">
              <Text className="text-[15px] font-semibold text-foreground">{row.label}</Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">{row.hint}</Text>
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
              placeholder="Anything BlueLink should know about this booking"
              multiline
              maxLength={1000}
              accessibilityLabel="Comment"
              className="min-h-[96px] text-[17px]"
              style={{ textAlignVertical: "top" }}
            />
          </View>
          <Button disabled={saving} onPress={() => void submit()}>
            {saving ? "Saving…" : "Submit rating"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
