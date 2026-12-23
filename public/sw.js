const key = "kine-public-v4";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(["/offline.html", "/offline.js", "/kine.svg"]),
      ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("kine-public-") && k !== key)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request,
    url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== self.location.origin) return;
  if (r.mode === "navigate" && !url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(r).catch(() => caches.match("/offline.html")));
  } else if (
    /^\/(?:strokes\/|audio\/zh-v1\/|_next\/static\/|handwriting-v1\.bin$|offline\.js$|kine\.svg$)/.test(
      url.pathname,
    )
  ) {
    event.respondWith(
      caches.open(key).then(async (cache) => {
        const hit = await cache.match(r);
        if (hit) return hit;
        const fresh = await fetch(r);
        if (fresh.ok) await cache.put(r, fresh.clone());
        return fresh;
      }),
    );
  }
});
