"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Pill,
  Plus,
  Check,
  Clock,
  Trash2,
  Package,
  AlertTriangle,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { medicineScheduleSchema } from "@/lib/validation";
import { useApp } from "@/lib/store";
import { formatShortDate, formatTime12h } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { MedicineDoseStatus, MedicineSchedule } from "@/lib/types";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

const STATUS_BADGE: Record<MedicineDoseStatus, { label: string; variant: "teal" | "default" | "amber" | "rose" | "slate" }> = {
  taken: { label: "Taken", variant: "teal" },
  pending: { label: "Pending", variant: "slate" },
  skipped: { label: "Skipped", variant: "amber" },
  missed: { label: "Missed", variant: "rose" },
  snoozed: { label: "Snoozed", variant: "default" },
};

export default function MedicinesPage() {
  const {
    state,
    activeProfile,
    todayISO,
    nowWeekday,
    addMedicineSchedule,
    updateMedicineSchedule,
    deleteMedicineSchedule,
    adjustMedicineStock,
    recordMedicineDose,
    toast,
  } = useApp();

  const today = todayISO;
  const [tab, setTab] = useState<"today" | "schedules" | "refills">("today");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "refills" || t === "schedules") {
      const id = window.setTimeout(() => setTab(t), 0);
      return () => window.clearTimeout(id);
    }
  }, []);
  const [editing,setEditing] = useState<string>();
  const [formOpen, setFormOpen] = useState(false);

  // New medicine form
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState<MedicineSchedule["frequency"]>("daily");
  const [timesStr, setTimesStr] = useState("08:30");
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState("");
  const [instructions, setInstructions] = useState("");
  const [stockQuantity, setStockQuantity] = useState("30");
  const [stockUnit, setStockUnit] = useState("tablets");
  const [refillThreshold, setRefillThreshold] = useState("7");

  const [refillDelta, setRefillDelta] = useState<Record<string, string>>({});

  const schedules = useMemo(
    () => state.medicineSchedules.filter((m) => m.profileId === activeProfile.id),
    [state.medicineSchedules, activeProfile.id]
  );

  const refillLogs = useMemo(
    () =>
      state.refillLogs
        .filter((r) => r.profileId === activeProfile.id)
        .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)),
    [state.refillLogs, activeProfile.id]
  );

  const todaySlots = useMemo(() => {
    const weekday = nowWeekday;
    return schedules
      .filter(
        (m) =>
          m.active && m.startDate <= today && (!m.endDate || m.endDate >= today) &&
          (m.frequency === "daily" ||
            (m.frequency === "specific_days" && m.weekdays.includes(weekday)))
      )
      .flatMap((m) =>
        m.times.map((time) => {
          const ev = state.medicineDoses.find(
            (d) => d.scheduleId === m.id && d.scheduledDate === today && d.scheduledTime === time
          );
          return { schedule: m, time, status: ev?.status ?? ("pending" as MedicineDoseStatus) };
        })
      )
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [schedules, state.medicineDoses, today, nowWeekday]);

  const lowStockCount = schedules.filter((m) => m.stockQuantity <= m.refillThreshold).length;

  function openForm(m?: MedicineSchedule) {
    setEditing(m?.id);
    setName(m?.name ?? "");
    setDosage(m?.dosage ?? "");
    setInstructions(m?.instructions ?? "");
    setFrequency(m?.frequency ?? "daily");
    setTimesStr(m?.times.join(", ") ?? "08:30");
    setWeekdays(m?.weekdays ?? [0,1,2,3,4,5,6]);
    setStartDate(m?.startDate ?? today);
    setEndDate(m?.endDate ?? "");
    setStockQuantity(String(m?.stockQuantity ?? 0));
    setStockUnit(m?.stockUnit ?? "units");
    setRefillThreshold(String(m?.refillThreshold ?? 0));
    setFormOpen(true);
    requestAnimationFrame(()=>document.getElementById("med-name")?.focus());
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const parsedTimes = timesStr.split(",").map(t => t.trim());
    const parsed = medicineScheduleSchema.safeParse({
      name: name.trim(),
      dosage: dosage.trim(),
      frequency,
      times: parsedTimes,
      weekdays,
      startDate,
      endDate: endDate || undefined,
      instructions: instructions.trim() || undefined,
      stockQuantity: Math.max(0, Number(stockQuantity) || 0),
      stockUnit: stockUnit.trim() || "units",
      refillThreshold: Math.max(0, Number(refillThreshold) || 0),
    });
    if (!parsed.success) {
      toast("Check schedule",parsed.error.issues[0].message,"warning");
      return;
    }
    if (editing) updateMedicineSchedule(editing,parsed.data);
    else addMedicineSchedule(parsed.data);
    setName("");
    setDosage("");
    setInstructions("");
    setFormOpen(false);
    toast(editing ? "Medicine schedule updated" : "Medicine schedule added", "Always follow your healthcare professional's directions.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
            Medicines &amp; Refills
          </h1>
          <p className="text-sm text-[var(--aq-muted)] mt-1">
            Check doses and supplies for {activeProfile.fullName}.
          </p>
        </div>
        <Button size="sm" onClick={() => formOpen ? setFormOpen(false) : openForm()}>
          <Plus className="h-4 w-4" /> Add Medicine
        </Button>
      </div>

      {/* Medical safety banner */}
      <div className="rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 p-4 text-xs text-teal-950 dark:text-teal-100 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-teal-700" />
        <span>
          Follow your prescribed schedule. For missed doses, ask a doctor or pharmacist.
        </span>
      </div>

      {/* Add Schedule Form */}
      {formOpen && (
        <Card className="p-6 bg-[var(--aq-surface-muted)]">
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[var(--aq-navy)]">
              {editing ? "Edit medicine schedule" : "New medicine schedule"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="med-name">Medicine name</Label>
                <Input
                  id="med-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter exact name from your label"
                />
              </div>
              <div>
                <Label htmlFor="med-dose">Prescribed dosage</Label>
                <Input
                  id="med-dose"
                  required
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="e.g. 1 tablet"
                />
              </div>
              <div>
                <Label htmlFor="med-freq">Frequency</Label>
                <Select
                  id="med-freq"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as MedicineSchedule["frequency"])}
                >
                  <option value="daily">Daily</option>
                  <option value="specific_days">Selected weekdays</option>
                  <option value="as_needed">As needed</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="med-times">Reminder time(s) (24h, comma-separated)</Label>
                <Input
                  id="med-times"
                  required
                  value={timesStr}
                  onChange={(e) => setTimesStr(e.target.value)}
                  placeholder="08:30, 20:00"
                />
              </div>
            </div>

            {frequency === "specific_days" && (
              <div>
                <Label>Select weekdays</Label>
                <div className="flex gap-2 flex-wrap">
                  {WEEKDAY_LABELS.map((lbl, idx) => {
                    const selected = weekdays.includes(idx);
                    return (
                      <button
                        key={idx} aria-pressed={selected}
                        type="button"
                        onClick={() =>
                          setWeekdays((prev) =>
                            selected ? prev.filter((d) => d !== idx) : [...prev, idx]
                          )
                        }
                        className={`h-11 w-11 rounded-xl text-xs font-bold border cursor-pointer ${
                          selected
                            ? "bg-[#0075a3] text-white border-[#0891b2]"
                            : "bg-[var(--aq-surface)] border-[var(--aq-border)] text-[var(--aq-navy)]"
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <Label htmlFor="med-start">Start date</Label>
                <Input id="med-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="med-end">End date (opt.)</Label>
                <Input id="med-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="med-stock">Current stock</Label>
                <Input id="med-stock" type="number" min={0} value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="med-unit">Unit</Label>
                <Input id="med-unit" value={stockUnit} onChange={(e) => setStockUnit(e.target.value)} placeholder="tablets" />
              </div>
              <div>
                <Label htmlFor="med-thresh">Refill alert at</Label>
                <Input id="med-thresh" type="number" min={0} value={refillThreshold} onChange={(e) => setRefillThreshold(e.target.value)} />
              </div>
            </div>

            <div>
              <Label htmlFor="med-inst">Healthcare professional instructions (optional)</Label>
              <Textarea
                id="med-inst"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Kept verbatim — never auto-translated or altered."
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit">Save Schedule</Button>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {todaySlots.length > 0 && (
        <div className="dose-summary">
          <Pill size={25}/>
          <div className="flex-1">
            <strong>Today&apos;s check-ins</strong>
            <div className="dose-track" aria-hidden="true">
              {todaySlots.map(slot=><span key={slot.schedule.id+slot.time} data-dose={slot.status}/>)}
            </div>
          </div>
          <span>{todaySlots.filter(slot=>slot.status==="taken").length} of {todaySlots.length} taken</span>
        </div>
      )}
      {/* Tabs */}
      <div className="flex gap-2 flex-wrap border-b border-[var(--aq-border)] pb-3">
        {[
          { id: "today", label: `Today (${todaySlots.length})` },
          { id: "schedules", label: `Schedules (${schedules.length})` },
          { id: "refills", label: `Refill Tracker${lowStockCount > 0 ? ` (${lowStockCount} low)` : ""}` },
        ].map((item) => (
          <button
            key={item.id} aria-pressed={tab === item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              tab === item.id
                ? "bg-[#0075a3] text-white"
                : "bg-[var(--aq-surface)] border border-[var(--aq-border)] text-[var(--aq-navy)] hover:bg-[var(--aq-surface-muted)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Today tab */}
      {tab === "today" && (
        <div className="space-y-3">
          {todaySlots.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--aq-muted)]">
              <Pill className="mx-auto mb-3" size={28}/>No doses scheduled for today.
              {!formOpen && <Button className="mt-4 mx-auto flex" variant="outline" onClick={()=>openForm()}>Add medicine</Button>}
            </Card>
          ) : (
            todaySlots.map((slot) => {
              const info = STATUS_BADGE[slot.status];
              return (
                <Card key={`${slot.schedule.id}-${slot.time}`} data-dose={slot.status} className="dose-card p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-[var(--aq-surface-muted)] text-[#0891b2] flex items-center justify-center shrink-0">
                      <Pill className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display font-bold text-[var(--aq-navy)]">
                          {slot.schedule.name}
                        </h3>
                        <Badge variant={info.variant}>{info.label}</Badge>
                      </div>
                      <p className="text-xs text-[var(--aq-muted)] mt-0.5 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime12h(slot.time)} · {slot.schedule.dosage} · {slot.schedule.stockQuantity} {slot.schedule.stockUnit} left
                      </p>
                      {slot.schedule.instructions && (
                        <p className="text-xs text-[var(--aq-muted)] mt-1">
                          {slot.schedule.instructions}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["taken", "snoozed", "skipped", "missed"] as MedicineDoseStatus[]).map((st) => (
                      <Button
                        key={st} aria-pressed={slot.status === st}
                        size="sm"
                        variant={slot.status === st ? (st === "taken" ? "teal" : "default") : "outline"}
                        onClick={() => {
                          recordMedicineDose(slot.schedule.id, slot.time, st);
                          toast(`Marked ${st}`, `${slot.schedule.name} · ${formatTime12h(slot.time)}`);
                        }}
                      >
                        {st === "taken" && <Check className="h-3.5 w-3.5" />}
                        <span className="capitalize">{st}</span>
                      </Button>
                    ))}
                    {slot.status !== "pending" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Reset to pending"
                        onClick={() => recordMedicineDose(slot.schedule.id, slot.time, "pending")}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* All schedules */}
      {tab === "schedules" && !schedules.length && <Card className="text-center">Add your first medicine to see its schedule here.</Card>}
      {tab === "schedules" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {schedules.map((m) => (
            <Card key={m.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-[var(--aq-navy)]">{m.name}</h3>
                  <p className="text-xs text-[var(--aq-muted)]">{m.dosage} · {m.frequency.replace("_", " ")}</p>
                </div>
                <Button size="sm" variant="outline" aria-label={"Edit "+m.name} onClick={()=>openForm(m)}>Edit</Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete ${m.name}`}
                  onClick={() => {
                    deleteMedicineSchedule(m.id);
                    toast("Schedule removed", undefined, "info");
                  }}
                >
                  <Trash2 className="h-4 w-4 text-rose-700" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {m.times.map((tm) => (
                  <Badge key={tm} variant="default">{formatTime12h(tm)}</Badge>
                ))}
              </div>
              {m.instructions && (
                <p className="text-xs text-[var(--aq-muted)]">{m.instructions}</p>
              )}
              <p className="text-[11px] text-[var(--aq-muted)]">
                Start: {formatShortDate(m.startDate)}
                {m.endDate ? ` · End: ${formatShortDate(m.endDate)}` : ""}
              </p>
            </Card>
          ))}
        </div>
      )}

      {/* Refill Tracker */}
      {tab === "refills" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedules.map((m) => {
              const low = m.stockQuantity <= m.refillThreshold;
              const pct = Math.min(100, Math.round((m.stockQuantity / Math.max(m.refillThreshold * 3, 20)) * 100));
              return (
                <Card key={m.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                          low ? "bg-amber-100 text-amber-800" : "bg-teal-100 text-teal-800"
                        }`}
                      >
                        {low ? <AlertTriangle className="h-5 w-5" /> : <Package className="h-5 w-5" />}
                      </span>
                      <div>
                        <h3 className="font-display font-bold text-[var(--aq-navy)]">{m.name}</h3>
                        <p className="text-xs text-[var(--aq-muted)]">
                          {m.stockQuantity} {m.stockUnit} left · alert at ≤ {m.refillThreshold}
                        </p>
                      </div>
                    </div>
                    {low && <Badge variant="amber">Refill soon</Badge>}
                  </div>
                  <div className="h-2 rounded-full bg-[var(--aq-surface-muted)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${low ? "bg-amber-500" : "bg-teal-600"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Input
                      type="number"
                      aria-label={`Stock adjustment for ${m.name}`}
                      placeholder="+/- qty (e.g. 30)"
                      className="h-9 text-xs"
                      value={refillDelta[m.id] ?? ""}
                      onChange={(e) => setRefillDelta((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        const d = Number(refillDelta[m.id]);
                        if (!Number.isFinite(d) || d === 0 || m.stockQuantity+d<0 || m.stockQuantity+d>10000) {
                          toast("Check quantity", "Enter a change that leaves between 0 and 10,000 units.", "warning");
                          return;
                        }
                        adjustMedicineStock(m.id, d, d > 0 ? "Manual refill added" : "Manual stock adjustment");
                        setRefillDelta((prev) => ({ ...prev, [m.id]: "" }));
                        toast("Stock updated", `${m.name} inventory adjusted by ${d > 0 ? "+" : ""}${d}.`);
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Refill &amp; Inventory History</CardTitle>
              <CardDescription>Manual stock updates stay under your control — no auto-ordering.</CardDescription>
            </CardHeader>
            {refillLogs.length === 0 ? (
              <p className="text-sm text-[var(--aq-muted)]">No refill updates recorded yet.</p>
            ) : (
              <div className="divide-y divide-[var(--aq-border)] text-sm">
                {refillLogs.map((r) => {
                  const med = schedules.find((m) => m.id === r.scheduleId);
                  return (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[var(--aq-navy)]">
                          {med?.name ?? "Medicine"} · {r.deltaQuantity > 0 ? `+${r.deltaQuantity}` : r.deltaQuantity}
                        </p>
                        <p className="text-xs text-[var(--aq-muted)]">
                          {r.reason} · {formatShortDate(r.recordedAt)}
                        </p>
                      </div>
                      <Badge variant="slate">Now {r.resultingStock}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
