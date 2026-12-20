"use client";

import React, { useMemo, useState } from "react";
import { Download, Printer, Info } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useApp } from "@/lib/store";
import { getAgePolicy } from "@/lib/age-adaptive";
import { downloadCSV, wellnessSummary, formatShortDate } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AnalyticsPage() {
  const { state, activeProfile, todayISO, toast } = useApp();
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(7);
  const policy = getAgePolicy(activeProfile.ageGroup);

  const {series, doseEvents, totalWater, totalActivity, totalEstKcal, takenDoses} = useMemo(
    () => wellnessSummary(state, activeProfile.id, todayISO, rangeDays, policy.allowCalorieEstimate),
    [state, activeProfile.id, todayISO, rangeDays, policy.allowCalorieEstimate]
  );

  const recordedDays = series.filter(day=>day.waterEntries).length;
  const today = series[series.length-1];
  const chartSeries = series.map(row=>({...row,waterMl:row.waterEntries ? row.waterMl : null}));

  function handleExportCsv() {
    downloadCSV(
      `aquentyra-${activeProfile.fullName.toLowerCase().replace(/\s+/g, "-")}-${rangeDays}d.csv`,
      series.map((r) => ({
        date: r.date,
        profile: activeProfile.fullName,
        data_origin: "self_reported",
        water_ml: r.waterEntries ? r.waterMl : "",
        steps: activeProfile.stepDays?.[r.date]?.count ?? "",
        activity_minutes: r.activityMin,
        ...(policy.allowCalorieEstimate ? { estimated_kcal_met: r.estKcal } : {}),
      }))
    );
    toast("CSV exported", `Downloaded ${rangeDays}-day wellness summary.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
            Analytics &amp; Weekly Reports
          </h1>
          <p className="text-sm text-[var(--aq-muted)] mt-1">
            Personal wellness summary for {activeProfile.fullName} — self-reported records only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {([7, 14, 30] as const).map((r) => (
            <button
              key={r} aria-pressed={rangeDays === r}
              type="button"
              onClick={() => setRangeDays(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                rangeDays === r
                  ? "bg-[#0075a3] text-white border-[#0891b2]"
                  : "border-[var(--aq-border)] bg-[var(--aq-surface)] text-[var(--aq-navy)]"
              }`}
            >
              {r} days
            </button>
          ))}
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print Report
          </Button>
        </div>
      </div>

      {/* Explicit self-reported vs clinical disclaimer */}
      <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900 bg-cyan-50/70 dark:bg-cyan-950/30 p-3.5 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#0891b2]" />
        <span>
          <strong>Data source notice:</strong> All numbers below are <strong>self-reported logs</strong> (not verified clinical measurements). Share printed summaries with your healthcare professional at your own discretion.
        </span>
      </div>

      <section className="aq-card p-5 space-y-2">
        <h2 className="font-bold text-lg">Hydration today</h2>
        <p>{today.waterEntries ? today.waterMl+" ml recorded" : "No water entries today"}
          {activeProfile.waterGoalMl && !!today.waterEntries && " (" + Math.round(today.waterMl/activeProfile.waterGoalMl*100) + "% of your goal)"}</p>
        <p>{recordedDays ? Math.round(totalWater/recordedDays)+" ml average across "+recordedDays+" recorded days" : "No recorded days in this period"}</p>
        <p className="text-sm">Blank days have no entries and are excluded from the average.</p>
      </section>
      {/* Summary KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-[var(--aq-muted)] font-medium">Total water ({rangeDays}d)</p>
          <p className="font-display text-2xl font-extrabold text-[var(--aq-navy)] mt-1 tabular-nums">
            {(totalWater / 1000).toFixed(1)} L
          </p>
          <Badge variant="slate" className="mt-2">Self-reported</Badge>
        </Card>
        <Card>
          <p className="text-xs text-[var(--aq-muted)] font-medium">Activity duration</p>
          <p className="font-display text-2xl font-extrabold text-[var(--aq-navy)] mt-1 tabular-nums">
            {totalActivity} min
          </p>
          <Badge variant="teal" className="mt-2">Movement</Badge>
        </Card>
        <Card>
          <p className="text-xs text-[var(--aq-muted)] font-medium">Doses marked taken</p>
          <p className="font-display text-2xl font-extrabold text-[var(--aq-navy)] mt-1 tabular-nums">
            {takenDoses}
          </p>
          <Badge variant="default" className="mt-2">Logged check-ins</Badge>
        </Card>
        {policy.allowCalorieEstimate ? (
          <Card>
            <p className="text-xs text-[var(--aq-muted)] font-medium">Est. expenditure</p>
            <p className="font-display text-2xl font-extrabold text-[var(--aq-navy)] mt-1 tabular-nums">
              ~{totalEstKcal} kcal
            </p>
            <Badge variant="amber" className="mt-2">Estimated</Badge>
          </Card>
        ) : (
          <Card>
            <p className="text-xs text-[var(--aq-muted)] font-medium">Age profile</p>
            <p className="font-display text-lg font-extrabold text-[var(--aq-navy)] mt-1">
              {policy.label}
            </p>
            <Badge variant="teal" className="mt-2">Calorie-free view</Badge>
          </Card>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Hydration Trend (ml)</CardTitle>
            <CardDescription>Daily self-reported water intake</CardDescription>
          </CardHeader>
          {!totalWater ? <div className="empty-chart">No water logged in this period.</div> : <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                  <defs><linearGradient id="waterBars" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#17c4e3"/><stop offset="1" stopColor="#0876ce"/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--aq-border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "var(--aq-muted)", fontSize: 12 }} />
                <YAxis tick={{ fill: "var(--aq-muted)", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="waterMl" name="Water (ml)" maxBarSize={38} fill="url(#waterBars)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity Duration (min)</CardTitle>
            <CardDescription>Minutes of movement logged each day</CardDescription>
          </CardHeader>
          {!totalActivity ? <div className="empty-chart">No activity logged in this period.</div> : <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--aq-border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "var(--aq-muted)", fontSize: 12 }} />
                <YAxis tick={{ fill: "var(--aq-muted)", fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="activityMin"
                  name="Minutes"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>}
        </Card>
      </div>

      {/* Medicine history summary */}
      <Card>
        <CardHeader>
          <CardTitle>Medicine Event Summary</CardTitle>
          <CardDescription>Recent logged status events for {activeProfile.fullName}</CardDescription>
        </CardHeader>
        {doseEvents.length === 0 ? (
          <p className="text-sm text-[var(--aq-muted)]">No medicine dose events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[var(--aq-border)] text-xs text-[var(--aq-muted)]">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Scheduled Time</th>
                  <th className="py-2 pr-4">Medicine</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aq-border)]">
                {doseEvents.map((ev) => {
                  const med = state.medicineSchedules.find((m) => m.id === ev.scheduleId);
                  return (
                    <tr key={ev.id}>
                      <td className="py-2.5 pr-4">{formatShortDate(ev.scheduledDate)}</td>
                      <td className="py-2.5 pr-4">{ev.scheduledTime}</td>
                      <td className="py-2.5 pr-4 font-semibold text-[var(--aq-navy)]">
                        {med?.name ?? "Removed schedule"}
                      </td>
                      <td className="py-2.5">
                        <Badge variant={ev.status === "taken" ? "teal" : ev.status === "missed" ? "rose" : "slate"}>
                          {ev.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
