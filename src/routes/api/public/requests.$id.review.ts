import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

const stars = z.int().min(1).max(5);

// A client reviews the service provider after a finished booking, once.
export const Route = createFileRoute("/api/public/requests/$id/review")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reviewProvider",
        input: z.object({
          id: z.uuid(),
          overall: stars,
          cleanliness: stars,
          professionalism: stars,
          punctuality: stars,
          communication: stars,
          comment: z.string().trim().max(1000).optional(),
        }),
        output: z.object({ reviewed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: request } = await supabase
            .from("booking_requests")
            .select("booking_id, worker_id")
            .eq("id", input.id)
            .eq("client_id", userId)
            .maybeSingle();
          if (!request?.booking_id) throw apiError(404, "Booking not found");
          const [booking, existing] = await Promise.all([
            supabase.from("bookings").select("status").eq("id", request.booking_id).maybeSingle(),
            supabase.from("reviews").select("id").eq("booking_id", request.booking_id).eq("client_id", userId).limit(1),
          ]);
          if (booking.data?.status !== "completed") throw apiError(409, "You can review once the job is finished");
          if (existing.data?.length) throw apiError(409, "You have already reviewed this booking");
          const { error } = await supabase.from("reviews").insert({
            booking_id: request.booking_id,
            client_id: userId,
            worker_id: request.worker_id,
            rating_overall: input.overall,
            rating_cleanliness: input.cleanliness,
            rating_professionalism: input.professionalism,
            rating_punctuality: input.punctuality,
            rating_communication: input.communication,
            comment: input.comment || null,
          });
          if (error) throw error;
          return { reviewed: true };
        },
      }),
    ),
  },
});
