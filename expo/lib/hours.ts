// Day 0 is Sunday, as BlueLink stores working hours.
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const two = (n: number) => String(n).padStart(2, "0");

/** "09:00" from a picked time. */
export const clock = (date: Date): string => `${two(date.getHours())}:${two(date.getMinutes())}`;

/** "2026-12-31" from a picked day, in the phone's own calendar. */
export const dayKey = (date: Date): string => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** "9:00 AM" from "09:00". */
export function clockLabel(value: string): string {
  const [h = 0, m = 0] = value.split(":").map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${two(m)} ${h < 12 ? "AM" : "PM"}`;
}

/** "Thu 31 Dec 2026" from "2026-12-31". */
export function dayLabel(key: string): string {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime())
    ? key
    : date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export function at(hour: number): Date {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return date;
}
