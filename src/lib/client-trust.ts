export type ClientTrust = { rating_avg: number | null; rating_count: number; completed_count: number };
export type TrustBadge = { label: string; tone: "good" | "neutral" | "caution"; rating: number | null };

/**
 * What a service provider sees next to an incoming request.
 * Never shows a bare zero: unrated clients read as new, guests as guests.
 */
export function clientTrustBadge(trust: ClientTrust | null | undefined, isGuest: boolean): TrustBadge {
  if (isGuest) return { label: "Guest booking", tone: "neutral", rating: null };
  if (trust && trust.rating_count > 0 && trust.rating_avg !== null) {
    const rating = Number(trust.rating_avg);
    const ratings = `${trust.rating_count} rating${trust.rating_count === 1 ? "" : "s"}`;
    return { label: `${rating.toFixed(1)} · ${ratings}`, tone: rating >= 4 ? "good" : rating < 3 ? "caution" : "neutral", rating };
  }
  if (trust && trust.completed_count > 0) {
    return { label: `${trust.completed_count} completed booking${trust.completed_count === 1 ? "" : "s"}`, tone: "neutral", rating: null };
  }
  return { label: "New client", tone: "neutral", rating: null };
}
