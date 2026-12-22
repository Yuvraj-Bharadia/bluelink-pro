import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Stepper, Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getProviderProfile, updateProviderProfile } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { readable } from "@/lib/layout";

function Label({ children }: { children: string }) {
  return <Text className="text-[15px] font-semibold text-foreground">{children}</Text>;
}

export default function ProviderProfileScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [description, setDescription] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState(0);
  const [approval, setApproval] = useState(true);
  const [listed, setListed] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const p = await getProviderProfile();
      setDescription(p.description);
      setRate(p.hourlyRate === null ? "" : String(p.hourlyRate));
      setYears(p.yearsExperience);
      setApproval(p.requiresApproval);
      setListed(p.listed);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // The approval switch saves by itself: it changes how the next booking is handled.
  const changeApproval = async (value: boolean) => {
    setApproval(value);
    try {
      await updateProviderProfile({ requiresApproval: value });
      toast.show({ message: value ? "You approve each request first" : "Open times are confirmed instantly" });
    } catch {
      setApproval(!value);
      toast.show({ message: "We couldn't save that. Try again." });
    }
  };

  const save = async () => {
    const text = rate.trim().replace(",", ".");
    const price = text === "" ? null : Number(text);
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 10000)) {
      toast.show({ message: "Enter your hourly price in AED, for example 80" });
      return;
    }
    setSaving(true);
    try {
      await updateProviderProfile({ description: description.trim(), hourlyRate: price, yearsExperience: years });
      toast.show({ message: "Profile saved" });
      router.back();
    } catch (error) {
      toast.show({ message: problemText(error, "We couldn't save your profile. Try again.") });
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
        <WorkTitle title="Profile and price" detail="What clients see before they ask you for a booking." />
        {status === "error" ? (
          <LoadProblem title="We couldn't load your profile" detail="Check your connection and try again." onRetry={() => void load()} />
        ) : status === "loading" ? (
          <View className="gap-inset px-margin" accessibilityLabel="Loading your profile">
            <View className="h-[96px] rounded-control bg-muted" />
            <View className="h-[52px] rounded-control bg-muted" />
            <View className="h-[52px] rounded-control bg-muted" />
          </View>
        ) : (
          <View className="gap-group px-margin">
            {!listed ? (
              <Text className="rounded-control bg-secondary p-inset text-[15px] leading-[21px] text-foreground">
                Your profile is hidden from clients at the moment. BlueLink manages this.
              </Text>
            ) : null}
            <View className="gap-item">
              <Label>About you</Label>
              <Input
                value={description}
                onChangeText={setDescription}
                placeholder="What you do, your experience and what makes your work good"
                multiline
                maxLength={2000}
                accessibilityLabel="About you"
                className="min-h-[120px] text-[17px]"
                style={{ textAlignVertical: "top" }}
              />
            </View>
            <View className="gap-item">
              <Label>Price per hour (AED)</Label>
              <Input
                value={rate}
                onChangeText={setRate}
                placeholder="For example 80"
                keyboardType="decimal-pad"
                maxLength={8}
                accessibilityLabel="Price per hour in AED"
                className="min-h-[52px] text-[17px]"
              />
              <Text className="text-[13px] leading-[18px] text-muted-foreground">Leave empty to show “Ask me” instead of a price.</Text>
            </View>
            <Stepper
              label="Years of experience"
              value={years}
              min={0}
              max={70}
              onChange={setYears}
              format={(v) => (v === 1 ? "1 year" : `${v} years`)}
            />
            <Toggle
              label="Approve each request first"
              detail={approval ? "Bookings wait for your answer." : "Bookings inside your working hours are confirmed instantly."}
              value={approval}
              onChange={(value) => void changeApproval(value)}
            />
            <Button disabled={saving} onPress={() => void save()}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
