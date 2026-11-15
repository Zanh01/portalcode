/* Service worker — cho phép tra cứu offline. __VERSION__ và __PRECACHE__ được build.mjs thay thế. */
const VERSION = '__VERSION__';
const CACHE = 'mbc-' + VERSION;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('mbc-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function putCache(req, res) {
  if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Trang HTML: ưu tiên mạng, mất mạng thì dùng bản đã lưu (hoặc trang chủ)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => putCache(req, res)).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('/'))
      )
    );
    return;
  }

  // Dữ liệu tìm kiếm: trả bản đã lưu ngay, cập nhật ngầm
  if (url.origin === location.origin && url.pathname === '/data/search.json') {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => putCache(req, res)).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // CSS/JS/ảnh cùng domain và font Google: ưu tiên cache
  if (url.origin === location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.match(req).then((cached) => cached || fetch(req).then((res) => putCache(req, res))));
  }
});
