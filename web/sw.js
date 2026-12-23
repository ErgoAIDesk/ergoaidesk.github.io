// Service worker: cache cangkang aplikasi agar dapat dibuka tanpa jaringan. Tidak menyentuh /api/ dan tidak menyimpan gambar.
// VERSION diganti otomatis dengan hash commit saat diterbitkan ke GitHub Pages (lihat .github/workflows/pages.yml),
// sehingga setiap pembaruan membuat service worker baru yang menggantikan cache lama.
const VERSION = "ergo-dev";
const MODEL_CACHE = "ergo-model-yolo26-ort1.31";   // ganti bila berkas di vendor/yolo26-pose berubah
const SHELL = ["./", "index.html", "css/app.css", "manifest.webmanifest", "icons/icon.svg", "js/main.js", "js/auth.js", "js/auth-local.js", "js/config.js", "js/ui/auth-view.js", "js/i18n/index.js", "js/i18n/en.js", "js/i18n/en-phrases.js", "js/i18n/switch.js", "js/ui/fx.js", "js/ui/art.js", "js/pose/yolo-provider.js", "js/pose/yolo-core.js", "js/pose/yolo-worker.js", "js/i18n/en-extra.js", "fonts/plus-jakarta-sans-latin-wght-normal.woff2", "fonts/bricolage-grotesque-latin-wght-normal.woff2"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== MODEL_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const heavy = url.pathname.includes("/vendor/");
  e.respondWith((async () => {
    const cache = await caches.open(heavy ? MODEL_CACHE : VERSION);
    const hit = await cache.match(req);
    if (heavy && hit) return hit;                     // model & wasm: cache-first
    try {
      const res = await fetch(req, { cache: "no-cache" });   // selalu validasi ke server agar pembaruan Pages langsung terlihat
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch { if (hit) return hit; throw new Error("offline"); }   // lainnya: network-first
  })());
});
