const CACHE_VERSION = "downlofy-pwa-v2";
const SHELL_ASSETS = [
  "/",
  "/how-to-use",
  "/about",
  "/privacy",
  "/terms",
  "/manifest.webmanifest",
  "/icon.svg",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/apple-touch-icon.png",
  "/static/style.css?v=2",
  "/static/qr.js",
  "/static/i18n.js",
  "/static/script.js",
  "/static/pwa.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return Promise.allSettled(
        SHELL_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (
      url.hostname === "fonts.googleapis.com" ||
      url.hostname === "fonts.gstatic.com"
    ) {
      event.respondWith(
        caches.open(CACHE_VERSION).then((cache) =>
          cache.match(req).then((cached) => {
            const fetched = fetch(req)
              .then((resp) => {
                if (resp && resp.ok) {
                  cache.put(req, resp.clone()).catch(() => {});
                }
                return resp;
              })
              .catch(() => cached);
            return cached || fetched;
          })
        )
      );
    }
    return;
  }

  // Never intercept or cache API calls, SSE streams, or file downloads
  if (url.pathname.startsWith("/api/") || url.pathname === "/healthz") {
    return;
  }

  // Navigation requests: network-first with cached fallback when offline
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return resp;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match("/"))
        )
    );
    return;
  }

  // Static assets: stale-while-revalidate
  event.respondWith(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.match(req).then((cached) => {
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) {
              cache.put(req, resp.clone()).catch(() => {});
            }
            return resp;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    )
  );
});
