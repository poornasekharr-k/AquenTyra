import type { ActivityIntensity, ActivityType } from "./types";

/**
 * Reference MET values drawn from the 2011 Compendium of Physical Activities
 * (Ainsworth et al., Med Sci Sports Exerc. 2011;43(8):1575–1581).
 *
 * IMPORTANT: MET-based calorie expenditure is an approximation only.
 * Actual energy expenditure varies substantially by body composition, age,
 * fitness level, environment, and movement efficiency.
 */
export const ACTIVITY_META: Record<
  ActivityType,
  {
    label: string;
    emoji: string;
    met: Record<ActivityIntensity, number>;
    example: string;
  }
> = {
  walking: {
    label: "Walking",
    emoji: "🚶",
    met: { light: 2.8, moderate: 3.5, vigorous: 4.8 },
    example: "Casual stroll, brisk walk, or walking errands",
  },
  running: {
    label: "Running",
    emoji: "🏃",
    met: { light: 6.0, moderate: 8.3, vigorous: 10.5 },
    example: "Easy jog or steady outdoor run",
  },
  cycling: {
    label: "Cycling",
    emoji: "🚴",
    met: { light: 4.0, moderate: 6.8, vigorous: 8.5 },
    example: "Leisure ride or stationary bike",
  },
  gym: {
    label: "Gym Workout",
    emoji: "🏋️",
    met: { light: 3.5, moderate: 5.0, vigorous: 6.5 },
    example: "Strength training or circuit workout",
  },
  yoga: {
    label: "Yoga",
    emoji: "🧘",
    met: { light: 2.3, moderate: 3.0, vigorous: 4.0 },
    example: "Stretching, Hatha, or Vinyasa flow",
  },
  swimming: {
    label: "Swimming",
    emoji: "🏊",
    met: { light: 4.5, moderate: 6.0, vigorous: 8.3 },
    example: "Relaxed laps or water aerobics",
  },
  sports: {
    label: "Sports",
    emoji: "🏸",
    met: { light: 4.0, moderate: 5.5, vigorous: 7.5 },
    example: "Badminton, basketball, cricket, or tennis",
  },
  dancing: {
    label: "Dancing",
    emoji: "💃",
    met: { light: 3.0, moderate: 4.8, vigorous: 6.5 },
    example: "Home dancing, Zumba, or social dance",
  },
  movement: {
    label: "Everyday Movement",
    emoji: "🌿",
    met: { light: 2.5, moderate: 3.3, vigorous: 4.3 },
    example: "Gardening, light housework, or mobility breaks",
  },
  other: {
    label: "Other Activity",
    emoji: "✨",
    met: { light: 2.5, moderate: 4.0, vigorous: 6.0 },
    example: "Any other movement you enjoy",
  },
};

export interface CalorieEstimateResult {
  estimatedKcal: number;
  metValue: number;
  formulaText: string;
}

/**
 * Standard Compendium formula:
 * kcal = MET × 3.5 × weight_kg / 200 × duration_minutes
 */
export function estimateCaloriesMET(
  type: ActivityType,
  intensity: ActivityIntensity,
  durationMinutes: number,
  weightKg: number
): CalorieEstimateResult {
  const metValue = ACTIVITY_META[type].met[intensity];
  const safeDuration = Math.max(0, durationMinutes);
  const safeWeight = Math.max(20, Math.min(300, weightKg));
  const raw = ((metValue * 3.5 * safeWeight) / 200) * safeDuration;
  return {
    estimatedKcal: Math.round(raw),
    metValue,
    formulaText: `(${metValue} MET × 3.5 × ${safeWeight} kg ÷ 200) × ${safeDuration} min`,
  };
}
