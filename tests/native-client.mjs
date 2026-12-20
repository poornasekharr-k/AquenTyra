// Exercise the packaged JS offline. This is not a physical Health Connect test.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { syntheticWorkspace } from "./fixture.mjs";
import { formatDateISO } from "../src/lib/utils.ts";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({channel:"chrome", headless:true});
let stage = "startup";
try {
  const page = await browser.newPage({viewport:{width:375,height:812},serviceWorkers:"block"});
  page.setDefaultTimeout(6500);
  const user = {id:crypto.randomUUID(),email:"mobile@example.invalid",user_metadata:{}};
  let body = syntheticWorkspace(user.id,"native-smoke");
  body.profiles[0].weightKg = 70;
  const today = formatDateISO();
  let writes = 0;
  const problems = [];
  page.on("pageerror", e=>problems.push(e.name));
  await page.addInitScript(() => {
    window.CapacitorCustomPlatform = {name:"android"};
    window.stepCalls = [];
    window.answer = {status:"denied"};
    window.Capacitor = {
      PluginHeaders:[{name:"DailySteps", methods:["readToday","connect"].map(name=>({name,rtype:"promise"}))}],
      nativePromise:async (_,method) => { window.stepCalls.push(method); return window.answer; }
    };
  });
  await page.route("**/*", async route => {
    const request = route.request();
    const {origin,pathname} = new URL(request.url());
    if(origin === "https://localhost"){
      const file = ["/app.js","/app.css"].includes(pathname) ? pathname : "/index.html";
      return route.fulfill({body:readFileSync("native-web"+file),contentType:
        file.endsWith(".js")?"text/javascript":file.endsWith(".css")?"text/css":"text/html"});
    }
    const headers = {"access-control-allow-origin":"https://localhost","access-control-allow-headers":"*",
      "access-control-allow-methods":"GET,POST,PATCH,OPTIONS"};
    if(request.method()==="OPTIONS")return route.fulfill({headers,status:204});
    if(pathname==="/auth/v1/token")return route.fulfill({headers,json:{
      user,access_token:crypto.randomUUID(),refresh_token:crypto.randomUUID(),expires_in:3600,token_type:"bearer"
    }});
    if(pathname==="/auth/v1/user")return route.fulfill({headers,json:user});
    if(pathname==="/rest/v1/wellness_workspaces"){
      if(request.method()==="PATCH"){ body=request.postDataJSON().body; writes++; }
      return route.fulfill({headers,json:request.method()==="GET"?[{body,revision:1}]:{revision:writes+1}});
    }
    return route.abort();
  });
  await page.goto("https://localhost/");
  stage="signed-out guard";
  await page.locator("#login-email").fill(user.email);
  await page.locator("#login-password").fill(crypto.randomUUID());
  await page.locator('button[type="submit"]').click();
  stage="home";
  await page.locator(".today-view").waitFor();
  const tab = name => page.getByRole("navigation",{name:"Mobile navigation"}).getByText(name).click();
  await tab("Activity");
  const click = name => page.getByRole("button",{name,exact:true}).click();
  stage="denied";
  assert.deepEqual(await page.evaluate(()=>window.stepCalls),[]);
  await click("Connect Health Connect");
  await page.getByText(/Access is off/).waitFor();
  assert.equal(writes,0);
  stage="connect";
  await page.evaluate(day=>{window.answer={status:"ok",day,count:1500};},today);
  await click("Connect Health Connect");
  await page.getByText("Health Connect",{exact:true}).waitFor();
  await page.getByText(/1.13 km est.|1.12 km est./).waitFor();
  await page.waitForTimeout(300);
  assert.equal(body.profiles[0].stepDays[today].count,1500);
  const saved = writes;
  stage="same total";
  await click("Refresh steps");
  await page.waitForTimeout(200);
  assert.equal(writes,saved);
  stage="reopen today";
  await page.addInitScript(day=>{window.answer={status:"ok",day,count:1750};},today);
  await page.reload();
  await page.waitForFunction(()=>window.stepCalls.includes("readToday"));
  assert(!await page.evaluate(()=>window.stepCalls.includes("connect")));
  stage="disconnect";
  await click("Disconnect");
  await page.getByText(/Sync stopped/).waitFor();
  await page.waitForTimeout(200);
  assert.equal(body.profiles[0].stepDevice,undefined);
  stage="manual";
  await page.locator("#step-count").fill("3210");
  await click("Save steps");
  await tab("Home");
  await page.getByText("Manual entry").waitFor();
  assert.equal(Object.keys(body.profiles[0].stepDays).length,1);
  assert.equal(body.profiles[0].stepDays[today].count,3210);
  for(const name of ["Water","Medicine","Profile","Activity","Home"]){
    stage=name;
    await tab(name);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(problems,[]);
  console.log("Bundled client passed with mocked auth, storage and step bridge. No physical device tested.");
} catch(e) {
  console.error("Native smoke failed at",stage,e.name,e.stack?.match(/native-client.mjs:\d+/)?.[0]);
  process.exitCode=1;
} finally {
  await browser.close();
}
