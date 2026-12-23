import { z } from "zod/v4";

// Shapes the phone app's service provider menu reads. Installed app versions depend on them.
const when = z.iso.datetime({ offset: true });

export const IncomingRequest = z.object({
  id: z.uuid(),
  clientName: z.string(),
  // "New client", "Guest booking", "4.8 · 3 ratings": never a bare zero.
  clientNote: z.string(),
  serviceLabel: z.string().nullable(),
  startsAt: when,
  endsAt: when,
  location: z.string().nullable(),
  message: z.string().nullable(),
  // Opens WhatsApp with the client's number and a greeting; null when the number is missing.
  chatUrl: z.string().nullable(),
});

export const ProviderJob = z.object({
  id: z.uuid(),
  clientName: z.string(),
  serviceLabel: z.string().nullable(),
  startsAt: when,
  endsAt: when,
  location: z.string().nullable(),
  // accepted, worker_on_the_way, arrived, in_progress or completed; newer values may appear.
  status: z.string(),
  statusLabel: z.string(),
  // The button that moves the job one step on, or null when there is no next step.
  nextAction: z.string().nullable(),
  chatUrl: z.string().nullable(),
  // True when the job is done and the service provider has not rated this client yet. Guests cannot be rated.
  canRateClient: z.boolean(),
});

const stars = z.int().min(1).max(5);
export const ClientRating = z.object({
  id: z.uuid(),
  overall: stars,
  punctuality: stars,
  instructions: stars,
  respect: stars,
  comment: z.string().trim().max(1000).optional(),
});

export const ProviderProfile = z.object({
  description: z.string(),
  hourlyRate: z.number().nullable(),
  yearsExperience: z.number(),
  requiresApproval: z.boolean(),
  listed: z.boolean(),
  pendingRequests: z.number(),
  activeJobs: z.number(),
  name: z.string(),
  // company or freelancer; company only after the business email is confirmed.
  providerType: z.string(),
  companyName: z.string().nullable(),
  dailyRate: z.number().nullable(),
  languages: z.array(z.string()),
  whatsapp: z.string().nullable(),
  whatsappPublic: z.boolean(),
  // unverified, pending, verified or rejected; newer values may appear.
  verification: z.string(),
});

export const WorkingHours = z.object({
  hours: z.array(z.object({ id: z.uuid(), day: z.number(), start: z.string(), end: z.string() })),
  daysOff: z.array(z.object({ id: z.uuid(), date: z.string() })),
});
