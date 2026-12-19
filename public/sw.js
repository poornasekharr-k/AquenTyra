// No runtime caching. Even the offline page is built entirely from public literals.
const offline = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0891b2"><title>Offline | AQUENTYRA</title>
<style>
body{margin:0;background:#f6fbfd;color:#123552;font:17px/1.6 system-ui;display:grid;min-height:100svh;place-items:center}
main{margin:1rem;max-width:24rem;border-radius:24px;padding:2rem;text-align:center;background:white;box-shadow:0 12px 50px #036e9014}
b{display:block;letter-spacing:.12em;color:#086587}h1{font-size:1.6rem}
a{display:inline-block;padding:12px 24px;border-radius:14px;font-weight:bold;color:white;background:#006e91;text-decoration:none}
</style></head><body><main>
<svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0891b2"/><path d="M32 11Q2 51 32 53Q62 51 32 11" fill="white"/></svg>
<b>AQUENTYRA</b><h1>You're offline</h1>
<p>Reconnect to sign in, view your records or save changes. No health records or photos are stored by this offline screen.</p>
<a href="/dashboard">Retry dashboard</a>
</main></body></html>`;

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  // Retire only our previous shell caches, never other apps on this origin.
  const names = await caches.keys().catch(() => []);
  await Promise.allSettled(names.filter(n => n.startsWith("aquentyra-shell-")).map(n => caches.delete(n)));
  await self.clients.claim();
})()));

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || req.mode !== "navigate") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  event.respondWith(fetch(req, { cache: "no-store" }).catch(() => new Response(offline, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'",
      "Referrer-Policy": "no-referrer"
    }
  })));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: "window"});
    const app = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (app) return app.focus();
    return self.clients.openWindow("/dashboard");
  })());
});
