"use client";

import React, { useRef, useState } from "react";
import { Watch, Upload, Info, CheckCircle2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ActivityIntensity, ActivityType } from "@/lib/types";

const VALID_TYPES: ActivityType[] = [
  "walking",
  "running",
  "cycling",
  "gym",
  "yoga",
  "swimming",
  "sports",
  "dancing",
  "movement",
  "other",
];

export default function WearablesPage() {
  const { activeProfile, addActivityLog, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importCount, setImportCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCsvImport(file: File | undefined) {
    if (!file) return;
    setError(null);
    setImportCount(null);
    try {
      if (file.size > 1000000) return setError("Choose a CSV file smaller than 1 MB.");
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setError("CSV needs a header row and at least one data row (type,duration_minutes,intensity,date,notes).");
        return;
      }
      const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
      const typeIdx = header.indexOf("type");
      const durIdx = header.indexOf("duration_minutes");
      const intIdx = header.indexOf("intensity");
      const dateIdx = header.indexOf("date");
      const noteIdx = header.indexOf("notes");

      if (durIdx === -1) {
        setError("Missing required column: duration_minutes.");
        return;
      }

      let imported = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        const rawType = (cols[typeIdx] ?? "movement").toLowerCase() as ActivityType;
        const type = VALID_TYPES.includes(rawType) ? rawType : "other";
        const mins = Math.round(Number(cols[durIdx]));
        if (!Number.isFinite(mins) || mins < 1 || mins > 720) continue;
        const rawInt = (cols[intIdx] ?? "moderate").toLowerCase();
        const intensity: ActivityIntensity =
          rawInt === "light" || rawInt === "vigorous" ? rawInt : "moderate";
        const rawDate = cols[dateIdx];
        const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);
        const dt = rawDate ? new Date(dayOnly ? rawDate+"T00:00:00" : rawDate) : new Date();
        if (Number.isNaN(dt.getTime()) || (dayOnly && dt.getDate()!==Number(rawDate.slice(-2)))) continue;
        addActivityLog({
          type,
          durationMinutes: mins,
          intensity,
          performedAt: dt.toISOString(),
          notes: noteIdx >= 0 ? cols[noteIdx] || "Imported from CSV" : "Imported from CSV",
          source: "csv_import",
          estimatedCalories: null,
          metValue: null,
        });
        imported += 1;
      }
      if (!imported) return setError("No valid activity rows. Check dates and durations.");
      setImportCount(imported);
      toast(`Imported ${imported} activity row(s)`, `Added to ${activeProfile.fullName}.`);
    } catch {
      setError("Could not parse CSV file.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
          Wearables &amp; Data Import
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-1">
          Modular adapter architecture — manual logging and real CSV import today, zero fake wearable syncing.
        </p>
      </div>

      <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900 bg-cyan-50/70 dark:bg-cyan-950/30 p-4 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#0891b2]" />
        <span>
          Live watch connections are unavailable. You can still import activity from a file.
        </span>
      </div>

      <Card className="space-y-4">
        <CardHeader className="mb-1">
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-teal-700" /> Import Activity CSV
          </CardTitle>
          <CardDescription>
            Expected columns: <code>type,duration_minutes,intensity,date,notes</code>
          </CardDescription>
        </CardHeader>

        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={e=>{void handleCsvImport(e.target.files?.[0]); e.target.value="";}}
        />

        <div className="rounded-2xl border border-dashed border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/60 p-6 text-center space-y-3">
          <p className="text-xs text-[var(--aq-muted)] font-mono">
            walking,30,moderate,2026-12-19,Evening park walk
          </p>
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Choose CSV File
          </Button>
          {error && <p role="alert" className="text-xs text-rose-700 font-medium">{error}</p>}
          {importCount !== null && (
            <p className="text-xs text-teal-800 dark:text-teal-300 font-semibold flex items-center justify-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Successfully imported {importCount} entry(ies).
            </p>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { name: "Apple Health (Export)", status: "Future adapter", desc: "Planned via user-chosen file import when enabled." },
          { name: "Android Health Connect", status: "Future adapter", desc: "Requires native wrapper & explicit OS permissions." },
          { name: "Open Fitness CSV", status: "Available now", desc: "Import standard activity CSV files directly in your browser." },
        ].map((item) => (
          <Card key={item.name} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Watch className="h-5 w-5 text-[#0891b2]" />
              <Badge variant={item.status === "Available now" ? "teal" : "slate"}>
                {item.status}
              </Badge>
            </div>
            <h3 className="font-display font-bold text-[var(--aq-navy)]">{item.name}</h3>
            <p className="text-xs text-[var(--aq-muted)] leading-relaxed">{item.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
