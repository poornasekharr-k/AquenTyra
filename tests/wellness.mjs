import assert from "node:assert/strict";
import { dueWaterSlot, dueRefillSlots, dueMedicineSlots, claimReminderSlot } from "../src/lib/reminders.ts";
import { estimateCaloriesMET, ACTIVITY_META } from "../src/lib/met.ts";

const date = "2026-12-14";
const at = time => new Date(date + "T" + time);
const prefs = {medicineEnabled:true, quietHoursStart:"22:00", quietHoursEnd:"07:00"};
const med = {id:"synthetic", profileId:"p", active:true, times:["08:00","22:15"],
  startDate:date, frequency:"specific_days", weekdays:[1]};
const state = {activeProfileId:"p", reminderSettings:{p:prefs}, medicineSchedules:[med], medicineDoses:[]};
const due = time => dueMedicineSlots(state, at(time), date);
assert.deepEqual(due("07:59"),[]);
const slots = due("08:00");
assert.equal(slots.length,1);
assert.equal(claimReminderSlot(slots[0]),true);
assert.equal(claimReminderSlot(slots[0]),false);
assert.deepEqual(due("22:15"),[]);
med.weekdays = [0];
assert.deepEqual(due("08:00"),[]);
med.weekdays = [1];
state.medicineDoses.push({scheduleId:med.id, scheduledDate:date,scheduledTime:"08:00",
  status:"snoozed", snoozedUntil:at("08:15").toISOString()});
assert.deepEqual(due("08:00"),[]);
assert.equal(due("08:15").length,1);
state.medicineDoses[0].status="taken";
assert.deepEqual(due("08:15"),[]);
const estimate = estimateCaloriesMET("walking","moderate",30,70);
assert.equal(estimate.estimatedKcal,Math.round(ACTIVITY_META.walking.met.moderate * 3.5 * 70 * 30 / 200));
console.log("Passed schedule, snooze, quiet hours, duplicate suppression, dose and MET checks");

import { wellnessSummary } from "../src/lib/utils.ts";
import { getAgeGroup, getAgePolicy } from "../src/lib/age-adaptive.ts";
const logs = {
  waterLogs: [{profileId:"p",amountMl:250,loggedAt:at("10:00").toISOString()},
    {profileId:"other",amountMl:600,loggedAt:at("10:00").toISOString()}],
  activityLogs: [{profileId:"p",performedAt:at("11:00").toISOString(),durationMinutes:30,
    estimatedCalories:estimate.estimatedKcal}],
  medicineDoses: [state.medicineDoses[0],{profileId:"p",scheduledDate:"2026-12-07",status:"taken"}]
};
logs.medicineDoses[0].profileId = "p";
for (const days of [7,14,30]) {
  const report = wellnessSummary(logs,"p",date,days,true);
  assert.equal(report.series.length,days);
  assert.equal(report.totalWater,250);
  assert.equal(report.totalActivity,30);
  assert.equal(report.totalEstKcal,estimate.estimatedKcal);
  assert.equal(report.takenDoses,days===7?1:2);
}
for (const age of [12,13,17,18,60]) {
  const policy = getAgePolicy(getAgeGroup(age));
  assert.equal(policy.requireGuardianConsent,age<18);
  assert.equal(policy.allowCalorieEstimate,age>=18);
  assert.equal(wellnessSummary(logs,"p",date,7,policy.allowCalorieEstimate).totalEstKcal,
    age<18?0:estimate.estimatedKcal);
}
console.log("Passed profile-scoped analytics, date ranges and age boundaries");

prefs.refillEnabled=true;
med.stockQuantity=2;
med.refillThreshold=2;
state.notificationHistory=[];
assert.deepEqual(dueRefillSlots(state,at("23:00"),date),[]);
const refills=dueRefillSlots(state,at("10:00"),date);
assert.equal(refills.length,1);
state.notificationHistory.push({reminderKey:refills[0]});
assert.deepEqual(dueRefillSlots(state,at("10:00"),date),[]);
state.notificationHistory=[];
med.stockQuantity=3;
assert.deepEqual(dueRefillSlots(state,at("10:00"),date),[]);
console.log("Refill threshold, quiet hours and duplicate suppression passed");

prefs.quietHoursStart="00:15";
prefs.quietHoursEnd="06:30";
state.medicineDoses=[{profileId:"p",status:"snoozed",scheduleId:med.id,scheduledDate:date,
  scheduledTime:"23:55",snoozedUntil:new Date("2026-12-15T00:10").toISOString()}];
assert.equal(dueMedicineSlots(state,new Date("2026-12-15T00:10"),"2026-12-15").length,1);
assert.deepEqual(dueRefillSlots(state,new Date("2026-12-15T00:15"),"2026-12-15"),[]);
console.log("Overnight snooze passed");

Object.assign(prefs,{waterEnabled:true,waterStartTime:"06:30",waterIntervalMinutes:90,quietHoursStart:"22:00",quietHoursEnd:"07:00"});
state.notificationHistory=[];
const water=time=>dueWaterSlot(state,at(time),date);
assert.equal(water("06:30"),null);
assert.equal(water("07:59"),null);
assert.ok(water("08:00"));
state.notificationHistory.push({reminderKey:water("08:00")});
assert.equal(water("08:00"),null);
assert.ok(water("09:30"));
prefs.waterEnabled=false;
assert.equal(water("09:30"),null);
console.log("Water interval, start time, disabled, quiet and duplicate checks passed");
