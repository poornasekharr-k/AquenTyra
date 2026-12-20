"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Droplets, ChevronRight, Plus, Pill, CalendarDays } from "lucide-react";
import Link from "next/link";
import { HydrationProgress } from "@/components/hydration-progress";
import { useApp } from "@/lib/store";
import { formatDateISO, formatShortDate, formatTime12h, getGreeting } from "@/lib/utils";
import { StepSummary } from "./steps";
import type { WorkspaceState } from "@/lib/types";

const compact = "(max-width: 1023px)";
function subscribe(callback: () => void) {
  const media = matchMedia(compact);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
export function useCompactLayout() {
  return useSyncExternalStore(subscribe, () => matchMedia(compact).matches, () => false);
}

function nextMedicine(state: WorkspaceState, now: Date) {
  const today = formatDateISO(now);
  const choices = [];
  for (const med of state.medicineSchedules) {
    if (med.profileId !== state.activeProfileId || !med.active || med.frequency === "as_needed") continue;
    const start = new Date((med.startDate > today ? med.startDate : today) + "T00:00:00");
    for (let i = 0; i <= 7; i++, start.setDate(start.getDate()+1)) {
      const day = formatDateISO(start);
      if (med.endDate && day > med.endDate) break;
      if (med.frequency === "specific_days" && !med.weekdays.includes(start.getDay())) continue;
      for (const time of med.times) {
        const event = state.medicineDoses.find(d => d.scheduleId === med.id &&
          d.scheduledDate === day && d.scheduledTime === time);
        if (event && event.status !== "pending" && event.status !== "snoozed") continue;
        const due = new Date(event?.snoozedUntil || day+"T"+time);
        if (due.getTime() >= now.getTime()-60000) choices.push({ name: med.name, due });
      }
    }
  }
  return choices.sort((a,b) => +a.due - +b.due)[0];
}

export function MobileHome({ water, minutes, kcal, taken, scheduled }: {
  water: number; minutes: number; kcal: number; taken: number; scheduled: number;
}) {
  const { state, activeProfile: p, todayISO, nowHour, t, addWaterLog, toast } = useApp();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const next = nextMedicine(state, now);
  const date = next && formatDateISO(next.due);
  const cards = p.dashboardCards;
  return <div className="today-view">
    <div className="today-title">
      <span><CalendarDays size={17}/>{formatShortDate(todayISO)}{p.guardianManaged && " · Guardian managed"}</span>
      <h1>{t.greetings[getGreeting(nowHour)]}, {p.fullName.split(" ")[0]}</h1>
    </div>
    {p.fluidRestrictionNote && <p className="rounded-xl bg-amber-50 text-amber-950 p-3">
      <strong>Fluid guidance</strong> {p.fluidRestrictionNote}</p>}
    <div className="today-grid">
      {cards.water && <section className="water-today">
        <Link href="/water">
          <h2><Droplets size={24}/>Water today</h2><ChevronRight />
        </Link>
        <p><strong>{water.toLocaleString()}</strong> {p.waterGoalMl ?
          "of "+p.waterGoalMl.toLocaleString()+" ml" : "ml"}</p>
        <HydrationProgress amount={water} goal={p.waterGoalMl} limit={p.waterGoalSource==="doctor_advised" || !!p.fluidRestrictionNote}/>
        {p.waterGoalMl && <div className="today-meter" role="img" aria-label={water+" ml of "+p.waterGoalMl+" ml"}>
          <div style={{width: Math.min(100, water / p.waterGoalMl * 100)+"%"}} /></div>}
        <button onClick={() => {
          if (!addWaterLog({ amountMl: 250, source: "quick_add" })) return;
          toast("Water added", "250 ml recorded. Edit in Water.");
        }}><Plus size={22}/>Add Water · 250 ml</button>
      </section>}
      {cards.activity && <StepSummary home loggedKcal={kcal}/>}
    </div>
    {cards.medicines && <Link className="today-medicine aq-card" href="/medicines">
      <span><Pill size={25}/></span>
      <div><h2>Next medicine</h2>
        {next ? <p>{next.name} · {date !== todayISO && formatShortDate(date)+" "}
          {formatTime12h(next.due.toTimeString().slice(0,5))}</p> : <p>No upcoming reminders</p>}
      </div><ChevronRight/>
    </Link>}
    <div className="today-summary">
      <h2>Daily summary</h2>
      <p>{minutes} min of logged movement{scheduled ? " · "+taken+" of "+scheduled+" doses marked taken" : ""}</p>
      <Link href="/analytics" className="step-link">View progress <ChevronRight size={18}/></Link>
    </div>
  </div>;
}
