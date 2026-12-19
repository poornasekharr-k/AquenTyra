import Link from "next/link";
import { WifiOff, CheckCircle2, CloudOff } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center p-6 aq-gradient-hero">
      <Card className="max-w-lg w-full p-8 text-center rounded-3xl">
        <div className="flex justify-center mb-5">
          <BrandLogo showTagline />
        </div>
        <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
          <WifiOff className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
          You&apos;re currently offline
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-2">
          Reconnect to view your account. The offline screen stores no health records or photos.
        </p>

        <div className="mt-6 text-left space-y-3 bg-[var(--aq-surface-muted)] rounded-2xl p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
            <span>
              You can retry when you have a connection. This screen does not queue changes.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <CloudOff className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Needs internet:</strong> Account login, saving changes, caregiver sharing, and private photo uploads.
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <Link href="/dashboard">Retry Dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
