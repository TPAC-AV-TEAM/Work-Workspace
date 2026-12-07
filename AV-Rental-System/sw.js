// 版本需與 index.html 的 <title> 版本同步
const VERSION = 'v1.5.2';
const CACHE = 'tpac-av-inventory-' + VERSION;
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // 頁面：網路優先（有網路時永遠拿到最新資料），離線時用快取
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        // 只快取成功的頁面，避免把 404 / 錯誤頁蓋掉離線用的 index.html
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // 其他靜態檔：快取優先
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
