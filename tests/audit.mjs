import assert from "node:assert/strict";
import sharp from "sharp";
import {createRequire} from "node:module";
import {parseEnv} from "node:util";
import {mkdirSync,readFileSync} from "node:fs";



import {syntheticWorkspace} from "./fixture.mjs";
const {chromium}=createRequire(import.meta.url)("playwright-core");
const cfg=parseEnv(readFileSync(".env.test.local","utf8"));
const browser=await chromium.launch({channel:"chrome",headless:true});
const origin="http://localhost:3000";
let step="login";
try {
  const page=await browser.newPage({baseURL:origin});
  page.setDefaultTimeout(16000);
  page.on("pageerror",()=>{console.log("runtime error",step);process.exitCode=1});
  // Only record the request category and cache mode, never headers or credentials.
  const observed = new Set();
  let cacheViolation=false;
  await page.exposeFunction("reportCacheMode",(category,mode)=>{
    observed.add(category);
    if(mode!=="no-store")cacheViolation=true;
  });
  await page.addInitScript(()=>{
    const original=window.fetch;
    window.fetch=(input,init)=>{
      const path=new URL(input instanceof Request?input.url:input,location.href).pathname;
      const category=path.match(/^\/(auth|rest|storage)\/v1\//)?.[1];
      if(category)void window.reportCacheMode(category,init?.cache??input.cache);
      return original(input,init);
    };
  });
  const body=syntheticWorkspace("sample","layout");
  body.profiles[0].fullName="Mira";
  Object.assign(body.profiles[0].dashboardCards,{weeklyChart:true,reminders:true,achievements:true});
  body.profiles[0].preferredReminderTimes=["09:00"];
  body.accessibility.rewardsEnabled=true;
  body.profiles[0].avatarInitials="MI";
  body.waterLogs[0].amountMl=950;
  body.reminderSettings.sample.medicineEnabled=false;
  body.medicineSchedules[0].name="Sample medicine";
  body.medicineSchedules[0].dosage="Example dose";
  for(let i=1;i<7;i++)body.waterLogs.push({...body.waterLogs[0],id:"w"+i,amountMl:[0,1200,850,1400,600,1100,900][i],loggedAt:new Date(Date.now()-86400000*i).toISOString()});
  await page.route("**/rest/v1/**",r=>{
    const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,POST,PATCH,OPTIONS"};
    if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers});
    const workspace=r.request().url().includes("wellness_workspaces");
    if(workspace && r.request().method()==="GET"){
      const owner=new URL(r.request().url()).searchParams.get("owner_id")?.slice(3);
      body.waterLogs[0].photos=[{id:"sample",type:"single",storagePath:owner+"/sample/synthetic.jpg"}];
    }
    return r.fulfill({headers,json:workspace?(r.request().method()==="GET"?[{body,revision:crypto.randomUUID()}]:{revision:crypto.randomUUID()}):[]});
  });
  const photo=await sharp({create:{width:16,height:16,channels:3,background:"#0891b2"}}).jpeg().toBuffer();
  await page.route("**/storage/v1/**",r=>r.fulfill({
    headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,OPTIONS"},
    contentType:"image/jpeg",body:photo
  }));
  const axe=createRequire(import.meta.url).resolve("axe-core/axe.min.js");
  async function audit(route){
    step=route;
    await page.goto("/"+route);
    await page.locator("main h1").first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(route ? 350 : 1500);
    if(route==="dashboard")assert(!observed.has("storage"));
    if(route==="water"){
      const photo=page.locator('img[alt$="water container photo"]').first();
      await page.getByRole("button",{name:/Remove .* photo/}).first().scrollIntoViewIfNeeded();
      await photo.waitFor();
      assert(await photo.evaluate(async img=>{await img.decode();return img.naturalWidth===16}));
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
    }
    await page.addScriptTag({path:axe});
    const result=await page.evaluate(async()=>{
      const report=await window.axe.run(document.body,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});
      return {violations:report.violations.map(v=>[v.id,v.nodes.length,...v.nodes.slice(0,2).map(n=>n.target.join(" ").slice(-70))]),
      time:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd)};
    });
    if(result.violations.length)process.exitCode=1;
    console.log(route||"home",result.time,JSON.stringify(result.violations));
    for(const width of [320,375,390,430,768,1024,1440]){
      await page.setViewportSize({width,height:850});
      await page.waitForTimeout(100);
      if(process.argv.includes("--screens") && ["","dashboard","water"].includes(route) && [390,1440].includes(width)){
        if(route)assert(await page.getByText(/Mira/).count()>0);
        await page.waitForTimeout(500);
        mkdirSync("docs/screenshots",{recursive:true});
        await sharp(await page.screenshot()).resize(Math.min(width,1280)).jpeg({quality:90}).toFile("docs/screenshots/"+(route||"landing")+"-"+width+".jpg");
      }
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)){console.log("overflow",route,width);process.exitCode=1;}
    }
  }
  for(const route of ["","offline","auth/login","auth/register","auth/forgot-password","auth/reset-password"])await audit(route);
  await page.goto("/auth/login");
  if(new URL(page.url()).origin!==origin)throw Error();
  await page.locator("#login-email").fill(cfg.AQ_TEST_A_EMAIL);
  await page.locator("#login-password").fill(cfg.AQ_TEST_A_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL("**/dashboard");

  for(const route of ["dashboard","water","activity","medicines","family","caregivers","wearables","reminders","analytics","privacy","onboarding","settings"])await audit(route);
  assert.deepEqual([...observed].sort(),["auth","rest","storage"]);
  assert.equal(cacheViolation,false);
  assert(await page.evaluate(async()=>!!navigator.serviceWorker.controller &&
    !(await caches.keys()).length && !localStorage.getItem("aquentyra_workspace_v1")));
  console.log("Auth, workspace and private photo no-store checks passed");
  await page.getByRole("button",{name:"Sign out",exact:true}).click();
  await page.waitForURL("**/auth/login");
} catch(e){console.log("Audit stopped",step,e.name);process.exitCode=1}
finally {await browser.close()}
