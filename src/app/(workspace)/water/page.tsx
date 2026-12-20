"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Droplets,
  Camera,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  ShieldCheck,
  ShieldAlert,
  Image as ImageIcon,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { allowed } from "@/lib/cloud";
import { HydrationProgress } from "@/components/hydration-progress";
import { useApp } from "@/lib/store";
import { getAgePolicy } from "@/lib/age-adaptive";
import { compressAndStripPhoto, formatBytes } from "@/lib/image-utils";
import { formatDateISO, formatShortDate, generateId } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { WaterBottle } from "@/components/shared/water-bottle";
import type { WaterLog, WaterPhotoRecord, WellnessProfile } from "@/lib/types";

import { createClient } from "@/lib/supabase/client";

function PrivatePhoto({photo}: {photo: WaterPhotoRecord}) {
  const container = useRef<HTMLSpanElement>(null);
  const [source,setSource] = useState(photo.previewDataUrl);
  const [failed,setFailed] = useState(false);
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    const path = photo.storagePath;
    if (!path || !container.current) return;
    let disposed = false;
    let url = "";
    async function download(key:string) {
      try {
        const {data} = await createClient().storage.from("water-photos").download(key);
        if (disposed) return;
        if (!data || !data.type.startsWith("image/")) throw Error();
        url = URL.createObjectURL(data);
        setSource(url);
      } catch {
        if (!disposed) setFailed(true);
      }
    }
    const observer = new IntersectionObserver(entries=>{
      if (!disposed && entries.some(entry=>entry.isIntersecting)) {
        observer.disconnect();
        void download(path);
      }
    },{rootMargin:"600px"});
    observer.observe(container.current);
    return () => {
      disposed=true;
      observer.disconnect();
      if(url) URL.revokeObjectURL(url);
    };
  },[photo.storagePath,retry]);
  return <span ref={container} className="block min-h-14">
    {source ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={source} alt={photo.type+" water container photo"} className="h-14 w-14 rounded-lg object-cover border border-[var(--aq-border)]"/>
    ) : failed ? <button type="button" className="underline" onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Retry photo</button>
      : <span className="text-sm">Loading photo...</span>}
  </span>;
}

