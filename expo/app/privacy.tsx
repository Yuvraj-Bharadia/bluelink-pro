import { Stack } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";

const sections: { title: string; text: string }[] = [
  {
    title: "What we keep",
    text: "Your name, phone or WhatsApp number, email if you add one, and the details of the bookings you ask for: the service, time, area and any note you write.",
  },
  {
    title: "Who sees it",
    text: "The service provider you send a request to sees your name, WhatsApp number, area and note, so they can reply. Other providers and other clients do not. We do not sell your details.",
  },
  {
    title: "Bookings without an account",
    text: "A booking made without signing in is kept on this phone with a private code. Signing in moves it to your account.",
  },
  {
    title: "Deleting your details",
    text: "You can delete your account from the Account tab at any time. That removes your account, bookings and messages for good.",
  },
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "", headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingBottom: insets.bottom + 32, gap: 24 }}
      >
        <Text accessibilityRole="header" className="pt-stack text-[28px] font-bold leading-[34px] tracking-tight text-foreground">
          Privacy
        </Text>
        {sections.map((section) => (
          <View key={section.title} className="gap-inline">
            <Text className="text-[20px] font-bold text-foreground">{section.title}</Text>
            <Text className="text-[17px] leading-[24px] text-foreground">{section.text}</Text>
          </View>
        ))}
      </ScrollView>
    </>
  );
}
