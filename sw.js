/* Service worker v3 : hors-ligne + mises à jour automatiques */
const C = "financezga-v3-1";
const A = ["./", "index.html", "style.css", "icons.js", "core.js", "app.js", "figtree.woff2", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(A.map(u => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", e => {
  /* Ne supprime que les anciens caches de CETTE app : les autres apps du même site gardent le leur */
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("financezga-") && k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Réseau d'abord (pour recevoir les mises à jour), cache en secours (hors-ligne) */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)).catch(() => {}); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
