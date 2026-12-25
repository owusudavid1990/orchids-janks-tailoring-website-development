/* JANKS Admin service worker.
 * Scope is /admin only. This worker never stores authenticated CRM, mailbox,
 * invoice, or login responses. Every intercepted request goes to the network.
 */
const ADMIN_SW_VERSION = "janks-admin-sw-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("janks-admin-"))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Leave mutations, logins, and other non-GET traffic to the browser.
  if (request.method !== "GET" && request.method !== "HEAD") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigations must keep redirects (including the admin sign-in redirect)
  // and cookies under normal browser control.
  if (request.mode === "navigate") return;

  // Authenticated admin APIs and auth endpoints are never cached.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  // Network-only for remaining same-origin GETs under this worker.
  // Admin HTML and JSON stay live; nothing sensitive is written to Cache Storage.
  event.respondWith(fetch(request, { cache: "no-store" }));
});

self.addEventListener("message", (event) => {
  if (event.data === "JANKS_ADMIN_SW_VERSION" && event.source) {
    event.source.postMessage({ type: "JANKS_ADMIN_SW_VERSION", version: ADMIN_SW_VERSION });
  }
});
