// الشبكة أولًا حتى تصل التحديثات، والنسخة المحفوظة عند انقطاع الإنترنت
const C = 'shatt-12', F = ['./', 'three.min.js', 'world.js', 'fx.js', 'cars.js', 'cockpit.js', 'nav.js', 'showroom.js', 'music.js', 'gltf.js', 'mycar.js', 'bus.js', 'arena.js', 'circuit.js', 'street.js', 'mountain.js', 'tripoli.js', 'city.js', 'game.js', 'icon-192.png', 'app.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('shatt-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const r = e.request, u = new URL(r.url), own = u.origin === location.origin; if (r.method !== 'GET' || !own && !/^fonts\.g/.test(u.hostname)) return;
  e.respondWith(caches.open(C).then(c => fetch(r.mode === 'navigate' || !own ? r : new Request(r, { cache: 'no-cache' })).then(x => { if (x.ok) c.put(r, x.clone()); return x; }).catch(async () => await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await c.match('./')) || Response.error()))); });
