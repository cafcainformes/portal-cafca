const CACHE_NAME = "cafca-portal-shell-v107";
const APP_SHELL = [
  "/",
  "/index.html",
  "/style.css",
  "/app.js?v=20261227-gestao-render-v6",
  "/config.js",
  "/manifest.json",
  "/cafca-icon-192.svg",
  "/cafca-icon-512.svg",
  "/offline.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("cafca-portal-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (/\/(rest|auth|functions|storage)\/v1\//.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put("/index.html", copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/index.html")) || (await caches.match("/offline.html")))
    );
    return;
  }

  const alwaysRefresh = ["/app.js", "/style.css", "/config.js"].includes(url.pathname);
  event.respondWith(
    (alwaysRefresh ? fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match(url.pathname)))
    : caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok && url.pathname.startsWith("/")) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    })))
  );
});

self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || "" }; }
  const title = payload.title || "Aviso do CAFCA";
  const options = {
    body: payload.body || "Há um novo comunicado no Portal do CAFCA.",
    icon: "/cafca-icon-512.svg",
    badge: "/cafca-icon-192.svg",
    tag: payload.category ? "cafca-" + payload.category : "cafca-aviso",
    data: { url: payload.url || "/#avisos" },
    renotify: false
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/#avisos", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
    for (const client of clients) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
