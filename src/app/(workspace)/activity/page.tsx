"use client";

import React, { useMemo, useState } from "react";
import { Bike, Dumbbell, Footprints, PersonStanding, Waves, Trophy, Music, Move, CircleEllipsis, Activity, Flame, Plus, Trash2, Info, Heart } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { StepControls } from "@/components/steps";
import { useApp } from "@/lib/store";
import { getAgePolicy } from "@/lib/age-adaptive";
import { ACTIVITY_META, estimateCaloriesMET } from "@/lib/met";
import { formatDateISO, formatShortDate } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import type { ActivityIntensity, ActivityType } from "@/lib/types";

const movementIcons = {
  walking:Footprints, running:Activity, cycling:Bike, gym:Dumbbell, yoga:PersonStanding,
  swimming:Waves, sports:Trophy, dancing:Music, movement:Move, other:CircleEllipsis
};
export default function ActivityPage() {
  const { state, activeProfile, todayISO, addActivityLog, updateActivityLog, deleteActivityLog, toast } = useApp();
  const policy = getAgePolicy(activeProfile.ageGroup);

  const [type, setType] = useState<ActivityType>("walking");
  const [duration, setDuration] = useState("30");
  const [intensity, setIntensity] = useState<ActivityIntensity>("moderate");
  const [distance, setDistance] = useState("");
  const [editing, setEditing] = useState<string>();
  const [notes, setNotes] = useState("");
  const [estWeight, setEstWeight] = useState(
    activeProfile.weightKg ? String(activeProfile.weightKg) : ""
  );

  const profileLogs = useMemo(
    () =>
      state.activityLogs
        .filter((a) => a.profileId === activeProfile.id)
        .sort((a, b) => b.performedAt.localeCompare(a.performedAt)),
    [state.activityLogs, activeProfile.id]
  );

  const weeklyData = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(`${todayISO}T00:00:00`);
      d.setDate(d.getDate() - i);
      const iso = formatDateISO(d);
      const mins = profileLogs
        .filter((a) => formatDateISO(new Date(a.performedAt)) === iso)
        .reduce((sum, a) => sum + a.durationMinutes, 0);
      arr.push({ day: formatShortDate(iso), minutes: mins });
    }
    return arr;
  }, [profileLogs, todayISO]);

  const previewEstimate = useMemo(() => {
    if (!policy.allowCalorieEstimate) return null;
    const mins = Math.max(0, Number(duration) || 0);
    const kg = Number(estWeight);
    if (!Number.isFinite(kg) || kg < 20 || kg > 300) return null;
    return estimateCaloriesMET(type, intensity, mins, kg);
  }, [policy.allowCalorieEstimate, type, intensity, duration, estWeight]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const mins = Math.round(Number(duration));
    if (!Number.isFinite(mins) || mins < 1 || mins > 720) {
      toast("Check duration", "Enter between 1 and 720 minutes.", "warning");
      return;
    }
    if (distance && !(Number(distance)>0 && Number(distance)<=1000)) {
      toast("Check distance","Enter a distance up to 1,000 km or leave it blank.","warning");
      return;
    }
    const values = {
      distanceKm: distance ? Number(distance) : undefined,
      type,
      durationMinutes: mins,
      intensity,

      notes: notes.trim() || undefined,
      estimatedCalories: previewEstimate ? previewEstimate.estimatedKcal : null,
      metValue: previewEstimate ? previewEstimate.metValue : null,
    };
    if (editing) updateActivityLog(editing,values);
    else addActivityLog({...values,source:"manual",performedAt:new Date().toISOString()});
    setEditing(undefined);
    setDistance("");
    setNotes("");
    toast("Activity saved", `${ACTIVITY_META[type].label} · ${mins} min recorded.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
          Activity
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-1">
          {policy.activityGuidance}
        </p>
      </div>

      <StepControls key={todayISO} />

      {/* Gentle non-pressure reminder */}
      <div className="rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 p-4 text-xs text-teal-950 dark:text-teal-100 flex items-start gap-2.5">
        <Heart className="h-4 w-4 shrink-0 mt-0.5 text-teal-700" />
        <span>
          Never pressure yourself to exercise when sick, dizzy, or injured. Rest is a healthy part of every routine.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Log Activity Form */}
        <Card className="lg:col-span-7 space-y-4">
          <CardHeader className="mb-1">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              Log Movement
            </CardTitle>
            <CardDescription>Pick an activity, then enter how long you moved.</CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="activity-options grid grid-cols-3 sm:grid-cols-5 gap-2">
              {(Object.keys(ACTIVITY_META) as ActivityType[]).map((key) => {
                const active = type === key;
                const Icon = movementIcons[key];
                return (
                  <button
                    key={key} aria-pressed={active}
                    type="button"
                    onClick={() => setType(key)}
                    className={`rounded-xl border p-2.5 text-xs font-semibold flex flex-col items-center gap-1 transition cursor-pointer ${
                      active
                        ? "bg-[#0891b2] text-white border-[#0891b2]"
                        : "border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/60 text-[var(--aq-navy)] hover:border-[#0891b2]"
                    }`}
                  >
                    <span className="text-base" aria-hidden="true">
                      <Icon size={23}/>
                    </span>
                    <span className="truncate max-w-full">{ACTIVITY_META[key].label.split(" ")[0]}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="act-dur">Duration (minutes)</Label>
                <Input
                  id="act-dur"
                  type="number"
                  min={1}
                  max={720}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="act-int">Intensity</Label>
                <Select
                  id="act-int"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value as ActivityIntensity)}
                >
                  <option value="light">Light (easy breathing)</option>
                  <option value="moderate">Moderate (steady pace)</option>
                  <option value="vigorous">Vigorous (challenging)</option>
                </Select>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap" aria-label="Quick duration">
              {[10,20,30,45].map(mins=><button type="button" key={mins} className="duration-choice"
                aria-pressed={duration===String(mins)} onClick={()=>setDuration(String(mins))}>{mins} min</button>)}
            </div>
            <div>
              <Label htmlFor="act-distance">Distance in km (optional)</Label>
              <Input id="act-distance" min={0.01} max={1000} step="0.01" type="number" inputMode="decimal"
                value={distance} onChange={e=>setDistance(e.target.value)}/>
            </div>
            <div>
              <Label htmlFor="act-notes">Notes (optional)</Label>
              <Input
                id="act-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={ACTIVITY_META[type].example}
              />
            </div>

            <Button type="submit">
              <Plus className="h-4 w-4" /> {editing ? "Update Activity" : "Save Activity"}
            </Button>
            {editing && <Button type="button" variant="ghost" onClick={()=>{setEditing(undefined);setDistance("");setNotes("");}}>Cancel edit</Button>}
          </form>
        </Card>

        {/* Optional Adult MET Calorie Estimator */}
        <Card className="lg:col-span-5 space-y-4">
          {policy.allowCalorieEstimate ? (
            <>
              <CardHeader className="mb-1">
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-amber-600" />
                  Estimated calories burned
                </CardTitle>
                <CardDescription>
                  For this activity only
                </CardDescription>
              </CardHeader>

              <div>
                <Label htmlFor="met-weight">Weight for estimate (kg)</Label>
                <Input
                  id="met-weight"
                  type="number"
                  min={20}
                  max={300}
                  value={estWeight}
                  onChange={(e) => setEstWeight(e.target.value)}
                />
              </div>

              <div className="rounded-2xl bg-[var(--aq-surface-muted)] border border-[var(--aq-border)] p-5 text-center space-y-1">
                {previewEstimate ? <>
                <Badge variant="amber">Estimate only</Badge>
                <p className="font-display text-4xl font-extrabold text-[var(--aq-navy)] pt-1 tabular-nums">
                  ~{previewEstimate.estimatedKcal} <span className="text-base font-semibold">kcal</span>
                </p>
                <p className="hidden lg:block text-[11px] text-[var(--aq-muted)] font-mono pt-1">
                  {previewEstimate.formulaText}
                </p>
                </> : <p>Enter a weight between 20 and 300 kg for an optional estimate.</p>}
              </div>

              <div className="rounded-xl border border-[var(--aq-border)] p-3 text-xs text-[var(--aq-muted)] flex items-start gap-2 leading-relaxed">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#0891b2]" />
                <span>
                  This is an estimate based on weight, duration and activity intensity. Actual energy use varies.
                </span>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col justify-center space-y-3 text-center p-3">
              <Badge variant="teal" className="mx-auto">Your movement</Badge>
              <h3 className="font-display text-xl font-bold text-[var(--aq-navy)]">
                Move in ways you enjoy
              </h3>
              <p className="text-sm text-[var(--aq-muted)] leading-relaxed">
                Children and teens can track movement without calorie or weight targets.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Weekly Activity Chart */}
      <Card className="hidden lg:block">
        <CardHeader>
          <CardTitle>7-Day Activity Trend</CardTitle>
          <CardDescription>Minutes of logged movement per day</CardDescription>
        </CardHeader>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="aqActFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#05b6df" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#05b6df" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--aq-border)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "var(--aq-muted)", fontSize: 11 }} />
              <YAxis tick={{ fill: "var(--aq-muted)", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--aq-surface)",
                  borderColor: "var(--aq-border)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="minutes"
                name="Minutes"
                stroke="#0088b6"
                strokeWidth={2.5}
                fill="url(#aqActFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Activity History */}
      <Card>
        <CardHeader>
          <CardTitle>Activity History</CardTitle>
          <CardDescription>{profileLogs.length} logged session(s) for {activeProfile.fullName}</CardDescription>
        </CardHeader>
        {profileLogs.length === 0 ? (
          <p className="text-sm text-[var(--aq-muted)] py-4 text-center">Your activity history will appear here after your first entry.</p>
        ) : (
          <div className="divide-y divide-[var(--aq-border)]">
            {profileLogs.map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-10 w-10 rounded-xl bg-[var(--aq-surface-muted)] flex items-center justify-center text-lg shrink-0">
                    {ACTIVITY_META[a.type].emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[var(--aq-navy)]">
                        {ACTIVITY_META[a.type].label}
                      </span>
                      {a.distanceKm && <Badge variant="slate">{a.distanceKm} km</Badge>}
                    <Badge variant="default">{a.durationMinutes} min</Badge>
                      <Badge variant="slate" className="capitalize">{a.intensity}</Badge>
                      {policy.allowCalorieEstimate && a.estimatedCalories ? (
                        <Badge variant="amber">~{a.estimatedCalories} kcal est.</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--aq-muted)] mt-0.5">
                      {formatShortDate(a.performedAt)}
                      {a.notes ? ` · ${a.notes}` : ""}
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="outline" aria-label="Edit activity entry" onClick={()=>{
                  setType(a.type); setDuration(String(a.durationMinutes)); setIntensity(a.intensity);
                  setNotes(a.notes ?? ""); setDistance(a.distanceKm ? String(a.distanceKm) : "");
                  setEditing(a.id);
                  document.getElementById("act-dur")?.focus();
                }}>Edit</Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Delete activity entry"
                  onClick={() => {
                    deleteActivityLog(a.id);
                    toast("Activity removed", undefined, "info");
                  }}
                >
                  <Trash2 className="h-4 w-4 text-rose-700" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
