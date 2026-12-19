"use client";

import React, { useState } from "react";
import {
  Droplets,
  Pill,
  Activity,
  Users,
  Check,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WaterBottle } from "@/components/shared/water-bottle";
import { cn } from "@/lib/utils";

type PreviewTab = "hydration" | "medicines" | "family" | "activity";

export function InteractiveDashboardPreview() {
  const [tab, setTab] = useState<PreviewTab>("hydration");
  const [waterMl, setWaterMl] = useState(1250);
  const [medStatus, setMedStatus] = useState<"pending" | "taken">("pending");
  const [selectedAge, setSelectedAge] = useState<"child" | "teen" | "adult" | "senior">("adult");

  const tabs: { id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "hydration", label: "Hydration", icon: Droplets },
    { id: "medicines", label: "Medicines", icon: Pill },
    { id: "family", label: "All Ages", icon: Users },
    { id: "activity", label: "Activity", icon: Activity },
  ];

  const ageModes = {
    child: {
      title: "Child (0–12)",
      summary: "Guardian-managed check-ins, simple icons, no calorie tracking, and no automatic hydration prescriptions.",
      badge: "Parent managed",
    },
    teen: {
      title: "Teen (13–17)",
      summary: "Habit logging, joyful movement duration, gentle feedback, and privacy protections — zero weight-loss goals.",
      badge: "Habit focused",
    },
    adult: {
      title: "Adult (18–59)",
      summary: "Full dashboard with water goals, medicine routines, activity trends, and optional MET-based estimates.",
      badge: "Full companion",
    },
    senior: {
      title: "Senior (60+)",
      summary: "Optional simplified mode, larger buttons, voice reminders, refill tracking, and trusted caregiver support.",
      badge: "Adjustable UI",
    },
  };

  return (
    <div className="aq-card-elevated rounded-3xl overflow-hidden border border-[var(--aq-border)]">
      {/* Mock window bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[var(--aq-surface-muted)] border-b border-[var(--aq-border)]">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
          <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
          <span className="h-2.5 w-2.5 rounded-full bg-sky-300" />
          <span className="ml-2 text-xs font-semibold text-[var(--aq-muted)]">
            Sample day
          </span>
        </div>
        <div className="flex gap-1.5 flex-wrap" role="tablist" aria-label="Preview dashboard features">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[#0075a3] text-white shadow-sm"
                    : "text-[var(--aq-muted)] hover:bg-[var(--aq-surface)] hover:text-[var(--aq-navy)]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview body */}
      <div className="p-6 md:p-8 bg-[var(--aq-surface)] min-h-[290px] flex flex-col justify-center">
        {tab === "hydration" && (
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-6 items-center">
            <WaterBottle currentMl={waterMl} goalMl={2000} compact />
            <div className="space-y-4">
              <div>
                <Badge variant="default">User-defined sample target: 2,000 ml</Badge>
                <h3 className="font-display text-xl font-bold text-[var(--aq-navy)] mt-2">
                  Try tapping to log a sip
                </h3>
                <p className="text-sm text-[var(--aq-muted)] mt-1">
                  Goals are always set by you or your healthcare professional — never auto-prescribed from height or weight.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setWaterMl((v) => Math.min(3000, v + 250))}>
                  <Plus className="h-3.5 w-3.5" /> 250 ml
                </Button>
                <Button size="sm" variant="teal" onClick={() => setWaterMl((v) => Math.min(3000, v + 500))}>
                  <Plus className="h-3.5 w-3.5" /> 500 ml
                </Button>
                <Button size="sm" variant="outline" onClick={() => setWaterMl(1250)}>
                  Reset sample
                </Button>
              </div>
            </div>
          </div>
        )}

        {tab === "medicines" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--aq-navy)]">
                  Supportive medicine check-ins
                </h3>
                <p className="text-sm text-[var(--aq-muted)]">
                  Track taken, pending, skipped, missed, or snoozed doses with refill stock awareness.
                </p>
              </div>
              <Badge variant="teal">No guilt messages</Badge>
            </div>
            <div className="rounded-2xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)] p-4 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center">
                  <Pill className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--aq-navy)]">Vitamin D3 (Sample)</p>
                  <p className="text-xs text-[var(--aq-muted)]">1 capsule · 8:30 AM · 18 remaining</p>
                </div>
              </div>
              <Button
                size="sm"
                variant={medStatus === "taken" ? "teal" : "default"}
                onClick={() => setMedStatus((s) => (s === "taken" ? "pending" : "taken"))}
              >
                {medStatus === "taken" ? (
                  <>
                    <Check className="h-4 w-4" /> Taken (tap to undo)
                  </>
                ) : (
                  "Mark as Taken"
                )}
              </Button>
            </div>
            <p className="text-xs text-[var(--aq-muted)] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0" />
              AQUENTYRA never recommends changing dosage, timing, or doubling a missed dose.
            </p>
          </div>
        )}

        {tab === "family" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["child", "teen", "adult", "senior"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedAge(g)}
                  className={cn(
                    "px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer",
                    selectedAge === g
                      ? "bg-[#0075a3] text-white border-[#0891b2]"
                      : "border-[var(--aq-border)] text-[var(--aq-navy)] hover:bg-[var(--aq-surface-muted)]"
                  )}
                >
                  {ageModes[g].title}
                </button>
              ))}
            </div>
            <div className="rounded-2xl bg-[var(--aq-surface-muted)] p-5 border border-[var(--aq-border)]">
              <Badge variant="teal">{ageModes[selectedAge].badge}</Badge>
              <h3 className="font-display text-xl font-bold text-[var(--aq-navy)] mt-2">
                {ageModes[selectedAge].title} Experience
              </h3>
              <p className="text-sm text-[var(--aq-muted)] mt-1.5 leading-relaxed">
                {ageModes[selectedAge].summary}
              </p>
              <p className="text-xs text-[var(--aq-muted)] mt-3">
                Preferences are always adjustable — we never assume every older adult needs a simplified screen.
              </p>
            </div>
          </div>
        )}

        {tab === "activity" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--aq-navy)]">
                  Movement without pressure
                </h3>
                <p className="text-sm text-[var(--aq-muted)]">
                  Track walking, yoga, cycling, sports, dancing, or everyday movement.
                </p>
              </div>
              <Badge variant="default">
                <Sparkles className="h-3 w-3" /> Gentle streaks
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: "Morning Walk", value: "28 min", meta: "Moderate · Today" },
                { label: "Evening Yoga", value: "25 min", meta: "Light · Yesterday" },
                { label: "Optional Estimate*", value: "~106 kcal", meta: "Adults 18+ MET estimate" },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)] p-4"
                >
                  <p className="text-xs font-medium text-[var(--aq-muted)]">{card.label}</p>
                  <p className="font-display text-xl font-bold text-[var(--aq-navy)] mt-1">
                    {card.value}
                  </p>
                  <p className="text-xs text-[var(--aq-muted)] mt-0.5">{card.meta}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--aq-muted)]">
              *MET-based calorie expenditure is clearly labeled as an estimate for eligible adult users only — never shown to children or teens.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
