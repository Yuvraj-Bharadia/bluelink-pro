import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

/**
 * A dashboard number. When there is nothing to count yet it shows an
 * encouraging next step instead of a bare zero.
 */
export function StatTile({
  label, value, loading, empty, action,
}: {
  label: string;
  value: number | string | null | undefined;
  loading?: boolean;
  /** Shown instead of the number when the value is zero or missing. */
  empty: string;
  action?: ReactNode;
}) {
  const hasValue = value !== null && value !== undefined && value !== 0 && value !== "";
  return (
    <div className="flex min-h-28 flex-col justify-between gap-3 rounded-xl border bg-card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      {loading ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : hasValue ? (
        <div className="font-display text-3xl font-semibold tabular-nums tracking-tight">{value}</div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm leading-snug text-foreground">{empty}</p>
          {action}
        </div>
      )}
    </div>
  );
}
