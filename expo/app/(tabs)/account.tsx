import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { LoadProblem } from "@/components/bluelink/LoadProblem";
import { TourTarget, useTutorial } from "@/components/bluelink/Tutorial";
import { ProviderAvatar } from "@/components/bluelink/ProviderAvatar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, getAccount, getProviderProfile, type GetAccountOutput, type GetProviderProfileOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { signOut, useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useTabScreenPadding } from "@/lib/tab-insets";
import { useThemeColors } from "@/lib/theme";

// Rows of one kind sit together on one surface, a line between them and none after the last.
function Group({ children }: { children: React.ReactNode }) {
  const rows = React.Children.toArray(children);
  return (
    <View className="overflow-hidden rounded-card bg-card">
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 ? <View className="ml-[50px] mr-inset h-hairline bg-border" /> : null}
          {row}
        </View>
      ))}
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
  opens = true,
  note,
}: {
  icon: SFSymbol;
  label: string;
  onPress: () => void;
  opens?: boolean;
  note?: string | undefined;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-item px-inset active:opacity-60"
    >
      <SymbolView {...symbolProps(icon)} size={22} tintColor={c.foreground} />
      <Text className="flex-1 text-[17px] text-foreground">{label}</Text>
      {note ? <Text className="text-[15px] font-semibold text-primary">{note}</Text> : null}
      {!opens ? null : <SymbolView {...symbolProps("chevron.right")} size={14} tintColor={c.mutedForeground} />}
    </Pressable>
  );
}

