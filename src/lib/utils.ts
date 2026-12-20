import type { WorkspaceState } from "./types";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatShortDate(iso: string): string {
  const dt = new Date(iso.includes("T") ? iso : `${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, "0")} ${period}`;
}

export function getGreeting(hour: number = new Date().getHours()): "morning" | "afternoon" | "evening" {
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - feet * 12);
  if (inches === 12) return { feet: feet + 1, inches: 0 };
  return { feet, inches };
}

export function ftInToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.20462) * 10) / 10;
}

export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function downloadCSV(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const text = val == null ? "" : String(val);
    // Spreadsheet programs can interpret profile names as formulas.
    const str = typeof val === "string" && /^\s*[=+@-]/.test(text) ? "'" + text : text;
    if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function wellnessSummary(
  state: Pick<WorkspaceState, "waterLogs" | "activityLogs" | "medicineDoses">,
  profileId: string, today: string, days: 7 | 14 | 30, includeCalories: boolean
) {
  const series = Array.from({length: days}, (_, index) => {
    const day = new Date(today + "T00:00:00");
    day.setDate(day.getDate() + index + 1 - days);
    const date = formatDateISO(day);
    return { date, label: formatShortDate(date), waterMl: 0, waterEntries: 0, activityMin: 0, estKcal: 0 };
  });
  const byDay = new Map(series.map(row => [row.date, row]));
  for (const log of state.waterLogs) {
    if (log.profileId !== profileId) continue;
    const row = byDay.get(formatDateISO(new Date(log.loggedAt)));
    if (row) { row.waterMl += log.amountMl; row.waterEntries++; }
  }
  for (const log of state.activityLogs) {
    if (log.profileId !== profileId) continue;
    const row = byDay.get(formatDateISO(new Date(log.performedAt)));
    if (!row) continue;
    row.activityMin += log.durationMinutes;
    if (includeCalories) row.estKcal += log.estimatedCalories ?? 0;
  }
  const doseEvents = state.medicineDoses.filter(d =>
    d.profileId === profileId && byDay.has(d.scheduledDate));
  return { series, doseEvents,
    totalWater: series.reduce((sum, row) => sum + row.waterMl, 0),
    totalActivity: series.reduce((sum, row) => sum + row.activityMin, 0),
    totalEstKcal: series.reduce((sum, row) => sum + row.estKcal, 0),
    takenDoses: doseEvents.filter(d => d.status === "taken").length
  };
}
