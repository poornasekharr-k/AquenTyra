"use client";

import React, { useState } from "react";
import {
  Accessibility,
  Download,
  RefreshCcw,
  Trash2,
  Globe,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import { cmToFtIn, kgToLbs } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import type { LanguageCode } from "@/lib/types";

export default function SettingsPage() {
  const {
    state,
    activeProfile,
    supabaseReady, saving,
    setLanguage,
    updateAccessibility,
    updateProfile,
    exportAllDataJson,
    resetDemoData,
    deleteAccountData,
    toast,
  } = useApp();

  const [requesting,setRequesting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nameInput, setNameInput] = useState(activeProfile.fullName);
  const [heightInput, setHeightInput] = useState(activeProfile.heightCm ? String(activeProfile.heightCm) : "");
  const [weightInput, setWeightInput] = useState(activeProfile.weightKg ? String(activeProfile.weightKg) : "");

  const imperialHeight = heightInput ? cmToFtIn(Number(heightInput)) : null;
  const imperialWeight = weightInput ? kgToLbs(Number(weightInput)) : null;

  function saveProfileBasics(e: React.FormEvent) {
    e.preventDefault();
    if (!nameInput.trim()) return toast("Enter a profile name", undefined, "warning");
    updateProfile(activeProfile.id, {
      fullName: nameInput.trim() || activeProfile.fullName,
      heightCm: heightInput ? Number(heightInput) : undefined,
      weightKg: weightInput ? Number(weightInput) : undefined,
    });
    toast("Profile updated", "Your preferences were saved.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-1">
          Manage your details, display and account.
        </p>
      </div>

      {/* Accessibility & Display */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-[#0891b2]" /> Display, Comfort &amp; Accessibility
          </CardTitle>

        </CardHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { key: "darkMode", label: "Dark mode", desc: "Soft low-glare aqua-navy theme" },
            { key: "largeText", label: "Large text mode", desc: "Increases base font size across pages" },
            { key: "highContrast", label: "High contrast", desc: "Stronger borders & text contrast" },
            { key: "reducedMotion", label: "Reduced motion", desc: "Minimizes decorative animations" },
            { key: "rewardsEnabled", label: "Gentle milestones", desc: "Show optional non-competitive check-in badges" },
          ].map((item) => {
            const val = state.accessibility[item.key as keyof typeof state.accessibility] as boolean;
            return (
              <label
                key={item.key}
                className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/40 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--aq-navy)]">{item.label}</p>
                  <p className="text-xs text-[var(--aq-muted)]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={val}
                  onChange={(e) => updateAccessibility({ [item.key]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#0891b2]"
                />
              </label>
            );
          })}
          <label className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/40 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[var(--aq-navy)]">Simplified interface</p>
              <p className="text-xs text-[var(--aq-muted)]">Larger buttons and calmer layout</p>
            </div>
            <input
              type="checkbox"
              checked={state.accessibility.uiMode === "simplified"}
              onChange={(e) =>
                updateAccessibility({ uiMode: e.target.checked ? "simplified" : "standard" })
              }
              className="mt-1 h-4 w-4 accent-[#0891b2]"
            />
          </label>
        </div>
      </Card>

      {/* Language & Profile Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-teal-700" /> Language
            </CardTitle>
            <CardDescription>
              Translates navigation, buttons, reminders, and labels — never alters medicine names or prescriptions.
            </CardDescription>
          </CardHeader>
          <Select
            value={state.language}
            onChange={(e) => {
              setLanguage(e.target.value as LanguageCode);
              toast("Language updated", "Navigation and reminder phrases switched.");
            }}
            aria-label="Choose display language"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </Select>
        </Card>

        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <CardTitle>Active Profile Details</CardTitle>
            <CardDescription>Stored in cm &amp; kg with instant ft/lb preview.</CardDescription>
          </CardHeader>
          <form onSubmit={saveProfileBasics} className="space-y-3">
            <div>
              <Label htmlFor="set-name">Full name</Label>
              <Input id="set-name" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="set-h">Height (cm)</Label>
                <Input id="set-h" type="number" step="any" min={40} max={260} value={heightInput} onChange={(e) => setHeightInput(e.target.value)} />
                {imperialHeight && (
                  <p className="text-[11px] text-[var(--aq-muted)] mt-1">
                    ≈ {imperialHeight.feet}&apos;{imperialHeight.inches}&quot;
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="set-w">Weight (kg)</Label>
                <Input id="set-w" type="number" step="any" min={2} max={350} value={weightInput} onChange={(e) => setWeightInput(e.target.value)} />
                {imperialWeight && (
                  <p className="text-[11px] text-[var(--aq-muted)] mt-1">≈ {imperialWeight} lb</p>
                )}
              </div>
            </div>
            <Button type="submit" size="sm">Save Profile Changes</Button>
          </form>
        </Card>
      </div>

      {/* Data Export, Reset & Deletion */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle>Your Data Controls</CardTitle>
          <CardDescription>{supabaseReady ? "Export your records or end this session." : "Export your records, reset demo samples, or delete local workspace data."}</CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" onClick={exportAllDataJson}>
            <Download className="h-4 w-4" /> Export All Data (JSON)
          </Button>
          {supabaseReady ? <>
          <Button variant="outline" disabled={saving || requesting} onClick={()=>setConfirmDelete(true)}>Request account deletion</Button>
          <Button disabled={saving || requesting} onClick={async () => {
            const {error} = await createClient().auth.signOut({scope:"local"});
            if (error) toast("Sign out failed","Check your connection and try again.","warning");
            else window.location.replace("/auth/login");
          }}>Sign out</Button></> : <>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              resetDemoData();
              toast("Demo data restored", "Sample synthetic profiles reset.");
            }}
          >
            <RefreshCcw className="h-4 w-4" /> Reset Demo Data
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4" /> Delete Local Account Data
          </Button></>}
        </div>

        {supabaseReady && confirmDelete && <div className="space-y-3">
          <p>Record a deletion request for account review? This does not erase your records immediately. Export your data first if needed.</p>
          <Button disabled={requesting} variant="destructive" onClick={async()=>{
            setRequesting(true);
            try {
              const {error} = await createClient().auth.updateUser({data:{deletion_requested_at:new Date().toISOString()}});
              if (error) throw error;
              toast("Request recorded","Your account remains active pending manual review.");
              setConfirmDelete(false);
            } catch { toast("Unable to record request","Try again later.","warning"); }
            finally { setRequesting(false); }
          }}>Confirm deletion request</Button>
          <Button disabled={requesting} variant="ghost" onClick={()=>setConfirmDelete(false)}>Cancel</Button>
        </div>}
        {!supabaseReady && confirmDelete && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 p-4 space-y-3 text-xs">
            <p className="font-semibold text-rose-900 dark:text-rose-200">
              Confirm deletion: this removes all locally stored AQUENTYRA records and preferences from this browser.
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  deleteAccountData();
                  setConfirmDelete(false);
                  toast("Local data cleared", "Started fresh with empty/default demo shell.", "info");
                }}
              >
                Yes, Delete All Local Data
              </Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
