import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VerifyCodeStep } from "@/components/verify-code-step";
import { BUSINESS_EMAIL_HINT, businessEmailProblem } from "@/lib/business-email";
import { sendCompanyEmailCode, verifyCompanyEmailCode } from "@/lib/company-email.functions";

type Props = { defaultCompanyName?: string; onVerified: () => void; onCancel: () => void };

/** Company name and business email, then the 6-digit code that grants registered-company status. */
export function CompanyEmailVerify({ defaultCompanyName = "", onVerified, onCancel }: Props) {
  const send = useServerFn(sendCompanyEmailCode);
  const verify = useServerFn(verifyCompanyEmailCode);
  const [companyName, setCompanyName] = useState(defaultCompanyName);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode(to: string) {
    const problem = companyName.trim().length < 2 ? "Enter your company name." : businessEmailProblem(to);
    if (problem) { toast.error(problem); return false; }
    const result = await send({ data: { email: to, companyName: companyName.trim() } });
    if (!result.ok) { toast.error(result.error); return false; }
    return true;
  }

  if (sentTo) {
    return (
      <VerifyCodeStep
        channel="email"
        destination={sentTo}
        onVerify={async (code) => {
          const result = await verify({ data: { code } });
          if (!result.ok) { toast.error(result.error); return; }
          toast.success("Business email confirmed. You're listed as a registered company.");
          onVerified();
        }}
        onResend={async () => { if (await sendCode(sentTo)) toast.success("New code sent."); }}
        onBack={() => setSentTo(null)}
      />
    );
  }

  return (
    <form
      className="space-y-3 rounded-xl border p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try { const to = email.trim(); if (await sendCode(to)) setSentTo(to); } finally { setBusy(false); }
      }}
    >
      <p className="text-sm">To be listed as a registered company, confirm a business email. We'll send it a 6-digit code.</p>
      <div>
        <Label htmlFor="verify-company-name">Company name</Label>
        <Input id="verify-company-name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required minLength={2} maxLength={120} placeholder="As clients should see it" />
      </div>
      <div>
        <Label htmlFor="verify-business-email">Business email</Label>
        <Input id="verify-business-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} placeholder="name@yourcompany.com" autoComplete="email" />
        <p className="mt-1 text-xs text-muted-foreground">{BUSINESS_EMAIL_HINT}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>{busy && <Loader2 className="me-2 size-4 animate-spin" />}Send code</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
