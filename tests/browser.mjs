// Local development only. No credential output, screenshots, traces or saved sessions.
import {createRequire} from "node:module";
import {parseEnv} from "node:util";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)("playwright-core");
const cfg=parseEnv(readFileSync(".env.test.local","utf8"));
const origin="http://localhost:3000";
let browser, step="start", failures=0;
try {
  browser=await chromium.launch({channel:"chrome",headless:true});
  const context=await browser.newContext({baseURL:origin,acceptDownloads:true,serviceWorkers:"block"});
  const p=await context.newPage();
  p.setDefaultTimeout(15000);
  p.on("pageerror",()=>{console.log("Page error",step);failures++});
  const button=name=>p.getByRole("button",{name,exact:true});
  async function login() {
    step="login";
    await p.goto("/auth/login");
    if(new URL(p.url()).origin!==origin)throw Error();
    await p.locator("#login-email").fill(cfg.AQ_TEST_A_EMAIL);
    await p.locator("#login-password").fill(cfg.AQ_TEST_A_PASSWORD);
    await p.locator('button[type="submit"]').click();
    await p.waitForURL("**/dashboard");
    await p.locator("#main-content").waitFor();
    console.log("Browser login passed");
  }
  await login();
  for(const width of [1440,375]) {
    await p.setViewportSize({width,height:860});
    for(const route of ["dashboard","water","medicines","activity","analytics","family","caregivers","settings","reminders"]) {
      step=route+" "+width;
      await p.goto("/"+route);
      await p.locator("#main-content h1").first().waitFor();
      await p.waitForTimeout(350);
      const excess=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      if(excess>1){console.log("Horizontal overflow",step,excess);failures++}
      if(route==="analytics"){
        for(const days of [7,30]){
          await button(days+" days").click();
          const [download]=await Promise.all([p.waitForEvent("download"),button("Export CSV").click()]);
          const csv=readFileSync(await download.path(),"utf8");
          if(csv.trim().split("\n").length!==days+1 || !csv.includes("water_ml,steps,activity_minutes"))throw Error();
          await download.delete();
        }
        console.log("Weekly and monthly CSV passed",width);
      }
      if(route==="reminders"){
        await p.getByText(/Closing the app stops alerts.*Background tabs/).waitFor();
        await p.getByText(/Water, medicine and refill alerts run while open/).waitFor();
        await context.grantPermissions(["notifications"],{origin});
        await button("Enable Permissions").click();
        await p.getByText(/Status: granted/i).waitFor();
        await context.clearPermissions();
        console.log("Isolated browser notification permission passed",width);
      }
    }
    console.log("Layout checks completed",width);
  }
  step="session refresh";
  await p.reload();
  await p.locator("#main-content h1").first().waitFor();
  step="sign out";
  await p.goto("/settings");
  await button("Sign out").click();
  await p.waitForURL("**/auth/login");
  await p.goto("/dashboard");
  await p.waitForURL(/auth\/login/);
  console.log("Page refresh and logout protection passed");
  await login();
  await p.goto("/settings");
  await button("Sign out").click();
  await p.waitForURL("**/auth/login");
  if(failures)process.exitCode=1;
} catch(e) {
  console.log("Browser test stopped",step,e.name);
  process.exitCode=1;
} finally { await browser?.close(); }

