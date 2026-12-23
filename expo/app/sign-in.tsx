import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { setUpClientAccount } from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Mode = "signin" | "signup";

// The same rule as the website: a phone number needs its country code, and signs in through a phone address.
function readPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!/^(\+|00)[\d\s().-]+$/.test(trimmed)) return null;
  const compact = trimmed.replace(/[\s().-]/g, "").replace(/^00/, "+");
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact : null;
}
const phoneLoginEmail = (phone: string) => `${phone.replace(/\D/g, "")}@phone.bluelink.life`;
const PHONE_HINT = "Enter your phone number with country code, for example +971 50 123 4567.";

export default function SignInScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(params.mode === "signup" ? "signup" : "signin");
  const [loginId, setLoginId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [kind, setKind] = useState<"client" | "worker">("client");
  const [referral, setReferral] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const done = (message: string) => {
    toast.show({ message, symbol: "checkmark.circle.fill" });
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const submit = async () => {
    if (busy) return;
    setProblem("");
    if (mode === "signin") {
      const id = loginId.trim();
      const phoneId = id.includes("@") ? null : readPhone(id);
      if (!id) return setProblem("Enter your email or phone number.");
      if (!id.includes("@") && !phoneId) return setProblem(PHONE_HINT);
      if (!password) return setProblem("Enter your password.");
      setBusy(true);
      const { error } = await supabase.auth.signInWithPassword({ email: phoneId ? phoneLoginEmail(phoneId) : id, password });
      setBusy(false);
      if (error) {
        return setProblem(
          /invalid login/i.test(error.message)
            ? "Those details don't match an account. If you signed up with an email, sign in with your email."
            : "We couldn't sign you in. Check your connection and try again.",
        );
      }
      return done("Signed in");
    }

    const number = readPhone(phone);
    const realEmail = email.trim();
    if (name.trim().length < 2) return setProblem("Please enter your name.");
    if (!number) return setProblem(PHONE_HINT);
    if (realEmail && !/^\S+@\S+\.\S+$/.test(realEmail)) return setProblem("That email address doesn't look right.");
    if (password.length < 8) return setProblem("Choose a password with at least 8 characters.");
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: realEmail || phoneLoginEmail(number),
        password,
        options: {
          data: {
            full_name: name.trim(),
            role: kind,
            phone: number,
            ...(referral.trim() ? { referral_code: referral.trim().toUpperCase() } : {}),
          },
        },
      });
      if (error) {
        return setProblem(
          /already registered|already exists/i.test(error.message)
            ? "There's already an account with those details. Sign in instead."
            : /password/i.test(error.message)
              ? "That password is too easy to guess. Choose a stronger one."
              : "We couldn't create your account. Check your connection and try again.",
        );
      }
      if (!data.session) return setProblem("We couldn't finish creating your account. Try signing in.");
      await setUpClientAccount({
        phone: number,
        hasEmail: Boolean(realEmail),
        accountType: kind,
        ...(referral.trim() ? { referralCode: referral.trim() } : {}),
      });
      if (kind === "worker") {
        // A new service provider's first job is saying what they offer and where.
        toast.show({ message: "Account created. Now choose your services.", symbol: "checkmark.circle.fill" });
        router.replace("/work/services");
        return;
      }
      done("Account created");
    } catch (error) {
      setProblem(problemText(error, "Your account was created, but we couldn't finish setting it up. Sign in to try again."));
    } finally {
      setBusy(false);
    }
  };

  const field = "min-h-[52px] text-[17px]";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ headerShown: true, title: "", headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingBottom: insets.bottom + 32, gap: 20 }}
      >
        <View className="gap-inline pt-stack">
          <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] tracking-tight text-foreground">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </Text>
          <Text className="text-[17px] text-muted-foreground">
            {mode === "signin" ? "Use the same details as on the BlueLink website." : "It works on the BlueLink website too."}
          </Text>
        </View>

        <SegmentedControl<Mode>
          options={[
            { label: "Sign in", value: "signin" },
            { label: "Create account", value: "signup" },
          ]}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setProblem("");
          }}
        />

        {mode === "signin" ? (
          <View className="gap-item">
            <Input
              className={field}
              value={loginId}
              onChangeText={setLoginId}
              placeholder="Email or phone number"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="username"
              accessibilityLabel="Email or phone number"
            />
            <Input
              className={field}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
              autoComplete="current-password"
              accessibilityLabel="Password"
              onSubmitEditing={() => void submit()}
            />
          </View>
        ) : (
          <View className="gap-item">
            <View className="flex-row gap-stack" accessibilityRole="radiogroup">
              {(
                [
                  { value: "client", title: "I need a service", detail: "Find and book help" },
                  { value: "worker", title: "I offer services", detail: "Get booking requests" },
                ] as const
              ).map((option) => {
                const selected = kind === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
      aria-checked={selected}
                    onPress={() => setKind(option.value)}
                    className={`min-h-[88px] flex-1 justify-center gap-inline rounded-card p-inset active:opacity-80 ${selected ? "bg-mango" : "bg-card"}`}
                  >
                    <Text className="text-[17px] font-semibold text-foreground">{option.title}</Text>
                    <Text className="text-[13px] leading-[18px] text-foreground">{option.detail}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Input className={field} value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" maxLength={80} accessibilityLabel="Your name" />
            <Input
              className={field}
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone, e.g. +971 50 123 4567"
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={30}
              accessibilityLabel="Phone number with country code"
            />
            <Input
              className={field}
              value={email}
              onChangeText={setEmail}
              placeholder="Email (optional)"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              accessibilityLabel="Email, optional"
            />
            <Input
              className={field}
              value={password}
              onChangeText={setPassword}
              placeholder="Password, at least 8 characters"
              secureTextEntry
              autoComplete="new-password"
              accessibilityLabel="Password, at least 8 characters"
            />
            <Input
              className={field}
              value={referral}
              onChangeText={setReferral}
              placeholder="Referral code (optional)"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={40}
              accessibilityLabel="Referral code, optional"
            />
            {kind === "worker" ? (
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                You start as an independent service provider. Registered companies confirm a business email afterwards, from Profile and price.
              </Text>
            ) : null}
          </View>
        )}

        {problem ? (
          <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">
            {problem}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy }}
          disabled={busy}
          onPress={() => void submit()}
          className="min-h-[52px] items-center justify-center rounded-control bg-primary px-inset active:bg-primary/90"
        >
          {busy ? (
            <ActivityIndicator color={c.primaryForeground} />
          ) : (
            <Text className="text-[17px] font-semibold text-primary-foreground">{mode === "signin" ? "Sign in" : "Create account"}</Text>
          )}
        </Pressable>

        <Pressable accessibilityRole="button" onPress={() => router.push("/privacy")} className="min-h-[44px] items-center justify-center active:opacity-60">
          <Text className="text-[15px] text-muted-foreground">How BlueLink uses your details</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
