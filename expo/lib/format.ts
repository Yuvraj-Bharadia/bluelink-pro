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
