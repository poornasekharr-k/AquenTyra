import type { WorkspaceState, LanguageCode, ReminderSettings } from "./types";

export function isWithinQuietHours(now: Date, settings: ReminderSettings): boolean {
  const [sh, sm] = settings.quietHoursStart.split(":").map(Number);
  const [eh, em] = settings.quietHoursEnd.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  if (start <= end) {
    return current >= start && current < end;
  }
  // Overnight quiet window (e.g., 22:00 to 07:00)
  return current >= start || current < end;
}

export function getNotificationPermissionState(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.requestPermission();
}

export async function sendBrowserNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (getNotificationPermissionState() !== "granted") return false;
  const options = { body, tag, icon: "/icons/icon-192.png" };
  // Mobile browsers may only support notifications through a service worker.
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.active && registration.showNotification) {
      await registration.showNotification(title, options);
      return true;
    }
  } catch {
    // A desktop browser may still permit foreground notifications.
  }
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speakReminder(text: string, lang: LanguageCode = "en"): boolean {
  if (!isSpeechSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "te" ? "te-IN" : lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/**
 * Simple session-level deduplication tracker so repeated interval checks
 * never emit duplicate notifications for the same reminder slot.
 */
const sentReminderKeys = new Set<string>();

export function claimReminderSlot(key: string): boolean {
  if (sentReminderKeys.has(key)) return false;
  sentReminderKeys.add(key);
  return true;
}

/** Return due slots for the active profile, in the device's local time. */
export function dueMedicineSlots(state: WorkspaceState, now: Date, date: string) {
  const id = state.activeProfileId;
  const prefs = state.reminderSettings[id];
  const slots: string[] = [];
  if (!prefs?.medicineEnabled || isWithinQuietHours(now, prefs)) return slots;
  // A snooze can expire after midnight, including after the final scheduled day.
  for (const dose of state.medicineDoses) {
    if (dose.status !== "snoozed" || !dose.snoozedUntil || dose.scheduledDate === date) continue;
    const due = Date.parse(dose.snoozedUntil);
    const lag = now.getTime() - due;
    if (lag >= 0 && lag < 60000 && state.medicineSchedules.some(m =>
      m.id === dose.scheduleId && m.profileId === id && m.active)) {
      slots.push(dose.scheduleId + dose.scheduledDate + dose.scheduledTime + due);
    }
  }
  for (const med of state.medicineSchedules) {
    if (med.profileId !== id || !med.active || med.frequency === "as_needed" ||
        med.startDate > date || (med.endDate && med.endDate < date) ||
        (med.frequency === "specific_days" && !med.weekdays.includes(now.getDay()))) continue;
    for (const time of med.times) {
      const dose = state.medicineDoses.find(d => d.scheduleId === med.id &&
        d.scheduledDate === date && d.scheduledTime === time);
      if (dose && !["pending", "snoozed"].includes(dose.status)) continue;
      const due = dose?.snoozedUntil ? new Date(dose.snoozedUntil) : new Date(date + "T" + time);
      const lag = now.getTime() - due.getTime();
      if (lag >= 0 && lag < 60000) slots.push(med.id + date + time + due.getTime());
    }
  }
  return slots;
}

export function dueRefillSlots(state: WorkspaceState, now: Date, date: string) {
  const id = state.activeProfileId;
  const prefs = state.reminderSettings[id];
  if (!prefs?.refillEnabled || isWithinQuietHours(now, prefs)) return [];
  return state.medicineSchedules
    .filter(m => m.profileId === id && m.active && m.startDate <= date &&
      (!m.endDate || m.endDate >= date) && m.stockQuantity <= m.refillThreshold)
    .map(m => "refill-" + id + "-" + m.id + "-" + date)
    .filter(key => !state.notificationHistory.some(item => item.reminderKey === key));
}

/** Local wall-clock slots, with no catch-up notifications after quiet hours. */
export function dueWaterSlot(state: WorkspaceState, now: Date, date: string): string | null {
  const id = state.activeProfileId;
  const settings = state.reminderSettings[id];
  if (!settings?.waterEnabled || isWithinQuietHours(now,settings)) return null;
  const interval = settings.waterIntervalMinutes;
  const start = settings.waterStartTime || state.profiles.find(p=>p.id === id)?.preferredReminderTimes[0] || "08:30";
  if (!Number.isInteger(interval) || interval < 30 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start)) return null;
  const [hour,minute] = start.split(":").map(Number);
  const current = now.getHours()*60 + now.getMinutes();
  const elapsed = current - hour*60 - minute;
  if (elapsed < 0 || elapsed % interval !== 0) return null;
  const key = "water-" + id + "-" + date + "-" + current;
  return state.notificationHistory.some(n=>n.reminderKey === key) ? null : key;
}
