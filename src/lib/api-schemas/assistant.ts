import { z } from "zod/v4";

import { ServiceSummary } from "./provider";

// What the phone app's assistant answers with. Installed app versions depend on this shape.
export const AssistantAnswer = z.object({
  /** One short sentence restating the need, in the person's language; empty when nothing matched. */
  summary: z.string(),
  /** Matching services, best first; empty when the text was not a request for a service. */
  services: z.array(ServiceSummary),
  area: z.object({ slug: z.string(), name: z.string() }).nullable(),
  providerType: z.string().nullable(),
  verifiedOnly: z.boolean(),
  /** English name of the language the person used, such as "Hindi". */
  languageName: z.string().nullable(),
});
