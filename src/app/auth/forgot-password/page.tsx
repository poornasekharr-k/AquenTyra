"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const COOLDOWN_KEY = "aquentyra.recovery.retryAt";
const RESEND_SECONDS = 60;
const RATE_LIMIT_SECONDS = 300;

function storedDeadline() {
  try {
    const value = Number(localStorage.getItem(COOLDOWN_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function isRateLimited(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const { status, code, message } = error as {status?: number; code?: string; message?: string};
  return status === 429 || code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" || /rate limit|too many requests/i.test(message ?? "");
}

export default function ForgotPasswordPage() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = useRef(false);
  const deadline = useRef(0);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    function sync() {
      deadline.current = Math.max(deadline.current, storedDeadline());
      setRemaining(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    }
    const timer = window.setInterval(sync, 1000);
    const initial = window.setTimeout(() => {
      sync();
      if (new URLSearchParams(window.location.search).get("error") === "invalid_link") {
        setError("This reset link is invalid or expired. Open the newest link in the browser where you requested it, or request another link.");
      }
    }, 0);
    window.addEventListener("storage", sync);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(initial);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function startCooldown(seconds: number) {
    deadline.current = Math.max(storedDeadline(), Date.now() + seconds * 1000);
    setRemaining(Math.ceil((deadline.current - Date.now()) / 1000));
    try {
      localStorage.setItem(COOLDOWN_KEY, String(deadline.current));
    } catch {
      // Keep the in-memory cooldown when browser storage is unavailable.
    }
  }

  async function requestLink() {
    if (busy.current || remaining !== 0 || Math.max(deadline.current, storedDeadline()) > Date.now()) return;
    setError(null);
    if (!configured) {
      setError("Password reset is unavailable right now.");
      return;
    }
    busy.current = true;
    setLoading(true);
    startCooldown(RESEND_SECONDS);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: process.env.NEXT_PUBLIC_NATIVE_BUILD === "1" ? "app.aquentyra.wellness://auth/reset-password" : `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setSent(false);
      if (isRateLimited(err)) {
        startCooldown(RATE_LIMIT_SECONDS);
        setError("We have reached the email sending limit. Please try again later. It may take longer than the countdown for email service to resume.");
      } else {
        setError("We could not request a reset link. Check your connection and try again later.");
      }
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  const disabled = loading || remaining !== 0;
  const label = loading ? "Sending..." : remaining ? "Try again in " + remaining + "s"
    : sent ? "Resend Reset Link" : "Send Reset Link";

  return (
    <main id="main-content" className="min-h-screen aq-gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <Link href="/">
            <BrandLogo size="lg" />
          </Link>
        </div>
        <Card className="p-6 sm:p-8 rounded-3xl space-y-4">
          {sent ? (
            <div className="text-center space-y-3 py-3">
              <CheckCircle2 className="h-10 w-10 text-teal-700 mx-auto" />
              <h1 className="font-display text-xl font-bold text-[var(--aq-navy)]">Check your inbox</h1>
              <p className="text-sm text-[var(--aq-muted)]">
                If an account exists for <strong>{email}</strong>, open the latest reset link in this same browser.
              </p>
              <Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={requestLink}>
                {label}
              </Button>
              <Button asChild className="w-full">
                <Link href="/auth/login">Return to Sign In</Link>
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)] text-center">
                Reset password
              </h1>
              {!configured && (
                <div className="rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-900 p-3 text-xs text-cyan-950 dark:text-cyan-100 flex gap-2">
                  <Info className="h-4 w-4 shrink-0 text-[var(--aq-primary)]" />
                  <span>Password reset is unavailable in preview mode.</span>
                </div>
              )}
              {error && (
                <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900">
                  {error}
                </div>
              )}
              <form onSubmit={event => { event.preventDefault(); void requestLink(); }} className="space-y-4">
                <div>
                  <Label htmlFor="fp-email">Email address</Label>
                  <Input
                    id="fp-email"
                    type="email"
                    required
                    disabled={loading}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={disabled}>
                  {label}
                </Button>
              </form>
              <p className="text-center text-xs">
                <Link href="/auth/login" className="font-semibold text-[var(--aq-primary)] hover:underline">
                  Back to Sign In
                </Link>
              </p>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
