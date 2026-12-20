"use client";

import { useState } from "react";
import { Footprints, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { getAgePolicy } from "@/lib/age-adaptive";
import { estimateCaloriesMET } from "@/lib/met";
import { formatDateISO } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function StepSummary({ home = false, loggedKcal = 0 }: { home?: boolean; loggedKcal?: number }) {
  const { activeProfile: p, todayISO } = useApp();
  const entry = p.stepDays?.[todayISO];
  const adult = getAgePolicy(p.ageGroup).allowCalorieEstimate;
  const goal = adult ? p.stepGoal : undefined;
  const progress = goal && entry ? Math.min(100, entry.count / goal * 100) : 0;
  const km = entry ? entry.count * (p.heightCm ? p.heightCm * 0.0041 : 0.75) / 1000 : null;
  const miles = p.preferredUnits === "imperial";
  const kcal = adult && km !== null && p.weightKg && p.weightKg >= 20 && p.weightKg <= 300 ?
    estimateCaloriesMET("walking", "moderate", km / 4.8 * 60, p.weightKg).estimatedKcal : null;
  const content = <>
    <div className="step-ring">
      <svg viewBox="0 0 112 112" aria-hidden="true">
        <circle cx="56" cy="56" r="50" />
        <circle cx="56" cy="56" r="50" pathLength="100" strokeDasharray="100"
          strokeDashoffset={100-progress} style={{ opacity: progress ? 1 : 0 }}/>
      </svg>
      <Footprints size={24} aria-hidden />
      <strong>{entry ? entry.count.toLocaleString() : "—"}</strong>
      <span>{goal ? "of " + goal.toLocaleString() : "steps"}</span>
    </div>
    <div className="step-copy">
      <h2>Today’s steps</h2>
      {entry ? <>
        <p>{entry.source === "manual" ? "Manual entry" : "Imported total"}</p>
        <b>{km !== null && (miles ? km * 0.621371 : km).toFixed(2)} {miles ? "mi" : "km"} est.</b>
      </> : <p>No steps recorded yet.</p>}
      {adult && (!home || p.dashboardCards.calories) && (kcal !== null || loggedKcal > 0) &&
        <p>{kcal ?? loggedKcal} kcal est. · {kcal !== null ? "walking" : "activities"}</p>}
      {home && <span className="step-link">{entry ? "View activity" : "Add steps"} <ChevronRight size={17}/></span>}
    </div>
  </>;
  return home ? <Link href="/activity" className="step-summary">{content}</Link> :
    <div className="step-summary">{content}</div>;
}

export function StepControls() {
  const { activeProfile: p, todayISO, saveSteps, updateProfile, toast } = useApp();
  const entry = p.stepDays?.[todayISO];
  const [value, setValue] = useState("");
  const [goal, setGoal] = useState(String(p.stepGoal ?? ""));
  const adult = getAgePolicy(p.ageGroup).allowCalorieEstimate;

  return <section className="step-panel aq-card" aria-label="Step tracking">
    <StepSummary />
    {!entry && <p>Enter the total shown on your phone or watch.</p>}
    <form onSubmit={e => {
      e.preventDefault();
      if (!/^\d+$/.test(value) || Number(value) > 200000 || todayISO !== formatDateISO()) {
        toast("Check your total", "Enter today’s whole step count from 0 to 200,000.", "warning");
        return;
      }
      saveSteps({ profileId: p.id, day: todayISO, entry: {
        source: "manual", count: Number(value), updatedAt: new Date().toISOString() } });
      setValue("");
      toast("Steps updated", "Today’s total replaces the previous count.");
    }}>
      <label>Today’s total<Input id="step-count" inputMode="numeric" required pattern="[0-9]+" maxLength={6}
        value={value} onChange={e => setValue(e.target.value)} placeholder="Enter steps" /></label>
      <Button type="submit">Save steps</Button>
    </form>
    {entry && <button type="button" className="step-link" onClick={() => {
      if (confirm("Remove today’s steps?"))
        saveSteps({ profileId:p.id, day:todayISO, entry:null });
    }}>Remove today’s total</button>}
    <details>
      <summary>{adult ? "Step goal and estimates" : "How distance is estimated"}</summary>
      {adult && <form onSubmit={e => {
        e.preventDefault();
        updateProfile(p.id, { stepGoal: goal ? Number(goal) : undefined });
        toast(goal ? "Step goal updated" : "Step goal cleared");
      }}>
        <label>Daily goal (optional)<Input type="number" inputMode="numeric" min={1} max={200000}
          value={goal} onChange={e => setGoal(e.target.value)}/></label>
        <Button variant="outline" type="submit">Save goal</Button>
      </form>}
      <p>Distance assumes each step is {p.heightCm ? "41% of your height" : "0.75 metres"}.
        {adult && " Walking calories use your profile weight and an assumed pace of 4.8 km/h. They are shown separately from logged activities."}</p>
    </details>
  </section>;
}
