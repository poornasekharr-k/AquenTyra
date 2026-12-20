"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from "react";
import type {
  AccessibilityPreferences,
  ActivityLog,
  CaregiverLink,
  ConsentRecord,
  DashboardCardPrefs,
  LanguageCode,
  MedicineDoseEvent,
  MedicineDoseStatus,
  MedicineSchedule,
  NotificationHistoryItem,
  ReminderSettings,
  WaterLog,
  WellnessProfile,
  WorkspaceState,
} from "./types";
import { createInitialDemoState } from "./demo-data";
import { calculateAgeYears, getAgeGroup } from "./age-adaptive";
import { usePathname, useRouter } from "next/navigation";
import { applyStepChange, type StepChange } from "./steps";
import { openWorkspace, allowed } from "./cloud";
import { claimReminderSlot, dueWaterSlot, dueMedicineSlots, dueRefillSlots, sendBrowserNotification, speakReminder } from "./reminders";
import { createClient, isSupabaseConfigured } from "./supabase/client";
import { formatDateISO, generateId } from "./utils";
import { getTranslations, type TranslationPack } from "./i18n";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";

const STORAGE_KEY = "aquentyra_workspace_v1";

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: "success" | "info" | "warning";
}

interface AppContextValue {
  state: WorkspaceState;
  activeProfile: WellnessProfile;
  t: TranslationPack;
  isOnline: boolean;
  supabaseReady: boolean;
  saving: boolean;
  accountId?: string;
  todayISO: string;
  nowHour: number;
  nowWeekday: number;
  toast: (title: string, description?: string, tone?: ToastMessage["tone"]) => void;
  setActiveProfile: (profileId: string) => void;
  setLanguage: (lang: LanguageCode) => void;
  updateAccessibility: (patch: Partial<AccessibilityPreferences>) => void;
  saveSteps: (change: StepChange) => void;
  updateProfile: (profileId: string, patch: Partial<WellnessProfile>) => void;
  updateDashboardCards: (profileId: string, patch: Partial<DashboardCardPrefs>) => void;
  addProfile: (input: {
    fullName: string;
    relationship: WellnessProfile["relationship"];
    dateOfBirth: string;
    heightCm?: number;
    weightKg?: number;
    waterGoalMl?: number | null;
    waterGoalSource?: WellnessProfile["waterGoalSource"];
    guardianConsentGiven?: boolean;
    healthConditions?: string[];
    allergies?: string[];
    wellnessGoals?: string[];
  }) => WellnessProfile;
  deleteProfile: (profileId: string) => void;
  completeOnboarding: (profilePatch: Partial<WellnessProfile>) => void;
  addWaterLog: (input: Omit<WaterLog, "id" | "profileId" | "loggedAt"> & { loggedAt?: string; profileId?: string }) => boolean;
  updateWaterLog: (id: string, patch: Partial<WaterLog>) => void;
  deleteWaterLog: (id: string) => void;
  addMedicineSchedule: (input: Omit<MedicineSchedule, "id" | "profileId" | "createdAt" | "active">) => void;
  updateMedicineSchedule: (id: string, patch: Partial<MedicineSchedule>) => void;
  deleteMedicineSchedule: (id: string) => void;
  adjustMedicineStock: (scheduleId: string, delta: number, reason: string) => void;
  recordMedicineDose: (
    scheduleId: string,
    scheduledTime: string,
    status: MedicineDoseStatus,
    note?: string
  ) => void;
  addActivityLog: (input: Omit<ActivityLog, "id" | "profileId"> & { profileId?: string }) => void;
  updateActivityLog: (id: string, input: Partial<ActivityLog>) => void;
  deleteActivityLog: (id: string) => void;
  updateReminderSettings: (profileId: string, patch: Partial<ReminderSettings>) => void;
  logNotificationEvent: (item: Omit<NotificationHistoryItem, "id" | "deliveredAt">) => void;
  inviteCaregiver: (input: Pick<CaregiverLink, "recipientId" | "caregiverName" | "caregiverEmail" | "relationship"> & { permissions: CaregiverLink["permissions"] }) => void;
  updateCaregiverPermissions: (id: string, permissions: CaregiverLink["permissions"]) => void;
  revokeCaregiver: (id: string) => void;
  setConsent: (consentType: ConsentRecord["consentType"], granted: boolean, note: string) => void;
  exportAllDataJson: () => void;
  resetDemoData: () => void;
  deleteAccountData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function applyAccessibilityClasses(a: AccessibilityPreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", Boolean(a.darkMode));
  root.classList.toggle("large-text", Boolean(a.largeText));
  root.classList.toggle("high-contrast", Boolean(a.highContrast));
  root.classList.toggle("reduced-motion", Boolean(a.reducedMotion));
  root.classList.toggle("senior-simplified", a.uiMode === "simplified");
}

const STATIC_SEED_ISO = "2026-12-19T09:00:00.000Z";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();
  const [state, setState] = useState<WorkspaceState>(() =>
    createInitialDemoState(STATIC_SEED_ISO)
  );
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [todayISO, setTodayISO] = useState("2026-12-19");
  const [nowHour, setNowHour] = useState(9);
  const [nowWeekday, setNowWeekday] = useState(6);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pathname = usePathname();
  const router = useRouter();
  const privatePage = pathname !== "/" && pathname !== "/offline" && !pathname.startsWith("/auth/");
  const [cloud, setCloud] = useState<Awaited<ReturnType<typeof openWorkspace>>>();
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState<WorkspaceState>();
  const saving = Boolean(cloud && state.onboardingCompleted && saved !== state);

