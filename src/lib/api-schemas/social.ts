import { z } from "zod/v4";

// Shapes the phone app reads for messages, reviews, saved providers, notifications, referrals, the provider's
// calendar, services, areas and documents. Installed app versions depend on them.
const when = z.iso.datetime({ offset: true });

export const Conversation = z.object({
  id: z.uuid(),
  otherName: z.string(),
  // The newest message, shortened; null before anyone has written.
  lastMessage: z.string().nullable(),
  lastAt: when,
});

export const ChatMessage = z.object({ id: z.uuid(), mine: z.boolean(), text: z.string(), sentAt: when });

export const ReceivedReview = z.object({
  id: z.uuid(),
  clientName: z.string(),
  rating: z.number(),
  comment: z.string().nullable(),
  reply: z.string().nullable(),
  createdAt: when,
});

export const CalendarEntry = z.object({
  id: z.uuid(),
  // booking, external or block; newer values may appear.
  kind: z.string(),
  title: z.string(),
  startsAt: when,
  endsAt: when,
  customerName: z.string().nullable(),
  location: z.string().nullable(),
  // Only entries the service provider added themselves can be removed.
  removable: z.boolean(),
});

export const ServiceChoices = z.object({
  services: z.array(z.object({ id: z.uuid(), name: z.string(), group: z.string().nullable(), selected: z.boolean() })),
  areas: z.array(z.object({ id: z.uuid(), name: z.string(), radiusKm: z.number() })),
});

export const ProviderDocument = z.object({
  id: z.uuid(),
  // id, police_clearance, certificate, license or resume; newer values may appear.
  type: z.string(),
  typeLabel: z.string(),
  // pending, approved or rejected; newer values may appear.
  status: z.string(),
  statusLabel: z.string(),
  notes: z.string().nullable(),
  createdAt: when,
});

export const Referrals = z.object({
  code: z.string(),
  link: z.string(),
  shareText: z.string(),
  raffleEntries: z.number(),
  referrals: z.array(z.object({ name: z.string(), joinedAt: when, status: z.string() })),
});

export const Notice = z.object({ id: z.uuid(), title: z.string(), body: z.string().nullable(), read: z.boolean(), createdAt: when });

export const iso = (value: string) => new Date(value).toISOString();
