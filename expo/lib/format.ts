// Display helpers shared by the provider screens.
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "");
  return letters.toUpperCase() || "B";
}

export function providerKind(providerType: string): string {
  if (providerType === "company") return "Company";
  if (providerType === "freelancer") return "Independent";
  return "Service provider";
}

export function ratingLabel(avg: number | null, count: number): string {
  if (!count || avg === null) return "New on BlueLink";
  return `${avg.toFixed(1)} (${count})`;
}

export function reviewDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** A message's or notice's sent date and time. */
export function stamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function whenLabel(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime())) return "";
  const day = start.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = (d: Date) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return Number.isNaN(end.getTime()) ? `${day}, ${time(start)}` : `${day}, ${time(start)} to ${time(end)}`;
}

/** What a request's state means for the client, in their words. */
export function requestState(status: string, bookingStatus: string | null): { label: string; tone: "waiting" | "good" | "quiet" } {
  if (status === "pending") return { label: "Waiting for the provider", tone: "waiting" };
  if (status === "accepted") {
    if (bookingStatus === "completed") return { label: "Completed", tone: "quiet" };
    if (bookingStatus === "cancelled" || bookingStatus === "rejected") return { label: "Cancelled", tone: "quiet" };
    return { label: "Confirmed", tone: "good" };
  }
  if (status === "declined") return { label: "Provider not available", tone: "quiet" };
  if (status === "cancelled") return { label: "Cancelled", tone: "quiet" };
  if (status === "expired") return { label: "Expired", tone: "quiet" };
  return { label: "Other", tone: "quiet" };
}
