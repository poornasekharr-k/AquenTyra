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
  browser=await chromium.launchPersistentContext("",{channel:"chrome",headless:true,baseURL:origin,hasTouch:true});
  const p=await browser.newPage();
  p.setDefaultTimeout(8000);
  const cdp=await p.context().newCDPSession(p);
  await cdp.send("Page.enable");
  step="service worker";
  await p.goto("/");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.evaluate(()=>document.fonts.ready);
  step="manifest";
  const report=await cdp.send("Page.getAppManifest");
  assert.equal(report.errors.filter(e=>e.critical).length,0);
  const manifest=JSON.parse(report.data);
  assert.equal(manifest.display,"standalone");
  assert.equal(manifest.scope,"/");
  for(const icon of manifest.icons){
    const size=await p.evaluate(async src=>{
      const img=new Image();
      img.src=src;
      await img.decode();
      return img.naturalWidth+"x"+img.naturalHeight;
    },icon.src);
    assert.equal(size,icon.sizes);
  }
  const errors=await cdp.send("Page.getInstallabilityErrors");
  console.log("Chrome installability",errors.installabilityErrors.map(e=>e.errorId));
  assert.equal(errors.installabilityErrors.length,0);
  assert.equal(await p.locator('link[rel="apple-touch-icon"]').count(),1);
  assert.equal(await p.locator('link[rel="apple-touch-startup-image"]').count(),10);
  const startup=await p.locator('link[rel="apple-touch-startup-image"],link[rel="apple-touch-icon"]').evaluateAll(async links=>Promise.all(links.map(async link=>{
    const img=new Image();
    img.src=link.href;
    await img.decode();
    if(link.rel==="apple-touch-icon")return img.naturalWidth===180 && img.naturalHeight===180;
    const [width,height,ratio]=link.media.match(/[0-9]+/g).map(Number);
    return img.naturalWidth===width*ratio && img.naturalHeight===height*ratio;
  })));
  assert(startup.every(Boolean));
  assert.equal(manifest.start_url,"/dashboard");
  assert(manifest.icons.some(icon=>icon.purpose==="maskable"));
  const worker=await p.request.get(origin+"/sw.js");
  assert.match(worker.headers()["cache-control"],/no-store/);
  console.log("Manifest, icons, Apple splash sizes and worker headers passed");
  const button=name=>p.getByRole("button",{name,exact:true});
  for(const width of [320,390,768,1024,1280,1440]){
    step="install instructions "+width;
    await p.setViewportSize({width,height:800});
    if(await button("Open menu").isVisible())await button("Open menu").tap();
    await button("Install App").tap();
    for(const tab of ["iPhone / iPad","Android","Desktop"]){
      await button(tab).tap();
      assert.equal(await button(tab).getAttribute("aria-pressed"),"true");
      assert(await p.locator("dialog").evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    }
    await button("Close installation instructions").tap();
    if(await button("Close menu").isVisible())await button("Close menu").tap();
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert(await p.evaluate(()=>document.querySelector(".welcome-nav .wrap").scrollWidth<=document.querySelector(".welcome-nav .wrap").clientWidth+1));
    console.log("Touch layout passed",width);
  }
  step="install prompt dismissal";
  await p.evaluate(()=>{
    const event = Object.assign(new Event("beforeinstallprompt", {cancelable:true}), {
      prompt: async()=>{window.promptRequested=true},
      userChoice: Promise.resolve({outcome:"dismissed"})
    });
    window.dispatchEvent(event);
  });
  await button("Install App").tap();
  await button("Install now").tap();
  await p.getByText(/Installation cancelled/).waitFor();
  assert(await p.evaluate(()=>window.promptRequested));
  await button("Close installation instructions").tap();
  await p.evaluate(()=>window.dispatchEvent(new Event("appinstalled")));
  await button("Install App").waitFor({state:"hidden"});
  console.log("Simulated prompt dismissal and installed state passed");
  step="privacy";
  const api=await p.request.get(origin+"/api/water-logs");
  assert.equal(api.status(),401);
  assert.match(api.headers()["cache-control"],/no-store/);
  const login=await p.goto("/auth/login");
  assert.match(login.headers()["cache-control"],/no-store/);
  assert.deepEqual(await p.evaluate(()=>caches.keys()),[]);
  await p.context().setOffline(true);
  for(const path of ["/dashboard","/auth/login","/water"]){
    step="offline "+path;
    const res=await p.goto(path);
    assert(res.fromServiceWorker());
    assert.equal(await p.locator("h1").textContent(),"You're offline");
    assert.match(res.headers()["cache-control"],/no-store/);
    assert.deepEqual(await p.evaluate(()=>caches.keys()),[]);
  }
  await p.context().setOffline(false);
  await p.getByText("Retry dashboard").tap();
  await p.waitForURL("**/auth/login**");
  console.log("Private cache checks, offline fallback and retry passed");
}catch(e){
  console.log("PWA failed",step,e.name,e.stack?.match(/pwa.mjs:\d+/)?.[0]);
  process.exitCode=1;
}finally{await browser?.close();server.kill()}
