"use client";

import React, { useState } from "react";
import { PasswordInput } from "@/components/ui/password-input";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";

export default function ResetPasswordPage() {
  const { toast } = useApp();
  const configured = isSupabaseConfigured();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!configured) {
      setError("Password reset is unavailable in preview mode.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError("Choose a different password or request a fresh reset link.");
        return;
      }
      toast("Password updated", "You can now continue to your dashboard.");
      window.location.replace("/dashboard");
    } catch {
      setError("Unable to complete this request. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen aq-gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <Link href="/">
            <BrandLogo size="lg" />
          </Link>
        </div>
        <Card className="p-6 sm:p-8 rounded-3xl space-y-4">
          <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)] text-center">
            Choose a new password
          </h1>
          {error && (
            <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="rp-new">New password</Label>
              <PasswordInput
                id="rp-new"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rp-confirm">Confirm new password</Label>
              <PasswordInput
                id="rp-confirm"
                minLength={8}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
