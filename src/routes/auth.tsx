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
import plumberImg from "@/assets/hero-plumber.jpg";
import electricianImg from "@/assets/hero-electrician.jpg";
import { BackHomeBar } from "@/components/back-home-bar";
import { fetchUserRole, selectAccountType } from "@/lib/auth";
import { VerifyCodeStep } from "@/components/verify-code-step";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp-contact";
import { dashboardForRole, type AccountRole } from '@/lib/account-role';
import { PROVIDER_TYPES, isProviderType } from "@/lib/provider-type";
import { loadGuestContact } from "@/lib/guest-booking";
import type { ProviderType } from "@/lib/ai-search";
import { useServerFn } from "@tanstack/react-start";
import { BUSINESS_EMAIL_HINT, businessEmailProblem } from "@/lib/business-email";
import { companyEmail } from "@/demo/company-email";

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
  const [loginId, setLoginId] = useState("");
  const [providerType, setProviderType] = useState<ProviderType>("freelancer");
  const [companyName, setCompanyName] = useState("");

  // People who booked as a guest only need to choose a password.
  useEffect(() => {
    const saved = loadGuestContact();
    if (!saved) return;
    setFullName((v) => v || saved.name);
    setPhone((v) => v || saved.whatsapp);
  }, []);
  const [step, setStep] = useState<null | { channel: "email" | "phone"; destination: string; kind: "signup" | "sms" | "phone_change" | "company"; then?: string }>(null);
  const checkEmail = useServerFn(companyEmail.check);
  const sendCompanyCode = useServerFn(companyEmail.send);
  const verifyCompanyCode = useServerFn(companyEmail.verify);
  const registeringCompany = tab === "signup" && role === "worker" && providerType === "company";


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
      const chosenType = sessionStorage.getItem('bluelink-signup-provider-type');
      // Company status is only granted by the business email code, never set from here.
      if (selected === 'worker' && isProviderType(chosenType) && chosenType === 'freelancer') {
        await supabase.from('workers').update({ provider_type: 'freelancer', company_name: null }).eq('user_id', userId);
      }
      sessionStorage.removeItem('bluelink-signup-provider-type');
      sessionStorage.removeItem('bluelink-signup-company');
      const r = await fetchUserRole(userId);
      if (!r) throw new Error('Choose a client or service provider account to continue.');
      sessionStorage.removeItem('bluelink-signup-role');
      sessionStorage.removeItem('bluelink-signup-ref');
      await qc.cancelQueries();
      qc.clear();
      await navigate({ to: dashboardForRole(r), replace: true });
    } catch (error) { routing.current = false; throw error; }
  }

  function rememberProviderType() {
    if (role !== 'worker') return;
    sessionStorage.setItem('bluelink-signup-provider-type', providerType);
    sessionStorage.setItem('bluelink-signup-company', companyName);
  }

  function phoneLoginEmail(n: string) {
    return `${n.replace(/\D/g, "")}@phone.bluelink.life`;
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
        rememberProviderType();
        const p = readPhone(phone);
        const realEmail = email.trim();
        if (registeringCompany) {
          if (companyName.trim().length < 2) throw new Error("Enter your company name.");
          const problem = businessEmailProblem(realEmail);
          if (problem) throw new Error(problem);
          const checked = await checkEmail({ data: { email: realEmail } });
          if (!checked.ok) throw new Error(checked.error);
        }
        const meta = {
          full_name: fullName,
          role,
          phone: p,
          ...(referralCode.trim() ? { referral_code: referralCode.trim().toUpperCase() } : {}),
        };
        const { data, error } = await supabase.auth.signUp({
          email: realEmail || phoneLoginEmail(p), password,
          options: { emailRedirectTo: window.location.origin, data: meta },
        });
        if (error) throw error;
        if (!data.session || !data.user) throw new Error("Could not create your account. Please try again.");
        await supabase.from("profiles").update({ phone: p, ...(realEmail ? {} : { email: null }) }).eq("id", data.user.id);
        if (registeringCompany) {
          const sent = await sendCompanyCode({ data: { email: realEmail, companyName: companyName.trim() } });
          if (!sent.ok) {
            // The account exists but no code went out: carry on without company status.
            toast.error(`${sent.error} You can confirm your business email from your profile.`);
            await routeAfterAuth(data.user.id, role);
            return;
          }
          setStep({ channel: "email", destination: realEmail, kind: "company" });
          return;
        }
        await routeAfterAuth(data.user.id, role);
      } else {
        const id = loginId.trim();
        const loginEmail = id.includes("@") ? id : phoneLoginEmail(readPhone(id));
        const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
        if (error) {
          if (/invalid login/i.test(error.message) && !id.includes("@")) throw new Error("Phone number or password is wrong. If you signed up with an email, sign in with your email.");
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
    if (step.kind === "company") {
      try {
        const done = await verifyCompanyCode({ data: { code } });
        if (!done.ok) throw new Error(done.error);
        const uid = (await supabase.auth.getUser()).data.user?.id;
        if (!uid) throw new Error("Please sign in to continue.");
        toast.success("Business email confirmed — welcome to BlueLink!");
        await routeAfterAuth(uid, "worker");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "That code didn't work");
      }
      return;
    }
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

  // The account already exists at this point; without the code it simply isn't listed as a company.
  async function finishCompanyLater() {
    try {
      const uid = (await supabase.auth.getUser()).data.user?.id;
      if (!uid) { setStep(null); return; }
      toast.message("You're not listed as a registered company yet. Confirm your business email from your profile.");
      await routeAfterAuth(uid, "worker");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open your account");
    }
  }

  async function resendCode() {
    if (!step) return;
    if (step.kind === "company") {
      const sent = await sendCompanyCode({ data: { email: step.destination, companyName: companyName.trim() } });
      if (sent.ok) toast.success("New code sent."); else toast.error(sent.error);
      return;
    }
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
        rememberProviderType();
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
      <div className="hidden flex-col justify-between overflow-hidden bg-sky p-12 lg:flex xl:p-16">
        <Link to="/" className="flex items-center gap-2.5">
          <img src={logoMark} alt="BlueLink logo" width={36} height={36} className="size-9 object-contain" />
          <span className="font-display text-2xl font-semibold tracking-tight">BlueLink</span>
        </Link>
        <div>
          <div className="flex items-start" aria-hidden="true">
            <img src={plumberImg} alt="" width={550} height={530} className="h-64 w-52 rounded-[4.5rem] object-cover object-right" />
            <img src={electricianImg} alt="" width={520} height={480} className="-ml-10 mt-20 box-content h-64 w-52 rounded-[5rem] border-[10px] border-sky object-cover object-[38%_50%]" />
          </div>
          <h2 className="mt-10 max-w-lg font-display text-5xl font-semibold leading-[1.02] tracking-[-0.035em]">Skilled help, one tap away.</h2>
          <p className="mt-4 max-w-md text-xl">Book service providers, or offer your services on your own schedule.</p>
        </div>
        <div>© {new Date().getFullYear()} BlueLink</div>
      </div>

      <div className="flex flex-col bg-background px-4 py-4 sm:px-8">
        <BackHomeBar />
        <div className="flex flex-1 items-center justify-center py-8">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em]">
              {tab === "signup" ? "Create your BlueLink account" : "Sign in to BlueLink"}
            </h1>
            <CardDescription className="text-base">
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
                onBack={step.kind === "company" ? finishCompanyLater : () => setStep(null)}
                {...(step.kind === "company" ? { backLabel: "Finish later" } : {})}
              />
            ) : (<>
            <div className="flex rounded-2xl bg-surface p-1 [&>button]:min-h-11 [&>button]:rounded-xl [&>button]:text-[15px]">
              <button
                type="button"
                onClick={() => setTab("login")}
                className={"flex-1 py-2 text-sm font-medium transition-colors " + (tab === "login" ? "bg-primary text-primary-foreground" : "bg-transparent text-muted-foreground hover:text-foreground")}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setTab("signup")}
                className={"flex-1 py-2 text-sm font-medium transition-colors " + (tab === "signup" ? "bg-primary text-primary-foreground" : "bg-transparent text-muted-foreground hover:text-foreground")}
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
                    className={"flex flex-col items-start gap-1 rounded-3xl p-4 text-left transition-colors " + (role === "client" ? "bg-mango" : "bg-surface hover:bg-primary-soft")}
                  >
                    <UserRound className={"size-5 " + ""} />
                    <div className="font-semibold">Client</div>
                    <div className="text-sm text-muted-foreground">I want to book services</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("worker")}
                    className={"flex flex-col items-start gap-1 rounded-3xl p-4 text-left transition-colors " + (role === "worker" ? "bg-mango" : "bg-surface hover:bg-primary-soft")}
                  >
                    <HardHat className={"size-5 " + ""} />
                    <div className="font-semibold">Service provider</div>
                    <div className="text-sm text-muted-foreground">I want to offer services</div>
                  </button>
                </div>
              </div>
            )}

            {tab === "signup" && role === "worker" && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium">How do you offer your services?</legend>
                <div className="grid gap-2">
                  {PROVIDER_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={providerType === t.value}
                      onClick={() => setProviderType(t.value)}
                      className={"rounded-3xl p-4 text-left transition-colors " + (providerType === t.value ? "bg-mango" : "bg-surface hover:bg-primary-soft")}
                    >
                      <div className="text-sm font-semibold">{t.label}</div>
                      <div className="text-sm text-muted-foreground">{t.hint}</div>
                    </button>
                  ))}
                </div>
                {providerType === "company" && (
                  <div className="mt-3">
                    <Label htmlFor="companyName">Company name</Label>
                    <Input id="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required minLength={2} maxLength={120} placeholder="As clients should see it" form="signup-form" />
                  </div>
                )}
                <p className="mt-2 text-sm text-muted-foreground">Clients see this as a badge on your profile and can filter by it.</p>
              </fieldset>
            )}

            {registeringCompany ? (
              <p className="rounded-2xl bg-primary-soft p-3 text-sm">
                Registered companies sign up with a business email. We'll email a 6-digit code to confirm it.
              </p>
            ) : (<>
            <Button type="button" variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
              Continue with Google
            </Button>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or</span></div>
            </div>
            </>)}

            <form id="signup-form" onSubmit={handleEmailSubmit} className="space-y-3">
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
                  <p className="mt-1 text-sm text-muted-foreground">
                    Joined through a friend? Enter their code — you both get a free entry in the AED 500 raffle.
                  </p>
                </div>
              )}

              {tab === "signup" ? (
                <>
                  <div>
                    <Label htmlFor="phone">Phone number</Label>
                    <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+971 50 123 4567" autoComplete="tel" maxLength={30} />
                    <p className="mt-1 text-sm text-muted-foreground">Include your country code. You'll sign in with this number.</p>
                  </div>
                  <div>
                    <Label htmlFor="email">{registeringCompany ? "Business email" : <>Email <span className="text-muted-foreground">(optional)</span></>}</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required={registeringCompany} maxLength={254} placeholder={registeringCompany ? "name@yourcompany.com" : undefined} />
                    <p className="mt-1 text-sm text-muted-foreground">{registeringCompany ? `${BUSINESS_EMAIL_HINT} You'll sign in with this email.` : "Add one to reset your password by email. You'll then sign in with your email."}</p>
                  </div>
                </>
              ) : (
                <div>
                  <Label htmlFor="loginId">Phone number or email</Label>
                  <Input id="loginId" value={loginId} onChange={(e) => setLoginId(e.target.value)} required placeholder="+971 50 123 4567" autoComplete="username" maxLength={254} />
                </div>
              )}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {tab === "login" && (
                    <Link to="/forgot-password" className="text-sm font-semibold underline underline-offset-4 hover:text-brand">Forgot?</Link>
                  )}
                </div>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={tab === "signup" ? "new-password" : "current-password"} />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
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
