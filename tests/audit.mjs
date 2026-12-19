import {createRequire} from "node:module";
import {parseEnv} from "node:util";
import {readFileSync} from "node:fs";



import {syntheticWorkspace} from "./fixture.mjs";
const {chromium}=createRequire(import.meta.url)("playwright-core");
const cfg=parseEnv(readFileSync(".env.test.local","utf8"));
const browser=await chromium.launch({channel:"chrome",headless:true});
const origin="http://localhost:3000";
let step="login";
try {
  const page=await browser.newPage({baseURL:origin,serviceWorkers:"block"});
  page.setDefaultTimeout(16000);
  page.on("pageerror",()=>{console.log("runtime error",step);process.exitCode=1});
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
    return r.fulfill({headers,json:workspace?(r.request().method()==="GET"?[{body,revision:crypto.randomUUID()}]:{revision:crypto.randomUUID()}):[]});
  });
  await page.route("**/storage/v1/**",r=>r.abort());
  const axe=createRequire(import.meta.url).resolve("axe-core/axe.min.js");
  async function audit(route){
    step=route;
    await page.goto("/"+route);
    await page.locator("main h1").first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(route ? 350 : 1500);
    await page.addScriptTag({path:axe});
    const result=await page.evaluate(async()=>{
      const report=await window.axe.run(document.body,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});
      return {violations:report.violations.map(v=>[v.id,v.nodes.length,...v.nodes.slice(0,2).map(n=>n.target.join(" ").slice(-70))]),
      time:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd)};
    });
    if(result.violations.length)process.exitCode=1;
    console.log(route||"home",result.time,JSON.stringify(result.violations));
    for(const width of [320,768,1440]){
      await page.setViewportSize({width,height:850});
      await page.waitForTimeout(100);
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))console.log("overflow",route,width);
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
  await page.getByRole("button",{name:"Sign out",exact:true}).click();
  await page.waitForURL("**/auth/login");
} catch(e){console.log("Audit stopped",step,e.name);process.exitCode=1}
finally {await browser.close()}
