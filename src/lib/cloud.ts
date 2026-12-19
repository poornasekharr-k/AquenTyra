import { createClient } from "./supabase/client";
import type { WorkspaceState } from "./types";
import { calculateAgeYears, getAgeGroup } from "./age-adaptive";

function emptyWorkspace(id: string, name: string): WorkspaceState {
  return {
    mode: "supabase", demoSessionActive: false, onboardingCompleted: false,
    activeProfileId: id, language: "en", pendingOfflineCount: 0, lastSyncedAt: null,
    profiles: [{
      id, fullName: name, relationship: "self", dateOfBirth: "", ageYears: 0, ageGroup: "child",
      avatarColor: "#0891b2", avatarInitials: "AQ", preferredUnits: "metric", language: "en",
      healthConditions: [], allergies: [], wellnessGoals: [], guardianManaged: false,
      guardianConsentGiven: false, privacyConsentGiven: false, waterGoalMl: null,
      waterGoalSource: "not_set", preferredReminderTimes: ["08:30"],
      dashboardCards: { water:true, medicines:true, activity:true, calories:false,
        weeklyChart:true, reminders:true, achievements:true },
      createdAt: new Date().toISOString()
    }],
    accessibility: { darkMode:false, largeText:false, highContrast:false, reducedMotion:false,
      voiceReminders:false, hideSensitiveVoiceDetails:true, uiMode:"standard", rewardsEnabled:true },
    reminderSettings: { [id]: {
      profileId:id, waterEnabled:false, waterIntervalMinutes:120, medicineEnabled:false,
      refillEnabled:false, activityEnabled:false, weeklySummaryEnabled:false,
      caregiverAlertsEnabled:false, snoozeMinutes:15, quietHoursStart:"22:00",
      quietHoursEnd:"07:00", timezone:Intl.DateTimeFormat().resolvedOptions().timeZone
    }},
    waterLogs:[], medicineSchedules:[], medicineDoses:[], refillLogs:[], activityLogs:[],
    notificationHistory:[], caregivers:[], consents:[]
  };
}

export function allowed(state: WorkspaceState, category: string, id = state.activeProfileId) {
  const consent = (type:string) => state.consents.find(c => c.profileId === id && c.consentType === type)?.granted;
  return consent("health_data") !== false && (category === "health_data" || consent(category) === true);
}

const photos = (s:WorkspaceState) => s.waterLogs.flatMap(w => w.photos ?? []);

export async function openWorkspace() {
  const db = createClient();
  const {data:{user}, error} = await db.auth.getUser();
  if (error || !user) throw new Error("Sign in again");
  const owner = user.id;
  const {data, error:readError} = await db.from("wellness_workspaces")
    .select("body,revision").eq("owner_id",owner).maybeSingle();
  if (readError) throw readError;
  const initial: WorkspaceState = data?.body ?? emptyWorkspace(owner,
    typeof user.user_metadata.full_name === "string" ? user.user_metadata.full_name : "");
  const bucket = db.storage.from("water-photos");
  const paths = new Map<string,string>();
  for (const p of initial.profiles) {
    if (!p.dateOfBirth) continue;
    p.ageYears = calculateAgeYears(p.dateOfBirth);
    p.ageGroup = getAgeGroup(p.ageYears);
  }
  for (const photo of photos(initial)) {
    if (!photo.storagePath?.startsWith(owner + "/")) throw new Error("Invalid photo path");
    paths.set(photo.id,photo.storagePath);
    const {data:blob} = await bucket.download(photo.storagePath);
    photo.previewDataUrl = blob ? URL.createObjectURL(blob) : "";
  }
  let revision = data?.revision;
  let queue = Promise.resolve();
  let last = initial;
  async function save(snapshot:WorkspaceState) {
    const body = structuredClone(snapshot);
    const added:string[] = [];
    const keep = new Set<string>();
    try {
      for (const log of body.waterLogs) {
        for (const photo of log.photos ?? []) {
          keep.add(photo.id);
          let path = paths.get(photo.id);
          if (!path) {
            if (!allowed(body,"photo_storage",log.profileId) ||
                !photo.previewDataUrl.startsWith("data:image/jpeg;base64,")) throw new Error("Photo consent required");
            path = [owner,log.profileId,crypto.randomUUID()+".jpg"].join("/");
            const blob = await (await fetch(photo.previewDataUrl)).blob();
            const {error} = await bucket.upload(path,blob,{cacheControl:"0"});
            if (error) throw error;
            added.push(path);
            paths.set(photo.id,path);
          }
          photo.storagePath = path;
          photo.previewDataUrl = "";
          photo.fileName = "evidence.jpg";
        }
      }
      body.lastSyncedAt = new Date().toISOString();
      const table = db.from("wellness_workspaces");
      const query = revision ? table.update({body}).eq("owner_id",owner).eq("revision",revision)
        : table.insert({owner_id:owner,body});
      const result = await query.select("revision").single();
      if (result.error) throw result.error;
      revision = result.data.revision;
    } catch (error) {
      if (added.length) await bucket.remove(added);
      throw error;
    }
    const removed = [...paths].filter(([id]) => !keep.has(id));
    if (removed.length) {
      const {error} = await bucket.remove(removed.map(([,path]) => path));
      if (error) throw error;
      removed.forEach(([id]) => paths.delete(id));
    }
  }
  return {owner,initial,
    enqueue(state:WorkspaceState) {
      if (last !== state && state.onboardingCompleted) {
        last = state;
        queue = queue.then(() => save(state));
      }
      return queue;
    },
    close() {
      for (const p of photos(initial)) URL.revokeObjectURL(p.previewDataUrl);
    }
  };
}
