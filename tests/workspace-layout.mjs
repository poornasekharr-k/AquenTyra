import {createRequire} from "node:module";
import {parseEnv} from "node:util";
import {readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import sharp from "sharp";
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
  let body=syntheticWorkspace("sample","layout");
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
  let simulateFailure=false;
  await page.route("**/rest/v1/**",async r=>{
    const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,POST,PATCH,OPTIONS"};
    if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers});
    const workspace=r.request().url().includes("wellness_workspaces");
    if (workspace && r.request().method()==="PATCH") body = r.request().postDataJSON().body;
    if (workspace && simulateFailure) return r.fulfill({headers,status:403,json:{message:"Test only"}});
    if (workspace && r.request().method()==="GET") await new Promise(resolve=>setTimeout(resolve,250));
    return r.fulfill({headers,json:workspace?(r.request().method()==="GET"?[{body,revision:crypto.randomUUID()}]:{revision:crypto.randomUUID()}):[]});
  });
  await page.route("**/storage/v1/**",r=>r.abort());
  await page.goto("/auth/login");
  if(new URL(page.url()).origin!==origin)throw Error();
  await page.locator("#login-email").fill(cfg.AQ_TEST_A_EMAIL);
  await page.locator("#login-password").fill(cfg.AQ_TEST_A_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL("**/dashboard");
  if(process.argv.includes("--forms")){
    const {checkForms}=await import("./forms.mjs");
    await checkForms(page,()=>body,()=>{simulateFailure=true});
  } else for(const route of ["dashboard","medicines","activity","analytics","water","settings","reminders"]) {
    step=route;
    await page.goto("/"+route);
    await page.locator("#main-content h1").first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(400);
    for(const width of [1440,820,390,320]){
      step=route+" "+width;
      await page.setViewportSize({width,height:920});
      await page.waitForTimeout(160);
      const spill=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      if(spill>1){console.log("Overflow",step,spill);process.exitCode=1}
      if([1440,390].includes(width) && ["dashboard","activity","medicines","water"].includes(route)){
        await sharp(await page.screenshot()).resize(Math.min(width,960)).jpeg().toFile(join(tmpdir(),"aq"+route+width+".jpg"));
      }
    }
    if(route==="dashboard"){
      await page.getByRole("button",{name:/250 ml/}).first().click();
      await page.getByRole("img",{name:/1200 ml/}).waitFor();
    }
    if(route==="activity"){
      console.log("Selected duration",await page.locator(".duration-choice[aria-pressed=true]").evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]));
      await page.getByRole("button",{name:"20 min",exact:true}).click();
      if(await page.locator("#act-dur").inputValue()!=="20")throw Error();
    }
    if(route==="water"){
      await page.getByRole("button",{name:"Log Water with Photo"}).first().click();
      const upload=page.locator('.photo-drop input[type="file"]').first();
      const jpeg=await sharp({create:{width:24,height:24,channels:3,background:"#00b4e5"}}).jpeg().toBuffer();
      await upload.setInputFiles({name:"sample.jpg",mimeType:"image/jpeg",buffer:jpeg});
      await page.locator("dialog img").first().waitFor();
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({state:"hidden"});
    }
    console.log("Checked",route);
  }
  if(process.argv.includes("--forms"))simulateFailure=false;
  await page.goto("/settings");
  await page.getByRole("button",{name:"Sign out",exact:true}).click();
  await page.waitForURL("**/auth/login");
  console.log("Layout checks finished",process.exitCode ?? 0);
} catch(e) {
 console.log("Layout test stopped",step,e.name,e.stack?.match(/(?:forms|workspace-layout).mjs:\d+/)?.[0]);
 process.exitCode=1;
} finally {await browser.close()}

