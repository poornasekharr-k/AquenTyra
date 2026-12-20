"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Bell, Volume2, ShieldAlert, Clock } from "lucide-react";
import { allowed } from "@/lib/cloud";
import { useApp } from "@/lib/store";
import {
  getNotificationPermissionState,
  isSpeechSupported,
  isWithinQuietHours,
  requestNotificationPermission,
  sendBrowserNotification,
  speakReminder,
} from "@/lib/reminders";
import { formatShortDate } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";

function subscribeToClock(update: () => void) {
  const timer = window.setInterval(update, 15000);
  return () => window.clearInterval(timer);
}

export default function RemindersPage() {
  const {
    state,
    activeProfile,
    t,
    updateReminderSettings,
    updateAccessibility,
    logNotificationEvent,
    toast,
  } = useApp();

  const noopSubscribe = () => () => {};
  const speechReady = useSyncExternalStore(noopSubscribe, isSpeechSupported, () => false);
  const initialPerm = useSyncExternalStore<NotificationPermission | "unsupported">(
    noopSubscribe,
    getNotificationPermissionState,
    () => "default"
  );
  const [permOverride, setPermOverride] = useState<NotificationPermission | "unsupported" | null>(null);
  const permState = permOverride ?? initialPerm;
  const setPermState = setPermOverride;

  const settings = state.reminderSettings[activeProfile.id] ?? {
    profileId: activeProfile.id,
    waterEnabled: true,
    waterIntervalMinutes: 120,
    medicineEnabled: true,
    refillEnabled: true,
    activityEnabled: true,
    weeklySummaryEnabled: true,
    caregiverAlertsEnabled: false,
    snoozeMinutes: 15,
    quietHoursStart: "22:00",
    quietHoursEnd: "07:00",
    timezone: "UTC",
  };

  const quietNow = useSyncExternalStore(
    subscribeToClock,
    () => isWithinQuietHours(new Date(), settings),
    () => false
  );
  const history = state.notificationHistory.filter((n) => n.profileId === activeProfile.id);

  async function enableBrowserNotifications() {
    const result = await requestNotificationPermission().catch(() => getNotificationPermissionState());
    setPermState(result);
    if (result === "granted") {
      toast("Browser notifications enabled", "You can send a real test notification below.");
    } else if (result === "default") {
      toast("Permission not granted", "Choose Enable Permissions to try again.", "info");
    } else if (result === "denied") {
      toast(
        "Notifications blocked",
        "You can re-enable them in your browser site settings anytime.",
        "warning"
      );
    } else {
      toast("Unsupported browser", "This browser does not support desktop notifications.", "info");
    }
  }

  async function handleTestBrowser() {
    const ok = await sendBrowserNotification(
      t.reminderMessages.waterTitle,
      t.reminderMessages.waterBody,
      `aq-test-water-${Date.now()}`
    );
    logNotificationEvent({
      profileId: activeProfile.id,
      category: "water",
      title: t.reminderMessages.waterTitle,
      body: ok
        ? "Sent to this browser."
        : "Browser notification unavailable. Logged in-app only.",
      channel: ok ? "browser" : "in_app",
      verifiedDelivery: false,
    });
    if (ok) {
      toast("Browser notification sent", "Check your system notification area.");
    } else {
      toast("Notification unavailable", "Check browser support and site permissions.", "warning");
    }
  }

  function handleTestVoice() {
    if (state.mode === "supabase" && !allowed(state,"voice_reminders")) return toast("Enable voice consent in Privacy",undefined,"warning");
    const message = state.accessibility.hideSensitiveVoiceDetails
      ? t.reminderMessages.medicinePrivateBody
      : t.reminderMessages.waterBody;
    const ok = speakReminder(message, state.language);
    if (ok) {
      logNotificationEvent({
        profileId: activeProfile.id,
        category: "medicine",
        title: "Voice reminder preview",
        body: message,
        channel: "voice",
        verifiedDelivery: false,
      });
      toast("Voice preview requested", "Check your device volume.");
    } else {
      toast("Voice unavailable", "This device does not support spoken reminders.", "warning");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
          Smart Reminders &amp; Notifications
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-1">
          Flexible, quiet-hours-aware alerts for {activeProfile.fullName} (device time).
        </p>
      </div>

      {/* Honest limitation banner */}
      <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/75 dark:bg-amber-950/35 p-4 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        <span>
          <strong>Important limitation:</strong> Keep AQUENTYRA open with the right profile active. Water, medicine and refill alerts run while open. Closing the app stops alerts. Background tabs, battery saving and browser permissions can delay or prevent alerts. Voice alerts apply to medicine only. Do not rely on this app as a medical alarm.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Permissions & real test actions */}
        <Card className="space-y-4">
          <CardHeader className="mb-1">
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#0891b2]" /> Device Permissions
            </CardTitle>
            <CardDescription>On iPhone or iPad, install the app from Safari and open it from your Home Screen before enabling notifications. Support varies by device.</CardDescription>
          </CardHeader>

          <div className="rounded-xl bg-[var(--aq-surface-muted)] p-3.5 flex items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-semibold text-[var(--aq-navy)]">Browser notifications</p>
              <p className="text-xs text-[var(--aq-muted)] capitalize">Status: {permState}</p>
            </div>
            <Badge variant={permState === "granted" ? "teal" : permState === "denied" ? "rose" : "amber"}>
              {permState}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={enableBrowserNotifications}>
              Enable Permissions
            </Button>
            <Button size="sm" variant="outline" onClick={handleTestBrowser}>
              Send Test Notification
            </Button>
          </div>

          <div className="pt-3 border-t border-[var(--aq-border)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <p className="font-semibold text-[var(--aq-navy)] flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4 text-teal-700" /> Voice reminders
                </p>
                <p className="text-xs text-[var(--aq-muted)]">
                  {speechReady ? "Supported on this browser" : "Not supported in this browser"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={state.accessibility.voiceReminders}
                onChange={(e) => updateAccessibility({ voiceReminders: e.target.checked })}
                className="h-4 w-4 accent-[#0891b2]"
                aria-label="Enable voice reminders"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[var(--aq-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={state.accessibility.hideSensitiveVoiceDetails}
                onChange={(e) => updateAccessibility({ hideSensitiveVoiceDetails: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#0891b2]"
              />
              <span>
                <strong>Privacy shield (recommended):</strong> Do not speak specific medicine names aloud in public.
              </span>
            </label>

            <Button size="sm" variant="teal" onClick={handleTestVoice}>
              <Volume2 className="h-4 w-4" /> Test Voice Reminder
            </Button>
          </div>
        </Card>

        {/* Categories & Quiet Hours */}
        <Card className="space-y-4">
          <CardHeader className="mb-1">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-teal-700" /> Categories &amp; Quiet Hours
            </CardTitle>
            <CardDescription>
              {quietNow
                ? "Currently inside quiet hours — non-urgent nudges stay paused."
                : "Outside quiet hours."}
            </CardDescription>
          </CardHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { key: "waterEnabled", label: "Water check-ins" },
              { key: "medicineEnabled", label: "Medicine schedules" },
              { key: "refillEnabled", label: "Refill alerts" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl border border-[var(--aq-border)] text-xs font-semibold cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[item.key as keyof typeof settings] as boolean}
                  onChange={(e) =>
                    updateReminderSettings(activeProfile.id, { [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0891b2]"
                />
              </label>
            ))}
          </div>

          {settings.waterEnabled && <div className="grid sm:grid-cols-2 gap-3">
            <label>First water check-in
              <Input type="time" required value={settings.waterStartTime || activeProfile.preferredReminderTimes[0] || "08:30"}
                onChange={e=>{if(e.target.value) updateReminderSettings(activeProfile.id,{waterStartTime:e.target.value});}}/>
            </label>
            <label>Repeat every
              <Select value={settings.waterIntervalMinutes} onChange={e=>updateReminderSettings(activeProfile.id,{waterIntervalMinutes:Number(e.target.value)})}>
                {[30,60,90,120,180,240].map(n=><option value={n} key={n}>{n} minutes</option>)}
              </Select>
            </label>
            <p className="text-sm sm:col-span-2">Repeats until midnight, skipping quiet hours. This is a check-in, not a recommendation to drink.</p>
          </div>}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--aq-border)]">
            <div>
              <Label htmlFor="rem-qh-start">Quiet from</Label>
              <Input
                id="rem-qh-start"
                type="time"
                value={settings.quietHoursStart}
                onChange={(e) =>
                  updateReminderSettings(activeProfile.id, { quietHoursStart: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="rem-qh-end">Quiet until</Label>
              <Input
                id="rem-qh-end"
                type="time"
                value={settings.quietHoursEnd}
                onChange={(e) =>
                  updateReminderSettings(activeProfile.id, { quietHoursEnd: e.target.value })
                }
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label htmlFor="rem-snooze">Snooze (min)</Label>
              <Select
                id="rem-snooze"
                value={String(settings.snoozeMinutes)}
                onChange={(e) =>
                  updateReminderSettings(activeProfile.id, { snoozeMinutes: Number(e.target.value) })
                }
              >
                <option value="5">5 min</option>
                <option value="10">10 min</option>
                <option value="15">15 min</option>
                <option value="30">30 min</option>
              </Select>
            </div>
          </div>
        </Card>
      </div>

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle>Notification History</CardTitle>
          <CardDescription>This log records attempts. It cannot confirm that you saw or heard an alert.</CardDescription>
        </CardHeader>
        {history.length === 0 ? (
          <p className="text-sm text-[var(--aq-muted)]">No notifications recorded yet for this profile.</p>
        ) : (
          <div className="divide-y divide-[var(--aq-border)] text-sm">
            {history.map((n) => (
              <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[var(--aq-navy)]">{n.title}</span>
                    <Badge variant="slate" className="capitalize">{n.channel.replace("_", " ")}</Badge>
                    <Badge variant="amber">{n.channel === "in_app" ? "In-app only" : "Delivery unconfirmed"}</Badge>
                  </div>
                  <p className="text-xs text-[var(--aq-muted)] mt-0.5">{n.body}</p>
                </div>
                <span className="text-xs text-[var(--aq-muted)] shrink-0">
                  {formatShortDate(n.deliveredAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
