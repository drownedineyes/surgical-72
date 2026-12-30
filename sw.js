const prefix = "surgical72:" + self.registration.scope + ":";
const version = prefix + "1";
const files = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "views.js",
  "model.js",
  "data.js",
  "icons.js",
  "manifest.webmanifest",
  ...[
    "cranium.png",
    "180.png",
    "192.png",
    "512.png",
    ...["latin", "cyrillic", "cyrillic-ext"].map(
      (k) => "inter-" + k + "-wght-normal.woff2",
    ),
  ].map((k) => "assets/" + k),
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll(files.map((f) => new Request(f, { cache: "reload" }))),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(version)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
});
