import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { readWhatsApp } from "@/lib/api-requests.server";

const Account = z.object({
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  // client, worker or admin; null until the account has chosen.
  accountType: z.string().nullable(),
});

// The signed-in person's own account, for the phone app's account screen.
export const Route = createFileRoute("/api/public/account")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAccount",
        output: Account,
        handler: async ({ supabase, userId }) => {
          const [profile, roles] = await Promise.all([
            supabase.from("profiles").select("full_name, email, phone").eq("id", userId).maybeSingle(),
            supabase.from("user_roles").select("role, is_primary").eq("user_id", userId),
          ]);
          if (profile.error) throw profile.error;
          const primary = (roles.data ?? []).find((r) => r.is_primary) ?? (roles.data ?? [])[0];
          return {
            name: profile.data?.full_name ?? null,
            email: profile.data?.email ?? null,
            phone: profile.data?.phone ?? null,
            accountType: primary?.role ?? null,
          };
        },
      }),
      // Finishes a sign-up made in the phone app: a client account with its phone number.
      apiPost({
        name: "setUpClientAccount",
        input: z.object({ phone: z.string().trim().min(6).max(30), hasEmail: z.boolean() }),
        output: z.object({ accountType: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const phone = readWhatsApp(input.phone);
          const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", userId);
          const existing = (roles ?? []).map((r) => r.role as string);
          if (!existing.includes("client") && !existing.includes("worker")) {
            const { error } = await supabase.rpc("select_account_type", { _role: "client" });
            if (error) throw error;
          }
          const { error } = await supabase
            .from("profiles")
            .update({ phone, ...(input.hasEmail ? {} : { email: null }) })
            .eq("id", userId);
          if (error) throw error;
          return { accountType: existing.includes("worker") ? "worker" : "client" };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ userId }) => {
          // Removing the sign-in removes everything tied to it; only the server may do this, for the caller alone.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw apiError(500, "Account could not be deleted");
          return { deleted: true };
        },
      }),
    ),
  },
});
