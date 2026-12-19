"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Info, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { useApp } from "@/lib/store";
import { calculateAgeYears, getAgeGroup, getAgePolicy } from "@/lib/age-adaptive";
import { cmToFtIn, ftInToCm, kgToLbs, lbsToKg } from "@/lib/utils";
import type { LanguageCode, WellnessProfile } from "@/lib/types";

const STEPS = [
  "About You",
  "Body Measurements (Optional)",
  "Health Context (Optional)",
  "Goals & Hydration",
  "Consent & Finish",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { state, activeProfile, todayISO, completeOnboarding, setLanguage, toast } = useApp();

  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState(activeProfile.fullName);
  const [dob, setDob] = useState(activeProfile.dateOfBirth);
  const [language, setLang] = useState<LanguageCode>(activeProfile.language);
  const [units, setUnits] = useState<"metric" | "imperial">(activeProfile.preferredUnits);
  const [heightCm, setHeightCm] = useState<string>(activeProfile.heightCm ? String(activeProfile.heightCm) : "");
  const [weightKg, setWeightKg] = useState<string>(activeProfile.weightKg ? String(activeProfile.weightKg) : "");
  const [conditions, setConditions] = useState(activeProfile.healthConditions.join(", "));
  const [allergies, setAllergies] = useState(activeProfile.allergies.join(", "));
  const [goals, setGoals] = useState(activeProfile.wellnessGoals.join(", "));
  const [reminderTime, setReminderTime] = useState(activeProfile.preferredReminderTimes[0] ?? "08:30");
  const [waterGoalSource, setWaterGoalSource] = useState<WellnessProfile["waterGoalSource"]>(
    activeProfile.waterGoalSource
  );
  const [waterGoalMl, setWaterGoalMl] = useState(activeProfile.waterGoalMl ? String(activeProfile.waterGoalMl) : "");
  const [fluidNote, setFluidNote] = useState(activeProfile.fluidRestrictionNote ?? "");
  const [privacyConsent, setPrivacyConsent] = useState(activeProfile.privacyConsentGiven);
  const [guardianConsent, setGuardianConsent] = useState(activeProfile.guardianConsentGiven);

  const previewAge = calculateAgeYears(dob, todayISO);
  const previewGroup = getAgeGroup(previewAge);
  const policy = getAgePolicy(previewGroup);

  const imperialHeight = heightCm ? cmToFtIn(Number(heightCm)) : { feet: 5, inches: 4 };
  const imperialWeight = weightKg ? kgToLbs(Number(weightKg)) : "";

  function finish() {
    if (!dob || dob > todayISO || !fullName.trim()) return toast("Enter a name and valid birth date", undefined, "warning");
    if ((heightCm && !(Number(heightCm)>=40 && Number(heightCm)<=260)) ||
        (weightKg && !(Number(weightKg)>=2 && Number(weightKg)<=350))) {
      setStep(1);
      toast("Check measurements", "Enter a height of 40 to 260 cm and weight of 2 to 350 kg, or leave these blank.", "warning");
      return;
    }
    if (!privacyConsent) {
      toast("Privacy consent needed", "Please review and check consent to finish setup.", "warning");
      return;
    }
    if (policy.requireGuardianConsent && !guardianConsent) {
      toast(
        "Guardian consent needed",
        "Profiles under 18 require parent/guardian confirmation before saving.",
        "warning"
      );
      return;
    }
    completeOnboarding({
      fullName: fullName.trim() || activeProfile.fullName,
      dateOfBirth: dob,
      language,
      preferredUnits: units,
      heightCm: heightCm ? Number(heightCm) : undefined,
      weightKg: weightKg ? Number(weightKg) : undefined,
      healthConditions: conditions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      allergies: allergies
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      wellnessGoals: goals
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      preferredReminderTimes: [reminderTime],
      waterGoalSource,
      waterGoalMl:
        waterGoalSource === "not_set" || !waterGoalMl
          ? null
          : Math.max(100, Math.min(6000, Math.round(Number(waterGoalMl)))),
      fluidRestrictionNote: fluidNote.trim() || undefined,
      guardianManaged: previewGroup === "child",
      guardianConsentGiven: guardianConsent,
      privacyConsentGiven: privacyConsent,
    });
    setLanguage(language);
    toast("Welcome to AQUENTYRA!", `Your ${policy.label} dashboard is ready.`);
    router.push("/dashboard");
  }

  return (
    <main id="main-content" className="min-h-screen aq-gradient-hero py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandLogo size="md" />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">Skip to Dashboard</Link>
          </Button>
        </div>

        {/* Stepper */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--aq-muted)]">
            <span>
              Step {step + 1} of {STEPS.length}: <strong className="text-[var(--aq-navy)]">{STEPS[step]}</strong>
            </span>
            <span>{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--aq-surface-muted)] overflow-hidden border border-[var(--aq-border)]">
            <div
              className="h-full bg-gradient-to-r from-[#0891b2] to-[#0d9488] transition-all duration-300 rounded-full"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        <Card className="p-6 sm:p-8 rounded-3xl space-y-6">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                  Let&apos;s personalize your wellness space
                </h1>
                <p className="text-sm text-[var(--aq-muted)] mt-1">
                  We adapt features thoughtfully for every age group — never restricting older users or pressuring younger ones.
                </p>
              </div>
              <div>
                <Label htmlFor="ob-name">Full name</Label>
                <Input
                  id="ob-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="How should we greet you?"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ob-dob">Date of birth</Label>
                  <Input
                    id="ob-dob"
                    max={todayISO}
                    disabled={state.mode === "supabase" && !!activeProfile.dateOfBirth}
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="ob-lang">Preferred language</Label>
                  <Select
                    id="ob-lang"
                    value={language}
                    onChange={(e) => setLang(e.target.value as LanguageCode)}
                  >
                    <option value="en">English</option>
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </Select>
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--aq-surface-muted)] border border-[var(--aq-border)] p-4 space-y-1">
                <Badge variant={policy.toneBadgeVariant}>{policy.label} · {previewAge} yrs</Badge>
                <p className="text-xs text-[var(--aq-muted)] leading-relaxed pt-1">{policy.summary}</p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                    Height &amp; weight (optional)
                  </h2>
                  <p className="text-sm text-[var(--aq-muted)] mt-1">
                    Used only if an eligible adult (18+) chooses to view MET-based energy estimates.
                  </p>
                </div>
                <div className="flex rounded-xl border border-[var(--aq-border)] overflow-hidden text-xs font-semibold">
                  {(["metric", "imperial"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnits(u)}
                      className={`px-3 py-1.5 cursor-pointer ${
                        units === u
                          ? "bg-[#0891b2] text-white"
                          : "bg-[var(--aq-surface)] text-[var(--aq-muted)]"
                      }`}
                    >
                      {u === "metric" ? "cm / kg" : "ft / lb"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-900 p-3 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 text-[#0891b2] mt-0.5" />
                <span>
                  Why we ask: optional context only. AQUENTYRA <strong>never</strong> prescribes water intake, diets, or weight targets from height or weight.
                </span>
              </div>

              {units === "metric" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ob-h-cm">Height (cm)</Label>
                    <Input
                      id="ob-h-cm"
                      type="number"
                      min={40}
                      max={260}
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      placeholder="e.g. 165"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ob-w-kg">Weight (kg)</Label>
                    <Input
                      id="ob-w-kg"
                      type="number"
                      min={2}
                      max={350}
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="e.g. 64"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="ob-h-ft">Feet</Label>
                    <Input
                      id="ob-h-ft"
                      type="number"
                      min={1}
                      max={8}
                      value={imperialHeight.feet}
                      onChange={(e) =>
                        setHeightCm(String(ftInToCm(Number(e.target.value) || 0, imperialHeight.inches)))
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="ob-h-in">Inches</Label>
                    <Input
                      id="ob-h-in"
                      type="number"
                      min={0}
                      max={11}
                      value={imperialHeight.inches}
                      onChange={(e) =>
                        setHeightCm(String(ftInToCm(imperialHeight.feet, Number(e.target.value) || 0)))
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="ob-w-lb">Weight (lb)</Label>
                    <Input
                      id="ob-w-lb"
                      type="number"
                      min={5}
                      max={750}
                      value={imperialWeight}
                      onChange={(e) =>
                        setWeightKg(e.target.value ? String(lbsToKg(Number(e.target.value))) : "")
                      }
                    />
                  </div>
                </div>
              )}
              <p className="text-xs text-[var(--aq-muted)]">
                Stored internally in centimeters and kilograms and convertible anytime. You can leave these blank and skip.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                  Optional health notes
                </h2>
                <p className="text-sm text-[var(--aq-muted)] mt-1">
                  Why we ask: helps you keep personal context handy when organizing routines or printing a summary for your doctor. You may skip this completely.
                </p>
              </div>
              <div>
                <Label htmlFor="ob-cond">Health conditions (optional, comma-separated)</Label>
                <Input
                  id="ob-cond"
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  placeholder="Leave blank if you prefer not to share"
                />
              </div>
              <div>
                <Label htmlFor="ob-all">Allergies (optional, comma-separated)</Label>
                <Input
                  id="ob-all"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="e.g. Pollen, Penicillin"
                />
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStep(3)}>
                Skip optional health info →
              </Button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                  Your goals &amp; hydration preference
                </h2>
                <p className="text-sm text-[var(--aq-muted)] mt-1">
                  {policy.hydrationGuidance}
                </p>
              </div>
              <div>
                <Label htmlFor="ob-goals">Personal wellness goals (optional)</Label>
                <Input
                  id="ob-goals"
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="e.g. Morning walk, steady vitamins, calm bedtime"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ob-goal-src">Hydration target source</Label>
                  <Select
                    id="ob-goal-src"
                    value={waterGoalSource}
                    onChange={(e) =>
                      setWaterGoalSource(e.target.value as WellnessProfile["waterGoalSource"])
                    }
                  >
                    <option value="not_set">No fixed target (just log)</option>
                    <option value="user_defined">My personal target</option>
                    <option value="doctor_advised">Doctor-advised target / limit</option>
                  </Select>
                </div>
                {waterGoalSource !== "not_set" && (
                  <div>
                    <Label htmlFor="ob-goal-ml">Daily target (ml)</Label>
                    <Input
                      id="ob-goal-ml"
                      type="number"
                      min={100}
                      max={6000}
                      value={waterGoalMl}
                      onChange={(e) => setWaterGoalMl(e.target.value)}
                      placeholder="e.g. 1800"
                    />
                  </div>
                )}
              </div>
              {waterGoalSource === "doctor_advised" && (
                <div>
                  <Label htmlFor="ob-fluid-note">Clinician fluid note (optional)</Label>
                  <Input
                    id="ob-fluid-note"
                    value={fluidNote}
                    onChange={(e) => setFluidNote(e.target.value)}
                    placeholder="e.g. Follow nephrologist fluid restriction"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="ob-rem-time">Preferred daily check-in time</Label>
                <Input
                  id="ob-rem-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[var(--aq-navy)]">
                    Privacy &amp; safety consent
                  </h2>
                  <p className="text-sm text-[var(--aq-muted)]">You stay in complete control of your records.</p>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--aq-surface-muted)] border border-[var(--aq-border)] p-4 text-xs text-[var(--aq-muted)] leading-relaxed">
                AQUENTYRA helps you organize and track your wellness routines. It does not provide medical diagnosis, prescriptions or treatment and is not a substitute for professional medical advice.
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-[var(--aq-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0891b2]"
                />
                <span className="text-sm text-[var(--aq-fg)]">
                  I consent to storing the wellness information I choose to enter. I can edit, export, withdraw consent, or delete my records anytime.
                </span>
              </label>

              {policy.requireGuardianConsent && (
                <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-amber-300 bg-amber-50/60 dark:bg-amber-950/30 dark:border-amber-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={guardianConsent}
                    onChange={(e) => setGuardianConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0891b2]"
                  />
                  <span className="text-sm text-[var(--aq-fg)]">
                    <strong>Parent / Guardian Consent:</strong> I confirm I am a parent or authorized legal guardian consenting to this minor&apos;s profile (using demo/synthetic data until legal safeguards &amp; production verification are complete).
                  </span>
                </label>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[var(--aq-border)]">
            <Button
              variant="outline"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>

            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)}>
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="teal" onClick={finish}>
                <Check className="h-4 w-4" /> Finish Setup
              </Button>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}
