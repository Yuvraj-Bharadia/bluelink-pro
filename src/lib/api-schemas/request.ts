import { z } from "zod/v4";

// Shapes the phone app's booking operations share. Installed app versions depend on them.
export const RequestSummary = z.object({
  id: z.string(),
  providerId: z.uuid(),
  providerName: z.string(),
  serviceLabel: z.string().nullable(),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  location: z.string().nullable(),
  // pending, accepted, declined, cancelled or expired; newer values may appear.
  status: z.string(),
  // The booking's own progress once the request is accepted.
  bookingStatus: z.string().nullable(),
  // True when the job is finished and this client has not reviewed the service provider yet.
  canReview: z.boolean(),
});

export const RequestTimes = {
  providerId: z.uuid(),
  serviceId: z.uuid().optional(),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  whatsapp: z.string().trim().min(6).max(30),
  area: z.string().trim().min(2).max(60),
  addressDetail: z.string().trim().max(120).optional(),
  note: z.string().trim().max(1000).optional(),
};

export const iso = (value: string) => new Date(value).toISOString();
