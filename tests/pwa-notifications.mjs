import assert from "node:assert/strict";
import {sendBrowserNotification} from "../src/lib/reminders.ts";

// Exercise dispatch paths without sending an actual OS alert.
const notify = () => sendBrowserNotification("AQUENTYRA","Test reminder","sample");
assert.equal(await notify(),false);
const events = [];
class FakeNotification {
  static permission = "denied";
  constructor() { events.push("desktop"); }
}
globalThis.window = {Notification:FakeNotification};
globalThis.Notification = FakeNotification;
const registration = {
  active: true,
  async showNotification(title, options) {
    events.push([title,options.body,options.icon]);
  }
};
Object.defineProperty(globalThis,"navigator",{configurable:true,value:{
  serviceWorker:{getRegistration:async()=>registration}
}});
assert.equal(await notify(),false);
assert.deepEqual(events,[]);
FakeNotification.permission="granted";
assert.equal(await notify(),true);
assert.deepEqual(events.pop(),["AQUENTYRA","Test reminder","/icons/icon-192.png"]);
registration.showNotification=async()=>{throw new Error("unavailable")};
assert.equal(await notify(),true);
assert.deepEqual(events,["desktop"]);
console.log("Unsupported, denied, worker dispatch and desktop fallback passed");
