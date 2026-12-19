import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,sep} from "node:path";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright-core");
const dir=readFileSync(".next/cache/verified-demo-path.txt","utf8").trim();
const config=JSON.parse(readFileSync(resolve(dir,"vercel.json"),"utf8"));
const headers=Object.fromEntries(config.headers[0].headers.map(({key,value})=>[key,value]));
const types={js:"text/javascript",html:"text/html",css:"text/css",png:"image/png",jpg:"image/jpeg",webmanifest:"application/manifest+json",woff2:"font/woff2",txt:"text/plain",ico:"image/x-icon"};
const server=createServer((req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  const file=resolve(dir,path==="/"? "index.html":"."+path);
  if(!["GET","HEAD"].includes(req.method)||!file.startsWith(dir+sep)||path==="/vercel.json"||!existsSync(file)||!statSync(file).isFile()){
    res.writeHead(404).end();return;
  }
  res.writeHead(200,{...headers,"Content-Type":types[file.split(".").pop()]??"application/octet-stream"});
  res.end(readFileSync(file));
});
await new Promise(done=>server.listen(0,"127.0.0.1",done));
const baseURL="http://127.0.0.1:"+server.address().port;
let context;
try{
  context=await chromium.launchPersistentContext("",{headless:true,channel:"chrome",baseURL,hasTouch:true});
  const p=await context.newPage();
  p.setDefaultTimeout(8000);
  let unsafe=false;
  context.on("request",r=>{
    const url=new URL(r.url());
    const cacheKey=(url.pathname==="/favicon.ico" && /^\?favicon\.[\w.-]+\.ico$/.test(url.search)) ||
      (url.pathname.startsWith("/__next.") && /^\?_rsc=[\w-]+$/.test(url.search));
    if(url.origin!==baseURL || !["GET","HEAD"].includes(r.method()) || (url.search&&!cacheKey))unsafe=true;
  });
  p.on("pageerror",()=>{unsafe=true});
  const cdp=await context.newCDPSession(p);
  await cdp.send("Page.enable");
  await p.goto("/");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.getByText(/Demo only - Synthetic data/).waitFor();
  assert.deepEqual((await cdp.send("Page.getInstallabilityErrors")).installabilityErrors,[]);
  for(const path of ["/auth/login","/auth/register","/auth/callback","/api/water-logs","/dashboard","/water","/settings","/.env.local"]){
    assert.equal((await fetch(baseURL+path)).status,404);
  }
  for(const width of [320,390,768,1440]){
    await p.setViewportSize({width,height:840});
    await p.evaluate(()=>document.fonts.ready);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert(await p.evaluate(()=>[...document.links].every(l=>l.origin===location.origin&&l.pathname==="/")));
  }
  await p.getByText("Try the demo",{exact:true}).tap();
  const tab=name=>p.getByRole("tab",{name}).tap();
  await p.getByRole("button",{name:"250 ml",exact:true}).tap();
  await p.locator('[aria-label^="Water bottle showing 1500"]').waitFor();
  await tab("Medicines");
  await p.getByText("Mark as Taken").tap();
  await p.getByText("Taken (tap to undo)").waitFor();
  await tab("All Ages");
  await tab("Activity");
  assert.equal(await p.locator("input,textarea,form,[contenteditable]").count(),0);
  await p.reload();
  await p.locator('[aria-label^="Water bottle showing 1250"]').waitFor();
  assert(await p.evaluate(async()=>!localStorage.length&&!sessionStorage.length&&!(await caches.keys()).length&&!(await indexedDB.databases()).length));
  assert.equal((await context.cookies()).length,0);
  assert(!unsafe,"Unexpected request or browser error");
  console.log("Demo isolation, no inputs, no persistence, sample interactions, layout and installability passed");
}finally{
  await context?.close();
  server.close();
}
