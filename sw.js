/* 作品集轻量缓存：首次访问后，重复打开走本地缓存，避免 GitHub Pages 国内慢导致卡顿 */
const CACHE = "hzy-portfolio-v1";
const CORE = [
  "./",
  "./index.html",
  "./assets/covers/01-mia.webp",
  "./assets/covers/02-ceo.webp",
  "./assets/covers/03-liaozhai.webp",
  "./assets/covers/04-jianzaijian.webp",
  "./assets/covers/05-xinqu.webp",
  "./assets/covers/06-king.webp",
  "./assets/covers/07-lynkco.webp",
  "./assets/covers/08-sanjie.webp",
  "./assets/covers/director.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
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
  // 视频交给浏览器原生流式加载，避免整段缓存
  if (url.pathname.indexOf("/assets/videos/") !== -1) return;

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = (await cache.match(req)) || (await cache.match("./index.html"));
      const update = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put("./index.html", res.clone());
          return res;
        })
        .catch(() => null);
      return cached || (await update) || new Response("Offline", { status: 503 });
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req);
    const update = fetch(req)
      .then((res) => {
        if (res && res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => null);
    return cached || (await update) || new Response("", { status: 404 });
  })());
});
