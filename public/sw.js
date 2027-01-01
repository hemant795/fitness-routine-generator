const CACHE = "frg-v1";
// Keep in step with DATASET_ROOT in src/data/exerciseLoader.ts.
const DATASET =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1";

async function precache() {
  const cache = await caches.open(CACHE);
  const page = await fetch("/", { cache: "no-cache" });
  if (!page.ok) return;
  const html = await page.clone().text();
  await cache.put("/", page);
  await cache.addAll([...(html.match(/\/assets\/[^"']+/g) ?? []), `${DATASET}/dist/exercises.json`]);
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function store(key, response) {
  // Only good responses are kept, so a login or error page is never cached.
  if (response.ok) await (await caches.open(CACHE)).put(key, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate") {
    // Newest page when online, saved page when not.
    event.respondWith(
      fetch(request)
        .then((res) => store("/", res))
        .catch(() => caches.match("/"))
    );
  } else if (url.pathname.startsWith("/assets/") || request.url.startsWith(DATASET)) {
    // These files never change under the same address.
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((res) => store(request, res)))
    );
  }
});
