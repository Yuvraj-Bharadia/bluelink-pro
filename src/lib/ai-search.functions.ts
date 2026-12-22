import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { suggestServicesFor } from "./ai-search.server";
import { AI_QUERY_MAX, type ServiceSuggestion } from "./ai-search";

const input = z.object({ query: z.string().trim().min(3).max(AI_QUERY_MAX) });

// Public: the homepage and search assistant call this for signed-out visitors too.
// It only ever answers with service and area slugs from BlueLink's own lists.
export const suggestServices = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }): Promise<{ suggestion: ServiceSuggestion | null }> => {
    try {
      return { suggestion: await suggestServicesFor(data.query) };
    } catch (error) {
      console.error("suggestServices failed", error);
      return { suggestion: null };
    }
  });
