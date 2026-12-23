import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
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
      apiPatch({
        name: "updateAccount",
        input: z.object({ name: z.string().trim().min(2).max(80).optional(), phone: z.string().trim().min(6).max(30).optional() }),
        output: z.object({ name: z.string().nullable(), phone: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const changes: { full_name?: string; phone?: string } = {};
          if (input.name !== undefined) changes.full_name = input.name;
          if (input.phone !== undefined) changes.phone = readWhatsApp(input.phone);
          if (Object.keys(changes).length) {
            const { error } = await supabase.from("profiles").update(changes).eq("id", userId);
            if (error) throw error;
          }
          const { data } = await supabase.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle();
          return { name: data?.full_name ?? null, phone: data?.phone ?? null };
        },
      }),
      // Finishes a sign-up made in the phone app: a client or service provider account with its phone number.
      apiPost({
        name: "setUpClientAccount",
        input: z.object({
          phone: z.string().trim().min(6).max(30),
          hasEmail: z.boolean(),
          // Left out by older app versions, which only create client accounts.
          accountType: z.enum(["client", "worker"]).optional(),
          referralCode: z.string().trim().max(40).optional(),
        }),
        output: z.object({ accountType: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const phone = readWhatsApp(input.phone);
          const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", userId);
          const existing = (roles ?? []).map((r) => r.role as string);
          if (!existing.includes("client") && !existing.includes("worker")) {
            const role = input.accountType ?? "client";
            const { error } = await supabase.rpc("select_account_type", {
              _role: role,
              ...(input.referralCode ? { _referral_code: input.referralCode.toUpperCase() } : {}),
            });
            if (error) throw error;
            if (role === "worker") {
              // Everyone starts as an independent provider; company status only comes from the business email code.
              await supabase.from("workers").update({ provider_type: "freelancer", company_name: null }).eq("user_id", userId);
              existing.push("worker");
            }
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
