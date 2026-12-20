export type LanguageCode = "en" | "te" | "hi";

export type AgeGroup = "child" | "teen" | "adult" | "senior";

export type UIMode = "standard" | "simplified";

export type MedicineDoseStatus = "taken" | "pending" | "skipped" | "missed" | "snoozed";

export type ActivityType =
  | "walking"
  | "running"
  | "cycling"
  | "gym"
  | "yoga"
  | "swimming"
  | "sports"
  | "dancing"
  | "movement"
  | "other";

export type ActivityIntensity = "light" | "moderate" | "vigorous";

export interface AccessibilityPreferences {
  darkMode: boolean;
  largeText: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  voiceReminders: boolean;
  hideSensitiveVoiceDetails: boolean;
  uiMode: UIMode;
  rewardsEnabled: boolean;
}

export interface DashboardCardPrefs {
  water: boolean;
  medicines: boolean;
  activity: boolean;
  calories: boolean;
  weeklyChart: boolean;
  reminders: boolean;
  achievements: boolean;
}

export interface DailySteps {
  count: number;
  source: "manual" | "health-connect" | "healthkit";
  updatedAt: string;
}

export interface WellnessProfile {
  id: string;
  fullName: string;
  relationship: "self" | "child" | "teen" | "parent" | "spouse" | "other";
  dateOfBirth: string; // YYYY-MM-DD
  ageYears: number;
  ageGroup: AgeGroup;
  avatarColor: string;
  avatarInitials: string;
  heightCm?: number;
  stepGoal?: number;
  stepDays?: Record<string, DailySteps>;
  stepDevice?: string;
  weightKg?: number;
  preferredUnits: "metric" | "imperial";
  language: LanguageCode;
  healthConditions: string[];
  allergies: string[];
  wellnessGoals: string[];
  guardianManaged: boolean;
  guardianConsentGiven: boolean;
  guardianConsentAt?: string;
  privacyConsentGiven: boolean;
  privacyConsentAt?: string;
  /** User-defined or doctor-advised only — never auto-prescribed */
  waterGoalMl: number | null;
  waterGoalSource: "user_defined" | "doctor_advised" | "not_set";
  fluidRestrictionNote?: string;
  preferredReminderTimes: string[];
  dashboardCards: DashboardCardPrefs;
  createdAt: string;
}

export interface WaterPhotoRecord {
  id: string;
  type: "single" | "before" | "after";
  previewDataUrl: string; // Local preview in demo mode; private storage path when Supabase connected
  storagePath?: string;
  containerCapacityMl: number;
  fileName: string;
  sizeBytes: number;
  metadataStripped: boolean;
  uploadedAt: string;
}

export interface WaterLog {
  id: string;
  profileId: string;
  amountMl: number;
  loggedAt: string; // ISO string
  note?: string;
  source: "quick_add" | "custom" | "photo_supported";
  containerCapacityMl?: number;
  photos?: WaterPhotoRecord[];
  idempotencyKey?: string;
  syncStatus?: "synced" | "pending_sync";
}

export interface MedicineSchedule {
  id: string;
  profileId: string;
  name: string;
  dosage: string;
  frequency: "daily" | "specific_days" | "as_needed";
  times: string[]; // HH:mm
  weekdays: number[]; // 0=Sun..6=Sat
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  instructions?: string;
  stockQuantity: number;
  stockUnit: string; // e.g., tablets, capsules, ml
  refillThreshold: number;
  active: boolean;
  createdAt: string;
}

export interface MedicineDoseEvent {
  id: string;
  profileId: string;
  scheduleId: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: MedicineDoseStatus;
  recordedAt: string;
  snoozedUntil?: string;
  note?: string;
}

export interface MedicineRefillLog {
  id: string;
  profileId: string;
  scheduleId: string;
  deltaQuantity: number; // positive = refill, negative = adjustment
  resultingStock: number;
  reason: string;
  recordedAt: string;
}

export interface ActivityLog {
  id: string;
  profileId: string;
  type: ActivityType;
  durationMinutes: number;
  intensity: ActivityIntensity;
  performedAt: string; // ISO string
  notes?: string;
  estimatedCalories?: number | null; // Adults 18+ only, clearly labeled estimate
  metValue?: number | null;
  source: "manual" | "csv_import";
  idempotencyKey?: string;
  syncStatus?: "synced" | "pending_sync";
}

export interface ReminderSettings {
  profileId: string;
  waterEnabled: boolean;
  waterIntervalMinutes: number;
  medicineEnabled: boolean;
  refillEnabled: boolean;
  activityEnabled: boolean;
  weeklySummaryEnabled: boolean;
  caregiverAlertsEnabled: boolean;
  snoozeMinutes: number;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string; // HH:mm
  timezone: string;
}

export interface NotificationHistoryItem {
  reminderKey?: string;
  id: string;
  profileId: string;
  category: "water" | "medicine" | "refill" | "activity" | "summary" | "caregiver";
  title: string;
  body: string;
  channel: "browser" | "voice" | "in_app";
  deliveredAt: string;
  verifiedDelivery: boolean;
}

export interface CaregiverLink {
  id: string;
  ownerProfileId: string;
  recipientId?: string;
  caregiverName: string;
  caregiverEmail: string;
  relationship: string;
  status: "pending" | "active" | "revoked";
  permissions: {
    viewWater: boolean;
    viewMedicines: boolean;
    receiveMissedDoseAlerts: boolean;
    viewActivity: boolean;
    manageReminders: boolean;
  };
  invitedAt: string;
  acceptedAt?: string;
  revokedAt?: string;
  lastAccessAt?: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: "droplets" | "heart" | "sun" | "leaf" | "shield" | "sparkles";
  earned: boolean;
  earnedAt?: string;
}

export interface ConsentRecord {
  id: string;
  profileId: string;
  consentType: "health_data" | "guardian_minor" | "photo_storage" | "caregiver_sharing" | "voice_reminders";
  granted: boolean;
  updatedAt: string;
  note: string;
}

export interface WorkspaceState {
  mode: "demo" | "supabase";
  demoSessionActive: boolean;
  onboardingCompleted: boolean;
  activeProfileId: string;
  profiles: WellnessProfile[];
  waterLogs: WaterLog[];
  medicineSchedules: MedicineSchedule[];
  medicineDoses: MedicineDoseEvent[];
  refillLogs: MedicineRefillLog[];
  activityLogs: ActivityLog[];
  reminderSettings: Record<string, ReminderSettings>;
  notificationHistory: NotificationHistoryItem[];
  caregivers: CaregiverLink[];
  consents: ConsentRecord[];
  accessibility: AccessibilityPreferences;
  language: LanguageCode;
  pendingOfflineCount: number;
  lastSyncedAt: string | null;
}
