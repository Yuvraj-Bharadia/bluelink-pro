export type Interval = { start: Date; end: Date };

export type AvailabilityRule = {
  day_of_week: number;
  start_time: string; // HH:MM:SS
  end_time: string;
};

export type AvailabilityException = { date: string; is_blocked: boolean };

export type BusyEntry = { starts_at: string; ends_at: string };

function atTime(day: Date, time: string) {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
}

export function overlaps(a: Interval, b: Interval) {
  return a.start < b.end && b.start < a.end;
}

export function toIntervals(rows: BusyEntry[]): Interval[] {
  return rows.map((r) => ({ start: new Date(r.starts_at), end: new Date(r.ends_at) }));
}

/** Generate bookable slots for the next `days` days from recurring rules minus busy time. */
export function computeSlots(opts: {
  rules: AvailabilityRule[];
  exceptions?: AvailabilityException[];
  busy?: Interval[];
  days?: number;
  slotMinutes?: number;
  from?: Date;
}): Interval[] {
  const { rules, exceptions = [], busy = [], days = 14, slotMinutes = 60 } = opts;
  const from = opts.from ?? new Date();
  const blocked = new Set(exceptions.filter((e) => e.is_blocked).map((e) => e.date));
  const out: Interval[] = [];
  const step = slotMinutes * 60 * 1000;

  for (let i = 0; i < days; i++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    if (blocked.has(iso)) continue;
    for (const rule of rules.filter((r) => r.day_of_week === day.getDay())) {
      let cursor = atTime(day, rule.start_time).getTime();
      const dayEnd = atTime(day, rule.end_time).getTime();
      while (cursor + step <= dayEnd) {
        const slot = { start: new Date(cursor), end: new Date(cursor + step) };
        cursor += step;
        if (slot.start.getTime() <= from.getTime()) continue;
        if (busy.some((b) => overlaps(slot, b))) continue;
        out.push(slot);
      }
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function groupByDay(slots: Interval[]) {
  const map = new Map<string, Interval[]>();
  for (const s of slots) {
    const key = s.start.toDateString();
    const arr = map.get(key) ?? [];
    arr.push(s);
    map.set(key, arr);
  }
  return Array.from(map.entries());
}

export function fmtTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function fmtDay(d: Date) {
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

const R = 6371;
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