export default function WaterPage() {
  const {
    state,
    activeProfile,
    todayISO,
    addWaterLog,
    updateWaterLog,
    deleteWaterLog,
    updateProfile,
    toast,
  } = useApp();

  const policy = getAgePolicy(activeProfile.ageGroup);
  const today = todayISO;

  const [customMl, setCustomMl] = useState("300");
  const [customNote, setCustomNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");

  // Goal editor state
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalSource, setGoalSource] = useState<WellnessProfile["waterGoalSource"]>(
    activeProfile.waterGoalSource
  );
  const [goalMl, setGoalMl] = useState(activeProfile.waterGoalMl ? String(activeProfile.waterGoalMl) : "");
  const [fluidNote, setFluidNote] = useState(activeProfile.fluidRestrictionNote ?? "");

  // Photo-supported logging workflow state
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("photo") === "1") {
      const id = window.setTimeout(() => setPhotoModalOpen(true), 0);
      return () => window.clearTimeout(id);
    }
  }, []);
  const [containerCapacity, setContainerCapacity] = useState("500");
  const [consumedAmount, setConsumedAmount] = useState("350");
  const [photoNote, setPhotoNote] = useState("");
  const [beforePhoto, setBeforePhoto] = useState<WaterPhotoRecord | null>(null);
  const [afterPhoto, setAfterPhoto] = useState<WaterPhotoRecord | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const beforeInputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);

  const dialog = useRef<HTMLDialogElement>(null);
  const photosAllowed = activeProfile.ageYears >= 18 &&
    (state.mode === "demo" || allowed(state, "photo_storage"));
  useEffect(() => {
    const modal = dialog.current;
    if (!photoModalOpen || !modal) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      document.body.style.overflow = previous;
      modal.close();
    };
  }, [photoModalOpen]);

  const profileLogs = useMemo(
    () =>
      state.waterLogs
        .filter((w) => w.profileId === activeProfile.id)
        .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt)),
    [state.waterLogs, activeProfile.id]
  );

  const todayLogs = profileLogs.filter((w) => formatDateISO(new Date(w.loggedAt)) === today);
  const todayTotalMl = todayLogs.reduce((sum, w) => sum + w.amountMl, 0);

  function handleQuickAdd(amountMl: number) {
    if (!addWaterLog({
      amountMl,
      source: "quick_add",
      note: activeProfile.guardianManaged ? "Logged by parent/guardian" : undefined,
    })) return;
    toast(`Logged +${amountMl} ml`, "Self-reported hydration updated.");
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = Math.round(Number(customMl));
    if (!Number.isFinite(val) || val < 10 || val > 3000) {
      toast("Check quantity", "Enter an amount between 10 ml and 3,000 ml.", "warning");
      return;
    }
    if (!addWaterLog({
      amountMl: val,
      source: "custom",
      note: customNote.trim() || undefined,
    })) return;
    setCustomNote("");
    toast(`Logged ${val} ml`, "Added to today's hydration log.");
  }

  async function handlePhotoPick(file: File | undefined, slot: "before" | "after") {
    if (!file || !photosAllowed || processingPhoto) return;
    setPhotoError(null);
    setProcessingPhoto(true);
    try {
      const processed = await compressAndStripPhoto(file);
      const record: WaterPhotoRecord = {
        id: generateId("ph"),
        type: slot === "before" ? (afterPhoto ? "before" : "single") : "after",
        previewDataUrl: processed.previewDataUrl,
        containerCapacityMl: Math.max(50, Number(containerCapacity) || 500),
        fileName: processed.fileName,
        sizeBytes: processed.compressedBytes,
        metadataStripped: processed.metadataStripped,
        uploadedAt: new Date().toISOString(),
      };
      if (slot === "before") setBeforePhoto(record);
      else setAfterPhoto(record);
      toast(
        "Photo ready",
        `Compressed from ${formatBytes(processed.originalBytes)} to ${formatBytes(processed.compressedBytes)}.`,
        "info"
      );
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      setProcessingPhoto(false);
    }
  }

  function savePhotoLog(e: React.FormEvent) {
    e.preventDefault();
    if (processingPhoto) return;
    const amount = Math.round(Number(consumedAmount));
    const capacity = Math.round(Number(containerCapacity));
    if (!Number.isFinite(amount) || amount < 10 || amount > 3000) {
      setPhotoError("Please enter a consumed quantity between 10 ml and 3,000 ml.");
      return;
    }
    if (!Number.isFinite(capacity) || capacity < 50 || capacity > 5000) {
      setPhotoError("Please enter a valid container capacity (50–5,000 ml).");
      return;
    }

    if (state.mode === "supabase" && (beforePhoto || afterPhoto) &&
        (activeProfile.ageYears < 18 || !allowed(state,"photo_storage"))) {
      setPhotoError("Photos require an adult profile and photo consent in Privacy.");
      return;
    }
    const photos: WaterPhotoRecord[] = [];
    if (beforePhoto) photos.push({ ...beforePhoto, type: afterPhoto ? "before" : "single", containerCapacityMl: capacity });
    if (afterPhoto) photos.push({ ...afterPhoto, type: "after", containerCapacityMl: capacity });

    if (!addWaterLog({
      amountMl: amount,
      source: photos.length > 0 ? "photo_supported" : "custom",
      containerCapacityMl: capacity,
      note: photoNote.trim() || undefined,
      photos,
    })) return;
    setBeforePhoto(null);
    setAfterPhoto(null);
    setPhotoNote("");
    setPhotoError(null);
    setPhotoModalOpen(false);
    toast(
      `Saved ${amount} ml log`,
      photos.length > 0
        ? "Photo attached to your entry."
        : "Saved without photo."
    );
  }

  function saveGoal(e: React.FormEvent) {
    e.preventDefault();
    const nextMl =
      goalSource === "not_set" ? null : Number(goalMl);
    if (nextMl !== null && (!Number.isInteger(nextMl) || nextMl < 100 || nextMl > 6000))
      return toast("Check your goal","Enter 100 to 6,000 ml or choose no target.","warning");
    updateProfile(activeProfile.id, {
      waterGoalSource: goalSource,
      waterGoalMl: nextMl,
      fluidRestrictionNote: fluidNote.trim() || undefined,
    });
    setGoalOpen(false);
    toast("Hydration goal updated", "Always follows your personal or clinician advice.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
            Water
          </h1>
          <p className="text-sm text-[var(--aq-muted)] mt-1">
            Log what {activeProfile.fullName} drank today. Add a photo if you like.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setGoalOpen((v) => !v)}>
            Edit Target
          </Button>
          <Button size="sm" onClick={() => setPhotoModalOpen(true)}>
            <Camera className="h-4 w-4" />
            Log Water with Photo
          </Button>
        </div>
      </div>

      {/* Safety & age guidance */}
      <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900 bg-cyan-50/70 dark:bg-cyan-950/30 p-4 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#0891b2]" />
        <div className="space-y-1">
          <p>{policy.hydrationGuidance}</p>
          <p className="opacity-85">
            Avoid excessive or rapid drinking.
          </p>
        </div>
      </div>

      {activeProfile.fluidRestrictionNote && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            <strong>Clinician fluid restriction note overrides other goals:</strong>{" "}
            {activeProfile.fluidRestrictionNote}
          </span>
        </div>
      )}

      {/* Goal Editor */}
      {goalOpen && (
        <Card className="p-5 bg-[var(--aq-surface-muted)]">
          <form onSubmit={saveGoal} className="space-y-4">
            <h2 className="font-display font-bold text-[var(--aq-navy)]">
              Set personal or doctor-advised hydration target
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="w-goal-src">Target source</Label>
                <Select
                  id="w-goal-src"
                  value={goalSource}
                  onChange={(e) => setGoalSource(e.target.value as WellnessProfile["waterGoalSource"])}
                >
                  <option value="not_set">No fixed target (just log)</option>
                  <option value="user_defined">User-defined personal target</option>
                  <option value="doctor_advised">Doctor-advised target / limit</option>
                </Select>
              </div>
              {goalSource !== "not_set" && (
                <div>
                  <Label htmlFor="w-goal-ml">Daily amount (ml)</Label>
                  <Input
                    id="w-goal-ml"
                    type="number"
                    min={100}
                    max={6000}
                    value={goalMl}
                    onChange={(e) => setGoalMl(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="w-fluid-note">Doctor fluid restriction note (optional)</Label>
              <Input
                id="w-fluid-note"
                value={fluidNote}
                onChange={(e) => setFluidNote(e.target.value)}
                placeholder="Overrides personal targets when entered"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm">Save Target</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setGoalOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Main tracker grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 flex flex-col items-center text-center justify-center py-7">
          <HydrationProgress amount={todayTotalMl} goal={activeProfile.waterGoalMl} limit={activeProfile.waterGoalSource==="doctor_advised" || !!activeProfile.fluidRestrictionNote}/>
          <WaterBottle currentMl={todayTotalMl} goalMl={activeProfile.waterGoalMl} />
          <p className="font-display text-3xl font-extrabold text-[var(--aq-navy)] mt-4 tabular-nums">
            {todayTotalMl} ml
          </p>
          <p className="text-sm text-[var(--aq-muted)] mt-1">
            {activeProfile.waterGoalMl
              ? `of ${activeProfile.waterGoalMl} ml (${activeProfile.waterGoalSource === "doctor_advised" ? "doctor-advised" : "user-defined"})`
              : "No fixed target set — logging comfortably"}
          </p>
        </Card>

        <Card className="order-first lg:order-none lg:col-span-7 space-y-5">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-[#0891b2]" />
              Quick Add
            </CardTitle>
            <CardDescription>Tap a common size or enter any amount in milliliters.</CardDescription>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[100, 200, 250, 500].map((amt) => (
              <Button
                key={amt}
                variant="secondary"
                className="h-12"
                onClick={() => handleQuickAdd(amt)}
              >
                <Plus className="h-4 w-4" /> {amt} ml
              </Button>
            ))}
          </div>

          <form onSubmit={handleCustomSubmit} className="space-y-3 pt-2 border-t border-[var(--aq-border)]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="custom-ml">Custom (ml)</Label>
                <Input
                  id="custom-ml"
                  type="number"
                  min={10}
                  max={3000}
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="custom-note">Note (optional)</Label>
                <Input
                  id="custom-note"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g. Morning warm water, desk bottle"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Add Custom Entry</Button>
              <Button type="button" variant="teal" onClick={() => setPhotoModalOpen(true)}>
                <Camera className="h-4 w-4" /> Log Water with Photo
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Photo-Supported Water Logging Modal */}
      {photoModalOpen && (
        <dialog
          ref={dialog}
          className="photo-dialog"
          onCancel={() => setPhotoModalOpen(false)}
          aria-modal="true"
          aria-labelledby="photo-modal-title"
        >
          <Card className="max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 rounded-3xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="photo-modal-title" className="font-display text-xl font-bold text-[var(--aq-navy)]">
                  Log Water with Photo
                </h2>
                <p className="text-xs text-[var(--aq-muted)] mt-1">
                  Enter how much you drank. Photos are optional evidence you provide and cannot verify consumption.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Close photo logging modal"
                className="p-2 rounded-xl hover:bg-[var(--aq-surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {photoError && (
              <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 p-3 text-xs text-rose-900 dark:text-rose-200">
                {photoError}
              </div>
            )}

            <form onSubmit={savePhotoLog} className="space-y-4">
              {photosAllowed ? <>
              <p className="text-sm text-[var(--aq-muted)]">Choose a photo or drop one below. JPG, PNG or WebP up to 8 MB.</p>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" capture="environment"
                ref={cameraRef} onChange={e=>{void handlePhotoPick(e.target.files?.[0],beforePhoto ? "after" : "before"); e.target.value="";}}/>
              {(!beforePhoto || !afterPhoto) && <Button type="button" className="camera-capture w-full" disabled={processingPhoto}
                onClick={()=>cameraRef.current?.click()}><Camera size={18}/>{beforePhoto?"Take after photo":"Take a photo"}</Button>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="photo-drop" onDragOver={e=>e.preventDefault()}
                  onDrop={e=>{e.preventDefault(); void handlePhotoPick(e.dataTransfer.files[0], "before");}}>
                  <input
                    ref={beforeInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={e=>{void handlePhotoPick(e.target.files?.[0],"before"); e.target.value="";}}
                  />
                  {beforePhoto ? (
                    <div className="space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={beforePhoto.previewDataUrl}
                        alt="Before or single water container preview"
                        className="w-full h-36 object-cover rounded-xl"
                      />
                      <div className="flex items-center justify-between text-[11px] text-[var(--aq-muted)]">
                        <span>{formatBytes(beforePhoto.sizeBytes)} · GPS removed</span>
                        <button
                          type="button"
                          onClick={() => setBeforePhoto(null)}
                          className="text-rose-700 font-semibold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mx-auto h-10 w-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center">
                        <Camera className="h-5 w-5" />
                      </div>
                      <p className="text-xs font-semibold text-[var(--aq-navy)]">
                        Bottle or before photo
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={processingPhoto}
                        onClick={() => beforeInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {processingPhoto ? "Processing..." : "Choose photo"}
                      </Button>
                    </>
                  )}
                </div>

                <div className="photo-drop" onDragOver={e=>e.preventDefault()}
                  onDrop={e=>{e.preventDefault(); void handlePhotoPick(e.dataTransfer.files[0], "after");}}>
                  <input
                    ref={afterInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={e=>{void handlePhotoPick(e.target.files?.[0],"after"); e.target.value="";}}
                  />
                  {afterPhoto ? (
                    <div className="space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={afterPhoto.previewDataUrl}
                        alt="After water container preview"
                        className="w-full h-36 object-cover rounded-xl"
                      />
                      <div className="flex items-center justify-between text-[11px] text-[var(--aq-muted)]">
                        <span>{formatBytes(afterPhoto.sizeBytes)} · GPS removed</span>
                        <button
                          type="button"
                          onClick={() => setAfterPhoto(null)}
                          className="text-rose-700 font-semibold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mx-auto h-10 w-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                      <p className="text-xs font-semibold text-[var(--aq-navy)]">
                        After photo (optional)
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={processingPhoto}
                        onClick={() => afterInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" /> Add After
                      </Button>
                    </>
                  )}
                </div>
              </div>
              </> : <div className="rounded-xl p-4 text-sm bg-[var(--aq-surface-muted)]">
                {activeProfile.ageYears < 18 ? "Photos are off for profiles under 18. You can still log an amount." :
                  <>To attach a photo, enable water photo storage in <Link className="font-bold underline" href="/privacy">Privacy</Link>. You can also log without a photo.</>}
              </div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ph-cap">Container capacity (ml)</Label>
                  <Input
                    id="ph-cap"
                    type="number"
                    min={50}
                    max={5000}
                    value={containerCapacity}
                    onChange={(e) => setContainerCapacity(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="ph-amt">Self-reported consumed (ml)</Label>
                  <Input
                    id="ph-amt"
                    type="number"
                    min={10}
                    max={3000}
                    value={consumedAmount}
                    onChange={(e) => setConsumedAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="ph-note">Note (optional)</Label>
                <Input
                  id="ph-note"
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                  placeholder="e.g. Steel flask after afternoon walk"
                />
              </div>

              <div className="rounded-xl bg-[var(--aq-surface-muted)] p-3 text-xs text-[var(--aq-muted)]">
                Confirming will log <strong>{consumedAmount || 0} ml (self-reported)</strong>. Location details are removed from photos before saving.
              </div>

              <div className="flex justify-end flex-wrap gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setPhotoModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={processingPhoto} variant="teal">
                  <Check className="h-4 w-4" /> {processingPhoto ? "Preparing photo..." : "Save water log"}
                </Button>
              </div>
            </form>
          </Card>
        </dialog>
      )}

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle>Water Intake History</CardTitle>
          <CardDescription>
            Entries for {activeProfile.fullName}
          </CardDescription>
        </CardHeader>

        {profileLogs.length === 0 ? (
          <p className="text-sm text-[var(--aq-muted)] py-6 text-center">
            No drinks logged yet. Choose a glass size above to get started.
          </p>
        ) : (
          <div className="divide-y divide-[var(--aq-border)]">
            {profileLogs.map((log: WaterLog) => {
              const isEditing = editingId === log.id;
              return (
                <div key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-[#0891b2] flex items-center justify-center shrink-0">
                      {log.source === "photo_supported" ? (
                        <Camera className="h-5 w-5" />
                      ) : (
                        <Droplets className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <Input
                              type="number"
                              min={10}
                              max={3000}
                              aria-label="Updated amount in ml"
                              value={editAmount}
                              onChange={(e) => setEditAmount(e.target.value)}
                              className="h-8 w-24 text-xs"
                            />
                            <Button
                              size="sm"
                              onClick={() => {
                                const val = Math.round(Number(editAmount));
                                if (val >= 10 && val <= 3000) {
                                  updateWaterLog(log.id, { amountMl: val });
                                  setEditingId(null);
                                  toast("Entry updated");
                                } else toast("Check quantity", "Enter 10 to 3,000 ml.", "warning");
                              }}
                            >
                              Save
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <span className="font-bold text-[var(--aq-navy)] tabular-nums">
                            {log.amountMl} ml
                          </span>
                        )}
                        <Badge variant={log.source === "photo_supported" ? "teal" : "slate"}>
                          {log.source === "photo_supported"
                            ? "Photo-supported (self-reported)"
                            : log.source === "custom"
                            ? "Custom"
                            : "Quick add"}
                        </Badge>
                        {log.syncStatus === "pending_sync" && (
                          <Badge variant="amber">Pending sync</Badge>
                        )}
                      </div>
                      <p className="text-xs text-[var(--aq-muted)]">
                        {formatShortDate(log.loggedAt)} ·{" "}
                        {new Date(log.loggedAt).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                        {log.note ? ` — ${log.note}` : ""}
                      </p>
                      {log.photos && log.photos.length > 0 && (
                        <div className="flex gap-2 pt-1 flex-wrap">
                          {log.photos.map((ph) => (
                            <div key={ph.id} className="relative group">
                              <PrivatePhoto photo={ph}/>
                              <button type="button" className="text-sm underline" aria-label={"Remove "+ph.type+" photo"}
                                onClick={()=>{
                                  if (!confirm("Remove this photo and keep the water entry?")) return;
                                  const photos = log.photos?.filter(item => item.id !== ph.id) ?? [];
                                  updateWaterLog(log.id,{photos,source:photos.length ? "photo_supported" : "custom"});
                                }}>Remove</button>
                              <span className="block text-[10px] text-center text-[var(--aq-muted)] capitalize">
                                {ph.type}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${log.amountMl} ml entry`}
                      onClick={() => {
                        setEditingId(log.id);
                        setEditAmount(String(log.amountMl));
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${log.amountMl} ml entry`}
                      onClick={() => {
                        deleteWaterLog(log.id);
                        toast("Water log deleted", undefined, "info");
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-rose-700" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
