"use client";

import React, { useState } from "react";
import { Users, Plus, Trash2, Check, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/store";
import { calculateAgeYears, getAgeGroup, getAgePolicy } from "@/lib/age-adaptive";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import type { WellnessProfile } from "@/lib/types";

export default function FamilyPage() {
  const { state, activeProfile, todayISO, setActiveProfile, addProfile, deleteProfile, toast } = useApp();
  const [formOpen, setFormOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState<WellnessProfile["relationship"]>("child");
  const [dob, setDob] = useState(state.mode === "demo" ? "2017-06-15" : "");
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [waterGoalMl, setWaterGoalMl] = useState("");

  const previewAge = calculateAgeYears(dob, todayISO);
  const previewGroup = getAgeGroup(previewAge);
  const needsGuardian = previewGroup === "child" || previewGroup === "teen";

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!dob || dob > todayISO) return toast("Enter a valid birth date",undefined,"warning");
    if (!fullName.trim()) {
      toast("Name required", "Please enter a name for the family profile.", "warning");
      return;
    }
    if (!needsGuardian && !window.confirm("I have permission to store this person's wellness information.")) return;
    if (needsGuardian && !guardianConsent) {
      toast(
        "Guardian consent required",
        "Confirm parent/guardian consent before adding a profile under 18.",
        "warning"
      );
      return;
    }
    const created = addProfile({
      fullName: fullName.trim(),
      relationship,
      dateOfBirth: dob,
      guardianConsentGiven: guardianConsent,
      waterGoalMl: waterGoalMl ? Math.max(100, Math.min(6000, Number(waterGoalMl))) : null,
      waterGoalSource: waterGoalMl ? "user_defined" : "not_set",
    });
    setActiveProfile(created.id);
    setFullName("");
    setWaterGoalMl("");
    setGuardianConsent(false);
    setFormOpen(false);
    toast("Family profile added", `${created.fullName} now has completely separate wellness records.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
            Family Wellness Profiles
          </h1>
          <p className="text-sm text-[var(--aq-muted)] mt-1">
            Each family member keeps strictly separate hydration, medicine, and activity records.
          </p>
        </div>
        <Button size="sm" onClick={() => setFormOpen((v) => !v)}>
          <Plus className="h-4 w-4" /> Add Family Profile
        </Button>
      </div>

      <div className="rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 p-4 text-xs text-teal-950 dark:text-teal-100 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-teal-700" />
        <span>
          Real children&apos;s health records should only be entered after appropriate guardian consent, legal requirements, and production security safeguards have been verified. In Demo Mode, please use synthetic sample entries only.
        </span>
      </div>

      {formOpen && (
        <Card className="p-6 bg-[var(--aq-surface-muted)]">
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[var(--aq-navy)]">
              Create dependent or family profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="fam-name">Full name</Label>
                <Input
                  id="fam-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohan Rao"
                />
              </div>
              <div>
                <Label htmlFor="fam-rel">Relationship</Label>
                <Select
                  id="fam-rel"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as WellnessProfile["relationship"])}
                >
                  <option value="child">Child</option>
                  <option value="teen">Teenager</option>
                  <option value="parent">Parent / Elder</option>
                  <option value="spouse">Spouse / Partner</option>
                  <option value="other">Other family member</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="fam-dob">Date of birth</Label>
                <Input
                  id="fam-dob"
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <Label htmlFor="fam-water">Optional user/doctor-set water goal (ml)</Label>
                <Input
                  id="fam-water"
                  type="number"
                  min={100}
                  max={6000}
                  value={waterGoalMl}
                  onChange={(e) => setWaterGoalMl(e.target.value)}
                  placeholder="Leave blank (recommended for kids)"
                />
              </div>
              <p className="text-xs text-[var(--aq-muted)] pb-2">
                Detected experience: <strong>{getAgePolicy(previewGroup).label}</strong> ({previewAge} yrs)
              </p>
            </div>

            {needsGuardian && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={guardianConsent}
                  onChange={(e) => setGuardianConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0891b2]"
                />
                <span>
                  I confirm I am the parent or legal guardian managing this minor&apos;s profile and consent to separate record storage.
                </span>
              </label>
            )}

            <div className="flex gap-2">
              <Button type="submit">Create Profile</Button>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.profiles.map((p) => {
          const isActive = p.id === activeProfile.id;
          const pPolicy = getAgePolicy(p.ageGroup);
          const waterCount = state.waterLogs.filter((w) => w.profileId === p.id).length;
          const medCount = state.medicineSchedules.filter((m) => m.profileId === p.id).length;
          const actCount = state.activityLogs.filter((a) => a.profileId === p.id).length;
          return (
            <Card
              key={p.id}
              className={`space-y-4 ${isActive ? "ring-2 ring-[#0891b2]" : ""}`}
            >
              <CardHeader className="flex-row items-start justify-between space-y-0 mb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-12 w-12 rounded-2xl text-white font-bold flex items-center justify-center shrink-0"
                    aria-hidden="true" style={{ backgroundColor: `color-mix(in srgb, ${p.avatarColor} 75%, #06294a)` }}
                  >
                    {p.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="truncate">{p.fullName}</CardTitle>
                    <CardDescription className="capitalize">
                      {p.relationship} · {p.ageYears} yrs
                    </CardDescription>
                  </div>
                </div>
                {isActive && (
                  <Badge variant="teal">
                    <Check className="h-3 w-3" /> Active
                  </Badge>
                )}
              </CardHeader>

              <div className="flex flex-wrap gap-1.5">
                <Badge variant={pPolicy.toneBadgeVariant}>{pPolicy.label}</Badge>
                {p.guardianManaged && <Badge variant="teal">Guardian managed</Badge>}
                {p.guardianConsentGiven && <Badge variant="slate">Consent logged</Badge>}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-[var(--aq-surface-muted)] rounded-xl p-3 text-xs">
                <div>
                  <p className="font-bold text-base text-[var(--aq-navy)]">{waterCount}</p>
                  <p className="text-[var(--aq-muted)]">Water logs</p>
                </div>
                <div>
                  <p className="font-bold text-base text-[var(--aq-navy)]">{medCount}</p>
                  <p className="text-[var(--aq-muted)]">Medicines</p>
                </div>
                <div>
                  <p className="font-bold text-base text-[var(--aq-navy)]">{actCount}</p>
                  <p className="text-[var(--aq-muted)]">Activities</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant={isActive ? "secondary" : "default"}
                  onClick={() => {
                    setActiveProfile(p.id);
                    toast(`Switched to ${p.fullName}`, pPolicy.label, "info");
                  }}
                >
                  <Users className="h-4 w-4" />
                  {isActive ? "Viewing Profile" : "Switch to Profile"}
                </Button>
                {state.profiles.length > 1 && p.relationship !== "self" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${p.fullName} profile`}
                    onClick={() => {
                      deleteProfile(p.id);
                      toast("Dependent profile deleted", "All associated records were removed.", "info");
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-rose-700" />
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
