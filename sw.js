/* Service worker: offline app shell + Firebase Cloud Messaging */
importScripts('https://www.gstatic.com/firebasejs/12.6.0/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyDu_YLiY5gh9xb_-AQBDwrAP0EX0Sw0Dsc',
  authDomain: 'gym-tracking-b10e7.firebaseapp.com',
  projectId: 'gym-tracking-b10e7',
  storageBucket: 'gym-tracking-b10e7.firebasestorage.app',
  messagingSenderId: '670422744138',
  appId: '1:670422744138:web:7729e0227a6ac0feeafab3'
});
// Messages with a `notification` payload are shown automatically.
firebase.messaging();

const CACHE = 'gymlog-v9';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'config.js', 'exercises.js','manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first for our own files (always fresh when online), cache as offline fallback.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
