import { Link } from "@tanstack/react-router";
import { BadgeCheck, Star } from "lucide-react";
import { providerTypeLabel } from "@/lib/provider-type";

/** Someone without a photo gets their initials on a colour, always the same one for the same name. */
const TINTS = ["bg-mango", "bg-mint", "bg-rose", "bg-sky"];

export function Portrait({
  name,
  url,
  className = "",
}: {
  name: string;
  url?: string | null;
  className?: string;
}) {
  if (url) return <img src={url} alt="" loading="lazy" className={"object-cover " + className} />;
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const tint = TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center font-display text-[length:clamp(1.4rem,18cqw,4.5rem)] font-semibold tracking-tight ${tint} ${className}`}
    >
      {initials}
    </span>
  );
}

export function RatingText({
  avg,
  count,
  className = "",
}: {
  avg: number | null | undefined;
  count: number | null | undefined;
  className?: string;
}) {
  // New providers have no reviews: say so instead of showing "0.0".
  if (!count)
    return <span className={"whitespace-nowrap font-semibold " + className}>New on BlueLink</span>;
  return (
    <span
      className={"inline-flex items-center gap-1.5 whitespace-nowrap font-semibold " + className}
    >
      <Star className="size-[1.1em] fill-warning text-warning" aria-hidden />
      <span>
        <span className="sr-only">Rated </span>
        {Number(avg ?? 0).toFixed(1)}{" "}
        <span className="font-normal text-muted-foreground">
          ({count}
          <span className="sr-only"> review{count === 1 ? "" : "s"}</span>)
        </span>
      </span>
    </span>
  );
}

export function Verified({ className = "" }: { className?: string }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-brand " + className
      }
    >
      <BadgeCheck className="size-[1.2em]" aria-hidden />
      Verified
    </span>
  );
}

export type ProviderCardData = {
  user_id: string;
  full_name: string | null | undefined;
  avatar_url: string | null | undefined;
  company_name: string | null;
  provider_type: string | null;
  bio: string | null;
  hourly_rate: number | null;
  rating_avg: number | null;
  rating_count: number | null;
  verification_status: string | null;
  place: string;
};

/** A service provider as people meet them on the home page and in search: face first, then name, price and trust. */
export function ProviderCard({ provider: p }: { provider: ProviderCardData }) {
  const name = p.company_name || p.full_name || "Service provider";
  return (
    <Link
      to="/worker/$id"
      params={{ id: p.user_id }}
      className="group flex min-w-0 items-start gap-4 rounded-[2.5rem] sm:flex-col sm:items-stretch sm:gap-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span className="@container block w-28 shrink-0 overflow-hidden rounded-[1.9rem] sm:w-full sm:rounded-[2.5rem]">
        <Portrait
          name={name}
          url={p.avatar_url}
          className="aspect-square w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col sm:px-1.5 sm:pt-4">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="min-w-0 font-display text-2xl font-semibold leading-tight tracking-tight">
            {name}
          </span>
          <RatingText
            avg={p.rating_avg}
            count={p.rating_count}
            className={p.rating_count ? "" : "text-sm"}
          />
        </span>
        <span className="mt-0.5 text-muted-foreground">
          {[providerTypeLabel(p.provider_type), p.place].filter(Boolean).join(" · ")}
        </span>
        <span className="mt-1.5 flex-1 sm:mt-2">
          <span className="line-clamp-2">
            {p.bio?.trim() || "Message this service provider to ask what they can do for you."}
          </span>
        </span>
        <span className="mt-2 flex flex-wrap items-baseline sm:mt-3 justify-between gap-x-3">
          {p.hourly_rate ? (
            <span>
              <strong className="text-xl font-semibold">AED {p.hourly_rate}</strong> an hour
            </span>
          ) : (
            <span className="text-muted-foreground">Price on request</span>
          )}
          {p.verification_status === "verified" && <Verified />}
        </span>
      </span>
    </Link>
  );
}
