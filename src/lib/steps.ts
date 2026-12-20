import type { DailySteps, WorkspaceState } from "./types";

export type StepChange = {
  profileId: string;
  day: string;
  entry: DailySteps | null;
  device?: string;
  connect?: boolean;
};

export function canLinkSteps(state: WorkspaceState, owner?: string) {
  const p = state.profiles.find(profile => profile.id === state.activeProfileId);
  return !!owner && state.mode === "supabase" && state.onboardingCompleted && p?.id === owner &&
    p.relationship === "self" && Number.isFinite(Date.parse(p.dateOfBirth)) &&
    p.ageYears >= 18 && ["adult", "senior"].includes(p.ageGroup) &&
    !p.guardianManaged && p.privacyConsentGiven &&
    !state.consents.some(c => c.profileId === owner && c.consentType === "health_data" && !c.granted);
}

// Store a snapshot, never a delta. A stale read cannot overwrite manual input or
// another profile after switching, disconnecting, withdrawing consent or midnight.
export function applyStepChange(state: WorkspaceState, change: StepChange, today: string, owner?: string) {
  const { profileId, day, entry, device, connect } = change;
  const p = state.profiles.find(profile => profile.id === profileId);
  if (!p || profileId !== state.activeProfileId || day !== today || !p.privacyConsentGiven ||
      (p.ageYears < 18 && !p.guardianConsentGiven) ||
      state.consents.some(c => c.profileId === profileId && c.consentType === "health_data" && !c.granted))
    return state;
  if (entry && (!Number.isSafeInteger(entry.count) || entry.count < 0 || entry.count > 200000)) return state;
  if (device || connect || (entry && entry.source !== "manual")) {
    if (!device || !canLinkSteps(state, owner) || (!connect && p.stepDevice !== device)) return state;
  }
  const days = { ...p.stepDays };
  const old = days[day];
  if (entry) {
    if (old?.source === entry.source && old.count === entry.count && p.stepDevice === device) return state;
    days[day] = entry;
  } else if (!device) {
    delete days[day];
  }
  return { ...state, profiles: state.profiles.map(profile => profile === p ?
    { ...p, stepDays: days, stepDevice: device } : profile) };
}
