"use client";

import React from "react";
import { ShieldCheck, AlertOctagon, BookOpen, Lock } from "lucide-react";
import { useApp } from "@/lib/store";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ConsentRecord } from "@/lib/types";

const CONSENT_ITEMS: { type: ConsentRecord["consentType"]; title: string; desc: string }[] = [
  { type: "health_data", title: "Personal wellness tracking", desc: "Save your water, medicine, activity and manual step entries." },
  { type: "photo_storage", title: "Optional water photo storage", desc: "Save compressed bottle photos (with GPS metadata removed) privately." },
  { type: "voice_reminders", title: "Voice reminder playback", desc: "Allow spoken reminders on this device." },
  { type: "caregiver_sharing", title: "Caregiver sharing consent", desc: "New sharing is paused. Withdraw consent to revoke existing access." },
];

export default function PrivacyPage() {
  const { state, activeProfile, setConsent, toast } = useApp();

  function isGranted(type: ConsentRecord["consentType"]): boolean {
    const rec = state.consents.find(
      (c) => c.profileId === activeProfile.id && c.consentType === type
    );
    return rec ? rec.granted : type === "health_data";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
          Privacy, Safety &amp; Disclaimers
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-1">
          Choose how your information is stored and shared.
        </p>
      </div>

      {/* Medical Disclaimer */}
      <Card className="border-l-4 border-l-[#0891b2] space-y-2">
        <div className="flex items-center gap-2 text-[#0891b2]">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="font-display font-bold text-lg text-[var(--aq-navy)]">Medical Safety Disclaimer</h2>
        </div>
        <p className="text-sm text-[var(--aq-fg)] leading-relaxed">
          AQUENTYRA helps you organize and track your wellness routines. It does not provide medical diagnosis, prescriptions or treatment and is not a substitute for professional medical advice.
        </p>
        <p className="text-xs text-[var(--aq-muted)]">
          We never claim GDPR, HIPAA, or other formal regulatory compliance without independent legal and technical verification.
        </p>
      </Card>

      {/* Emergency Guidance */}
      <Card className="border-l-4 border-l-rose-700 bg-rose-50/50 dark:bg-rose-950/25 space-y-2">
        <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
          <AlertOctagon className="h-5 w-5" />
          <h2 className="font-display font-bold text-lg">Emergency Guidance</h2>
        </div>
        <p className="text-sm text-[var(--aq-fg)] leading-relaxed">
          If you or someone with you experiences serious emergency symptoms (such as chest pain, trouble breathing, severe allergic reaction, sudden confusion, or loss of consciousness), stop using this app and seek immediate emergency medical help (for example, call your local emergency number such as <strong>112 / 108</strong> in India, <strong>911</strong> in North America, or <strong>999</strong> in the UK).
        </p>
        <p className="text-xs text-[var(--aq-muted)]">
          AQUENTYRA does not actively monitor, detect, or alert emergency services.
        </p>
      </Card>

      {/* Consent Controls */}
      <Card className="space-y-4">
        <CardHeader className="mb-1">
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-teal-700" /> Consent Preferences ({activeProfile.fullName})
          </CardTitle>
          <CardDescription>Withdrawal stops future use. Existing records remain until deleted. Photos and sharing require an adult profile.</CardDescription>
        </CardHeader>
        <div className="divide-y divide-[var(--aq-border)]">
          {CONSENT_ITEMS.map((item) => {
            const granted = isGranted(item.type);
            return (
              <div key={item.type} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--aq-navy)]">{item.title}</p>
                  <p className="text-xs text-[var(--aq-muted)]">{item.desc}</p>
                </div>
                <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer">
                  <Badge variant={granted ? "teal" : "slate"}>{granted ? "Granted" : "Withdrawn"}</Badge>
                  <input
                    type="checkbox"
                    disabled={state.mode === "supabase" && ((item.type === "caregiver_sharing" && !granted) || (activeProfile.ageYears < 18 && item.type==="photo_storage"))}
                    checked={granted}
                    onChange={(e) => {
                      setConsent(item.type, e.target.checked, "Updated in Privacy & Safety center.");
                      toast(
                        e.target.checked ? "Consent granted" : "Consent withdrawn",
                        item.title,
                        "info"
                      );
                    }}
                    className="h-4 w-4 accent-[#0891b2]"
                  />
                </label>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Research references note */}
      <Card className="space-y-3">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#0891b2]" /> Research-Informed Design References
          </CardTitle>
          <CardDescription>
            Design principles informed by published literature — research on other apps does not prove AQUENTYRA is clinically effective.
          </CardDescription>
        </CardHeader>
        <ul className="text-xs text-[var(--aq-muted)] space-y-2 list-disc pl-5 leading-relaxed">
          <li>
            <strong>JMIR Medication Reminder Reviews:</strong> Informed flexible scheduling, low notification fatigue, snooze/skip transparency, and non-judgmental adherence feedback.
          </li>
          <li>
            <strong>University of Wisconsin–Milwaukee Usability Research:</strong> Informed accessible typography, clear touch targets, optional simplified layout, and caregiver support considerations.
          </li>
          <li>
            <strong>FIU Wearable &amp; Activity Research:</strong> Informed honest communication of activity/calorie estimation variability (Compendium MET estimates by Ainsworth et al., 2011) and modular import architecture.
          </li>
        </ul>
      </Card>
    </div>
  );
}
