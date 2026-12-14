// Network first, cache as fallback: updates arrive at once, and the app still opens offline.
self.addEventListener('install', e => e.waitUntil(
  caches.open('tracker').then(c => c.addAll(['./', 'index.html', 'style.css', 'streak.js', 'i18n.js', 'app.js', 'manifest.json', 'icon.png']))));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // no-cache: ask the server each time, so a new page is never mixed with an old script.
  e.respondWith(fetch(e.request, { cache: 'no-cache' })
    .then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open('tracker').then(c => c.put(e.request, copy));
      }
      return res;
    })
    .catch(() => caches.match(e.request)));
});
