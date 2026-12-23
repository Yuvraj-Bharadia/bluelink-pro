import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { RowsSkeleton, WorkHeader } from "@/components/bluelink/WorkParts";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listMessages, sendMessage, type ListMessagesOutput } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { stamp } from "@/lib/format";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Message = ListMessagesOutput["messages"][number];

/** One conversation. New messages are fetched every few seconds while the screen is open. */
export default function ConversationScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const state = useLoad(() => listMessages({ id }));
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const list = useRef<FlatList<Message>>(null);
  const { load } = state;

  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => void load(), 6000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const sent = await sendMessage({ id, text: body });
      setText("");
      state.setData((now) => (now ? { ...now, messages: [...now.messages.filter((m) => m.id !== sent.id), sent] } : now));
    } catch (error) {
      toast.show({ message: problemText(error, "Your message wasn't sent. Try again.") });
    } finally {
      setSending(false);
    }
  };

  const messages = state.data?.messages ?? [];
  const title = state.data?.otherName ?? name ?? "Conversation";
  let empty = <RowsSkeleton label="Loading messages" />;
  if (state.status === "error") {
    empty = <LoadProblem title="We couldn't load this conversation" detail="Check your connection and try again." onRetry={() => void load()} />;
  } else if (state.status === "ready") {
    empty = (
      <Text className="px-margin py-pause text-center text-[15px] leading-[21px] text-muted-foreground">
        No messages yet. Say what you need and when.
      </Text>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
      <WorkHeader />
      <View className="flex-1 bg-background">
        <FlatList
          ref={list}
          className="flex-1"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          data={messages}
          keyExtractor={(item) => item.id}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            <Text accessibilityRole="header" className="px-margin pb-inset pt-stack text-[28px] font-bold leading-[34px] text-foreground">
              {title}
            </Text>
          }
          ListEmptyComponent={empty}
          contentContainerStyle={{ ...readable, paddingBottom: 16 }}
          renderItem={({ item }) => (
            <View className={`px-margin pb-stack ${item.mine ? "items-end" : "items-start"}`}>
              <View className={`max-w-[82%] gap-inline rounded-card px-inset py-item ${item.mine ? "bg-primary" : "bg-card"}`}>
                <Text className={`text-[17px] leading-[23px] ${item.mine ? "text-primary-foreground" : "text-foreground"}`}>{item.text}</Text>
                <Text className={`text-[13px] ${item.mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{stamp(item.sentAt)}</Text>
              </View>
            </View>
          )}
        />
        <View className="flex-row items-end gap-stack px-margin pt-stack" style={{ paddingBottom: insets.bottom + 12 }}>
          <Input
            className="max-h-[120px] min-h-[52px] flex-1 rounded-card text-[17px]"
            value={text}
            onChangeText={setText}
            placeholder="Write a message"
            multiline
            maxLength={2000}
            accessibilityLabel="Write a message"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            disabled={sending || !text.trim()}
            onPress={() => void send()}
            className="min-h-[52px] min-w-[52px] items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40"
          >
            <SymbolView {...symbolProps("arrow.up")} size={22} tintColor={c.primaryForeground} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
