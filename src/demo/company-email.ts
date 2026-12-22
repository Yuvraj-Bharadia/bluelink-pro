import { supabase } from "@/integrations/supabase/client";
import {
  checkBusinessEmail,
  sendCompanyEmailCode,
  verifyCompanyEmailCode,
} from "@/lib/company-email.functions";
import { businessEmailProblem } from "@/lib/business-email";
import { isDemo } from "./enabled";
import { demoBackend } from "./install";

// The real code is emailed by the server. In the demo no email is sent and any six digits work.
let waiting = "";
type Result = { ok: true } | { ok: false; error: string };

export const companyEmail = {
  check: async (args: { data: { email: string } }): Promise<Result> => {
    if (!isDemo()) return checkBusinessEmail(args);
    const error = businessEmailProblem(args.data.email);
    return error ? { ok: false, error } : { ok: true };
  },
  send: async (args: { data: { email: string; companyName: string } }): Promise<Result> => {
    if (!isDemo()) return sendCompanyEmailCode(args);
    waiting = args.data.companyName;
    return { ok: true };
  },
  verify: async (args: { data: { code: string } }): Promise<Result> => {
    if (!isDemo()) return verifyCompanyEmailCode(args);
    const token = (await supabase.auth.getSession()).data.session?.access_token ?? "";
    return (await demoBackend()).confirmCompany(token, waiting)
      ? { ok: true }
      : { ok: false, error: "Please sign in to continue." };
  },
};
