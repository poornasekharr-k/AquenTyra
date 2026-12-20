// Synthetic accounts only. Append isolated records and restore by revision.
// No service credentials, stored sessions, auth emails, or existing workspace edits.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import sharp from "sharp";
import { syntheticWorkspace } from "./fixture.mjs";
import { isDeepStrictEqual } from "node:util";
import { wellnessSummary, formatDateISO } from "../src/lib/utils.ts";

const config = parseEnv(readFileSync(".env.local", "utf8"));
const url = config.NEXT_PUBLIC_SUPABASE_URL;
const key = config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let phase = "test configuration";
const accounts = [];
const run = crypto.randomUUID();
const table = "wellness_workspaces";
const bucket = "water-photos";
function verify(ok) {
  if (!ok) throw new Error("Check failed");
}
async function data(request) {
  const result = await request;
  if (result.error) {
    const code = String(result.error.code ?? result.error.statusCode ?? "");
    if (/^[A-Za-z0-9_]{1,48}$/.test(code)) console.log("Service error code",code);
    throw new Error("Service request failed");
  }
  return result.data;
}
function client() {
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
async function waterAPI(account) {
  const jar = new Map();
  const browser = createBrowserClient(url,key,{
    isSingleton:false,
    cookies:{
      getAll:()=>Array.from(jar,([name,value])=>({name,value})),
      setAll:values=>values.forEach(({name,value})=>value ? jar.set(name,value) : jar.delete(name))
    }
  });
  const {session} = await data(account.db.auth.getSession());
  await data(browser.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token}));
  const cookie = Array.from(jar,([name,value])=>name+"="+value).join("; ");
  verify(cookie.length>0);
  return payload=>fetch("http://localhost:3000/api/water-logs",{
    redirect:"error",method:payload?"POST":"GET",headers:{cookie,"Content-Type":"application/json"},
    body:payload?JSON.stringify(payload):undefined
  });
}
async function login(account) {
  const auth = await data(account.db.auth.signInWithPassword(account.credentials));
  verify(auth.user.email_confirmed_at);
  account.id = auth.user.id;
}
async function logout(account) {
  await data(account.db.auth.signOut({scope:"local"}));
  verify(!(await data(account.db.auth.getSession())).session);
}
async function save(account,body) {
  const updated = await data(account.db.from(table).update({body}).eq("owner_id",account.id)
    .eq("revision",account.revision).eq("body->>testRun",run).select("revision").single());
  account.revision = updated.revision;
  account.body = body;
}
async function test() {
  verify(/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) && key?.startsWith("sb_publishable_"));
  const settings = parseEnv(readFileSync(".env.test.local","utf8"));
  for (const label of process.argv.includes("--single") ? ["A"] : ["A","B"]) {
    const credentials = {email:settings["AQ_TEST_"+label+"_EMAIL"],password:settings["AQ_TEST_"+label+"_PASSWORD"]};
    verify(credentials.email && credentials.password);
    const account = {db:client(),credentials};
    accounts.push(account);
    phase = "confirmed synthetic login " + label;
    await login(account);
    phase = "workspace preflight " + label;
    const row = await data(account.db.from(table).select("body,revision").eq("owner_id",account.id).maybeSingle());
    account.original = row;
    console.log(label, row ? "Existing workspace, onboarding completed: "+Boolean(row.body.onboardingCompleted) : "Empty workspace");
  }
  const [a,b] = accounts;
  verify(a.id !== b?.id);
  if (process.argv.includes("--preflight")) return;
  if (process.argv.includes("--private-release")) {
    verify(b);
    for (const [owner,other] of [[a,b],[b,a]]) {
      phase = "private release workspace";
      if (!owner.original) {
        const body = syntheticWorkspace(owner.id,run);
        const created = await data(owner.db.from(table).insert({owner_id:owner.id,body}).select("revision").single());
        owner.revision = created.revision;
      }
      phase = "private release owner and sharing checks";
      verify((await data(other.db.from(table).select("owner_id").eq("owner_id",owner.id))).length===0);
      // An invalid body would fail the constraint if a row were visible for update.
      verify((await data(other.db.from(table).update({body:null}).eq("owner_id",owner.id).select("owner_id"))).length===0);
      verify((await other.db.rpc("shared_wellness")).error?.code==="42501");
      verify((await owner.db.rpc("resolve_recipient",{account:other.id,address:other.credentials.email})).error?.code==="42501");
      phase = "private release storage";
      const profile = owner.original?.body.profiles.find(p=>p.relationship==="self")?.id ?? owner.id;
      const path = owner.id+"/"+profile+"/"+run+".jpg";
      const jpg = await sharp({create:{width:8,height:8,channels:3,background:"#0099bb"}}).jpeg().toBuffer();
      const storage = owner.db.storage.from(bucket);
      await data(storage.upload(path,jpg,{contentType:"image/jpeg",cacheControl:"0"}));
      owner.path=path;
      const foreign = other.db.storage.from(bucket);
      verify((await foreign.download(path)).error);
      verify((await foreign.createSignedUrl(path,30)).error);
      const removal = await foreign.remove([path]);
      verify(removal.error || removal.data?.length===0);
      verify((await data(storage.download(path))).size===jpg.length);
      verify((await client().storage.from(bucket).download(path)).error);
    }
    console.log("Both directions passed for private records, paused sharing and private storage");
    return;
  }
  if (b)
  console.log("Two separate confirmed logins passed");

  for (const account of accounts) {
    phase = "synthetic workspace creation";
    const profileId = account.profileId = crypto.randomUUID();
    const body = syntheticWorkspace(profileId,run);
    body.profiles[0].fullName = "Synthetic " + run;
    if (account.original) {
      const before = account.original.body;
      verify(!before.testRun && before.onboardingCompleted);
      const merged = structuredClone(before);
      merged.testRun = run;
      for (const [field,items] of Object.entries(body)) {
        if (Array.isArray(items)) merged[field] = [...items,...(merged[field] ?? [])];
      }
      Object.assign(merged.reminderSettings,body.reminderSettings);
      const saved = await data(account.db.from(table).update({body:merged}).eq("owner_id",account.id)
        .eq("revision",account.original.revision).select("revision").single());
      account.revision = saved.revision;
      account.body = merged;
      continue;
    }
    account.body = body;
    const saved = await data(account.db.from(table).insert({owner_id:account.id,body}).select("revision").single());
    account.revision = saved.revision;
  }
  phase = "cross-account read and write isolation";
  if (b) for (const [owner,other] of [[a,b],[b,a]]) {
    const db = other.db;
    verify((await data(db.from(table).select("owner_id").eq("owner_id",owner.id))).length === 0);
    verify((await data(db.from(table).update({revision:owner.revision}).eq("owner_id",owner.id)
      .eq("revision",owner.revision).select("owner_id"))).length === 0);
  }
  phase = "private photo";
  const path = a.id+"/"+a.profileId+"/"+run+".jpg";
  const jpeg = await sharp({create:{width:16,height:16,channels:3,background:"#0891b2"}}).jpeg().toBuffer();
  await data(a.db.storage.from(bucket).upload(path,jpeg,{contentType:"image/jpeg",cacheControl:"0"}));
  a.path = path;
  verify((await data(a.db.storage.from(bucket).download(path))).size === jpeg.length);
  if (b) verify((await b.db.storage.from(bucket).download(path)).error);
  verify((await client().storage.from(bucket).download(path)).error);
  const publicURL = a.db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  const response = await fetch(publicURL,{redirect:"error"});
  verify([400,401,403,404].includes(response.status));
  console.log("Private photo checks passed");
  a.body.waterLogs[0].photos = [{id:run,storagePath:path,previewDataUrl:"",type:"single",
    sizeBytes:jpeg.length,metadataStripped:true,uploadedAt:new Date().toISOString()}];
  await save(a,a.body);
  if (b) {
  phase = "photo association and caregiver permissions";
  verify(await data(a.db.rpc("resolve_recipient",{account:b.id,address:b.credentials.email}))===b.id);
  const link = {ownerProfileId:a.profileId,recipientId:b.id,caregiverEmail:b.credentials.email,
    status:"active",permissions:{viewWater:true}};
  a.body.caregivers.unshift(link);
  await save(a,a.body);
  const shared = async () => (await data(b.db.rpc("shared_wellness"))).filter(v=>v.name==="Synthetic "+run);
  const views = await shared();
  verify(views.length===1 && views[0].water[0].ml===200 && !views[0].medicines && !views[0].activity);
  verify(Object.keys(views[0].water[0]).sort().join(",")==="ml,time");
  if (b) verify((await b.db.storage.from(bucket).download(path)).error);
  link.permissions={viewMedicines:true,viewActivity:true};
  await save(a,a.body);
  const [changed] = await shared();
  verify(!changed.water && changed.medicines[0].name==="Synthetic" && changed.activity[0].minutes===20);
  link.status="revoked";
  await save(a,a.body);
  verify((await shared()).length===0);
  console.log("Caregiver permissions and revocation passed");
  }
  phase = "guardian consent and age safeguards";
  const subject = b ?? a;
  const adult = subject.body;
  const minor = structuredClone(adult);
  minor.profiles[0].dateOfBirth = "2020-01-01";
  minor.activityLogs[0].estimatedCalories = null;
  const rejected = async () => {
    const result = await subject.db.from(table).update({body:minor}).eq("owner_id",subject.id)
      .eq("revision",subject.revision).select("revision").single();
    if (result.data) subject.revision = result.data.revision;
    verify(result.error?.code==="P0001");
  };
  await rejected();
  Object.assign(minor.profiles[0],{guardianManaged:true,guardianConsentGiven:true});
  await save(subject,structuredClone(minor));
  minor.activityLogs[0].estimatedCalories = 50;
  await rejected();
  const deniedPath = subject.id+"/"+subject.profileId+"/"+crypto.randomUUID()+".jpg";
  const denied = await subject.db.storage.from(bucket).upload(deniedPath,jpeg,{contentType:"image/jpeg"});
  if (!denied.error) await data(subject.db.storage.from(bucket).remove([deniedPath]));
  verify(/row.level security|unauthorized/i.test(denied.error?.message ?? "") || Number(denied.error?.statusCode)===403);
  await save(subject,adult);
  console.log("Guardian consent, blocked minor calories and photo storage passed");
  const anon = await client().from(table).select("owner_id").eq("owner_id",a.id);
  verify(anon.error?.code==="42501" || anon.data?.length===0);
  verify((await data(a.db.rpc("resolve_recipient",{account:a.id,address:a.credentials.email})))===null);
  console.log("Anonymous denial and self-invitation check passed");
  phase = "Next.js water API";
  const post = await waterAPI(a);
  const payload = {profileId:a.profileId,amountMl:125,idempotencyKey:run};
  verify((await post({...payload,profileId:b?.profileId ?? crypto.randomUUID()})).status===403);
  verify((await post({...payload,amountMl:-1})).status===400);
  const created = await post(payload);
  verify(created.status===201);
  const saved = await data(a.db.from(table).select("revision,body").eq("owner_id",a.id).single());
  a.revision = saved.revision;
  verify(saved.body.waterLogs[0].amountMl===125 && saved.body.waterLogs[0].idempotencyKey===run);
  a.body.waterLogs.unshift(saved.body.waterLogs[0]);
  verify((await post(payload)).status===200);
  const read = await post();
  verify(read.status===200 && (await read.json()).logs.filter(w=>w.profile_id===a.profileId).length===2);
  console.log("Authenticated water API, profile isolation, validation and retry checks passed");
  phase = "logout, fresh login and persistence";
  await logout(a);
  a.db = client();
  await login(a);
  const {body} = await data(a.db.from(table).select("body").eq("owner_id",a.id).single());
  verify(isDeepStrictEqual(body,a.body));
  const totals = wellnessSummary(body,a.profileId,formatDateISO(new Date(body.waterLogs[0].loggedAt)),7,true);
  verify(totals.totalWater===325 && totals.takenDoses===1 && totals.totalActivity===20 && totals.totalEstKcal>0);
  verify((await data(a.db.storage.from(bucket).download(body.waterLogs[1].photos[0].storagePath))).size===jpeg.length);
  console.log("Fresh session persisted full wellness document, analytics and private evidence");
  if (process.argv.includes("--profile")) {
    phase = "browser onboarding";
    a.body.activeProfileId = a.profileId;
    a.body.reminderSettings[a.profileId].medicineEnabled = false;
    await save(a,a.body);
    const {testProfile} = await import("./profile-browser.mjs");
    await testProfile(a);
  }
}
try {
  await test();
} catch {
  console.log("Hosted check stopped at " + phase + ". No credentials logged.");
  process.exitCode = 1;
} finally {
  for (const account of accounts) {
    try {
      if (account.path) {
        const deleted = await data(account.db.storage.from(bucket).remove([account.path]));
        verify(deleted.length === 1);
      }
      if (account.revision) {
        const restore = account.original ? account.db.from(table).update({body:account.original.body}) : account.db.from(table).delete();
        const deleted = await data(restore.eq("owner_id",account.id)
          .eq("revision",account.revision).eq("body->>testRun",run).select("owner_id"));
        verify(deleted.length === 1);
        const restored = await data(account.db.from(table).select("body").eq("owner_id",account.id).maybeSingle());
        verify(isDeepStrictEqual(restored?.body,account.original?.body));
      }
    } catch {
      console.log("Synthetic cleanup incomplete. Check the test accounts.");
      process.exitCode = 1;
    }
    if (account.id) {
      try { await logout(account); }
      catch { console.log("Test session logout failed"); process.exitCode = 1; }
    }
  }
  if (!process.exitCode) console.log("Synthetic cleanup and logout passed");
}
