const V = "atur-duit-v1";
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
const CDN = ["www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);

  // Halaman: coba jaringan dulu (supaya selalu versi terbaru), cadangan dari cache saat offline
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r).then(res => {
        const cp = res.clone();
        caches.open(V).then(c => c.put("index.html", cp));
        return res;
      }).catch(() => caches.match("index.html"))
    );
    return;
  }

  // File sendiri, SDK Firebase, dan font: pakai cache lalu perbarui di latar belakang
  const same = u.origin === location.origin;
  const cdn = CDN.includes(u.hostname) && (u.hostname !== "www.gstatic.com" || u.pathname.startsWith("/firebasejs/"));
  if (same || cdn) {
    e.respondWith(
      caches.match(r).then(hit => {
        const net = fetch(r).then(res => {
          if (res.ok || res.type === "opaque") {
            const cp = res.clone();
            caches.open(V).then(c => c.put(r, cp));
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
