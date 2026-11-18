// すぐ開く版：画面とグラフの部品を端末に覚えておく。
// 画面（index.html）は新しい版を1.5秒だけ待ち、届かなければ覚えた版を出す（電波が弱くてもすぐ開く・直しは最初に開いたときに届く）。
// グラフの部品とアイコンは覚えた版を先に出す。窓口（Google）への問い合わせは触らない
const CACHE = 'sbd-pages-v2';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./', './index.html']); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin && u.hostname !== 'cdnjs.cloudflare.com') return;
  const page = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html');
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      const net = fetch(e.request, page ? { cache: 'no-cache' } : undefined)
        .then(function (r) { if (r.ok) c.put(page ? './index.html' : e.request, r.clone()); return r; });
      if (!page) return hit || net.catch(function () { return hit; });
      if (!hit) return net;
      const late = new Promise(function (ok) { setTimeout(function () { ok(hit); }, 1500); });
      return Promise.race([net.catch(function () { return hit; }), late]);
    });
  }));
});
