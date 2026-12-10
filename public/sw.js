const CACHE_NAME = "listobox-pwa-v2";

const APP_SHELL_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/LOGO%20LISTOBOX_SIN_TAG.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

const OFFLINE_FALLBACK_HTML = `<!doctype html>
<html lang="es-CO">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#00473c" />
    <title>ListoBox — Sin conexión</title>
    <style>
      body {
        margin: 0;
        min-height: 100dvh;
        display: grid;
        place-items: center;
        padding: 24px;
        background: #f4f3e7;
        color: #0e150e;
        font-family: system-ui, -apple-system, sans-serif;
      }
      main {
        max-width: 380px;
        width: 100%;
        background: #efeee2;
        border: 1px solid #e8dcc6;
        border-radius: 24px;
        padding: 24px;
        text-align: center;
      }
      h1 {
        margin: 0 0 12px;
        color: #00473c;
        font-size: 24px;
      }
      p {
        margin: 0 0 20px;
        color: #555555;
        font-size: 14px;
        line-height: 1.45;
      }
      button {
        min-height: 44px;
        min-width: 44px;
        padding: 12px 24px;
        border: 0;
        border-radius: 9999px;
        background: #e6ff55;
        color: #0e150e;
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>Sin conexión a internet</h1>
      <p>Tu configuración y caja en ListoBox siguen guardadas en este dispositivo. Vuelve a intentarlo cuando recuperes señal.</p>
      <button type="button" onclick="window.location.reload()">Reintentar</button>
    </main>
  </body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL_ASSETS.map((assetUrl) => cache.add(assetUrl))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (
    url.pathname.startsWith("/_next/webpack-hmr") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname === "/sw.js"
  ) {
    return;
  }

  // Navigation requests: Network-First with App Shell cache fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedShell = await caches.match("/");
          if (cachedShell) {
            return cachedShell;
          }
          return new Response(OFFLINE_FALLBACK_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        })
    );
    return;
  }

  // Immutable static assets & icons: Cache-First with network population
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".woff2");

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        });
      })
    );
  }
});
