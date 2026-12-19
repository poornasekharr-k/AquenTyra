import type { AgeGroup, WellnessProfile } from "./types";

export function calculateAgeYears(dateOfBirth: string, referenceDateISO?: string): number {
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return 30;
  const today = referenceDateISO ? new Date(`${referenceDateISO}T00:00:00`) : new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function getAgeGroup(ageYears: number): AgeGroup {
  if (ageYears <= 12) return "child";
  if (ageYears <= 17) return "teen";
  if (ageYears <= 59) return "adult";
  return "senior";
}

export interface AgePolicy {
  group: AgeGroup;
  label: string;
  summary: string;
  allowCalorieEstimate: boolean;
  requireGuardianConsent: boolean;
  guardianManagedByDefault: boolean;
  suggestSimplifiedUI: boolean;
  allowWeightLossGoals: boolean;
  hydrationGuidance: string;
  activityGuidance: string;
  encouragementTone: string;
  toneBadgeVariant: "default" | "teal" | "amber" | "slate";
}

export function getAgePolicy(ageGroup: AgeGroup): AgePolicy {
  switch (ageGroup) {
    case "child":
      return {
        group: "child",
        label: "Child (0–12)",
        summary: "Parent or guardian-managed routines. Simple check-ins with no calorie tracking or automatic hydration targets.",
        allowCalorieEstimate: false,
        requireGuardianConsent: true,
        guardianManagedByDefault: true,
        suggestSimplifiedUI: true,
        allowWeightLossGoals: false,
        hydrationGuidance:
          "Use only parent/guardian-managed and pediatrician-directed drinking routines. Never auto-prescribe amounts for infants or children.",
        activityGuidance: "Focus on joyful play, active hobbies, and participating in everyday movement.",
        encouragementTone: "Playful, warm, and guardian-guided.",
        toneBadgeVariant: "teal",
      };
    case "teen":
      return {
        group: "teen",
        label: "Teen (13–17)",
        summary: "Habit-building dashboard focused on joyful movement, hydration logging, and privacy. No weight-loss or calorie-burning goals.",
        allowCalorieEstimate: false,
        requireGuardianConsent: true,
        guardianManagedByDefault: false,
        suggestSimplifiedUI: false,
        allowWeightLossGoals: false,
        hydrationGuidance: "Log hydration at your own pace or based on advice from a trusted healthcare professional or parent.",
        activityGuidance: "Celebrate participation, energy, and consistency — never calorie burning or appearance goals.",
        encouragementTone: "Supportive, respectful, and pressure-free.",
        toneBadgeVariant: "default",
      };
    case "adult":
      return {
        group: "adult",
        label: "Adult (18–59)",
        summary: "Complete wellness hub with hydration tracking, medicine schedules, activity trends, and optional estimated energy expenditure.",
        allowCalorieEstimate: true,
        requireGuardianConsent: false,
        guardianManagedByDefault: false,
        suggestSimplifiedUI: false,
        allowWeightLossGoals: false,
        hydrationGuidance:
          "Set your own personal target or enter a healthcare professional's advice. Fluid restrictions always override personal goals.",
        activityGuidance: "Track movement comfortably and listen to your body — rest whenever you feel unwell or injured.",
        encouragementTone: "Calm, clear, and encouraging.",
        toneBadgeVariant: "default",
      };
    case "senior":
      return {
        group: "senior",
        label: "Senior (60+)",
        summary: "Full wellness features with optional simplified layout, large readable buttons, voice reminders, refill tracking, and caregiver support.",
        allowCalorieEstimate: true,
        requireGuardianConsent: false,
        guardianManagedByDefault: false,
        suggestSimplifiedUI: true,
        allowWeightLossGoals: false,
        hydrationGuidance:
          "Always prioritize a doctor's fluid guidance or restriction. Log sips comfortably throughout the day without rushing.",
        activityGuidance: "Gentle, steady movement suited to your comfort and mobility. Stop and consult a professional if anything feels painful.",
        encouragementTone: "Warm, respectful, and easy to read.",
        toneBadgeVariant: "amber",
      };
  }
}

export function getGentleEncouragement(profile: WellnessProfile, waterCount: number, medsTaken: number, activityMins: number): string {
  if (profile.ageGroup === "child") {
    if (waterCount > 0 || activityMins > 0) {
      return `Great daily routine check-in for ${profile.fullName.split(" ")[0]}! Every small step counts.`;
    }
    return `Ready for a calm, happy day together with ${profile.fullName.split(" ")[0]}.`;
  }
  if (profile.ageGroup === "teen") {
    if (activityMins >= 20) {
      return "Nice job making time to move today — consistency and enjoyment matter most.";
    }
    return "Small habits add up. Take things at your own comfortable pace today.";
  }
  if (profile.ageGroup === "senior") {
    if (medsTaken > 0 && waterCount > 0) {
      return "Well done keeping up with today's calm routine. Remember to rest comfortably too.";
    }
    return "Good to see you today. Take one calm step at a time — no rush.";
  }
  if (waterCount > 0 && medsTaken > 0) {
    return "You are building steady, healthy rhythms today. Keep going gently.";
  }
  return "Small habits create healthier days. Choose one simple check-in to start.";
}
