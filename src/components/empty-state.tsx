import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  /** Custom actions, such as a share button, shown under the text. */
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[2.25rem] bg-surface px-6 py-12 text-center">
      <div className="mb-5 grid size-16 place-items-center rounded-3xl bg-mango text-foreground">
        <Icon className="size-7" />
      </div>
      <h3 className="font-display text-2xl font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-md text-base leading-relaxed text-muted-foreground">{description}</p>
      {actionLabel && actionHref && (
        <Button asChild className="mt-5">
          <Link to={actionHref}>{actionLabel}</Link>
        </Button>
      )}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
