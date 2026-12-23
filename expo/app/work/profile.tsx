import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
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
  const [name, setName] = useState("");
  const [daily, setDaily] = useState("");
  const [languages, setLanguages] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappPublic, setWhatsappPublic] = useState(false);
  const [company, setCompany] = useState<string | null>(null);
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
      setName(p.name);
      setDaily(p.dailyRate === null ? "" : String(p.dailyRate));
      setLanguages(p.languages.join(", "));
      setWhatsapp(p.whatsapp ?? "");
      setWhatsappPublic(p.whatsappPublic);
      setCompany(p.providerType === "company" ? (p.companyName ?? "Registered company") : null);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  // Reloads on return from the company screen, so a confirmed company shows at once.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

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
    const dayText = daily.trim().replace(",", ".");
    const dayPrice = dayText === "" ? null : Number(dayText);
    if (dayPrice !== null && (!Number.isFinite(dayPrice) || dayPrice < 0 || dayPrice > 100000)) {
      toast.show({ message: "Enter your daily price in AED, for example 500" });
      return;
    }
    if (name.trim().length < 2) {
      toast.show({ message: "Enter your name" });
      return;
    }
    setSaving(true);
    try {
      await updateProviderProfile({
        description: description.trim(),
        hourlyRate: price,
        yearsExperience: years,
        name: name.trim(),
        dailyRate: dayPrice,
        languages: languages
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean)
          .slice(0, 12),
        whatsapp: whatsapp.trim(),
        whatsappPublic: whatsappPublic && Boolean(whatsapp.trim()),
      });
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
            <View className={`gap-stack rounded-hero p-margin ${company ? "bg-mint" : "bg-sky"}`}>
              <Text className="text-[17px] font-semibold text-foreground">{company ? `Registered company: ${company}` : "Independent service provider"}</Text>
              {company ? null : (
                <>
                  <Text className="text-[15px] leading-[21px] text-foreground">
                    Running a registered company? Confirm a business email to show the company badge.
                  </Text>
                  <Button variant="default" className="mt-stack self-start" onPress={() => router.push("/work/company")}>
                    Register as a company
                  </Button>
                </>
              )}
            </View>
            <View className="gap-item">
              <Label>Your name</Label>
              <Input value={name} onChangeText={setName} autoComplete="name" maxLength={80} accessibilityLabel="Your name" className="min-h-[52px] text-[17px]" />
            </View>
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
            <View className="gap-item">
              <Label>Price per day (AED, optional)</Label>
              <Input
                value={daily}
                onChangeText={setDaily}
                placeholder="For example 500"
                keyboardType="decimal-pad"
                maxLength={8}
                accessibilityLabel="Price per day in AED"
                className="min-h-[52px] text-[17px]"
              />
            </View>
            <View className="gap-item">
              <Label>Languages you speak</Label>
              <Input
                value={languages}
                onChangeText={setLanguages}
                placeholder="English, Arabic, Hindi"
                maxLength={200}
                accessibilityLabel="Languages you speak, separated by commas"
                className="min-h-[52px] text-[17px]"
              />
            </View>
            <View className="gap-item">
              <Label>WhatsApp number</Label>
              <Input
                value={whatsapp}
                onChangeText={setWhatsapp}
                placeholder="+971 50 123 4567"
                keyboardType="phone-pad"
                autoComplete="tel"
                maxLength={30}
                accessibilityLabel="WhatsApp number with country code"
                className="min-h-[52px] text-[17px]"
              />
              <Toggle
                label="Show my number on my page"
                detail={whatsappPublic ? "Anyone viewing your page can message you on WhatsApp." : "Only clients you accept can see it."}
                value={whatsappPublic}
                onChange={setWhatsappPublic}
              />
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