  useEffect(() => {
    if (!supabaseReady) return;
    let cancelled = false;

    const db = createClient();
    const subscription = db.auth.onAuthStateChange((event,session) => {
      if ((privatePage && event === "INITIAL_SESSION" && !session) || event === "SIGNED_OUT" || (cloud && session && session.user.id !== cloud.owner)) {
        window.location.replace("/auth/login");
      }
    }).data.subscription;
    if (privatePage && !cloud) openWorkspace().then(connection => {
      if (cancelled) return;

      setSaved(connection.initial);
      setState(connection.initial);
      setCloud(connection);
      setHydrated(true);
    }).catch(() => {
      if (!cancelled) setFailure("Unable to load your account. Check your connection and try again.");
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [supabaseReady,privatePage,cloud]);


  useEffect(() => {
    if (!cloud) return;
    if (!state.onboardingCompleted) {
      if (privatePage && pathname !== "/onboarding") router.replace("/onboarding");
      return;
    }
    let current = true;
    const pending = cloud.enqueue(state);
    const warn = (event:BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload",warn);
    pending.then(() => { if (current) setSaved(state); }).catch(() => setFailure("Changes could not be fully saved. Check your connection or reload if another tab edited this account."))
      .finally(() => {
        window.removeEventListener("beforeunload",warn);

      });
    return () => { current = false; };
  }, [cloud,state,pathname,privatePage,router]);

  // Load persisted state on mount (avoiding hydration mismatch)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = new Date();
      setTodayISO(formatDateISO(now));
      setNowHour(now.getHours());
      setNowWeekday(now.getDay());
      if (supabaseReady) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as WorkspaceState;
          if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
            setState({
              ...createInitialDemoState(),
              ...parsed,
              mode: supabaseReady ? "supabase" : "demo",
            });
          } else {
            setState(createInitialDemoState());
          }
        } else {
          setState(createInitialDemoState());
        }
      } catch {
        setState(createInitialDemoState());
      }
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [supabaseReady]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated || supabaseReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota can fill if huge photos are stored locally; warn silently.
    }
  }, [state, hydrated, supabaseReady]);

  // Sync accessibility classes & lang attribute
  useEffect(() => {
    applyAccessibilityClasses(state.accessibility);
    if (typeof document !== "undefined") {
      document.documentElement.lang = state.language;
    }
  }, [state.accessibility, state.language]);

  // The hosted workspace has no offline queue.
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (supabaseReady) return;
      setState((prev) => {
        if (prev.pendingOfflineCount === 0) return prev;
        return {
          ...prev,
          pendingOfflineCount: 0,
          lastSyncedAt: new Date().toISOString(),
          waterLogs: prev.waterLogs.map((w) => ({ ...w, syncStatus: "synced" })),
          activityLogs: prev.activityLogs.map((a) => ({ ...a, syncStatus: "synced" })),
        };
      });
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [supabaseReady]);

  const toast = useCallback(
    (title: string, description?: string, tone: ToastMessage["tone"] = "success") => {
      const id = generateId("toast");
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    []
  );

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0],
    [state.profiles, state.activeProfileId]
  );

  const t = useMemo(() => getTranslations(state.language), [state.language]);

  const setActiveProfile = useCallback(
    (profileId: string) => {
      setState((prev) => {
        const found = prev.profiles.find((p) => p.id === profileId);
        if (!found) return prev;
        return {
          ...prev,
          activeProfileId: profileId,
          language: found.language,
        };
      });
    },
    []
  );

  const setLanguage = useCallback((lang: LanguageCode) => {
    setState((prev) => ({
      ...prev,
      language: lang,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId ? { ...p, language: lang } : p
      ),
    }));
  }, []);

  const updateAccessibility = useCallback((patch: Partial<AccessibilityPreferences>) => {
    setState((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  }, []);

  const saveSteps = useCallback((change: StepChange) => {
    const day = formatDateISO(new Date());
    setState(prev => applyStepChange(prev, change, day));
  }, []);

  const updateProfile = useCallback((profileId: string, patch: Partial<WellnessProfile>) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== profileId) return p;
        const dob = patch.dateOfBirth ?? p.dateOfBirth;
        const ageYears = calculateAgeYears(dob);
        const ageGroup = getAgeGroup(ageYears);
        return {
          ...p,
          ...patch,
          ...(ageYears < 18 ? { stepGoal: undefined } : {}),
          ageYears,
          ageGroup,
        };
      }),
    }));
  }, []);

  const updateDashboardCards = useCallback((profileId: string, patch: Partial<DashboardCardPrefs>) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === profileId ? { ...p, dashboardCards: { ...p.dashboardCards, ...patch } } : p
      ),
    }));
  }, []);

  const addProfile = useCallback(
    (input: {
      fullName: string;
      relationship: WellnessProfile["relationship"];
      dateOfBirth: string;
      heightCm?: number;
      weightKg?: number;
      waterGoalMl?: number | null;
      waterGoalSource?: WellnessProfile["waterGoalSource"];
      guardianConsentGiven?: boolean;
      healthConditions?: string[];
      allergies?: string[];
      wellnessGoals?: string[];
    }): WellnessProfile => {
      const ageYears = calculateAgeYears(input.dateOfBirth);
      const ageGroup = getAgeGroup(ageYears);
      const palette = ["#0891b2", "#0d9488", "#0284c7", "#0f766e", "#0369a1"];
      const initials = input.fullName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() ?? "")
        .join("");

      const newProfile: WellnessProfile = {
        id: generateId("prof"),
        fullName: input.fullName.trim(),
        relationship: input.relationship,
        dateOfBirth: input.dateOfBirth,
        ageYears,
        ageGroup,
        avatarColor: palette[Math.floor(Math.random() * palette.length)],
        avatarInitials: initials || "AQ",
        heightCm: input.heightCm,
        weightKg: input.weightKg,
        preferredUnits: "metric",
        language: state.language,
        healthConditions: input.healthConditions ?? [],
        allergies: input.allergies ?? [],
        wellnessGoals: input.wellnessGoals ?? [],
        guardianManaged: ageYears < 18,
        guardianConsentGiven: Boolean(input.guardianConsentGiven),
        guardianConsentAt: input.guardianConsentGiven ? new Date().toISOString() : undefined,
        privacyConsentGiven: true,
        privacyConsentAt: new Date().toISOString(),
        waterGoalMl: input.waterGoalMl ?? null,
        waterGoalSource: input.waterGoalSource ?? "not_set",
        preferredReminderTimes: ["08:30", "13:00", "19:30"],
        dashboardCards: {
          water: true,
          medicines: true,
          activity: true,
          calories: ageGroup === "adult",
          weeklyChart: true,
          reminders: true,
          achievements: true,
        },
        createdAt: new Date().toISOString(),
      };

      const tz =
        typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";

      setState((prev) => ({
        ...prev,
        profiles: [...prev.profiles, newProfile],
        reminderSettings: {
          ...prev.reminderSettings,
          [newProfile.id]: {
            profileId: newProfile.id,
            waterEnabled: false,
            waterIntervalMinutes: 150,
            medicineEnabled: false,
            refillEnabled: false,
            activityEnabled: false,
            weeklySummaryEnabled: false,
            caregiverAlertsEnabled: false,
            snoozeMinutes: 15,
            quietHoursStart: "21:30",
            quietHoursEnd: "07:00",
            timezone: tz,
          },
        },
      }));
      return newProfile;
    },
    [state.language]
  );

  const deleteProfile = useCallback((profileId: string) => {
    setState((prev) => {
      if (prev.profiles.length <= 1) return prev;
      const reminderSettings = {...prev.reminderSettings};
      delete reminderSettings[profileId];
      const remaining = prev.profiles.filter((p) => p.id !== profileId);
      return {
        ...prev,
        profiles: remaining, reminderSettings,
        notificationHistory:prev.notificationHistory.filter(n => n.profileId !== profileId),
        activeProfileId: prev.activeProfileId === profileId ? remaining[0].id : prev.activeProfileId,
        waterLogs: prev.waterLogs.filter((w) => w.profileId !== profileId),
        medicineSchedules: prev.medicineSchedules.filter((m) => m.profileId !== profileId),
        medicineDoses: prev.medicineDoses.filter((d) => d.profileId !== profileId),
        refillLogs: prev.refillLogs.filter((r) => r.profileId !== profileId),
        activityLogs: prev.activityLogs.filter((a) => a.profileId !== profileId),
        caregivers: prev.caregivers.filter((c) => c.ownerProfileId !== profileId),
        consents: prev.consents.filter((c) => c.profileId !== profileId),
      };
    });
  }, []);

  const completeOnboarding = useCallback((profilePatch: Partial<WellnessProfile>) => {
    setState((prev) => {
      const targetId = prev.activeProfileId;
      const nextProfiles = prev.profiles.map((p) => {
        if (p.id !== targetId) return p;
        const dob = profilePatch.dateOfBirth ?? p.dateOfBirth;
        const ageYears = calculateAgeYears(dob);
        const ageGroup = getAgeGroup(ageYears);
        return {
          ...p,
          ...profilePatch,
          guardianManaged: ageYears < 18,
          guardianConsentAt: ageYears < 18 ? new Date().toISOString() : undefined,
          dashboardCards: {...p.dashboardCards,calories:ageYears >= 18},
          ageYears,
          ageGroup,
          privacyConsentGiven: true,
          privacyConsentAt: new Date().toISOString(),
        };
      });
      return {
        ...prev,
        onboardingCompleted: true,
        language: profilePatch.language ?? prev.language,
        profiles: nextProfiles,
      };
    });
  }, []);

  const [acceptWater] = useState(() => {
    let previous = "";
    let timestamp = 0;
    return (signature:string) => {
      const now = Date.now();
      if (signature === previous && now - timestamp < 700) return false;
      previous = signature;
      timestamp = now;
      return true;
    };
  });
  const addWaterLog = useCallback(
    (input: Omit<WaterLog, "id" | "profileId" | "loggedAt"> & { loggedAt?: string; profileId?: string }) => {
      if (!Number.isInteger(input.amountMl) || input.amountMl < 10 || input.amountMl > 3000 ||
          !allowed(state,"health_data") || input.profileId && input.profileId !== state.activeProfileId) return false;
      const signature = [state.activeProfileId,input.amountMl,input.source,input.note].join("|");
      if (!acceptWater(signature)) return false;
      const idempotencyKey = input.idempotencyKey ?? generateId("idem");
      setState((prev) => {
        if (prev.waterLogs.some((w) => w.idempotencyKey === idempotencyKey)) {
          return prev;
        }
        const entry: WaterLog = {
          ...input,
          id: generateId("w"),
          profileId: input.profileId ?? prev.activeProfileId,
          loggedAt: input.loggedAt ?? new Date().toISOString(),
          idempotencyKey,
          syncStatus: isOnline ? "synced" : "pending_sync",
        };
        return {
          ...prev,
          waterLogs: [entry, ...prev.waterLogs],
          pendingOfflineCount: isOnline ? prev.pendingOfflineCount : prev.pendingOfflineCount + 1,
        };
      });
      return true;
    },
    [isOnline,state,acceptWater]
  );

  const updateWaterLog = useCallback((id: string, patch: Partial<WaterLog>) => {
    setState((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  }, []);

  const deleteWaterLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.filter((w) => w.id !== id),
    }));
  }, []);

  const addMedicineSchedule = useCallback(
    (input: Omit<MedicineSchedule, "id" | "profileId" | "createdAt" | "active">) => {
      setState((prev) => {
        const schedule: MedicineSchedule = {
          ...input,
          id: generateId("med"),
          profileId: prev.activeProfileId,
          active: true,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          medicineSchedules: [schedule, ...prev.medicineSchedules],
        };
      });
    },
    []
  );

  const updateMedicineSchedule = useCallback((id: string, patch: Partial<MedicineSchedule>) => {
    setState((prev) => ({
      ...prev,
      medicineSchedules: prev.medicineSchedules.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }, []);

  const deleteMedicineSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      medicineSchedules: prev.medicineSchedules.filter((m) => m.id !== id),
      medicineDoses: prev.medicineDoses.filter((d) => d.scheduleId !== id),
      refillLogs: prev.refillLogs.filter((r) => r.scheduleId !== id),
    }));
  }, []);

  const adjustMedicineStock = useCallback((scheduleId: string, delta: number, reason: string) => {
    setState((prev) => {
      const target = prev.medicineSchedules.find((m) => m.id === scheduleId);
      if (!target) return prev;
      const nextStock = Math.max(0, Math.round((target.stockQuantity + delta) * 100) / 100);
      return {
        ...prev,
        medicineSchedules: prev.medicineSchedules.map((m) =>
          m.id === scheduleId ? { ...m, stockQuantity: nextStock } : m
        ),
        refillLogs: [
          {
            id: generateId("ref"),
            profileId: target.profileId,
            scheduleId,
            deltaQuantity: delta,
            resultingStock: nextStock,
            reason,
            recordedAt: new Date().toISOString(),
          },
          ...prev.refillLogs,
        ],
      };
    });
  }, []);

  const recordMedicineDose = useCallback(
    (scheduleId: string, scheduledTime: string, status: MedicineDoseStatus, note?: string) => {
      const today = formatDateISO();
      setState((prev) => {
        const schedule = prev.medicineSchedules.find((m) => m.id === scheduleId);
        if (!schedule) return prev;

        const existing = prev.medicineDoses.find(
          (d) =>
            d.scheduleId === scheduleId &&
            d.scheduledDate === today &&
            d.scheduledTime === scheduledTime
        );
        const wasTaken = existing?.status === "taken";
        const willTake = status === "taken";

        let stockDelta = 0;
        if (!wasTaken && willTake) stockDelta = -1;
        if (wasTaken && !willTake) stockDelta = 1;

        const nextDoses: MedicineDoseEvent[] = existing
          ? prev.medicineDoses.map((d) =>
              d.id === existing.id
                ? {
                    ...d,
                    status,
                    recordedAt: new Date().toISOString(),
                    snoozedUntil:
                      status === "snoozed"
                        ? new Date(Date.now() + (prev.reminderSettings[schedule.profileId]?.snoozeMinutes ?? 15) * 60_000).toISOString()
                        : undefined,
                    note: note ?? d.note,
                  }
                : d
            )
          : [
              {
                id: generateId("dose"),
                profileId: schedule.profileId,
                scheduleId,
                scheduledDate: today,
                scheduledTime,
                status,
                recordedAt: new Date().toISOString(),
                snoozedUntil:
                  status === "snoozed"
                    ? new Date(Date.now() + (prev.reminderSettings[schedule.profileId]?.snoozeMinutes ?? 15) * 60_000).toISOString()
                    : undefined,
                note,
              },
              ...prev.medicineDoses,
            ];

        const nextSchedules =
          stockDelta === 0
            ? prev.medicineSchedules
            : prev.medicineSchedules.map((m) =>
                m.id === scheduleId
                  ? { ...m, stockQuantity: Math.max(0, m.stockQuantity + stockDelta) }
                  : m
              );

        return {
          ...prev,
          medicineDoses: nextDoses,
          medicineSchedules: nextSchedules,
        };
      });
    },
    []
  );

  const addActivityLog = useCallback(
    (input: Omit<ActivityLog, "id" | "profileId"> & { profileId?: string }) => {
      const idempotencyKey = input.idempotencyKey ?? generateId("act_idem");
      setState((prev) => {
        if (prev.activityLogs.some((a) => a.idempotencyKey === idempotencyKey)) return prev;
        const entry: ActivityLog = {
          ...input,
          id: generateId("act"),
          profileId: input.profileId ?? prev.activeProfileId,
          idempotencyKey,
          syncStatus: isOnline ? "synced" : "pending_sync",
        };
        return {
          ...prev,
          activityLogs: [entry, ...prev.activityLogs],
          pendingOfflineCount: isOnline ? prev.pendingOfflineCount : prev.pendingOfflineCount + 1,
        };
      });
    },
    [isOnline]
  );

  const updateActivityLog = useCallback((id: string, input: Partial<ActivityLog>) => {
    setState(prev => ({ ...prev, activityLogs: prev.activityLogs.map(a =>
      a.id === id && a.profileId === prev.activeProfileId ?
        {...a,...input,id:a.id,profileId:a.profileId,performedAt:a.performedAt} : a) }));
  }, []);

  const deleteActivityLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      activityLogs: prev.activityLogs.filter((a) => a.id !== id),
    }));
  }, []);

  const updateReminderSettings = useCallback((profileId: string, patch: Partial<ReminderSettings>) => {
    setState((prev) => {
      const current = prev.reminderSettings[profileId] ?? {
        profileId,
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
      return {
        ...prev,
        reminderSettings: {
          ...prev.reminderSettings,
          [profileId]: { ...current, ...patch },
        },
      };
    });
  }, []);

  const logNotificationEvent = useCallback((item: Omit<NotificationHistoryItem, "id" | "deliveredAt">) => {
    setState((prev) => ({
      ...prev,
      notificationHistory: [
        {
          ...item,
          id: generateId("notif"),
          deliveredAt: new Date().toISOString(),
        },
        ...prev.notificationHistory.slice(0, 49),
      ],
    }));
  }, []);

  const inviteCaregiver = useCallback(
    async (input: Pick<CaregiverLink, "recipientId" | "caregiverName" | "caregiverEmail" | "relationship"> & { permissions: CaregiverLink["permissions"] }) => {
      const ownerProfileId = state.activeProfileId;
      const recipient = supabaseReady ? await createClient().rpc("resolve_recipient",{address:input.caregiverEmail,account:input.recipientId}) : null;
      if (supabaseReady && !recipient?.data) {
        toast("Sharing unavailable","Check the caregiver code and confirmed email address.","warning");
        return;
      }
      setState((prev) => ({
        ...prev,
        caregivers: [
          {
            id: generateId("cg"),
            ownerProfileId,
            recipientId: recipient?.data,
            caregiverName: input.caregiverName,
            caregiverEmail: input.caregiverEmail,
            relationship: input.relationship,
            status: recipient?.data ? "active" : "pending",
            permissions: input.permissions,
            invitedAt: new Date().toISOString(),
          },
          ...prev.caregivers,
        ],
      }));
    },
    [state.activeProfileId,supabaseReady,toast]
  );

  const updateCaregiverPermissions = useCallback((id: string, permissions: CaregiverLink["permissions"]) => {
    setState((prev) => ({
      ...prev,
      caregivers: prev.caregivers.map((c) => (c.id === id ? { ...c, permissions } : c)),
    }));
  }, []);

  const revokeCaregiver = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      caregivers: prev.caregivers.map((c) =>
        c.id === id
          ? {
              ...c,
              status: "revoked",
              revokedAt: new Date().toISOString(),
            }
          : c
      ),
    }));
  }, []);

  const setConsent = useCallback(
    (consentType: ConsentRecord["consentType"], granted: boolean, note: string) => {
      setState((prev) => {
        const existing = prev.consents.find(
          (c) => c.profileId === prev.activeProfileId && c.consentType === consentType
        );
        const nextConsents = existing
          ? prev.consents.map((c) =>
              c.id === existing.id
                ? { ...c, granted, note, updatedAt: new Date().toISOString() }
                : c
            )
          : [
              {
                id: generateId("con"),
                profileId: prev.activeProfileId,
                consentType,
                granted,
                updatedAt: new Date().toISOString(),
                note,
              },
              ...prev.consents,
            ];
        const revoke = !granted && ["health_data","caregiver_sharing"].includes(consentType);
        return { ...prev, consents: nextConsents,
          caregivers: revoke ? prev.caregivers.map(c => c.ownerProfileId === prev.activeProfileId ?
            {...c,status:"revoked" as const,revokedAt:new Date().toISOString()} : c) : prev.caregivers
        };
      });
    },
    []
  );

  const exportAllDataJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aquentyra-personal-export-${formatDateISO()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [state]);

  const resetDemoData = useCallback(() => {
    if (isSupabaseConfigured()) return;
    const fresh = createInitialDemoState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const deleteAccountData = useCallback(() => {
    if (isSupabaseConfigured()) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(createInitialDemoState());
  }, []);

  // Read current settings without restarting the clock on every workspace edit.
  const tick = useEffectEvent(() => {
    const now = new Date();
    const date = formatDateISO(now);
    setTodayISO(date);
    setNowHour(now.getHours());
    setNowWeekday(now.getDay());
    const id = state.activeProfileId;
    if (!allowed(state, "health_data")) return;
    const slot = dueWaterSlot(state, now, date);
    if (slot && claimReminderSlot(slot)) {
      const body = "Review your water log and personal guidance.";
      toast("Water check-in",body,"info");
      void sendBrowserNotification("AQUENTYRA","Time for a check-in.",slot).then(sent =>
        logNotificationEvent({profileId:id, category:"water", reminderKey:slot, title:"Water check-in",
          body,channel:sent ? "browser" : "in_app",verifiedDelivery:false}));
    }
    for (const key of dueRefillSlots(state, now, date)) {
      if (!claimReminderSlot(key)) continue;
      toast("Refill reminder", "Review low stock in Medicines.", "info");
      const delivery = sendBrowserNotification("AQUENTYRA", "Check your supplies.", key);
      void delivery.then(sent => logNotificationEvent({profileId:id, category:"refill", title:"Refill reminder",
        reminderKey:key, body:"Check your supplies.", channel:sent ? "browser" : "in_app", verifiedDelivery:false}));
    }
    for (const key of dueMedicineSlots(state, now, date)) {
      if (state.notificationHistory.some(item => item.reminderKey === key) || !claimReminderSlot(key)) continue;
      toast("Medicine reminder", "Check your schedule.", "info");
      const delivery = sendBrowserNotification("AQUENTYRA", "Check your schedule.", key);
      if (state.accessibility.voiceReminders && allowed(state, "voice_reminders"))
        speakReminder("Please check your schedule.", state.language);
      void delivery.then(sent => logNotificationEvent({profileId:id, reminderKey:key, category:"medicine", title:"Medicine reminder",
        body:"Check your schedule.", channel:sent ? "browser" : "in_app", verifiedDelivery:false}));
    }
  });

  useEffect(() => {
    if (!hydrated || !privatePage || failure) return;
    const timer = setInterval(() => tick(), 15000);
    const resume = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [hydrated, privatePage, failure]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      activeProfile,
      t,
      isOnline,
      supabaseReady,
      saving,
      accountId:cloud?.owner,
      todayISO,
      nowHour,
      nowWeekday,
      toast,
      setActiveProfile,
      setLanguage,
      updateAccessibility,
      saveSteps,
      updateProfile,
      updateDashboardCards,
      addProfile,
      deleteProfile,
      completeOnboarding,
      addWaterLog,
      updateWaterLog,
      deleteWaterLog,
      addMedicineSchedule,
      updateMedicineSchedule,
      deleteMedicineSchedule,
      adjustMedicineStock,
      recordMedicineDose,
      addActivityLog,
      updateActivityLog,
      deleteActivityLog,
      updateReminderSettings,
      logNotificationEvent,
      inviteCaregiver,
      updateCaregiverPermissions,
      revokeCaregiver,
      setConsent,
      exportAllDataJson,
      resetDemoData,
      deleteAccountData,
    }),
    [
      state,
      activeProfile,
      t,
      isOnline,
      supabaseReady,
      saving,
      cloud?.owner,
      todayISO,
      nowHour,
      nowWeekday,
      toast,
      setActiveProfile,
      setLanguage,
      updateAccessibility,
      saveSteps,
      updateProfile,
      updateDashboardCards,
      addProfile,
      deleteProfile,
      completeOnboarding,
      addWaterLog,
      updateWaterLog,
      deleteWaterLog,
      addMedicineSchedule,
      updateMedicineSchedule,
      deleteMedicineSchedule,
      adjustMedicineStock,
      recordMedicineDose,
      addActivityLog,
      updateActivityLog,
      deleteActivityLog,
      updateReminderSettings,
      logNotificationEvent,
      inviteCaregiver,
      updateCaregiverPermissions,
      revokeCaregiver,
      setConsent,
      exportAllDataJson,
      resetDemoData,
      deleteAccountData,
    ]
  );

  if (supabaseReady && privatePage) {
    if (!isOnline) return <main className="account-state aq-card" role="alert">You are offline. Reconnect to access and save records. <button onClick={() => location.reload()}>Retry</button></main>;
    if (failure) return <main className="account-state aq-card" role="alert">{failure} <button onClick={() => location.reload()}>Reload</button> <button onClick={() => createClient().auth.signOut({scope:"local"})}>Sign out</button></main>;
    if (!cloud || (!state.onboardingCompleted && pathname !== "/onboarding")) return <main className="account-state" role="status"><span className="loading-drop" />Opening your wellness dashboard...</main>;
    if (!allowed(state,"health_data") && !["/privacy","/settings","/family"].includes(pathname))
      return <main className="account-state aq-card">Tracking paused. <button onClick={() => router.push("/privacy")}>Review consent</button></main>;
  }
  return (
    <AppContext.Provider value={value}>
      {saving && <div role="status" className="fixed right-4 bottom-24 lg:bottom-5 z-50 aq-card rounded-full px-4 py-2 text-sm">Saving...</div>}
      {children}
      {/* Accessible live toast region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="aq-toasts fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none no-print"
      >
        {toasts.filter(item=>!saving || item.tone === "warning").map((item) => (
          <div
            key={item.id}
            role="status"
            className="aq-toast pointer-events-auto aq-card-elevated rounded-2xl p-3.5 flex items-start gap-3 border-l-4"
            style={{
              borderLeftColor:
                item.tone === "warning" ? "#b45309" : item.tone === "info" ? "#0891b2" : "#0d9488",
            }}
          >
            {item.tone === "warning" ? (
              <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : item.tone === "info" ? (
              <Info className="h-5 w-5 text-cyan-700 dark:text-cyan-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--aq-navy)]">{item.title}</p>
              {item.description && (
                <p className="text-xs text-[var(--aq-muted)] mt-0.5">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}
              aria-label="Dismiss notification"
              className="text-[var(--aq-muted)] hover:text-[var(--aq-navy)] p-0.5 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
