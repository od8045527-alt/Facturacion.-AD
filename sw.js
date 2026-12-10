const CACHE_NAME = "facturacion-ad-cache-v6";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./image_9f877a.jpg",
  "./image_9f8a62.png",
  "./image_9f8aa7.png",
  "./image_9f8b1d.png",
  "./image_9f8ded.png",
  "./image_9f8e41.png",
  "./image_9f8e80.png",
  "./image_9f8ec5.png",
  "./image_9f8f04.png",
  "./image_9f9224.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.url.endsWith(".mp4")) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
