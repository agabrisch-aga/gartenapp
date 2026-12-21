const CACHE_PREFIX = "garten-";
const STATIC_CACHE = `${CACHE_PREFIX}static-v1`;
const PAGE_CACHE = `${CACHE_PREFIX}pages-v1`;
const DATA_CACHE = `${CACHE_PREFIX}data-v1`;
const CURRENT_CACHES = [STATIC_CACHE, PAGE_CACHE, DATA_CACHE];
const APP_SHELL = [
  "/offline.html",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

function cacheResponse(cacheName, key, response) {
  if (!response.ok || response.type !== "basic" || response.headers.has("set-cookie")) {
    return Promise.resolve();
  }

  const copy = response.clone();
  return caches
    .open(cacheName)
    .then((cache) => cache.put(key, copy))
    .catch(() => undefined);
}

async function precacheAppShell() {
  const staticCache = await caches.open(STATIC_CACHE);
  await Promise.all(APP_SHELL.map((url) => staticCache.add(url).catch(() => undefined)));

  const pageCache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch("/");
    if (!response.ok) {
      return;
    }

    await pageCache.put("/", response.clone());
    const html = await response.text();
    const assets = Array.from(
      html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g),
      (match) => match[1],
    );
    await Promise.all(assets.map((asset) => staticCache.add(asset).catch(() => undefined)));
  } catch {
    return;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    precacheAppShell()
      .catch(() => undefined)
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
            .filter((key) => key.startsWith(CACHE_PREFIX) && !CURRENT_CACHES.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function handleNavigation(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    await cacheResponse(PAGE_CACHE, request.url, response);
    return response;
  } catch {
    const cached = await cache.match(request.url);
    if (cached) {
      return cached;
    }
    return (await caches.match("/offline.html")) ?? Response.error();
  }
}

async function handleApi(request) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request);
    await cacheResponse(DATA_CACHE, request.url, response);
    return response;
  } catch {
    const cached = await cache.match(request.url);
    if (cached) {
      return cached;
    }
    return new Response(JSON.stringify({ error: "Offline und keine gespeicherten Daten." }), {
      status: 503,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}

async function handleStatic(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request.url);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    await cacheResponse(STATIC_CACHE, request.url, response);
    return response;
  } catch {
    return Response.error();
  }
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/offline.html"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("rsc") || request.headers.has("next-router-prefetch")) {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    event.respondWith(handleApi(request));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(handleStatic(request));
  }
});
