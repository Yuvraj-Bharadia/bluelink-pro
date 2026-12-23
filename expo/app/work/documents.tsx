import { useState } from "react";
import { Pressable, View } from "react-native";

import { Block, ListScreen } from "@/components/bluelink/ListScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listProviderDocuments, uploadProviderDocument, type UploadProviderDocumentInput } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { reviewDate } from "@/lib/format";
import { canPickDocuments, pickDocument } from "@/lib/pick-document";
import { useLoad } from "@/lib/use-load";

type Kind = UploadProviderDocumentInput["type"];
const KINDS: { value: Kind; label: string }[] = [
  { value: "id", label: "ID" },
  { value: "police_clearance", label: "Police clearance" },
  { value: "certificate", label: "Certificate" },
  { value: "license", label: "Licence" },
  { value: "resume", label: "CV" },
];
const VERIFICATION: Record<string, { title: string; tone: string }> = {
  verified: { title: "You are verified. Clients see the Verified mark on your page.", tone: "bg-mint" },
  pending: { title: "Your documents are being checked by BlueLink.", tone: "bg-mango" },
  rejected: { title: "Your documents weren't accepted. Send clearer ones to try again.", tone: "bg-rose" },
};
const MAX_BYTES = 4 * 1024 * 1024;

/** Verification documents: choose what it is, pick the photo or PDF, and BlueLink's team checks it. */
export default function DocumentsScreen() {
  const toast = useToast();
  const state = useLoad(listProviderDocuments);
  const [kind, setKind] = useState<Kind>("id");
  const [sending, setSending] = useState(false);
  const banner = VERIFICATION[state.data?.verification ?? ""] ?? {
    title: "Send your ID to get the Verified mark. Verified providers are chosen more often.",
    tone: "bg-sky",
  };

  const send = async () => {
    if (sending) return;
    setSending(true);
    try {
      const file = await pickDocument();
      if (!file) return;
      if (file.bytes > MAX_BYTES) {
        toast.show({ message: "That file is over 4 MB. Take a smaller photo, or send it from the BlueLink website." });
        return;
      }
      const saved = await uploadProviderDocument({ type: kind, fileName: file.fileName, mimeType: file.mimeType, data: file.data });
      state.setData((now) => (now ? { verification: now.verification === "verified" ? now.verification : "pending", documents: [saved, ...now.documents] } : now));
      toast.show({ message: "Sent. BlueLink will check it." });
    } catch (error) {
      toast.show({ message: problemText(error, "Your document couldn't be sent. Try again.") });
    } finally {
      setSending(false);
    }
  };

  return (
    <ListScreen
      title="Verification"
      status={state.status}
      items={state.data?.documents ?? []}
      keyOf={(item) => item.id}
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      onRetry={() => void state.load()}
      top={
        <View className="gap-item px-margin pb-group">
          <View className={`rounded-hero p-margin ${banner.tone}`}>
            <Text className="text-[17px] font-semibold leading-[23px] text-foreground">{banner.title}</Text>
          </View>
          <Text className="pt-stack text-[17px] font-semibold text-foreground">What are you sending?</Text>
          <View className="flex-row flex-wrap gap-stack">
            {KINDS.map((option) => {
              const selected = option.value === kind;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
      aria-checked={selected}
                  onPress={() => setKind(option.value)}
                  className={`min-h-[44px] justify-center rounded-control px-inset active:opacity-70 ${selected ? "bg-primary" : "bg-card"}`}
                >
                  <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] font-medium text-foreground"}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {canPickDocuments ? (
            <Button disabled={sending} onPress={() => void send()}>
              {sending ? "Sending…" : "Choose a photo or PDF"}
            </Button>
          ) : (
            <Text className="text-[15px] leading-[21px] text-muted-foreground">
              Update BlueLink from your app store to send documents from this phone, or send them from the BlueLink website.
            </Text>
          )}
          <Text className="text-[13px] leading-[18px] text-muted-foreground">Photos or PDFs up to 4 MB. Only BlueLink's team sees them.</Text>
        </View>
      }
      empty={{ title: "Nothing sent yet", detail: "Your documents and what BlueLink decided appear here." }}
      renderItem={(item) => (
        <Block>
          <View className="flex-row items-baseline gap-stack">
            <Text className="flex-1 text-[17px] font-semibold text-foreground">{item.typeLabel}</Text>
            <Text className={`text-[15px] font-semibold ${item.status === "approved" ? "text-success" : item.status === "rejected" ? "text-destructive" : "text-muted-foreground"}`}>
              {item.statusLabel}
            </Text>
          </View>
          <Text className="text-[13px] text-muted-foreground">Sent {reviewDate(item.createdAt)}</Text>
          {item.notes ? <Text className="text-[15px] leading-[21px] text-foreground">{item.notes}</Text> : null}
        </Block>
      )}
    />
  );
}
