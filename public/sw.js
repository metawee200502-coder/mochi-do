/*
 * Mochi Do service worker — deliberately small.
 *  - Pages: network first; if offline, show the cached /offline page.
 *  - Static assets (hashed /_next/static files, /icons, fonts): cache first.
 *  - Supabase and other cross-origin requests are never touched: task data must be live.
 * Bump VERSION to drop old caches after a deploy that changes this file.
 */
const VERSION = "mochi-v2";
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/icons/icon.svg", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Only files whose name can't change content: icons, fonts/images, and content-hashed build chunks.
  // Dev chunks (e.g. /_next/static/chunks/app/page.js) keep one name across edits, so they are skipped.
  const immutable =
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/_next/static/media/") ||
    (url.pathname.startsWith("/_next/static/") && /[0-9a-f]{16}\.(js|css)$/.test(url.pathname));
  if (immutable) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((cache) => cache.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
