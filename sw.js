/* CAPELAS Service Worker
 * - Tampilan (index.html, manifest) disimpan agar aplikasi cepat terbuka.
 * - Data dari Apps Script TIDAK pernah di-cache: selalu data terbaru.
 * Naikkan VERSI setiap kali index.html diubah agar HP guru mendapat versi baru.
 */
var VERSI = 'capelas-v4.2.0';
var SHELL = ['/', '/index.html', '/manifest.json'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Jangan sentuh API Apps Script
  if (url.hostname.indexOf('google') !== -1) return;

  // Halaman: network-first (selalu coba versi terbaru), cadangan dari cache saat offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(VERSI).then(function (c) { c.put('/index.html', copy); });
        return res;
      }).catch(function () { return caches.match('/index.html'); })
    );
    return;
  }

  // File statis & Chart.js CDN: cache-first
  if (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res.ok) { var copy = res.clone(); caches.open(VERSI).then(function (c) { c.put(req, copy); }); }
          return res;
        });
      })
    );
  }
});
