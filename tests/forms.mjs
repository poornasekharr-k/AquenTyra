import assert from "node:assert/strict";
import {setTimeout as wait} from "node:timers/promises";

export async function checkForms(p, state, fail) {
  const button=name=>p.getByRole("button",{name,exact:typeof name==="string"}).first();
  const input=id=>p.locator("#"+id);
  const go=async route=>{
    console.log("Checking",route);
    await p.goto("/"+route);
    await p.locator("#main-content h1").first().waitFor();
  };
  async function saved(check){
    for(let i=0;i<60;i++){
      if(check(state()))return;
      await wait(100);
    }
    assert.fail("Expected synthetic update missing");
  }
  await go("dashboard");
  await button("Edit cards").click();
  await p.getByText("Hydration card",{exact:true}).waitFor();
  await button("Edit cards").click();
  await p.setViewportSize({width:375,height:812});
  const mobile = p.getByRole("navigation",{name:"Mobile navigation"});
  for (const width of [320,375,768]) {
    await p.setViewportSize({width,height:812});
    assert(await mobile.isVisible());
    const sizes = await mobile.locator("a,button").evaluateAll(els=>els.map(el=>el.getBoundingClientRect()));
    assert.equal(sizes.length,5);
    assert(sizes.every(rect=>rect.width>=44 && rect.height>=44 && rect.bottom<=812 && rect.left>=0 && rect.right<=width));
  }
  assert.deepEqual(await mobile.locator("a").allTextContents(),["Home","Water","Activity","Medicine","Profile"]);
  await mobile.getByText("Activity").click();
  await input("step-count").fill("1000");
  await button("Save steps").click();
  await saved(s=>Object.values(s.profiles[0].stepDays??{})[0]?.count===1000);
  await input("step-count").fill("2345");
  await button("Save steps").click();
  await saved(s=>Object.values(s.profiles[0].stepDays)[0].count===2345);
  assert.equal(Object.keys(state().profiles[0].stepDays).length,1);
  await p.reload();
  await p.getByText("Manual entry",{exact:true}).waitFor();
  await mobile.getByRole("link",{name:"Home"}).click({position:{x:15,y:8}});
  await p.locator(".today-view .step-ring strong").waitFor();
  assert.equal((await p.locator(".today-view .step-ring strong").textContent()).replace(/\D/g,""),"2345");
  await mobile.getByText("Profile").click();
  await p.locator(".profile-tools").getByRole("button",{name:"Install App"}).click();
  await p.getByRole("button",{name:"Close installation instructions"}).click();
  await p.setViewportSize({width:1280,height:850});
  await p.locator('aside nav a[href="/water"]').click();
  await input("custom-ml").fill("1");
  assert.ok(await input("custom-ml").evaluate(el=>!el.checkValidity()));
  await input("custom-ml").fill("283");
  await button("Add Custom Entry").click();
  await saved(s=>s.waterLogs[0].amountMl===283);
  await button("Edit 283 ml entry").click();
  await p.getByLabel("Updated amount in ml").fill("287");
  await button("Save").click();
  await saved(s=>s.waterLogs[0].amountMl===287);
  await button("Delete 287 ml entry").click();
  await saved(s=>s.waterLogs[0].amountMl===950);
  await button("Log Water with Photo").click();
  await p.locator('.photo-drop input').first().setInputFiles({name:"wrong.txt",mimeType:"text/plain",buffer:Buffer.from("synthetic")});
  await p.locator("dialog [role=alert]").waitFor();
  await p.keyboard.press("Escape");
  console.log("Navigation, water CRUD and invalid file checks passed");
  await go("reminders");
  await input("rem-snooze").selectOption("5");
  await saved(s=>s.reminderSettings.sample.snoozeMinutes===5);
  await go("medicines");
  await button("Add Medicine").click();
  await input("med-name").fill("Synthetic reminder");
  await input("med-dose").fill("Sample");
  for(const invalid of ["25:70","08:00, text","08:00,08:00"]){
    await input("med-times").fill(invalid);
    await button("Save Schedule").click();
    await p.getByText("Check schedule",{exact:true}).first().waitFor();
    assert.equal(state().medicineSchedules.length,1);
  }
  await input("med-times").fill("06:12");
  await button("Save Schedule").click();
  await saved(s=>s.medicineSchedules.length===2);
  const start=Date.now();
  await button(/^snoozed$/i).click();
  await saved(s=>s.medicineDoses[0].status==="snoozed");
  assert.ok(Math.abs(Date.parse(state().medicineDoses[0].snoozedUntil)-start-300000)<15000);
  await button(/^taken$/i).click();
  await saved(s=>s.medicineSchedules[0].stockQuantity===29);
  await button("Reset to pending").click();
  await saved(s=>s.medicineSchedules[0].stockQuantity===30);
  await button(/Refill Tracker/).click();
  await p.getByLabel("Stock adjustment for Synthetic reminder").fill("10");
  await button("Apply").click();
  await saved(s=>s.medicineSchedules[0].stockQuantity===40);
  await button(/Schedules/).click();
  await button("Delete Synthetic reminder").click();
  await saved(s=>s.medicineSchedules.length===1);
  console.log("Medicine validation, snooze, stock, refill, reset and removal passed");
  await go("activity");
  await button("20 min").click();
  await input("met-weight").fill("70");
  await button("Save Activity").click();
  await saved(s=>s.activityLogs.length===2 && s.activityLogs[0].estimatedCalories>0);
  await button("Delete activity entry").click();
  await saved(s=>s.activityLogs.length===1);
  await go("wearables");
  const csv=txt=>p.locator('input[type=file]').setInputFiles({name:"sample.csv",mimeType:"text/csv",buffer:Buffer.from(txt)});
  await csv("duration_minutes,date\n30,invalid");
  await p.getByText(/No valid activity rows/).waitFor();
  await csv("type,duration_minutes,intensity,date,notes\nwalking,23,moderate,2026-01-01,Sample");
  await saved(s=>s.activityLogs[0].durationMinutes===23);
  await go("settings");
  await input("set-w").fill("-1");
  assert.equal(await input("set-w").evaluate(e=>e.checkValidity()),false);
  await input("set-w").fill("67.5");
  await button("Save Profile Changes").click();
  await saved(s=>s.profiles[0].weightKg===67.5);
  for(const option of ["Dark mode","High contrast","Large text mode","Reduced motion"]){
    const toggle=p.locator("label").filter({hasText:option}).first().locator("input");
    await toggle.check(); await toggle.uncheck();
  }
  console.log("Activity, CSV, settings and display controls passed");
  await go("family");
  await button("Add Family Profile").click();
  await input("fam-name").fill("Synthetic dependent");
  await input("fam-dob").fill("2015-01-01");
  await button("Create Profile").click();
  await p.getByText("Guardian consent required",{exact:true}).first().waitFor();
  await p.locator("form input[type=checkbox]").check();
  await button("Create Profile").click();
  await saved(s=>s.profiles.length===2);
  await go("activity");
  assert.equal(await input("met-weight").count(),0);
  await p.getByText(/Your activity history will appear/).waitFor();
  await go("water");
  await button("Log Water with Photo").click();
  await p.getByText(/Photos are off/).waitFor();
  assert.equal(await p.locator("dialog input[type=file]").count(),0);
  await p.keyboard.press("Escape");
  await go("privacy");
  assert.ok(await p.locator("input:disabled").count()>=2);
  fail();
  await p.goto("/dashboard");
  await p.getByText(/Opening your wellness dashboard/).waitFor();
  await p.getByText(/Unable to load your account/).waitFor();
  console.log("Guardian consent, minor controls, empty, loading and error states passed");
}
