// Cache only public HTML. Next's route payloads, forms, API calls and assets
// stay on their normal network and HTTP cache paths.
const pages = "portfolio-pages-v1";
const reuseFor = 60_000;

function publicPage(href) {
  const url = new URL(href);
  if (url.origin !== self.location.origin || url.search) return;
  if (url.pathname === "/" || /^\/projects\/[a-z0-9-]+$/.test(url.pathname)) {
    return url.origin + url.pathname;
  }
}

async function storePage(url, response) {
  if (
    response.status !== 200 ||
    response.redirected ||
    !response.headers.get("content-type")?.startsWith("text/html") ||
    /private|no-store/i.test(response.headers.get("cache-control") || "")
  )
    return;
  const cache = await caches.open(pages);
  await cache.put(url, response);
}

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// The first visit isn't controlled yet. Warm its HTML after the page has loaded.
self.addEventListener("message", (event) => {
  if (event.data !== "prime" || !event.source?.url) return;
  const url = publicPage(event.source.url);
  if (url)
    event.waitUntil(
      fetch(url, { credentials: "omit", headers: { Accept: "text/html" }, priority: "low" })
        .then((response) => storePage(url, response))
        .catch(() => {}),
    );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = publicPage(request.url);
  if (!url || request.cache === "reload" || request.cache === "no-store") return;

  // Refresh in parallel so the next reload sees the newest deploy. Never wait
  // for storage writes before delivering an uncached network response.
  const network = fetch(request);
  event.waitUntil(network.then((response) => storePage(url, response.clone())).catch(() => {}));
  event.respondWith(
    caches.match(url, { cacheName: pages }).then(
      (saved) => {
        const stamp = Date.parse(saved?.headers.get("date") ?? "");
        const age = Date.now() - stamp;
        return saved && age >= 0 && age < reuseFor ? saved : network;
      },
      () => network,
    ),
  );
});
