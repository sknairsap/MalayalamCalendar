/* Service worker — offline cache + birthday reminder notifications. */
var CACHE = 'mlcal-v6';
var ASSETS = [
  './', './index.html', './app.js', './panchang.js', './festivals.js',
  './birthdays.js', './places.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(u).catch(function () { /* ignore individual failures */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});

/* ---------------- reminder queue (IndexedDB, written by the page) ------- */

var DB_NAME = 'mlcal', DB_STORE = 'reminders';

function openDB() {
  return new Promise(function (resolve, reject) {
    var req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = function () {
      var db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: 'key' });
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error); };
  });
}

function dueReminders() {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(DB_STORE, 'readonly');
      var r = tx.objectStore(DB_STORE).getAll();
      r.onsuccess = function () {
        var now = Date.now();
        resolve((r.result || []).filter(function (it) {
          return !it.shown && it.ts <= now && it.ts > now - 3 * 86400000;
        }));
      };
      r.onerror = function () { reject(r.error); };
    });
  });
}

function markShown(keys) {
  if (!keys.length) return Promise.resolve();
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(DB_STORE, 'readwrite');
      var st = tx.objectStore(DB_STORE);
      keys.forEach(function (k) {
        var g = st.get(k);
        g.onsuccess = function () { var v = g.result; if (v) { v.shown = true; st.put(v); } };
      });
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
    });
  });
}

function fireDue() {
  return dueReminders().then(function (items) {
    if (!items.length) return 0;
    return Promise.all(items.map(function (it) {
      return self.registration.showNotification(it.title, {
        body: it.body,
        icon: 'icons/icon-192.png',
        badge: 'icons/icon-192.png',
        tag: it.key,
        requireInteraction: false,
        data: { url: './index.html#birthdays' }
      });
    })).then(function () {
      return markShown(items.map(function (i) { return i.key; }));
    }).then(function () { return items.length; });
  }).catch(function () { return 0; });
}

/* Chrome on Android wakes installed PWAs on this event. */
self.addEventListener('periodicsync', function (e) {
  if (e.tag === 'mlcal-reminders') e.waitUntil(fireDue());
});

/* One-off sync and an explicit message from the page both trigger a check. */
self.addEventListener('sync', function (e) {
  if (e.tag === 'mlcal-reminders') e.waitUntil(fireDue());
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'check-reminders') e.waitUntil(fireDue());
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './index.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) { list[i].navigate(url); return list[i].focus(); }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
