import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { requireProvider } from "@/lib/api-provider-work.server";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { CalendarEntry, iso } from "@/lib/api-schemas/social";

const when = z.iso.datetime({ offset: true });
type Row = {
  id: string;
  kind: string;
  title: string;
  starts_at: string;
  ends_at: string;
  customer_name: string | null;
  location_text: string | null;
};
const toEntry = (r: Row) => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  startsAt: iso(r.starts_at),
  endsAt: iso(r.ends_at),
  customerName: r.customer_name,
  location: r.location_text,
  removable: r.kind !== "booking",
});
const COLUMNS = "id, kind, title, starts_at, ends_at, customer_name, location_text";

// The signed-in service provider's calendar: BlueLink bookings and jobs they added from elsewhere.
export const Route = createFileRoute("/api/public/work/calendar")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCalendar",
        input: z.object({ from: when, to: when }),
        output: z.object({ entries: z.array(CalendarEntry) }),
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          const { data, error } = await supabase
            .from("calendar_entries")
            .select(COLUMNS)
            .eq("worker_id", userId)
            .lt("starts_at", input.to)
            .gt("ends_at", input.from)
            .order("starts_at")
            .order("id")
            .limit(500);
          if (error) throw error;
          return { entries: data.map(toEntry) };
        },
      }),
      apiPost({
        name: "addCalendarEntry",
        input: z.object({
          title: z.string().trim().min(1).max(120),
          startsAt: when,
          endsAt: when,
          customerName: z.string().trim().max(120).optional(),
          location: z.string().trim().max(200).optional(),
        }),
        output: CalendarEntry,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          if (new Date(input.endsAt) <= new Date(input.startsAt)) throw apiError(400, "The end must be after the start");
          const { data, error } = await supabase
            .from("calendar_entries")
            .insert({
              worker_id: userId,
              kind: "external",
              title: input.title,
              customer_name: input.customerName || null,
              location_text: input.location || null,
              source: "phone",
              starts_at: input.startsAt,
              ends_at: input.endsAt,
            })
            .select(COLUMNS)
            .single();
          if (error) {
            if (/overlap|exclusion/i.test(error.message)) throw apiError(409, "That time clashes with something already in your calendar");
            throw error;
          }
          return toEntry(data);
        },
      }),
    ),
  },
});
