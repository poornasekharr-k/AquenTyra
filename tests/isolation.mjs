import { syntheticWorkspace } from "./fixture.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { PGlite } = createRequire(import.meta.url)("@electric-sql/pglite");
const db = new PGlite();
const a = crypto.randomUUID(), b = crypto.randomUUID();
const as = id => db.exec("set role authenticated; set app.uid = '"+id+"'");
const rows = async sql => (await db.query(sql)).rows;
try {
 await db.exec(`
 create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamp,deleted_at timestamp);
 insert into auth.users values ('${a}','a@example.invalid',now(),null),('${b}','b@example.invalid',now(),null);
 create function auth.uid() returns uuid language sql stable as $$ select current_setting('app.uid')::uuid $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to authenticated;
 grant select,insert,delete on storage.objects to authenticated;
 create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;`);
 const check = () => rows(readFileSync("supabase/check_workspace.sql","utf8"));
 for (const name of ["0001_initial_schema","0002_workspace"]) {
   await db.exec(readFileSync("supabase/migrations/"+name+".sql","utf8").replace(/^\uFEFF/,"").replace("create extension if not exists pgcrypto;",""));
   const [status] = await check();
   assert.equal(status.initial_schema,true);
   assert.equal(status.private_bucket,true);
   assert.equal(Number(status.initial_photo_policies),name.startsWith("0001")?3:0);
   if (name.startsWith("0002")) {
     assert.ok(status.workspace_table && status.workspace_rls && status.owner_policy);
     assert.equal(Number(status.workspace_photo_policies),3);
     assert.ok(status.sharing_function && status.recipient_function);
   }
 }
 const doc = {onboardingCompleted:true,profiles:[{id:"p",dateOfBirth:"1990-01-01",privacyConsentGiven:true,fullName:"Sample"}],
   waterLogs:[{profileId:"p",amountMl:200,note:"private"}],activityLogs:[],medicineSchedules:[],
   consents:["photo_storage","caregiver_sharing"].map(consentType=>({profileId:"p",consentType,granted:true})),caregivers:[]};
 // Both the device binding and daily totals must remain outside the caregiver view.
 doc.profiles[0].stepDevice = "synthetic-installation";
 doc.profiles[0].stepDays = {"2026-12-19":{source:"manual",count:450}};
 const insert = id => db.query("insert into wellness_workspaces(owner_id,body) values ($1,$2)",[id,doc]);
 const update = () => db.query("update wellness_workspaces set body=$1",[doc]);
 await as(a);
 const full = syntheticWorkspace(a,crypto.randomUUID());
 await db.query("insert into wellness_workspaces(owner_id,body) values ($1,$2)",[a,full]);
 assert.deepEqual((await rows("select body from wellness_workspaces"))[0].body,full);
 await db.query("delete from wellness_workspaces where owner_id=$1",[a]);
 console.log("Full wellness document round trip passed");
 doc.medicineSchedules = [{profileId:"p",name:"Synthetic",times:["08:30"],active:true}];
 doc.activityLogs = [{profileId:"p",durationMinutes:20,estimatedCalories:90}];
 await insert(a);
 const [persisted] = await rows("select body,revision from wellness_workspaces");
 assert.deepEqual(persisted.body,doc);
 await update();
 assert.equal((await db.query("update wellness_workspaces set body=body where revision=$1",[persisted.revision])).affectedRows,0);
 doc.activityLogs = [];
 assert.equal((await rows("select resolve_recipient('b@example.invalid','"+b+"') as id"))[0].id,b);
 assert.equal((await rows("select resolve_recipient('b@example.invalid','"+a+"') as id"))[0].id,null);
 const upload = () => db.query("insert into storage.objects values ('water-photos',$1)",[a+"/p/abc.jpg"]);
 await upload();
 assert.equal((await rows("select * from storage.objects")).length,1);
 await as(b);
 await insert(b);
 assert.deepEqual(await rows("select owner_id from wellness_workspaces"),[{owner_id:b}]);
 assert.equal((await db.query("delete from wellness_workspaces where owner_id=$1",[a])).affectedRows,0);
 assert.equal((await db.query("update wellness_workspaces set body=body where owner_id=$1",[a])).affectedRows,0);
 assert.deepEqual(await rows("select * from storage.objects"),[]);
 await assert.rejects(upload,/row-level security/);
 assert.equal((await db.query("delete from storage.objects")).affectedRows,0);
 assert.deepEqual(await rows("select shared_wellness()"),[]);
 await as(a);
 doc.caregivers=[{ownerProfileId:"p",caregiverEmail:"b@example.invalid",recipientId:b,status:"active",permissions:{viewWater:true}}];
 await update();
 await as(b);
 assert.deepEqual(await rows("select shared_wellness() as data"),[{data:{name:"Sample",water:[{ml:200,time:null}],medicines:null,activity:null}}]);
 await as(a);
 doc.caregivers[0].permissions={viewMedicines:true,viewActivity:true};
 doc.activityLogs=[{profileId:"p",durationMinutes:20,notes:"Private"}];
 await update();
 await as(b);
 assert.deepEqual(await rows("select shared_wellness() as data"),[{data:{name:"Sample",water:null,
   medicines:[{name:"Synthetic",times:["08:30"],active:true}],activity:[{minutes:20,time:null}]}}]);
 await as(a);
 doc.consents[1].granted=false;
 await update();
 await as(b);
 assert.deepEqual(await rows("select shared_wellness()"),[]);
 await as(a);
 doc.consents[1].granted=true;
 doc.caregivers[0].status="revoked";
 await update();
 await as(b);
 assert.deepEqual(await rows("select shared_wellness()"),[]);
 await as(a);
 doc.consents[0].granted=false;
 await update();
 await assert.rejects(upload,/row-level security/);
 doc.consents[0].granted=true;
 doc.profiles[0].dateOfBirth="2020-01-01";
 await assert.rejects(update,/Invalid profile/);
 doc.caregivers[0].status="active";
 Object.assign(doc.profiles[0],{guardianManaged:true,guardianConsentGiven:true});
 await update();
 await assert.rejects(upload,/row-level security/);
 doc.activityLogs=[{profileId:"p",estimatedCalories:100}];
 await assert.rejects(update,/Invalid profile/);
 await as(b);
 assert.deepEqual(await rows("select shared_wellness()"),[]);
 console.log("Passed local PostgreSQL isolation, sharing, photo and minor checks");
} catch(e) { console.error(e.message,e.position,e.detail);process.exitCode=1; }
finally {await db.close()}
