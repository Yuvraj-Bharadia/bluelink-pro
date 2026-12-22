import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { BackHomeBar } from "@/components/back-home-bar";

export const Route = createFileRoute("/forgot-password")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Reset your password \u2014 BlueLink" }, { name: "description", content: "Forgot your BlueLink password? Enter your account email and we'll send you a secure link to reset it and get back to your bookings." }, { property: "og:title", content: "Reset your password \u2014 BlueLink" }, { property: "og:description", content: "Forgot your BlueLink password? Enter your account email and we'll send you a secure link to reset it and get back to your bookings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
      toast.success("Check your email for the reset link.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background px-4 py-4 sm:px-8">
      <BackHomeBar />
      <div className="flex flex-1 items-center justify-center py-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em]">Reset your BlueLink password</h1>
          <CardDescription>Enter your email and we'll send a reset link.</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                If an account exists for <span className="font-medium text-foreground">{email}</span>, a reset link is on the way.
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth" search={{ mode: "login" }}>Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Sending…" : "Send reset link"}
              </Button>
              <div className="text-center text-sm">
                <Link to="/auth" search={{ mode: "login" }} className="font-semibold underline underline-offset-4 hover:text-brand">Back to sign in</Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
