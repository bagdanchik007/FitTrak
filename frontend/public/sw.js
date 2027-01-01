// Cache only public files from this deployment. Never intercept API calls.
const CACHE = "fittrack-shell-4.0.0-rc.6";
const shell = [
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(shell))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("fittrack-shell-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api") ||
    req.headers.has("authorization")
  )
    return;
  const page = req.mode === "navigate";
  if (
    !page &&
    !shell.includes(url.pathname) &&
    !url.pathname.startsWith("/assets/") &&
    !url.pathname.startsWith("/exercises/")
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(req);
        if (!page && response.ok && !response.redirected)
          await cache.put(req, response.clone()).catch(() => {});
        return response;
      } catch {
        return (
          (await cache.match(page ? "/index.html" : req)) ?? Response.error()
        );
      }
    })(),
  );
});
