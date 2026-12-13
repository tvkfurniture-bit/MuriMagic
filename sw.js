/**
 * ============================================================================
 * MURI MAGIC & MuriOps — Offline-Resilient Service Worker
 * File: frontend/sw.js
 * ============================================================================
 */

const CACHE_NAME = 'muriops-shell-v1.0.0';

const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/config.js',
  './js/api.js',
  './js/ui.js',
  './js/publicViews.js',
  './js/erpCoreViews.js',
  './js/erpOpsViews.js',
  './js/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_ASSETS).catch(function () {
        // Ignore non-fatal individual cache misses during local preview
        return Promise.resolve();
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  const url = req.url || '';

  // Never intercept POST requests or Google Apps Script / Google Fonts API calls
  if (
    req.method !== 'GET' ||
    url.indexOf('script.google.com') !== -1 ||
    url.indexOf('script.googleusercontent.com') !== -1
  ) {
    return;
  }

  // Only cache same-origin static shell files using network-first with cache fallback
  if (url.indexOf(self.location.origin) === 0) {
    event.respondWith(
      fetch(req).then(function (networkResponse) {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone);
          });
        }
        return networkResponse;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
  }
});
