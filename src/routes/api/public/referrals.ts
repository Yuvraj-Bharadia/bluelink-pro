import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { iso, Referrals } from "@/lib/api-schemas/social";

// The signed-in person's referral code, the link to share and who has joined with it.
export const Route = createFileRoute("/api/public/referrals")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getReferrals",
        output: Referrals,
        handler: async ({ supabase, userId, request }) => {
          const [code, joined, entries, roles] = await Promise.all([
            supabase.rpc("my_referral_code"),
            supabase.rpc("my_referrals"),
            supabase.from("raffle_entries").select("id", { count: "exact", head: true }).eq("user_id", userId),
            supabase.from("user_roles").select("role, is_primary").eq("user_id", userId),
          ]);
          if (code.error) throw code.error;
          const provider = (roles.data ?? []).some((r) => r.role === "worker" && r.is_primary);
          const site = process.env["LOVABLE_SITE_URL"] || new URL(request.url).origin;
          const link = `${site.replace(/\/$/, "")}/auth?mode=signup&role=${provider ? "worker" : "client"}&ref=${code.data}`;
          return {
            code: code.data,
            link,
            shareText: provider
              ? `Join me on BlueLink and find fair, verified work in the UAE: ${link}`
              : `Join me on BlueLink to find trusted service providers in the UAE: ${link}`,
            raffleEntries: entries.count ?? 0,
            referrals: (joined.data ?? []).map((r) => ({ name: r.referee_name, joinedAt: iso(r.joined_at), status: r.reward_status })),
          };
        },
      }),
    ),
  },
});
