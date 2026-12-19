import {createRequire} from "node:module";
import {tmpdir} from "node:os";
import {join} from "node:path";
import sharp from "sharp";
const {chromium}=createRequire(import.meta.url)("playwright-core");
const browser=await chromium.launch({channel:"chrome",headless:true});
try {
  const page=await browser.newPage({baseURL:"http://localhost:3000",serviceWorkers:"block"});
  page.on("console",msg=>{if(msg.type()==="error" && /hydrat/i.test(msg.text())){console.log("Hydration error");process.exitCode=1}});
  await page.goto("/");
  await page.locator("h1").first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(1800);
  for(const width of [1440,1024,820,390,320]){
    await page.setViewportSize({width,height:950});
    await page.waitForTimeout(150);
    const spill=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    console.log("Landing page",width,"overflow",spill);
    if(spill>1)process.exitCode=1;
    await sharp(await page.screenshot()).resize(Math.min(width,930)).jpeg().toFile(join(tmpdir(),"aq"+width+".jpg"));
  }
} finally { await browser.close(); }
