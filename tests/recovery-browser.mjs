import {createRequire} from "node:module";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright-core");
let browser, step="launch";
try {
  browser=await chromium.launch({channel:"chrome",headless:true});
  const origin="http://localhost:3000";
  const context=await browser.newContext({baseURL:origin,serviceWorkers:"block",viewport:{width:375,height:820}});
  let count=0,valid=false,release;
  const pending=new Promise(resolve=>{release=resolve});
  // Never forward an email request. All external browser traffic is stubbed or blocked.
  await context.route("**/*",async route=>{
    const req=route.request();
    const url=new URL(req.url());
    if(url.origin===origin)return route.continue();
    if(url.pathname!=="/auth/v1/recover")return route.abort();
    const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":req.headers()["access-control-request-headers"]??"*"};
    if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
    count++;
    const body=req.postDataJSON();
    valid=body.code_challenge_method==="s256" && !!body.code_challenge &&
      url.searchParams.get("redirect_to")===origin+"/auth/callback?next=/auth/reset-password";
    if(count===1)await pending;
    const limited=count===1 || count===3;
    return route.fulfill({status:limited?429:200,headers,json:limited?
      {code:"over_email_send_rate_limit",message:"email rate limit exceeded"}:{}});
  });
  const p=await context.newPage();
  p.setDefaultTimeout(10000);
  await p.clock.install();
  const submit=p.locator('button[type="submit"]');
  step="invalid callback";
  await p.goto("/auth/callback?next=/auth/reset-password");
  await p.getByRole("alert").filter({hasText:"invalid or expired"}).waitFor();
  assert.equal(count,0);
  console.log("Invalid recovery callback handled without sending email");
  step="pending submission";
  await p.goto("/auth/forgot-password");
  await p.locator("#fp-email").fill("synthetic@example.invalid");
  await submit.click();
  await p.locator("form").evaluate(f=>{f.requestSubmit(); f.requestSubmit()});
  await p.waitForTimeout(300);
  assert.equal(count,1);
  assert.ok(await submit.isDisabled());
  release();
  step="rate limit feedback";
  await p.getByRole("alert").filter({hasText:"try again later"}).waitFor();
  assert.ok(valid);
  assert.ok(await submit.isDisabled());
  assert.ok(!(await p.locator("body").innerText()).includes("email rate limit exceeded"));
  console.log("Passed PKCE callback target, 429 feedback and duplicate submit protection");
  step="reload and second tab";
  await p.reload();
  await p.getByText(/Try again in/).waitFor();
  const second=await context.newPage();
  await second.goto("/auth/forgot-password");
  await second.getByText(/Try again in/).waitFor();
  await second.close();
  await p.clock.fastForward(301000);
  await p.getByText("Send Reset Link",{exact:true}).waitFor();
  assert.equal(count,1);
  step="success and resend";
  await p.locator("#fp-email").fill("synthetic@example.invalid");
  await submit.click();
  step="inbox";
  await p.getByText("Check your inbox").waitFor();
  assert.ok(await p.getByRole("button",{name:/Try again in/}).isDisabled());
  step="advance clock";
  await p.clock.fastForward(61000);
  step="click resend";
  await p.getByRole("button",{name:"Resend Reset Link"}).click();
  step="resend feedback";
  await p.getByRole("alert").filter({hasText:"try again later"}).waitFor();
  assert.equal(count,3);
  assert.ok(await submit.isDisabled());
  console.log("Passed reload, second tab, cooldown expiration, success and rate-limited resend. No emails sent.");
} catch(e) {
  console.log("Recovery test stopped",step,e.name,e.stack?.match(/recovery-browser.mjs:\d+/)?.[0]);
  process.exitCode=1;
} finally {await browser?.close()}

