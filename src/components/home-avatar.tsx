export function Avatar({ name, url, size }: { name: string; url?: string | null; size: string }) {
  const initials = name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  return url ? (
    <img src={url} alt={name} className={size + " shrink-0 rounded-full object-cover"} loading="lazy" />
  ) : (
    <span className={size + " grid shrink-0 place-items-center rounded-full bg-primary-soft font-semibold text-primary"}>{initials}</span>
  );
}
