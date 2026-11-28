const cacheName = "arca-offline-v1";
const offlinePage = "/pwa/offline.html";
const assets = new Set([
  offlinePage,
  "/pwa/offline.css",
  "/pwa/offline.js",
  "/pwa/icon-192.png",
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const requests = Array.from(
        assets,
        (path) =>
          new Request(new URL(path, self.location.origin), {
            credentials: "omit",
            redirect: "error",
            cache: "reload",
          }),
      );
      await cache.addAll(requests);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("arca-offline-") && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (assets.has(url.pathname) && !url.search) {
    event.respondWith(
      caches
        .open(cacheName)
        .then(async (cache) => (await cache.match(url.href)) || fetch(request)),
    );
    return;
  }
  if (
    request.mode !== "navigate" ||
    url.pathname === "/api" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/")
  )
    return;
  event.respondWith(
    fetch(request, { cache: "no-store" }).catch(async () => {
      const cache = await caches.open(cacheName);
      const fallback = await cache.match(offlinePage);
      return fallback || Response.error();
    }),
  );
});
