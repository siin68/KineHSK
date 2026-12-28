const key = "kine-public-v5";

async function sliceCachedRange(full, rangeHeader) {
  const buf = await full.arrayBuffer();
  const total = buf.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  const contentType = full.headers.get("Content-Type") || "audio/mpeg";
  if (!match) {
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
      },
    });
  }
  const start = match[1]
    ? parseInt(match[1], 10)
    : Math.max(0, total - parseInt(match[2] || "0", 10));
  const end = match[2]
    ? Math.min(total - 1, parseInt(match[2], 10))
    : total - 1;
  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    start < 0 ||
    start > end ||
    start >= total
  ) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${total}` },
    });
  }
  const chunk = buf.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": contentType,
      "Content-Range": `bytes ${start}-${end}/${total}`,
      "Accept-Ranges": "bytes",
      "Content-Length": String(chunk.byteLength),
    },
  });
}

self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(["/offline.html", "/offline.js", "/kine.svg"]),
      )
      .then(() => self.skipWaiting()),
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
      )
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener("fetch", (event) => {
  const r = event.request,
    url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== self.location.origin) return;
  if (r.mode === "navigate" && !url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(r).catch(() => caches.match("/offline.html")));
    return;
  }
  if (
    /^\/(?:strokes\/|audio\/zh-v1\/|_next\/static\/|handwriting-v1\.bin$|offline\.js$|kine\.svg$)/.test(
      url.pathname,
    )
  ) {
    const range = r.headers.get("range");
    event.respondWith(
      caches.open(key).then(async (cache) => {
        const hit = await cache.match(url.pathname);
        if (hit) {
          return range ? sliceCachedRange(hit, range) : hit;
        }
        const fresh = await fetch(r);
        // Cache Storage rejects 206 Partial Content; only cache full 200 responses.
        if (fresh.status === 200) {
          try {
            await cache.put(url.pathname, fresh.clone());
          } catch {
            // Never let a cache write error break playback or asset loading.
          }
        } else if (range && fresh.status === 206) {
          event.waitUntil(
            fetch(url.pathname)
              .then((full) =>
                full.status === 200
                  ? cache.put(url.pathname, full).catch(() => {})
                  : undefined,
              )
              .catch(() => {}),
          );
        }
        return fresh;
      }),
    );
  }
});
