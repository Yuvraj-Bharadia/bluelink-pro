import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { businessEmailCheck, sendCompanyCode, verifyCompanyCode, type CompanyEmailResult } from "./company-email.server";

const address = z.string().trim().min(3).max(254);

// Public: lets the sign-up form refuse a personal or unreachable address before an account is created.
// It only answers yes or no about the address typed in; nothing is sent or stored.
export const checkBusinessEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: address }).parse(d))
  .handler(async ({ data }): Promise<CompanyEmailResult> => businessEmailCheck(data.email));

// Signed-in provider: emails a one-time code to their business address.
export const sendCompanyEmailCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ email: address, companyName: z.string().trim().min(2).max(120) }).parse(d))
  .handler(async ({ data, context }): Promise<CompanyEmailResult> => sendCompanyCode(context.userId, data.email, data.companyName));

// Signed-in provider: the right code marks them as a registered company.
export const verifyCompanyEmailCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().regex(/^\d{6}$/) }).parse(d))
  .handler(async ({ data, context }): Promise<CompanyEmailResult> => verifyCompanyCode(context.userId, data.code));
