// Katana Duel's service worker (bench 11.8): what lets the page install as an app and run offline.
// The page itself is fetched fresh whenever there is a network, so a newly published bench shows up on the next
// start; the copy kept here is only for offline. The connection library (PeerJS, from unpkg) is kept once fetched.
const CACHE = "katana-duel-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {   // network first: the newest bench when online, the kept one offline
    e.respondWith(fetch(req, { cache: "no-store" }).then((r) => {
      if (r.ok && !url.search) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("./index.html"))));
  } else if (url.hostname === "unpkg.com") {    // the connection library: kept once fetched
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  }
});
