"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Footprints, RefreshCw, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { canLinkSteps } from "@/lib/steps";
import { getAgePolicy } from "@/lib/age-adaptive";
import { estimateCaloriesMET } from "@/lib/met";
import { formatDateISO } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const notices = {
  ok: "Steps updated from Health Connect.",
  empty: "Health Connect has no steps for today. Check your tracking app or enter a total.",
  denied: "Access is off. Allow steps in Health Connect or enter them here.",
  unavailable: "Health Connect is unavailable on this device. Enter your steps below.",
  update: "Install or update Health Connect to sync steps.",
  error: "Could not refresh steps. Your previous total is unchanged.",
};
type Result = { status: "ok"; count: number; day: string } |
  { status: Exclude<keyof typeof notices, "ok"> };
const bridge = registerPlugin<{ connect(): Promise<Result>; readToday(): Promise<Result> }>("DailySteps");
const Sync = createContext<{ supported: boolean; linked: boolean; busy: boolean; notice: string; refresh(connect: boolean): void; disconnect(): void }>({ supported: false, linked: false, busy: false, notice: "",
  refresh: () => {}, disconnect: () => {} });

export function StepSync({ children }: { children: React.ReactNode }) {
  const { state, activeProfile: p, accountId, todayISO, saveSteps, updateProfile } = useApp();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const live = useRef(false);
  const supported = process.env.NEXT_PUBLIC_NATIVE_BUILD === "1" &&
    Capacitor.getPlatform() === "android" && canLinkSteps(state, accountId);
  const [device] = useState(() => {
    if (process.env.NEXT_PUBLIC_NATIVE_BUILD !== "1" || Capacitor.getPlatform() !== "android") return "";
    // A random installation marker only. No daily readings in local storage.
    const key = "aq.step.installation";
    try {
      const id = localStorage.getItem(key) || crypto.randomUUID();
      localStorage.setItem(key, id);
      return id;
    } catch {
      return "";
    }
  });
  const linked = supported && !!device && p.stepDevice === device;

  const refresh = useCallback(async (connect = false) => {
    if (!supported || !device || (!linked && !connect) || pending.current || document.hidden) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await (connect ? bridge.connect() : bridge.readToday());
      if (!live.current) return;
      const day = formatDateISO();
      if (result.status === "ok" && (result.day !== day || !Number.isSafeInteger(result.count) ||
          result.count < 0 || result.count > 200000)) {
        setNotice(notices.error);
        return;
      }
      if (result.status === "ok" || (connect && result.status === "empty")) {
        saveSteps({ profileId: p.id, device, day, connect,
          entry: result.status === "ok" ? { count: result.count, source: "health-connect",
            updatedAt: new Date().toISOString() } : null });
      }
      if (result.status === "denied" && linked) updateProfile(p.id, { stepDevice: undefined });
      setNotice(notices[result.status]);
    } catch {
      setNotice(notices.error);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [supported, device, linked, saveSteps, p.id, updateProfile]);

  useEffect(() => {
    live.current = true;
    const sync = () => { void refresh(); };
    const initial = linked ? window.setTimeout(sync, 0) : undefined;
    const timer = linked ? window.setInterval(sync, 300000) : undefined;
    const listener = linked ? App.addListener("appStateChange", event => {
      if (event.isActive) sync();
    }) : undefined;
    if (linked) document.addEventListener("visibilitychange", sync);
    return () => {
      live.current = false;
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      void listener?.then(handle => handle.remove());
    };
  }, [linked, refresh, todayISO]);

  function disconnect() {
    updateProfile(p.id, { stepDevice: undefined });
    setNotice("Sync stopped. You can also revoke access in Health Connect.");
  }
  return <Sync.Provider value={{ supported: supported && !!device, linked, busy, notice, refresh, disconnect }}>
    {children}
  </Sync.Provider>;
}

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
        <p>{entry.source === "manual" ? "Manual entry" : entry.source === "healthkit" ? "Apple Health" : "Health Connect"}</p>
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
  const { supported, linked, busy, notice, refresh, disconnect } = useContext(Sync);
  const entry = p.stepDays?.[todayISO];
  const [value, setValue] = useState("");
  const [goal, setGoal] = useState(String(p.stepGoal ?? ""));
  const adult = getAgePolicy(p.ageGroup).allowCalorieEstimate;

  return <section className="step-panel aq-card" aria-label="Step tracking">
    <StepSummary />
    {supported && <div className="step-connect">
      <p>{linked ? "Updates when you open or return to the app and every five minutes while open." :
        "Allow AQUENTYRA to read today’s steps from Health Connect and save the daily total to your account. This replaces any manual total when steps are available."}</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => refresh(!linked)}>
          <RefreshCw size={18}/>{busy ? "Checking…" : linked ? "Refresh steps" : "Connect Health Connect"}
        </Button>
        {linked && <Button variant="outline" disabled={busy} onClick={disconnect}>Disconnect</Button>}
      </div>
      <p role="status">{!linked && notice === notices.ok ? "" : notice}</p>
    </div>}
    {!supported && !entry && <p>Enter the total shown on your phone or watch.</p>}
    {p.stepDevice && <p>Saving a manual total stops automatic updates.</p>}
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
      <Button type="submit" disabled={busy}>Save steps</Button>
    </form>
    {entry && <button type="button" disabled={busy} className="step-link" onClick={() => {
      if (confirm("Remove today’s steps and stop automatic updates?"))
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