export default function AccountScreen() {
  const padding = useTabScreenPadding();
  const toast = useToast();
  const tutorial = useTutorial();
  const { session, loading } = useSession();
  const [account, setAccount] = useState<GetAccountOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [work, setWork] = useState<GetProviderProfileOutput | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const next = await getAccount();
      setAccount(next);
      // Service providers get their own menu, with what is waiting for them.
      setWork(next.accountType === "worker" ? await getProviderProfile().catch(() => null) : null);
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setConfirmingDelete(false);
      if (session) void load();
      else {
        setAccount(null);
        setWork(null);
      }
    }, [session, load]),
  );

  const remove = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteAccount();
      await signOut();
      toast.show({ message: "Account deleted" });
    } catch {
      toast.show({ message: "We couldn't delete your account. Try again." });
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const name = account?.name || "Your account";
  const contact = account?.email ?? account?.phone ?? session?.user.email ?? "";

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, ...padding, paddingHorizontal: 20 }}>
      <TourTarget name="account" className="self-start">
        <Text accessibilityRole="header" className="pb-inset text-[34px] font-bold leading-[40px] tracking-tight text-foreground">
          Account
        </Text>
      </TourTarget>

      {loading ? (
        <View className="gap-inset" accessibilityLabel="Loading your account">
          <View className="h-[72px] w-[72px] rounded-full bg-muted" />
          <View className="h-[20px] w-1/2 rounded-full bg-muted" />
        </View>
      ) : session ? (
        <>
          {failed ? (
            <LoadProblem title="We couldn't load your details" detail="Check your connection and try again." onRetry={() => void load()} />
          ) : (
            <View className="flex-row items-center gap-inset pb-group">
              <ProviderAvatar name={name} url={null} size={72} />
              <View className="flex-1 gap-inline">
                <Text className="text-[22px] font-bold text-foreground">{name}</Text>
                {contact && !contact.endsWith("@phone.bluelink.life") ? (
                  <Text className="text-[15px] text-muted-foreground">{contact}</Text>
                ) : null}
              </View>
            </View>
          )}
          {account?.accountType === "worker" ? (
            <View className="gap-stack pb-group">
              <Text className="text-[17px] font-semibold text-foreground">Your services</Text>
              <Group>
                <Row
                  icon="tray"
                  label="Booking requests"
                  note={work?.pendingRequests ? `${work.pendingRequests} new` : undefined}
                  onPress={() => router.push("/work/requests")}
                />
                <Row
                  icon="briefcase"
                  label="Jobs"
                  note={work?.activeJobs ? `${work.activeJobs} coming up` : undefined}
                  onPress={() => router.push("/work/jobs")}
                />
                <Row icon="calendar" label="Calendar" onPress={() => router.push("/work/calendar")} />
                <Row icon="clock" label="Working hours" onPress={() => router.push("/work/hours")} />
              </Group>
              <Text className="pt-inset text-[17px] font-semibold text-foreground">Your page</Text>
              <Group>
                <Row icon="person.circle" label="Profile and price" onPress={() => router.push("/work/profile")} />
                <Row icon="wrench" label="Services and areas" onPress={() => router.push("/work/services")} />
                <Row icon="star" label="Reviews" onPress={() => router.push("/work/reviews")} />
                <Row
                  icon="doc.text"
                  label="Verification"
                  note={work?.verification === "verified" ? "Verified" : undefined}
                  onPress={() => router.push("/work/documents")}
                />
              </Group>
            </View>
          ) : null}
          <Group>
            {account?.accountType === "worker" ? null : (
              <Row icon="calendar" label="My bookings" onPress={() => router.navigate("/bookings")} />
            )}
            <Row icon="message" label="Messages" onPress={() => router.push("/messages")} />
            <Row icon="bell" label="Notifications" onPress={() => router.push("/notifications")} />
            {account?.accountType === "worker" ? null : (
              <Row icon="heart" label="Saved providers" onPress={() => router.push("/saved")} />
            )}
            <Row icon="gift" label="Refer a friend" onPress={() => router.push("/referrals")} />
            {account?.accountType === "worker" ? null : (
              <Row icon="person.circle" label="Your details" onPress={() => router.push("/details")} />
            )}
          </Group>
          <View className="h-[16px]" />
          <Group>
            <Row icon="questionmark.circle" label="Tutorial" opens={false} onPress={tutorial.start} />
            <Row icon="lock" label="Privacy" onPress={() => router.push("/privacy")} />
            <Row
              icon="rectangle.portrait.and.arrow.right"
              label="Sign out"
              opens={false}
              onPress={() => {
                void signOut().then(() => toast.show({ message: "Signed out" }));
              }}
            />
          </Group>
          <View className="gap-stack pt-group">
            {confirmingDelete ? (
              <>
                <Text className="text-[15px] leading-[21px] text-foreground">
                  This removes your account, bookings and messages for good. It can't be undone.
                </Text>
                <View className="flex-row gap-item">
                  <Button variant="tinted" className="flex-1" onPress={() => setConfirmingDelete(false)}>
                    Keep my account
                  </Button>
                  <Pressable
                    accessibilityRole="button"
                    disabled={deleting}
                    onPress={() => void remove()}
                    className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-destructive px-inset active:opacity-80"
                  >
                    <Text className="font-semibold text-destructive-foreground">{deleting ? "Deleting…" : "Delete for good"}</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmingDelete(true)}
                className="min-h-[44px] self-start justify-center active:opacity-60"
              >
                <Text className="text-[15px] font-semibold text-destructive">Delete my account</Text>
              </Pressable>
            )}
          </View>
        </>
      ) : (
        <>
          <Text className="pb-group text-[17px] leading-[24px] text-muted-foreground">
            You can book without an account. Sign in to keep your bookings together and see them on any phone or on the website.
          </Text>
          <View className="gap-item pb-group">
            <Button onPress={() => router.push("/sign-in")}>Sign in</Button>
            <Button variant="tinted" onPress={() => router.push({ pathname: "/sign-in", params: { mode: "signup" } })}>
              Create an account
            </Button>
          </View>
          <Group>
            <Row icon="questionmark.circle" label="Tutorial" opens={false} onPress={tutorial.start} />
            <Row icon="lock" label="Privacy" onPress={() => router.push("/privacy")} />
          </Group>
        </>
      )}
    </ScrollView>
  );
}
