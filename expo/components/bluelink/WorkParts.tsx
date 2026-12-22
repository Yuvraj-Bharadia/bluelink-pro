import { Stack } from "expo-router";
import { Linking, Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";

/** The back-button bar every service provider screen shares. */
export function WorkHeader() {
  return <Stack.Screen options={{ headerShown: true, title: "", headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }} />;
}

export function WorkTitle({ title, detail }: { title: string; detail?: string }) {
  return (
    <View className="gap-inline px-margin pb-inset pt-stack">
      <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] tracking-tight text-foreground">
        {title}
      </Text>
      {detail ? <Text className="text-[15px] leading-[21px] text-muted-foreground">{detail}</Text> : null}
    </View>
  );
}

export function RowsSkeleton({ label }: { label: string }) {
  return (
    <View accessibilityLabel={label}>
      {[0, 1, 2].map((i) => (
        <View key={i} className="gap-stack px-margin py-inset">
          <View className="h-[18px] w-1/2 rounded-full bg-muted" />
          <View className="h-[14px] w-2/3 rounded-full bg-muted" />
          <View className="h-[14px] w-1/3 rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
}

export function Hairline() {
  return <View className="ml-margin h-hairline bg-border" />;
}

/** Opens WhatsApp with the client's number filled in. */
export function ChatButton({ url }: { url: string }) {
  const toast = useToast();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        Linking.openURL(url).catch(() => toast.show({ message: "We couldn't open WhatsApp on this phone." }));
      }}
      className="min-h-[44px] justify-center active:opacity-60"
    >
      <Text className="text-[15px] font-semibold text-primary">Chat on WhatsApp</Text>
    </Pressable>
  );
}
