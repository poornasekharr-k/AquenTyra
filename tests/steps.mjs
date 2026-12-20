import assert from "node:assert/strict";
import { applyStepChange } from "../src/lib/steps.ts";
import { syntheticWorkspace } from "./fixture.mjs";
const owner = "sample";
const day = "2026-12-19";
const state = syntheticWorkspace(owner,"step-test");
Object.assign(state.profiles[0], {ageYears:36,ageGroup:"adult"});
const entry = {source:"manual", count:452, updatedAt:day};
const save = (s, patch={}) => applyStepChange(s, {profileId:owner,day,entry,...patch},day);
const first = save(state);
assert.equal(first.profiles[0].stepDays[day].count,452);
assert.equal(save(first),first);
assert.equal(save(first,{day:"2026-12-18"}),first);
assert.equal(save(first,{profileId:"other"}),first);
for (const count of [NaN,-1,1.3,Infinity,200001]) assert.equal(save(first,{entry:{...entry,count}}),first);
const revised = save(first,{entry:{...entry,count:413}});
assert.equal(revised.profiles[0].stepDays[day].count,413);
assert.deepEqual(Object.keys(revised.profiles[0].stepDays),[day]);
const empty = save(revised,{entry:null});
assert.deepEqual(empty.profiles[0].stepDays,{});
const revoked = structuredClone(state);
revoked.consents.find(c=>c.consentType==="health_data").granted=false;
assert.equal(save(revoked),revoked);
for (const fields of [{ageYears:15,guardianConsentGiven:false},{privacyConsentGiven:false}]) {
  const restricted = structuredClone(state);
  Object.assign(restricted.profiles[0],fields);
  assert.equal(save(restricted),restricted);
}
console.log("Manual step entry, replacement, deletion, profile, age, consent and rollover tests passed.");
