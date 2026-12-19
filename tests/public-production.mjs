import {createRequire} from "node:module";
import {spawn} from "node:child_process";
import {setTimeout as wait} from "node:timers/promises";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require("playwright-core");
const origin="http://127.0.0.1:3197";
const server=spawn(process.execPath,[require.resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p","3197"],{windowsHide:true,stdio:"ignore"});
let browser,step="server";
try{
  for(let i=0;i<40;i++){
    await wait(250);
    if(server.exitCode!==null)throw Error();
    try{if((await fetch(origin+"/api/health")).ok)break}catch{}
  }
  browser=await chromium.launch({channel:"chrome",headless:true});
  for(const width of [375,1440]){
    step="performance";
    const p=await browser.newPage({baseURL:origin,viewport:{width,height:900},serviceWorkers:"block"});
    p.setDefaultTimeout(6500);
    await p.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await p.addInitScript(()=>{
      window.stats={lcp:0,cls:0};
      new PerformanceObserver(list=>{for(const e of list.getEntries())window.stats.lcp=Math.round(e.startTime)}).observe({type:"largest-contentful-paint",buffered:true});
      new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.stats.cls+=e.value}).observe({type:"layout-shift",buffered:true});
    });
    await p.goto("/");
    await p.waitForTimeout(2200);
    const metrics=await p.evaluate(()=>({...window.stats,dom:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd)}));
    console.log(width,metrics);
    step="menu";
    const btn=name=>p.getByRole("button",{name,exact:true});
    if(width===375){
      await btn("Open menu").click();
      await p.locator("nav a[href='#features']").click();
      assert.equal(await btn("Open menu").getAttribute("aria-expanded"),"false");
    }
    step="preview";
    const tab=name=>p.getByRole("tab",{name}).click();
    await btn("250 ml").click();
    await p.getByRole("img",{name:/1500 ml/}).waitFor();
    await btn("500 ml").click();
    await btn("Reset sample").click();
    await tab("Medicines");
    await btn("Mark as Taken").click();
    await btn("Taken (tap to undo)").click();
    await tab("All Ages");
    for(const group of ["Child","Teen","Adult","Senior"])await p.getByRole("button",{name:new RegExp("^"+group)}).click();
    await tab("Activity");
    await tab("Hydration");
    for(const summary of await p.locator("summary").all()){await summary.click();await summary.click()}
    step="invalid auth";
    await p.goto("/auth/register");
    await p.locator("#reg-name").fill("Synthetic check");
    await p.locator("#reg-email").fill("test@example.invalid");
    await p.locator("#reg-password").fill(crypto.randomUUID());
    await btn("Create Account").click();
    await p.getByText(/Please review and accept privacy consent/).waitFor();
    await p.goto("/auth/reset-password");
    await p.locator("#rp-new").fill(crypto.randomUUID());
    await p.locator("#rp-confirm").fill(crypto.randomUUID());
    await p.locator('button[type="submit"]').click();
    await p.getByText("Passwords do not match.").waitFor();
    console.log("Public interactions and invalid inputs passed",width);
    await p.close();
  }
  step="route guards";
  for(const route of ["dashboard","family","caregivers","settings","privacy","onboarding","analytics","wearables","medicines","water","activity","reminders"]){
    const res=await fetch(origin+"/"+route,{redirect:"manual"});
    assert.equal(res.status,307);
    assert.equal(new URL(res.headers.get("location"),origin).pathname,"/auth/login");
  }
  for(const method of ["GET","POST"])assert.equal((await fetch(origin+"/api/water-logs",{method})).status,401);
  console.log("Protected routes and water API guards passed");
}catch(e){
  console.log("Production check stopped",step,e.name,e.stack?.match(/production.mjs:\d+/)?.[0]);
  process.exitCode=1;
}finally{await browser?.close();server.kill()}

