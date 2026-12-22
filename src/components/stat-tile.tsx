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
    <div className="flex min-h-36 flex-col justify-between gap-3 rounded-3xl bg-card p-5 sm:p-6">
      <div className="font-medium text-muted-foreground">{label}</div>
      {loading ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : hasValue ? (
        <div className="font-display text-5xl font-semibold tabular-nums tracking-tight">{value}</div>
      ) : (
        <div className="space-y-2 max-sm:[&_button]:h-auto max-sm:[&_button]:py-2 max-sm:[&_button]:max-w-full max-sm:[&_button]:whitespace-normal max-sm:[&_button]:px-3 max-sm:[&_button]:text-start">
          <p className="text-sm leading-snug text-foreground">{empty}</p>
          {action}
        </div>
      )}
    </div>
  );
}
