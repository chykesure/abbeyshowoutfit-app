// Abbeyshowoutfit service worker — light, safe caching.
// Static assets (images, compiled chunks) are cached-first with versioned URLs,
// navigations always go to the network with a graceful offline page fallback.
const CACHE = "abbey-v1";
const PRECACHE = ["/offline.html", "/logo.png", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // never intercept the dev HMR socket or API traffic
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/webpack-hmr")) return;

  // page navigations: network first, offline page fallback
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("/offline.html").then((r) => r || Response.error()))
    );
    return;
  }

  // static assets: cache first, refresh in background
  if (url.pathname.startsWith("/img/") || url.pathname.startsWith("/_next/static/") || url.pathname === "/logo.png" || /\.(png|jpg|jpeg|svg|webp|ico|woff2)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
            return res;
          })
          .catch(() => cached || Response.error());
        return cached || network;
      })
    );
  }
});
