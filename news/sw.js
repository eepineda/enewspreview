/* Evoford News service worker: cache-first static assets, network-first pages, no API caching. */
"use strict";
const VERSION = "evoford-news-pwa-v40";
const BASE = new URL("./", self.registration.scope).pathname;
const SHELL = VERSION + "-shell";
const STATIC = VERSION + "-static";
const local = path => new URL(path, self.registration.scope).href;
const PRECACHE = [
  "", "offline.html", "manifest.webmanifest", "icons/icon-192.svg", "icons/icon-512.svg",
  "assets/style.css?v=20261114-ads2", "assets/news-core.css?v=1",
  "assets/editorial-premium.css?v=20261114-premium5", "assets/modern-home.css?v=5",
  "assets/home-print.css?v=1", "assets/app-shell.css?v=11", "assets/news-core.js?v=1",
  "assets/site.js?v=20261117-reader-en2", "assets/ads.js?v=20261117-editorial2",
  "assets/pwa.js?v=6"
].map(local);
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(PRECACHE);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const deletions = [];
    for (const key of keys) {
      if (key.startsWith("evoford-news-pwa-") && key !== SHELL && key !== STATIC) deletions.push(caches.delete(key));
    }
    await Promise.all(deletions);
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.startsWith(BASE + "admin/") || url.pathname.includes("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok && url.pathname === BASE) {
          const cache = await caches.open(SHELL);
          cache.put(local(""), response.clone());
        }
        return response;
      } catch (_) {
        const cache = await caches.open(SHELL);
        if (url.pathname === BASE || url.pathname === BASE + "index.html") {
          return (await cache.match(local(""))) || (await cache.match(local("offline.html")));
        }
        return (await cache.match(local("offline.html")));
      }
    })());
    return;
  }

  if (["style", "script", "image", "font"].includes(request.destination) || url.pathname.endsWith(".webmanifest") || url.pathname.endsWith(".svg")) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC);
      const isVersioned = url.searchParams.has("v") || /\\.[a-f0-9]{8,}\\./i.test(url.pathname);
      const cached = await cache.match(request);
      if (isVersioned && cached) return cached;
      const shell = await caches.open(SHELL);
      const precached = await shell.match(request);
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return cached || precached || Response.error();
      }
    })());
  }
});
