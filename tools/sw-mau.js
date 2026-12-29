// Tệp này do tools/dong-goi.mjs tạo ra từ tools/sw-mau.js. Giữ trọn một bản game trong máy để chơi khi không có mạng.
const BAN = 'mytho-/*BAN*/', TEP = ['./', /*TEP*/];
addEventListener('install', e => e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('mytho-') && k !== BAN).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'doi') skipWaiting(); });
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith(caches.open(BAN).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
