import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { DateField, Stepper } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  createGuestRequest,
  createRequest,
  getAccount,
  getProvider,
  listAreas,
  type GetProviderOutput,
  type ListAreasOutput,
} from "@/lib/api.gen";
import { problemText } from "@/lib/api-errors";
import { rememberGuestToken } from "@/lib/guest-requests";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Area = ListAreasOutput["areas"][number];

function tomorrowAtTen(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return date;
}

function Label({ children }: { children: string }) {
  return <Text className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</Text>;
}

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const [provider, setProvider] = useState<GetProviderOutput | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const [failed, setFailed] = useState(false);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [start, setStart] = useState(tomorrowAtTen);
  const [hours, setHours] = useState(2);
  const [area, setArea] = useState("");
  const [pickingArea, setPickingArea] = useState(false);
  const [detail, setDetail] = useState("");
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [p, a] = await Promise.all([getProvider({ id }), listAreas()]);
      setProvider(p);
      setAreas(a.areas);
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // A signed-in client's saved number saves them typing it again.
  useEffect(() => {
    if (!session) return;
    getAccount()
      .then((account) => setWhatsapp((current) => current || account.phone || ""))
      .catch(() => undefined);
  }, [session]);

  const send = async () => {
    if (!provider || sending) return;
    if (!session && name.trim().length < 2) return setProblem("Please enter your name.");
    if (!whatsapp.trim()) return setProblem("Enter your WhatsApp number with country code, for example +971 50 123 4567.");
    if (!area) return setProblem("Please choose your area.");
    const end = new Date(start.getTime() + hours * 3_600_000);
    const details = {
      providerId: provider.id,
      ...(serviceId ? { serviceId } : {}),
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      whatsapp: whatsapp.trim(),
      area,
      ...(detail.trim() ? { addressDetail: detail.trim() } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    setProblem("");
    setSending(true);
    try {
      if (session) {
        const result = await createRequest(details);
        toast.show({
          message: result.status === "accepted" ? "Booking confirmed" : "Request sent",
          symbol: "checkmark.circle.fill",
        });
      } else {
        const { token } = await createGuestRequest({ ...details, name: name.trim() });
        await rememberGuestToken(token);
        toast.show({ message: "Request sent", symbol: "checkmark.circle.fill" });
      }
      // Back out of the booking form and the provider page, then show the request under Bookings.
      router.dismissAll();
      router.navigate("/bookings");
    } catch (error) {
      setProblem(problemText(error, "We couldn't send your request. Check your connection and try again."));
    } finally {
      setSending(false);
    }
  };

  const title = provider ? (provider.companyName ?? provider.name) : "";

  let body: React.ReactNode;
  if (failed) {
    body = <LoadProblem title="We couldn't open the booking form" detail="Check your connection and try again." onRetry={() => void load()} />;
  } else if (!provider || sessionLoading) {
    body = (
      <View className="gap-inset pt-inset" accessibilityLabel="Loading the booking form">
        <View className="h-[28px] w-3/5 rounded-full bg-muted" />
        <View className="h-[52px] rounded-control bg-muted" />
        <View className="h-[52px] rounded-control bg-muted" />
        <View className="h-[52px] rounded-control bg-muted" />
      </View>
    );
  } else {
    body = (
      <View className="gap-group pt-stack">
        <View className="gap-inline">
          <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] tracking-tight text-foreground">
            Request a booking
          </Text>
          <Text className="text-[17px] text-muted-foreground">with {title}</Text>
        </View>

        {provider.bookable.length ? (
          <View className="gap-item">
            <Label>Service</Label>
            <View className="flex-row flex-wrap gap-stack">
              {provider.bookable.map((service) => {
                const selected = service.id === serviceId;
                return (
                  <Pressable
                    key={service.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setServiceId(selected ? null : service.id)}
                    className={
                      selected
                        ? "min-h-[44px] justify-center rounded-full bg-primary px-inset active:opacity-80"
                        : "min-h-[44px] justify-center rounded-full bg-secondary px-inset active:opacity-70"
                    }
                  >
                    <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] font-medium text-foreground"}>
                      {service.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View className="gap-stack">
          <Label>When</Label>
          <DateField label="Day" value={start} onChange={setStart} />
          <DateField label="Start time" mode="time" value={start} onChange={setStart} />
          <Stepper
            label="How long"
            value={hours}
            min={1}
            max={12}
            onChange={setHours}
            format={(value) => (value === 1 ? "1 hour" : `${value} hours`)}
          />
        </View>

        <View className="gap-item">
          <Label>Where</Label>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={area ? `Area, ${area}` : "Choose your area"}
            onPress={() => setPickingArea(true)}
            className="min-h-[52px] flex-row items-center gap-stack rounded-control bg-input px-inset active:opacity-70"
          >
            <SymbolView {...symbolProps("mappin.and.ellipse")} size={20} tintColor={c.mutedForeground} />
            <Text className={area ? "flex-1 text-[17px] text-foreground" : "flex-1 text-[17px] text-muted-foreground"}>
              {area || "Choose your area"}
            </Text>
            <SymbolView {...symbolProps("chevron.down")} size={16} tintColor={c.mutedForeground} />
          </Pressable>
          <Input
            value={detail}
            onChangeText={setDetail}
            placeholder="Building or street (optional)"
            maxLength={120}
            accessibilityLabel="Building or street, optional"
            className="min-h-[52px] text-[17px]"
          />
        </View>

        <View className="gap-item">
          <Label>{session ? "Your WhatsApp" : "Your details"}</Label>
          {!session ? (
            <Input
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoComplete="name"
              maxLength={80}
              accessibilityLabel="Your name"
              className="min-h-[52px] text-[17px]"
            />
          ) : null}
          <Input
            value={whatsapp}
            onChangeText={setWhatsapp}
            placeholder="WhatsApp number, e.g. +971 50 123 4567"
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={30}
            accessibilityLabel="WhatsApp number with country code"
            className="min-h-[52px] text-[17px]"
          />
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            Only {title} sees your number, to reply to this request.
          </Text>
        </View>

        <View className="gap-item">
          <Label>Anything they should know</Label>
          <Input
            value={note}
            onChangeText={setNote}
            placeholder="Describe the job (optional)"
            multiline
            maxLength={1000}
            accessibilityLabel="Describe the job, optional"
            className="min-h-[96px] text-[17px]"
            style={{ textAlignVertical: "top" }}
          />
        </View>
      </View>
    );
  }

  const canSend = Boolean(provider) && !failed && !sessionLoading;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ headerShown: true, title: "", headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingBottom: 32 }}
      >
        {body}
      </ScrollView>
      {canSend ? (
        <View className="gap-stack border-t-hairline border-border bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + 12 }}>
          {problem ? (
            <Text accessibilityLiveRegion="polite" className="text-center text-[15px] text-destructive">
              {problem}
            </Text>
          ) : (
            <Text className="text-center text-[13px] text-muted-foreground">
              {provider?.requiresApproval
                ? `${title} confirms each request before it's booked. Nothing is paid in the app.`
                : "Open times are confirmed straight away. Nothing is paid in the app."}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: sending }}
            disabled={sending}
            onPress={() => void send()}
            className="min-h-[52px] items-center justify-center rounded-control bg-primary px-inset active:bg-primary/90"
          >
            {sending ? (
              <ActivityIndicator color={c.primaryForeground} />
            ) : (
              <Text className="text-[17px] font-semibold text-primary-foreground">Send request</Text>
            )}
          </Pressable>
        </View>
      ) : null}

      <Modal visible={pickingArea} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPickingArea(false)}>
        <View className="flex-1 bg-background" style={{ paddingTop: Platform.OS === "ios" ? 0 : insets.top }}>
          <View className="min-h-[56px] flex-row items-center justify-between px-margin">
            <Text accessibilityRole="header" className="text-[20px] font-bold text-foreground">
              Your area
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPickingArea(false)}
              className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
            >
              <Text className="text-[17px] font-semibold text-primary">Close</Text>
            </Pressable>
          </View>
          <FlatList
            data={areas}
            keyExtractor={(item) => item.name}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            ItemSeparatorComponent={AreaSeparator}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.name === area }}
                onPress={() => {
                  setArea(item.name);
                  setPickingArea(false);
                }}
                className="min-h-[56px] flex-row items-center gap-item px-margin active:bg-secondary"
              >
                <View className="flex-1">
                  <Text className="text-[17px] text-foreground">{item.name}</Text>
                  <Text className="text-[13px] text-muted-foreground">{item.emirate}</Text>
                </View>
                {item.name === area ? <SymbolView {...symbolProps("checkmark")} size={18} tintColor={c.primary} /> : null}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function AreaSeparator() {
  return <View className="ml-margin h-hairline bg-border" />;
}
