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

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (tab === "signup") {
        sessionStorage.setItem('bluelink-signup-role', role);
        sessionStorage.setItem('bluelink-signup-ref', referralCode.trim());
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName,
              role,
              ...(referralCode.trim()
                ? { referral_code: referralCode.trim().toUpperCase() }
                : {}),
            },
          },
        });

        if (error) throw error;
        if (!data.session) {
          toast.success("Check your email to confirm your account.");
        } else {
          toast.success("Welcome to BlueLink!");
          if (!data.user) throw new Error('Account creation did not complete');
          await routeAfterAuth(data.user.id, role);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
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

              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </div>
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
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
