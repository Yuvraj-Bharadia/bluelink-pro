import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useState, useRef } from "react";
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { UserRound, HardHat, Loader2 } from "lucide-react";
import logoMark from "@/assets/bluelink-logo.png";
import { BackHomeBar } from "@/components/back-home-bar";
import { fetchUserRole, selectAccountType } from "@/lib/auth";
import { VerifyCodeStep } from "@/components/verify-code-step";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp-contact";
import { dashboardForRole, type AccountRole } from '@/lib/account-role';

const searchSchema = z.object({
  mode: fallback(z.string(), "login").default("login"),
  role: fallback(z.string(), "").default(""),
  ref: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: 'Sign in or register — BlueLink' },
    { name: 'description', content: 'Create a client or service provider account on BlueLink.' },
    { property: 'og:title', content: 'Sign in or register — BlueLink' },
    { property: 'og:description', content: 'Join BlueLink as a client or service provider.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  validateSearch: zodValidator(searchSchema),
  component: AuthPage,
});

function AuthPage() {
  const { mode, role: initialRole, ref: initialRef } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const routing = useRef(false);
  const [tab, setTab] = useState<"login" | "signup">(mode === "signup" ? "signup" : "login");
  const [role, setRole] = useState<"client" | "worker">(initialRole === "worker" ? "worker" : "client");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [referralCode, setReferralCode] = useState(initialRef ?? "");
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [phone, setPhone] = useState("");
  const [extraPhone, setExtraPhone] = useState("");
  const [step, setStep] = useState<null | { channel: "email" | "phone"; destination: string; kind: "signup" | "sms" | "phone_change"; then?: string }>(null);


  useEffect(() => {
    setTab(mode === 'signup' ? 'signup' : 'login');
    setRole(initialRole === 'worker' ? 'worker' : 'client');
    setReferralCode(initialRef);
    routing.current = false;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session || routing.current) return;
      try {
        const intent = mode === 'signup' && (initialRole === 'worker' || initialRole === 'client') ? initialRole : undefined;
        await routeAfterAuth(data.session.user.id, intent);
      } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not open your account'); }
    });
    // Route search changes also apply when clicking Become a Provider while already on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, initialRole, initialRef]);

  async function routeAfterAuth(userId: string, requestedRole?: AccountRole) {
    if (routing.current) return;
    routing.current = true;
    try {
      const pending = sessionStorage.getItem('bluelink-signup-role');
      const selected = requestedRole ?? (pending === 'worker' || pending === 'client' ? pending : undefined);
      if (selected) await selectAccountType(selected, sessionStorage.getItem('bluelink-signup-ref') ?? initialRef);
      const r = await fetchUserRole(userId);
      if (!r) throw new Error('Choose a client or service provider account to continue.');
      sessionStorage.removeItem('bluelink-signup-role');
      sessionStorage.removeItem('bluelink-signup-ref');
      await qc.cancelQueries();
      qc.clear();
      await navigate({ to: dashboardForRole(r), replace: true });
    } catch (error) { routing.current = false; throw error; }
  }

  function readPhone(value: string) {
    const n = normalizeWhatsAppNumber(value);
    if (!n) throw new Error("Enter your phone number with country code, e.g. +971 50 123 4567");
    return n;
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (tab === "signup") {
        sessionStorage.setItem('bluelink-signup-role', role);
        sessionStorage.setItem('bluelink-signup-ref', referralCode.trim());
        const meta = {
          full_name: fullName,
          role,
          ...(referralCode.trim() ? { referral_code: referralCode.trim().toUpperCase() } : {}),
        };
        if (method === "phone") {
          const p = readPhone(phone);
          const { data, error } = await supabase.auth.signUp({ phone: p, password, options: { data: meta } });
          if (error) throw error;
          if (data.session && data.user) {
            await routeAfterAuth(data.user.id, role);
          } else {
            setStep({ channel: "phone", destination: p, kind: "sms" });
            toast.success("We texted you a 6-digit code.");
          }
        } else {
          const p2 = extraPhone.trim() ? readPhone(extraPhone) : undefined;
          const { data, error } = await supabase.auth.signUp({
            email, password,
            options: { emailRedirectTo: window.location.origin, data: meta },
          });
          if (error) throw error;
          if (data.session && data.user) {
            if (p2) await supabase.auth.updateUser({ data: { contact_phone: p2 } });
            await routeAfterAuth(data.user.id, role);
          } else {
            setStep({ channel: "email", destination: email, kind: "signup", then: p2 });
            toast.success("We emailed you a 6-digit code.");
          }
        }
      } else {
        const creds = method === "phone" ? { phone: readPhone(phone), password } : { email, password };
        const { data, error } = await supabase.auth.signInWithPassword(creds);
        if (error) {
          if (/not confirmed/i.test(error.message)) {
            if (method === "phone") {
              await supabase.auth.resend({ type: "sms", phone: creds.phone! });
              setStep({ channel: "phone", destination: creds.phone!, kind: "sms" });
            } else {
              await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin } });
              setStep({ channel: "email", destination: email, kind: "signup" });
            }
            toast.info("Please verify your account with the code we just sent.");
            return;
          }
          throw error;
        }
        toast.success("Signed in");
        await routeAfterAuth(data.user.id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(code: string) {
    if (!step) return;
    try {
      const res = step.channel === "email"
        ? await supabase.auth.verifyOtp({ email: step.destination, token: code, type: "signup" })
        : await supabase.auth.verifyOtp({ phone: step.destination, token: code, type: step.kind === "phone_change" ? "phone_change" : "sms" });
      if (res.error) throw res.error;
      if (step.channel === "email" && step.then) {
        const { error } = await supabase.auth.updateUser({ phone: step.then });
        if (error) {
          toast.error(`Email verified. We couldn't text your phone: ${error.message}`);
        } else {
          setStep({ channel: "phone", destination: step.then, kind: "phone_change" });
          toast.success("Email verified! Now enter the code we texted you.");
          return;
        }
      }
      toast.success(step.channel === "email" ? "Email verified — welcome to BlueLink!" : "Phone verified — welcome to BlueLink!");
      const uid = res.data.user?.id ?? (await supabase.auth.getUser()).data.user?.id;
      if (!uid) throw new Error("Please sign in to continue.");
      await routeAfterAuth(uid, (sessionStorage.getItem('bluelink-signup-role') as AccountRole | null) ?? undefined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That code didn't work");
    }
  }

  async function resendCode() {
    if (!step) return;
    try {
      const { error } = step.kind === "signup"
        ? await supabase.auth.resend({ type: "signup", email: step.destination, options: { emailRedirectTo: window.location.origin } })
        : await supabase.auth.resend({ type: step.kind, phone: step.destination });
      if (error) throw error;
      toast.success("New code sent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resend the code");
    }
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      if (tab === 'signup') {
        sessionStorage.setItem('bluelink-signup-role', role);
        sessionStorage.setItem('bluelink-signup-ref', referralCode.trim());
      }
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth?mode=${tab}&role=${tab === 'signup' ? role : ''}&ref=${encodeURIComponent(referralCode.trim())}` });
      if (result.error) throw result.error;
      if (result.redirected) return;
      const { data } = await supabase.auth.getUser();
      if (data.user) await routeAfterAuth(data.user.id, tab === 'signup' ? role : undefined);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden bg-gradient-to-br from-primary to-[oklch(0.5_0.2_260)] text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-lg bg-background/90 p-1.5"><img src={logoMark} alt="BlueLink logo" width={24} height={24} className="size-full object-contain" /></span>
          <span className="font-display text-lg font-bold">BlueLink</span>
        </Link>
        <div className="max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight">Skilled help, one tap away.</h2>
          <p className="mt-4 text-primary-foreground/85">
            Book service providers — or offer your services on your own schedule.
          </p>
        </div>
        <div className="text-sm text-primary-foreground/70">© {new Date().getFullYear()} BlueLink</div>
      </div>

      <div className="flex flex-col bg-background px-4 py-4 sm:px-8">
        <BackHomeBar />
        <div className="flex flex-1 items-center justify-center py-8">
        <Card className="w-full max-w-md shadow-lifted">
          <CardHeader>
            <h1 className="font-display text-2xl font-semibold leading-none tracking-tight">
              {tab === "signup" ? "Create your BlueLink account" : "Sign in to BlueLink"}
            </h1>
            <CardDescription>
              {tab === "signup" ? "Choose your role, then sign up." : "Sign in to continue to BlueLink."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {step ? (
              <VerifyCodeStep
                key={step.channel + step.destination}
                channel={step.channel}
                destination={step.destination}
                onVerify={verifyCode}
                onResend={resendCode}
                onBack={() => setStep(null)}
              />
            ) : (<>
            <div className="flex overflow-hidden rounded-lg border">
              <button
                type="button"
                onClick={() => setTab("login")}
                className={"flex-1 py-2 text-sm font-medium transition-colors " + (tab === "login" ? "bg-primary text-primary-foreground" : "bg-transparent text-muted-foreground hover:bg-accent")}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setTab("signup")}
                className={"flex-1 py-2 text-sm font-medium transition-colors " + (tab === "signup" ? "bg-primary text-primary-foreground" : "bg-transparent text-muted-foreground hover:bg-accent")}
              >
                Sign up
              </button>
            </div>

            {tab === "signup" && (
              <div>
                <Label className="mb-2 block">I am a…</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("client")}
                    className={"flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all " + (role === "client" ? "border-primary bg-primary-soft" : "border-input hover:bg-accent")}
                  >
                    <UserRound className={"size-5 " + (role === "client" ? "text-primary" : "text-muted-foreground")} />
                    <div className="font-semibold">Client</div>
                    <div className="text-xs text-muted-foreground">I want to book services</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("worker")}
                    className={"flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all " + (role === "worker" ? "border-primary bg-primary-soft" : "border-input hover:bg-accent")}
                  >
                    <HardHat className={"size-5 " + (role === "worker" ? "text-primary" : "text-muted-foreground")} />
                    <div className="font-semibold">Service provider</div>
                    <div className="text-xs text-muted-foreground">I want to offer services</div>
                  </button>
                </div>
              </div>
            )}

            <Button type="button" variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
              Continue with Google
            </Button>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or</span></div>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {tab === "signup" && (
                <div>
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} maxLength={100} />
                </div>
              )}
              {tab === "signup" && (
                <div>
                  <Label htmlFor="referralCode">Referral code <span className="text-muted-foreground">(optional)</span></Label>
                  <Input
                    id="referralCode"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="BLXXXXXX"
                    maxLength={12}
                    className="font-mono"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Joined through a friend? Enter their code — you both get a free entry in the AED 500 raffle.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-sm" role="tablist" aria-label="Use email or phone">
                {(["email", "phone"] as const).map((m) => (
                  <button key={m} type="button" role="tab" aria-selected={method === m} onClick={() => setMethod(m)}
                    className={"rounded-md py-1.5 font-medium " + (method === m ? "bg-background shadow-sm" : "text-muted-foreground")}>
                    {m === "email" ? "Email" : "Phone number"}
                  </button>
                ))}
              </div>
              {method === "email" ? (
                <>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                  </div>
                  {tab === "signup" && (
                    <div>
                      <Label htmlFor="extraPhone">Phone number <span className="text-muted-foreground">(optional)</span></Label>
                      <Input id="extraPhone" type="tel" value={extraPhone} onChange={(e) => setExtraPhone(e.target.value)} placeholder="+971 50 123 4567" autoComplete="tel" maxLength={30} />
                      <p className="mt-1 text-xs text-muted-foreground">Add it to verify your phone too — we'll text you a code.</p>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <Label htmlFor="phone">Phone number</Label>
                  <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+971 50 123 4567" autoComplete="tel" maxLength={30} />
                  <p className="mt-1 text-xs text-muted-foreground">Include your country code. {tab === "signup" ? "We'll text you a 6-digit code." : ""}</p>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {tab === "login" && (
                    <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot?</Link>
                  )}
                </div>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={tab === "signup" ? "new-password" : "current-password"} />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="me-2 size-4 animate-spin" />}
                {tab === "signup" ? "Create account" : "Sign in"}
              </Button>
            </form>
            </>)}
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
