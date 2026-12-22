import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Loader2, Mail, Smartphone } from "lucide-react";

type Props = {
  channel: "email" | "phone";
  destination: string;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack: () => void;
  backLabel?: string;
};

const RESEND_WAIT = 60;

export function VerifyCodeStep({ channel, destination, onVerify, onResend, onBack, backLabel = "Back" }: Props) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_WAIT);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    try { await onVerify(code); } finally { setBusy(false); }
  }

  async function resend() {
    setBusy(true);
    try { await onResend(); setWait(RESEND_WAIT); setCode(""); } finally { setBusy(false); }
  }

  const Icon = channel === "email" ? Mail : Smartphone;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border bg-primary-soft p-3">
        <Icon className="mt-0.5 size-5 text-primary" />
        <p className="text-sm">
          We sent a 6-digit code {channel === "email" ? "by email" : "by text message"} to{" "}
          <strong className="break-all">{destination}</strong>. Enter it below.
        </p>
      </div>
      <div className="flex justify-center">
        <InputOTP maxLength={6} value={code} onChange={setCode} autoFocus aria-label="Verification code">
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
          </InputOTPGroup>
        </InputOTP>
      </div>
      <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
        {busy && <Loader2 className="me-2 size-4 animate-spin" />}
        Verify {channel === "email" ? "email" : "phone"}
      </Button>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onBack} className="min-h-11 text-muted-foreground hover:underline">{backLabel}</button>
        <Button type="button" variant="ghost" size="sm" onClick={resend} disabled={busy || wait > 0}>
          {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
        </Button>
      </div>
    </form>
  );
}
