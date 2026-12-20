"use client";

import React, { useState } from "react";
import { PasswordInput } from "@/components/ui/password-input";
import Link from "next/link";
import { ShieldCheck, Info, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";

export default function LoginPage() {
  const { toast } = useApp();
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (new URLSearchParams(location.search).get("error")==="auth_callback_failed") {
      const timer = window.setTimeout(()=>setError("This email link could not be verified. Open the newest link in the browser where you registered."),0);
      return ()=>window.clearTimeout(timer);
    }
  },[]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError(
        "Sign-in is unavailable right now."
      );
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(signInError.status === 429 ? "Please wait before trying again." : "Check your email and password and confirm your email before signing in.");
        return;
      }
      toast("Signed in securely", "Welcome back to AQUENTYRA.");
      window.location.replace("/dashboard");
    } catch {
      setError("Unable to complete this request. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen aq-gradient-hero flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <Link href="/">
            <BrandLogo size="lg" showTagline />
          </Link>
        </div>

        <Card className="p-6 sm:p-8 rounded-3xl space-y-5">
          <div className="space-y-1 text-center">
            <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)]">Welcome back</h1>
            <p className="text-sm text-[var(--aq-muted)]">
              Sign in to continue your daily routine.
            </p>
          </div>

          {!configured && (
            <div className="rounded-2xl border border-cyan-200 bg-cyan-50/90 dark:bg-cyan-950/40 dark:border-cyan-900 p-3.5 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-[var(--aq-primary)] mt-0.5" />
              <span>
                You can explore the preview. Sign-in is unavailable right now.
              </span>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-900 dark:text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="login-email">Email address</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="login-password" className="mb-0">
                  Password
                </Label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-semibold text-[var(--aq-primary)] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="relative py-1">
            <div className="border-t border-[var(--aq-border)]" />
            <span className="bg-[var(--aq-surface)] px-3 text-xs text-[var(--aq-muted)] absolute left-1/2 -translate-x-1/2 -top-2">
              or
            </span>
          </div>

          <Button asChild variant="secondary" className="w-full">
            <Link href={configured ? "/#how-it-works" : "/dashboard"}>
              Explore the preview <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>

          <p className="text-center text-xs text-[var(--aq-muted)]">
            New to AQUENTYRA?{" "}
            <Link href="/auth/register" className="font-semibold text-[var(--aq-primary)] hover:underline">
              Create an account
            </Link>
          </p>
        </Card>

        <p className="text-center text-xs text-[var(--aq-muted)] flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
          Your wellness records are private by default.
        </p>
      </div>
    </main>
  );
}
