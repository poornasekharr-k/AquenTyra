import { z } from "zod";

export const waterLogSchema = z.object({
  amountMl: z
    .number()
    .int()
    .min(10, "Minimum water log is 10 ml.")
    .max(3000, "Please double-check entries above 3,000 ml in a single log."),
  note: z.string().max(240, "Note must be 240 characters or fewer.").optional(),
  containerCapacityMl: z.number().int().min(50).max(5000).optional(),
});

export const medicineScheduleSchema = z.object({
  name: z.string().trim().min(1, "Medicine name is required.").max(120),
  dosage: z.string().trim().min(1, "Dosage is required (as prescribed).").max(80),
  frequency: z.enum(["daily", "specific_days", "as_needed"]),
  times: z.array(z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm format.")).min(1, "Add at least one time."),
  weekdays: z.array(z.number().int().min(0).max(6)),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  instructions: z.string().max(400).optional(),
  stockQuantity: z.number().min(0).max(10000),
  stockUnit: z.string().trim().min(1).max(30),
  refillThreshold: z.number().min(0).max(1000),
}).refine(m => new Set(m.times).size === m.times.length, "Enter each reminder time only once.")
  .refine(m => m.frequency !== "specific_days" || m.weekdays.length > 0, "Choose at least one weekday.")
  .refine(m => !m.endDate || m.endDate >= m.startDate, "End date must be on or after the start date.");

export const activityLogSchema = z.object({
  type: z.enum([
    "walking",
    "running",
    "cycling",
    "gym",
    "yoga",
    "swimming",
    "sports",
    "dancing",
    "movement",
    "other",
  ]),
  durationMinutes: z.number().int().min(1, "Enter at least 1 minute.").max(720, "Max 720 minutes per entry."),
  intensity: z.enum(["light", "moderate", "vigorous"]),
  performedAt: z.string(),
  notes: z.string().max(300).optional(),
});

export const caregiverInviteSchema = z.object({
  caregiverName: z.string().trim().min(2, "Enter caregiver's full name.").max(100),
  caregiverEmail: z.string().trim().email("Enter a valid email address."),
  relationship: z.string().trim().min(2, "Specify relationship.").max(60),
});

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name.").max(100),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid date of birth."),
  heightCm: z.number().min(40).max(260).optional(),
  weightKg: z.number().min(2).max(350).optional(),
  language: z.enum(["en", "te", "hi"]),
  waterGoalMl: z.number().int().min(100).max(6000).nullable().optional(),
  waterGoalSource: z.enum(["user_defined", "doctor_advised", "not_set"]),
  privacyConsentGiven: z.boolean().refine((v) => v === true, {
    message: "Please review and accept privacy consent to continue.",
  }),
});
