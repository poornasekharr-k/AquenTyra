import { estimateCaloriesMET } from "../src/lib/met.ts";
import { formatDateISO } from "../src/lib/utils.ts";

export function syntheticWorkspace(profileId, testRun) {
  const timestamp = new Date().toISOString();
  const date = formatDateISO(new Date(timestamp));
  const record = {profileId};
  return {
    testRun, mode:"supabase", demoSessionActive:false, onboardingCompleted:true,
    activeProfileId:profileId, language:"en", lastSyncedAt:timestamp, pendingOfflineCount:0,
    profiles:[{id:profileId, fullName:"Synthetic", relationship:"self", dateOfBirth:"1990-01-01",
      privacyConsentGiven:true, privacyConsentAt:timestamp, preferredUnits:"metric", language:"en",
      healthConditions:[], allergies:[], wellnessGoals:[], preferredReminderTimes:["08:30"],
      dashboardCards:{water:true, medicines:true, activity:true, calories:true}, waterGoalMl:1500,
      waterGoalSource:"user_defined", avatarInitials:"ST", avatarColor:"#0891b2", createdAt:timestamp}],
    consents:["photo_storage","caregiver_sharing","health_data"].map(consentType =>
      ({...record,id:crypto.randomUUID(),consentType,granted:true,updatedAt:timestamp})),
    waterLogs:[{...record,id:"water",amountMl:200,loggedAt:timestamp,note:"Private test",source:"custom"}],
    medicineSchedules:[{...record,id:"medicine",name:"Synthetic",times:["08:30"],active:true,
      frequency:"daily",weekdays:[],startDate:date,dosage:"Test",stockQuantity:2,stockUnit:"units",
      refillThreshold:1,createdAt:timestamp}],
    medicineDoses:[{...record,id:"dose",scheduleId:"medicine",scheduledDate:date,
      scheduledTime:"08:30",status:"taken",recordedAt:timestamp}],
    refillLogs:[{...record,id:"refill",scheduleId:"medicine",deltaQuantity:3,resultingStock:3,
      reason:"Synthetic",recordedAt:timestamp}],
    activityLogs:[{...record,id:"movement",type:"walking",intensity:"moderate",source:"manual",
      durationMinutes:20,performedAt:timestamp,estimatedCalories:estimateCaloriesMET("walking","moderate",20,70).estimatedKcal}],
    reminderSettings:{[profileId]:{...record,medicineEnabled:true,waterEnabled:false,
      quietHoursStart:"22:00",quietHoursEnd:"06:00",snoozeMinutes:15,timezone:"UTC"}},
    notificationHistory:[{...record,id:"notification",category:"medicine",channel:"in_app",
      title:"Synthetic",body:"Test",deliveredAt:timestamp,verifiedDelivery:false}],
    accessibility:{darkMode:false,voiceReminders:false,hideSensitiveVoiceDetails:true,uiMode:"standard"},
    caregivers:[]
  };
}
