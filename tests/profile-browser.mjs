import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright-core");

export async function testProfile(account) {
  const browser=await chromium.launch({channel:"chrome",headless:true});
  const baseURL="http://localhost:3000";
  const p=await browser.newPage({baseURL,serviceWorkers:"block"});
  p.setDefaultTimeout(16000);
  const button=name=>p.getByRole("button",{name,exact:true});
  async function login() {
    await p.goto("/auth/login");
    if(new URL(p.url()).origin!==baseURL)throw Error();
    await p.locator("#login-email").fill(account.credentials.email);
    await p.locator("#login-password").fill(account.credentials.password);
    await p.locator('button[type="submit"]').click();
    await p.waitForURL("**/dashboard");
    await p.locator("#main-content h1").first().waitFor();
  }
  async function logout() {
    await p.goto("/settings");
    await button("Sign out").click();
    await p.waitForURL("**/auth/login");
  }
  async function verifyWeight() {
    await p.goto("/onboarding");
    if(await p.locator("#ob-name").inputValue()!=="Synthetic onboarding")throw Error();
    await button("Next").click();
    if(await p.locator("#ob-w-kg").inputValue()!=="68")throw Error();
  }
  try {
    await login();
    await p.goto("/onboarding");
    const name=p.locator("#ob-name");
    if(await name.inputValue()!==account.body.profiles[0].fullName)throw Error();
    await name.fill("Synthetic onboarding");
    await button("Next").click();
    await p.locator("#ob-w-kg").fill("68");
    await p.locator("#ob-h-cm").fill("172");
    for(let i=0;i<2;i++)await button("Next").click();
    await p.locator('input[type="checkbox"]').first().check();
    const [response]=await Promise.all([
      p.waitForResponse(r=>r.request().method()==="PATCH" && r.url().includes("/rest/v1/wellness_workspaces")),
      button("Finish Setup").click()
    ]);
    if(!response.ok())throw Error();
    account.revision=(await response.json()).revision;
    await p.waitForURL("**/dashboard");
    await p.reload();
    await p.locator("#main-content h1").first().waitFor();
    await verifyWeight();
    await logout();
    await login();
    await verifyWeight();
    await logout();
    console.log("Hosted onboarding form, refresh and new browser session profile checks passed");
  } finally {
    await browser.close();
  }
}
