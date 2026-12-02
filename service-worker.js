"use strict";
const CACHE_NAME = "rabbitastro-shell-v1";
const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/assets/icons/rabbitastro.svg",
  "/assets/css/styles.css",
  "/assets/css/emotional-weather.css",
  "/assets/js/api-base.js",
  "/assets/js/01-daily-r9.js",
  "/assets/js/02-horakratai-engine.js",
  "/assets/js/03-daily-element.js",
  "/assets/js/04-ui-renderers.js",
  "/assets/js/05-form-storage.js",
  "/assets/js/07-matrix-of-destiny.js",
  "/assets/js/08-emotional-weather.js",
  "/assets/js/prediction-compatibility.js",
  "/assets/js/custom-discipline-core.js",
  "/assets/js/custom-discipline-main.js"
];
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(function (cache) {
    return cache.addAll(APP_SHELL);
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) { return key.indexOf("rabbitastro-shell-") === 0 && key !== CACHE_NAME; })
      .map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (event) {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      url.pathname.indexOf("/api/") === 0 || url.pathname.indexOf("/admin/") === 0) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(function (response) {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put("/index.html", copy); });
      }
      return response;
    }).catch(function () {
      return caches.match(request).then(function (cached) { return cached || caches.match("/index.html"); });
    }));
    return;
  }
  event.respondWith(caches.match(request).then(function (cached) {
    const network = fetch(request).then(function (response) {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
      }
      return response;
    });
    return cached || network;
  }));
});
