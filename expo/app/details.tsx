import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getAccount, updateAccount } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { readable } from "@/lib/layout";
import { useLoad } from "@/lib/use-load";

/** The name and phone number BlueLink shows service providers. */
export default function DetailsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const state = useLoad(getAccount);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const loaded = state.data;

  useEffect(() => {
    if (!loaded) return;
    setName(loaded.name ?? "");
    setPhone(loaded.phone ?? "");
  }, [loaded]);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateAccount({ name: name.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}) });
      toast.show({ message: "Your details are saved" });
      router.back();
    } catch (error) {
      toast.show({ message: problemText(error, "Your details couldn't be saved. Check them and try again.") });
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
        <WorkTitle title="Your details" detail="Service providers see your name on requests. Your number is shared only with the ones you book." />
        <View className="gap-item px-margin">
          <Text className="text-[15px] font-semibold text-foreground">Name</Text>
          <Input className="min-h-[52px] text-[17px]" value={name} onChangeText={setName} autoComplete="name" maxLength={80} accessibilityLabel="Name" />
          <Text className="pt-stack text-[15px] font-semibold text-foreground">Phone with country code</Text>
          <Input
            className="min-h-[52px] text-[17px]"
            value={phone}
            onChangeText={setPhone}
            placeholder="+971 50 123 4567"
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={30}
            accessibilityLabel="Phone with country code"
          />
          <Button className="mt-inset" disabled={saving || name.trim().length < 2} onPress={() => void save()}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
