import type { DailySteps, WorkspaceState } from "./types";

export type StepChange = {
  profileId: string;
  day: string;
  entry: DailySteps | null;
};

// Each profile has one replaceable manual total per local calendar day.
export function applyStepChange(state: WorkspaceState, change: StepChange, today: string) {
  const { profileId, day, entry } = change;
  const profile = state.profiles.find(p => p.id === profileId);
  if (!profile || profileId !== state.activeProfileId || day !== today || !profile.privacyConsentGiven ||
      (profile.ageYears < 18 && !profile.guardianConsentGiven) ||
      state.consents.some(c => c.profileId === profileId && c.consentType === "health_data" && !c.granted))
    return state;
  const days = { ...profile.stepDays };
  const old = days[day];
  if (entry) {
    if (entry.source !== "manual" || !Number.isSafeInteger(entry.count) ||
        entry.count < 0 || entry.count > 200000) return state;
    if (old?.source === entry.source && old.count === entry.count) return state;
    days[day] = entry;
  } else {
    if (!old) return state;
    delete days[day];
  }
  return { ...state, profiles: state.profiles.map(p => p === profile ? { ...p, stepDays: days } : p) };
}
