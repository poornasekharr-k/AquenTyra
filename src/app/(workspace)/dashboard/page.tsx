"use client";

import React, { useMemo, useState } from "react";
import { MobileHome, useCompactLayout } from "@/components/mobile-home";
import Link from "next/link";
import {
  Droplets,
  Pill,
  Activity,
  Flame,
  Plus,
  Camera,
  Check,
  Clock,
  SlidersHorizontal,
  Sparkles,
  ArrowRight,
  Bell,
  ShieldAlert,
  Leaf,
  Sun,
  Heart,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { HydrationProgress } from "@/components/hydration-progress";
import { useApp } from "@/lib/store";
import { getAgePolicy, getGentleEncouragement } from "@/lib/age-adaptive";
import { formatDateISO, formatShortDate, formatTime12h, getGreeting } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WaterBottle } from "@/components/shared/water-bottle";
import type { DashboardCardPrefs } from "@/lib/types";

export default function DashboardPage() {
  const {
    state,
    activeProfile,
    t,
    todayISO,
    nowHour,
    nowWeekday,
    addWaterLog,
    recordMedicineDose,
    updateDashboardCards,
    toast,
  } = useApp();

  const compact = useCompactLayout();
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const policy = getAgePolicy(activeProfile.ageGroup);
  const greetingKey = getGreeting(nowHour);
  const firstName = activeProfile.fullName.split(" ")[0];
  const today = todayISO;

  const profileWaterLogs = useMemo(
    () => state.waterLogs.filter((w) => w.profileId === activeProfile.id),
    [state.waterLogs, activeProfile.id]
  );

  const todayWaterMl = useMemo(
    () =>
      profileWaterLogs
        .filter((w) => formatDateISO(new Date(w.loggedAt)) === today)
        .reduce((sum, w) => sum + w.amountMl, 0),
    [profileWaterLogs, today]
  );

  const profileMeds = useMemo(
    () => state.medicineSchedules.filter((m) => m.profileId === activeProfile.id && m.active),
    [state.medicineSchedules, activeProfile.id]
  );

  const todayDoseSlots = useMemo(() => {
    const weekday = nowWeekday;
    return profileMeds
      .filter(m => m.startDate <= today && (!m.endDate || m.endDate >= today))
      .filter((m) => m.frequency === "daily" || (m.frequency === "specific_days" && m.weekdays.includes(weekday)))
      .flatMap((m) =>
        m.times.map((time) => {
          const event = state.medicineDoses.find(
            (d) => d.scheduleId === m.id && d.scheduledDate === today && d.scheduledTime === time
          );
          return {
            schedule: m,
            time,
            status: event?.status ?? "pending",
          };
        })
      )
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [profileMeds, state.medicineDoses, today, nowWeekday]);

  const medsTakenCount = todayDoseSlots.filter((s) => s.status === "taken").length;
  const lowStockMeds = profileMeds.filter((m) => m.stockQuantity <= m.refillThreshold);

  const profileActivities = useMemo(
    () => state.activityLogs.filter((a) => a.profileId === activeProfile.id),
    [state.activityLogs, activeProfile.id]
  );

  const todayActivityMins = useMemo(
    () =>
      profileActivities
        .filter((a) => formatDateISO(new Date(a.performedAt)) === today)
        .reduce((sum, a) => sum + a.durationMinutes, 0),
    [profileActivities, today]
  );

  const todayEstCalories = useMemo(
    () =>
      profileActivities
        .filter((a) => formatDateISO(new Date(a.performedAt)) === today)
        .reduce((sum, a) => sum + (a.estimatedCalories ?? 0), 0),
    [profileActivities, today]
  );

  const weeklyChartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(`${todayISO}T00:00:00`);
      d.setDate(d.getDate() - i);
      const iso = formatDateISO(d);
      const ml = profileWaterLogs
        .filter((w) => formatDateISO(new Date(w.loggedAt)) === iso)
        .reduce((sum, w) => sum + w.amountMl, 0);
      const mins = profileActivities
        .filter((a) => formatDateISO(new Date(a.performedAt)) === iso)
        .reduce((sum, a) => sum + a.durationMinutes, 0);
      days.push({
        label: formatShortDate(iso),
        waterMl: ml,
        activityMin: mins,
      });
    }
    return days;
  }, [profileWaterLogs, profileActivities, todayISO]);

  // Gentle consistency days count (last 7 days with any check-in)
  const activeDaysThisWeek = weeklyChartData.filter((d) => d.waterMl > 0 || d.activityMin > 0).length;

  const cards = activeProfile.dashboardCards;
  const encouragement = getGentleEncouragement(
    activeProfile,
    profileWaterLogs.filter((w) => formatDateISO(new Date(w.loggedAt)) === today).length,
    medsTakenCount,
    todayActivityMins
  );

  const isSimplified = state.accessibility.uiMode === "simplified";

  if (compact) return <MobileHome water={todayWaterMl} minutes={todayActivityMins}
    kcal={todayEstCalories} taken={medsTakenCount} scheduled={todayDoseSlots.length} />;

  const cardToggleItems: { key: keyof DashboardCardPrefs; label: string }[] = [
    { key: "water", label: "Hydration card" },
    { key: "medicines", label: "Medicine routines" },
    { key: "activity", label: "Activity duration" },
    ...(policy.allowCalorieEstimate ? [{ key: "calories" as const, label: "Estimated calories (adult)" }] : []),
    { key: "weeklyChart", label: "Weekly progress chart" },
    { key: "reminders", label: "Upcoming reminders" },
    { key: "achievements", label: "Gentle milestones" },
  ];

  return (
    <div className="dashboard space-y-7">
      {/* Greeting Header */}
      <div className="day-header flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-[var(--aq-primary)]">{formatShortDate(todayISO)}</span>
            {activeProfile.guardianManaged && <Badge variant="teal">Parent/Guardian Managed</Badge>}
            {isSimplified && <Badge variant="slate">Simplified View</Badge>}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--aq-navy)]">
            {t.greetings[greetingKey]}, {firstName}
          </h1>
          <p className="text-sm text-[var(--aq-muted)]">{encouragement}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCustomizeOpen((v) => !v)}
            aria-expanded={customizeOpen}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t.dashboard.customizeCards}
          </Button>
          <Button asChild size="sm">
            <Link href="/water?photo=1">
              <Camera className="h-4 w-4" />
              {t.dashboard.logWaterPhoto}
            </Link>
          </Button>
        </div>
      </div>

      {/* Customize Cards Drawer */}
      {customizeOpen && (
        <Card className="p-4 bg-[var(--aq-surface-muted)]">
          <p className="text-sm font-bold text-[var(--aq-navy)] mb-3">
            Choose which cards appear on {firstName}&apos;s dashboard
          </p>
          <div className="flex flex-wrap gap-3">
            {cardToggleItems.map((item) => (
              <label
                key={item.key}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--aq-surface)] border border-[var(--aq-border)] text-xs font-semibold cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={cards[item.key]}
                  onChange={(e) =>
                    updateDashboardCards(activeProfile.id, { [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0891b2]"
                />
                {item.label}
              </label>
            ))}
          </div>
        </Card>
      )}

      {/* Fluid restriction / doctor guidance banner when set */}
      {activeProfile.fluidRestrictionNote && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 dark:bg-amber-950/40 dark:border-amber-800 px-4 py-3 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <span>
            <strong>Doctor-advised hydration note:</strong> {activeProfile.fluidRestrictionNote}
          </span>
        </div>
      )}

      {/* Quick Actions Bar */}
      <div className="quick-actions grid grid-cols-2 md:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            if (!addWaterLog({ amountMl: 250, source: "quick_add", note: "Quick add from dashboard" })) return;
            toast("Logged +250 ml", "Hydration updated for " + firstName + ".");
          }}
          className="aq-card rounded-2xl p-4 flex items-center gap-3 text-left hover:border-[#0891b2] transition cursor-pointer"
        >
          <span className="h-10 w-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center shrink-0">
            <Plus className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--aq-navy)]">+250 ml</p>
            <p className="text-xs text-[var(--aq-muted)]">Log water</p>
          </div>
        </button>

        <Link
          href="/water?photo=1"
          className="aq-card rounded-2xl p-4 flex items-center gap-3 hover:border-[#0891b2] transition"
        >
          <span className="h-10 w-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
            <Camera className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--aq-navy)]">Photo log</p>
            <p className="text-xs text-[var(--aq-muted)]">Add evidence</p>
          </div>
        </Link>

        <Link
          href="/medicines"
          className="aq-card rounded-2xl p-4 flex items-center gap-3 hover:border-[#0891b2] transition"
        >
          <span className="h-10 w-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <Pill className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--aq-navy)]">Medicines</p>
            <p className="text-xs text-[var(--aq-muted)]">
              {medsTakenCount}/{todayDoseSlots.length} done
            </p>
          </div>
        </Link>

        <Link
          href="/activity"
          className="aq-card rounded-2xl p-4 flex items-center gap-3 hover:border-[#0891b2] transition"
        >
          <span className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Activity className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--aq-navy)]">Activity</p>
            <p className="text-xs text-[var(--aq-muted)]">{todayActivityMins} min today</p>
          </div>
        </Link>
      </div>

      {/* Main Summary Cards */}
      <div className={`summary-grid grid grid-cols-1 ${isSimplified ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-[1.24fr_1fr_1fr]"} gap-5`}>
        {cards.water && (
          <Card className="flex flex-col justify-between">
            <CardHeader className="flex-row items-center justify-between space-y-0 mb-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-[#0891b2]" />
                  {t.dashboard.waterProgress}
                </CardTitle>
                <CardDescription>
                  {activeProfile.waterGoalSource === "doctor_advised"
                    ? "Doctor-advised target"
                    : activeProfile.waterGoalSource === "user_defined"
                    ? "Personal target"
                    : "Daily water log"}
                </CardDescription>
              </div>
              <Link href="/water" className="text-xs font-semibold text-[#0891b2] hover:underline">
                Details →
              </Link>
            </CardHeader>
            <div className="flex items-center gap-3 py-2">
              <WaterBottle currentMl={todayWaterMl} goalMl={activeProfile.waterGoalMl} />
              <div className="space-y-2 flex-1 min-w-0">
                <p className="font-display text-3xl font-extrabold text-[var(--aq-navy)] tabular-nums">
                  {todayWaterMl} <span className="text-base font-semibold text-[var(--aq-muted)]">ml</span>
                </p>
                <HydrationProgress amount={todayWaterMl} goal={activeProfile.waterGoalMl} limit={activeProfile.waterGoalSource==="doctor_advised" || !!activeProfile.fluidRestrictionNote}/>
                {activeProfile.waterGoalMl ? (
                  <p className="text-xs text-[var(--aq-muted)]">
                    of {activeProfile.waterGoalMl} ml today
                  </p>
                ) : (
                  <p className="text-xs text-[var(--aq-muted)]">
                    Set a personal or doctor-advised target anytime.
                  </p>
                )}
                <div className="flex gap-2 flex-wrap pt-1">
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!addWaterLog({ amountMl: 200, source: "quick_add" })) return;
                      toast("Added 200 ml");
                    }}
                  >
                    +200 ml
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!addWaterLog({ amountMl: 500, source: "quick_add" })) return;
                      toast("Added 500 ml");
                    }}
                  >
                    +500 ml
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {cards.medicines && (
          <Card className="flex flex-col">
            <CardHeader className="flex-row items-center justify-between space-y-0 mb-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-teal-700 dark:text-teal-400" />
                  {t.dashboard.medicinesToday}
                </CardTitle>
                <CardDescription>
                  {medsTakenCount} of {todayDoseSlots.length} doses taken
                </CardDescription>
              </div>
              <Link href="/medicines" className="text-xs font-semibold text-[#0891b2] hover:underline">
                Manage →
              </Link>
            </CardHeader>

            {todayDoseSlots.length > 0 && <div className="dose-track mb-3" aria-hidden="true">
              {todayDoseSlots.map(slot=><span key={slot.schedule.id+slot.time} data-dose={slot.status}/>)}
            </div>}
            {todayDoseSlots.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-2">
                <p className="text-sm text-[var(--aq-muted)]">No doses scheduled today.</p>
                <Button asChild size="sm" variant="outline">
                  <Link href="/medicines">Add Schedule</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {todayDoseSlots.slice(0, 4).map((slot) => {
                  const taken = slot.status === "taken";
                  return (
                    <div
                      key={`${slot.schedule.id}-${slot.time}`}
                      className="rounded-xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/70 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--aq-navy)] truncate">
                          {slot.schedule.name}
                        </p>
                        <p className="text-xs text-[var(--aq-muted)] flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {formatTime12h(slot.time)} · {slot.schedule.dosage}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={taken ? "teal" : "outline"}
                        onClick={() => {
                          recordMedicineDose(
                            slot.schedule.id,
                            slot.time,
                            taken ? "pending" : "taken"
                          );
                          toast(
                            taken ? "Marked pending" : "Routine marked taken",
                            `${slot.schedule.name} · ${formatTime12h(slot.time)}`
                          );
                        }}
                      >
                        {taken ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Taken
                          </>
                        ) : (
                          "Mark taken"
                        )}
                      </Button>
                    </div>
                  );
                })}
                {lowStockMeds.length > 0 && (
                  <Link
                    href="/medicines?tab=refills"
                    className="block rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200"
                  >
                    {lowStockMeds.length} item(s) near refill threshold →
                  </Link>
                )}
              </div>
            )}
          </Card>
        )}

        {cards.activity && (
          <Card className="flex flex-col justify-between">
            <CardHeader className="flex-row items-center justify-between space-y-0 mb-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                  {t.dashboard.activityDuration}
                </CardTitle>
                <CardDescription>
                  {activeProfile.ageGroup === "child" || activeProfile.ageGroup === "teen"
                    ? "Joyful movement & participation"
                    : "Comfortable everyday movement"}
                </CardDescription>
              </div>
              <Link href="/activity" className="text-xs font-semibold text-[#0891b2] hover:underline">
                Log →
              </Link>
            </CardHeader>

            <div className="space-y-4 py-2">
              <div>
                <p className="font-display text-4xl font-extrabold text-[var(--aq-navy)] tabular-nums">
                  {todayActivityMins} <span className="text-base font-semibold text-[var(--aq-muted)]">min</span>
                </p>
                <p className="text-xs text-[var(--aq-muted)] mt-1">
                  Rest whenever you feel unwell, tired, or injured.
                </p>
              </div>

              {!isSimplified && weeklyChartData.some(day=>day.activityMin>0) && (
                <div aria-label="Last seven days of movement" className="mini-week">
                  {weeklyChartData.map(day=><div key={day.label} title={day.label + " - " + day.activityMin + " min"}>
                    <span style={{height: Math.max(5, 100 * day.activityMin / Math.max(1,...weeklyChartData.map(d=>d.activityMin))) + "%"}}/>
                    <span className="sr-only">{day.label}, {day.activityMin} min</span>
                  </div>)}
                </div>
              )}
              {policy.allowCalorieEstimate && cards.calories ? (
                <div className="rounded-xl bg-[var(--aq-surface-muted)] border border-[var(--aq-border)] p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <Flame className="h-4 w-4 text-amber-600" />
                    <span className="text-[var(--aq-muted)]">Estimated expenditure*</span>
                  </div>
                  <span className="font-bold text-sm text-[var(--aq-navy)]">
                    ~{todayEstCalories} kcal
                  </span>
                </div>
              ) : (
                <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900 p-3 text-xs text-teal-900 dark:text-teal-200">
                  Every kind of movement counts.
                </div>
              )}
              {policy.allowCalorieEstimate && cards.calories && (
                <p className="text-[11px] text-[var(--aq-muted)]">
                  *MET-based estimate only; actual energy expenditure varies.
                </p>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Weekly Progress Chart & Upcoming Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {cards.weeklyChart && !isSimplified && (
          <Card className="lg:col-span-7">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>{t.dashboard.weeklyProgress}</CardTitle>
                <CardDescription>Water logged over the last 7 days</CardDescription>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link href="/analytics">
                  Full report <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <div className="h-60 w-full">
              {!weeklyChartData.some(day=>day.waterMl>0) ? <div className="empty-chart"><Droplets/>Log water to start your weekly chart.</div> : <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="waterBars" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#17c4e3"/><stop offset="1" stopColor="#0876ce"/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--aq-border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "var(--aq-muted)", fontSize: 12 }} />
                  <YAxis tick={{ fill: "var(--aq-muted)", fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--aq-surface)",
                      borderColor: "var(--aq-border)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="waterMl" name="Water (ml)" maxBarSize={38} fill="url(#waterBars)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>}
            </div>
          </Card>
        )}

        {cards.reminders && (
          <Card className={cards.weeklyChart && !isSimplified ? "lg:col-span-5" : "lg:col-span-12"}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-[#0891b2]" />
                  {t.dashboard.upcomingReminders}
                </CardTitle>
                <CardDescription>Respects your quiet hours &amp; snooze settings</CardDescription>
              </div>
              <Link href="/reminders" className="text-xs font-semibold text-[#0891b2] hover:underline">
                Configure →
              </Link>
            </CardHeader>
            <div className="space-y-2.5">
              {todayDoseSlots
                .filter(s => s.status === "pending" || s.status === "snoozed")
                .slice(0, 3)
                .map((slot) => (
                  <div
                    key={`rem-${slot.schedule.id}-${slot.time}`}
                    className="rounded-xl bg-[var(--aq-surface-muted)] p-3 flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="font-semibold text-[var(--aq-navy)] truncate">
                      {slot.schedule.name}
                    </span>
                    <Badge variant="default">{formatTime12h(slot.time)}</Badge>
                  </div>
                ))}
              {activeProfile.preferredReminderTimes.slice(0, 2).map((tm) => (
                <div
                  key={tm}
                  className="rounded-xl border border-[var(--aq-border)] p-3 flex items-center justify-between text-sm"
                >
                  <span className="text-[var(--aq-muted)]">Gentle wellness check-in</span>
                  <span className="font-semibold text-[var(--aq-navy)]">{formatTime12h(tm)}</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Gentle Milestones (optional & disableable) */}
      {cards.achievements && state.accessibility.rewardsEnabled && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-700 dark:text-teal-400" />
                {t.dashboard.gentleWins}
              </CardTitle>
              <CardDescription>
                Notice the small things you did for yourself. Rest days count too.
              </CardDescription>
            </div>
            <Link href="/settings" className="text-xs font-semibold text-[var(--aq-muted)] hover:underline">
              Hide rewards
            </Link>
          </CardHeader>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                icon: Droplets,
                title: `${activeDaysThisWeek} ${activeDaysThisWeek === 1 ? "day" : "days"} this week`,
                desc: "Every day you check in supports steady habits.",
                active: activeDaysThisWeek >= 1,
              },
              {
                icon: Heart,
                title: "Routine care",
                desc: `${medsTakenCount} ${medsTakenCount === 1 ? "dose" : "doses"} logged today.`,
                active: medsTakenCount > 0,
              },
              {
                icon: todayActivityMins >= 15 ? Sun : Leaf,
                title: todayActivityMins >= 15 ? "Joyful movement" : "Rest is welcome",
                desc:
                  todayActivityMins >= 15
                    ? `${todayActivityMins} min of activity logged today.`
                    : "Listen to your body — move only when ready.",
                active: true,
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title + String(b.active)} data-earned={b.active}
                  className="rounded-2xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/60 p-4 flex items-start gap-3"
                >
                  <span className="h-9 w-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--aq-navy)]">{b.title}</p>
                    <p className="text-xs text-[var(--aq-muted)] mt-0.5">{b.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
