import { z } from "zod/v4";

// Schemas the phone app's provider operations share. Installed app versions depend on these shapes.
export const ServiceSummary = z.object({ id: z.uuid(), slug: z.string(), name: z.string() });

export const ProviderSummary = z.object({
  id: z.uuid(),
  name: z.string(),
  companyName: z.string().nullable(),
  providerType: z.string(),
  avatarUrl: z.string().nullable(),
  areaName: z.string().nullable(),
  hourlyRate: z.number().nullable(),
  ratingAvg: z.number().nullable(),
  ratingCount: z.number(),
  verified: z.boolean(),
});

export const ProviderReview = z.object({
  id: z.uuid(),
  rating: z.number(),
  comment: z.string().nullable(),
  reply: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const ProviderDetail = ProviderSummary.omit({ areaName: true }).extend({
  bio: z.string().nullable(),
  dailyRate: z.number().nullable(),
  yearsExperience: z.number().nullable(),
  languages: z.array(z.string()),
  requiresApproval: z.boolean(),
  services: z.array(z.string()),
  // Services that can be chosen when asking for a booking.
  bookable: z.array(z.object({ id: z.uuid(), name: z.string() })),
  areas: z.array(z.string()),
  reviews: z.array(ProviderReview),
});

export const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
