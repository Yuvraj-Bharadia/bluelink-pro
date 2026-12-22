import type { ProviderType } from "./ai-search";

export const PROVIDER_TYPES: { value: ProviderType; label: string; short: string; hint: string }[] = [
  { value: "company", label: "Registered company / agency", short: "Company", hint: "A licensed business such as a maintenance, cleaning or tutoring company." },
  { value: "freelancer", label: "Independent freelancer", short: "Independent", hint: "An individual offering services in their own time, including dependent-visa holders doing permitted freelance work." },
];

export function isProviderType(value: unknown): value is ProviderType {
  return value === "company" || value === "freelancer";
}

export function providerTypeLabel(value: string | null | undefined, form: "label" | "short" = "short"): string | null {
  const found = PROVIDER_TYPES.find((t) => t.value === value);
  return found ? found[form] : null;
}
