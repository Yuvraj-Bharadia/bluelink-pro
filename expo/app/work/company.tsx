import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WorkHeader, WorkTitle } from "@/components/bluelink/WorkParts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { confirmCompanyEmailCode, sendCompanyEmailCode } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { readable } from "@/lib/layout";

/** Registered-company status: a code sent to the company's own email address, the same rule as the website. */
export default function CompanyScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const run = async (work: () => Promise<void>, fallback: string) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      await work();
    } catch (error) {
      setProblem(problemText(error, fallback));
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      await sendCompanyEmailCode({ email: email.trim(), companyName: company.trim() });
      setSentTo(email.trim());
      setCode("");
    }, "The code couldn't be sent. Check the address and try again.");

  const confirm = () =>
    run(async () => {
      await confirmCompanyEmailCode({ code: code.trim() });
      toast.show({ message: "You're now listed as a registered company", symbol: "checkmark.circle.fill" });
      router.back();
    }, "That code couldn't be checked. Try again.");

  const field = "min-h-[52px] text-[17px]";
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
          title="Register as a company"
          detail="Companies confirm an email address on their own business domain. Gmail, Outlook and other personal mailboxes aren't accepted."
        />
        <View className="gap-item px-margin">
          {sentTo ? (
            <>
              <View className="rounded-hero bg-sky p-margin">
                <Text className="text-[17px] leading-[23px] text-foreground">We sent a 6-digit code to {sentTo}. It works for 10 minutes.</Text>
              </View>
              <Input
                className={`${field} tracking-widest`}
                value={code}
                onChangeText={(next) => setCode(next.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
                accessibilityLabel="6-digit code"
              />
              {problem ? <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">{problem}</Text> : null}
              <Button disabled={busy || code.length !== 6} onPress={() => void confirm()}>
                {busy ? "Checking…" : "Confirm"}
              </Button>
              <Button variant="ghost" disabled={busy} onPress={() => setSentTo(null)}>
                Use a different email
              </Button>
            </>
          ) : (
            <>
              <Input className={field} value={company} onChangeText={setCompany} placeholder="Company name" maxLength={120} accessibilityLabel="Company name" />
              <Input
                className={field}
                value={email}
                onChangeText={setEmail}
                placeholder="you@yourcompany.ae"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                maxLength={200}
                accessibilityLabel="Business email"
              />
              {problem ? <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">{problem}</Text> : null}
              <Button disabled={busy || company.trim().length < 2 || !email.includes("@")} onPress={() => void send()}>
                {busy ? "Sending…" : "Send my code"}
              </Button>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
