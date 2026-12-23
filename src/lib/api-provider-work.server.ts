import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { apiError } from "@/lib/api-route";
import { shortTime } from "@/lib/provider-work";
import { providerGreeting, whatsAppContactHref } from "@/lib/whatsapp-contact";

// Shared by the phone app's service provider operations.
export async function requireProvider(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase
    .from("workers")
    .select(
      "bio, hourly_rate, daily_rate, years_experience, requires_approval, is_listed, provider_type, company_name, languages, whatsapp_public, verification_status",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(403, "This is for service provider accounts");
  return data;
}

export async function clientNames(supabase: SupabaseClient<Database>, ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map();
  const { data } = await supabase.from("display_profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).flatMap((p) => (p.id && p.full_name ? [[p.id, p.full_name] as [string, string]] : [])));
}

const dubaiWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dubai",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

export function chatLink(number: string | null, clientName: string | null, service: string | null, startsAt: string): string | null {
  return whatsAppContactHref(number, providerGreeting({ clientName, service, when: dubaiWhen(startsAt) }));
}

export async function readHours(supabase: SupabaseClient<Database>, userId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const [rules, off] = await Promise.all([
    supabase
      .from("availability_rules")
      .select("id, day_of_week, start_time, end_time")
      .eq("worker_id", userId)
      .order("day_of_week")
      .order("start_time")
      .limit(100),
    supabase
      .from("availability_exceptions")
      .select("id, date")
      .eq("worker_id", userId)
      .eq("is_blocked", true)
      .gte("date", today)
      .order("date")
      .limit(100),
  ]);
  if (rules.error) throw rules.error;
  if (off.error) throw off.error;
  return {
    hours: rules.data.map((r) => ({ id: r.id, day: r.day_of_week, start: shortTime(r.start_time), end: shortTime(r.end_time) })),
    daysOff: off.data.map((d) => ({ id: d.id, date: d.date })),
  };
}
