import { Building2, UserRound } from "lucide-react";
import { providerTypeLabel } from "@/lib/provider-type";

/** Company vs independent freelancer, as stated by the service provider. Renders nothing when not stated. */
export function ProviderTypeBadge({ type, className = "" }: { type: string | null | undefined; className?: string }) {
  const label = providerTypeLabel(type);
  if (!label) return null;
  const Icon = type === "company" ? Building2 : UserRound;
  return (
    <span className={"inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground " + className}>
      <Icon className="size-3" aria-hidden /> {label}
    </span>
  );
}
