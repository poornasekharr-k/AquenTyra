"use client";

import React, { useState } from "react";
import { PasswordInput } from "@/components/ui/password-input";
import Link from "next/link";
import { Info, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function RegisterPage() {
  const configured = isSupabaseConfigured();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) return setError("Enter your preferred name.");
    if (!consent) {
      setError("Please review and accept privacy consent before registering.");
      return;
    }
    if (password.length < 8) {
      setError("Please use a password with at least 8 characters.");
      return;
    }
    if (!configured) {
      setError(
        "Registration is unavailable right now."
      );
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
          data: {
            full_name: fullName.trim(),
            privacy_consent_at: new Date().toISOString(),
          },
        },
      });
      if (signUpError) {
        setError(signUpError.status === 429 ? "Too many requests. Please try again later." : "Unable to create an account. Check your email and password or try signing in.");
        return;
      }
      if (data.session) return window.location.replace("/onboarding");
      setSuccess(true);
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
          {success ? (
            <div className="text-center space-y-3 py-4">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                Check your email
              </h1>
              <p className="text-sm text-[var(--aq-muted)]">
                We sent a verification link to <strong>{email}</strong>. Once confirmed, you&apos;ll continue to personalized onboarding.
              </p>
              <Button asChild className="w-full mt-2">
                <Link href="/auth/login">Back to Sign In</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-1 text-center">
                <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                  Create your account
                </h1>
                <p className="text-sm text-[var(--aq-muted)]">
                  Private, ad-free personal and family wellness.
                </p>
              </div>

              {!configured && (
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50/90 dark:bg-cyan-950/40 dark:border-cyan-900 p-3.5 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2.5">
                  <Info className="h-4 w-4 shrink-0 text-[var(--aq-primary)] mt-0.5" />
                  <span>
                    Registration is currently unavailable. Try the{" "}
                    <Link href="/onboarding" className="underline font-semibold">
                      local onboarding preview
                    </Link>{" "}
                    or{" "}
                    <Link href="/dashboard" className="underline font-semibold">
                      Demo Workspace
                    </Link>
                    .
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
                  <Label htmlFor="reg-name">Full name</Label>
                  <Input
                    id="reg-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <Label htmlFor="reg-email">Email address</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="reg-password">Password (min. 8 characters)</Label>
                  <PasswordInput
                    id="reg-password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                  />
                </div>
                <label className="flex items-start gap-2.5 text-xs text-[var(--aq-muted)] cursor-pointer leading-relaxed">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0891b2]"
                  />
                  <span>
                    I am at least 18 and consent to storing my account and the wellness records I choose to enter. I can export my records or request deletion.
                  </span>
                </label>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Creating account..." : "Create Account"}
                </Button>
              </form>

              <p className="text-center text-xs text-[var(--aq-muted)]">
                Already have an account?{" "}
                <Link href="/auth/login" className="font-semibold text-[var(--aq-primary)] hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
