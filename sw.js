/* Saren PWA — سرویس‌ورکر: کش پوسته برنامه برای اجرای آفلاین و نصب روی موبایل
   استراتژی: اول شبکه، سپس کش (برای دریافت سریع به‌روزرسانی‌ها هنگام آنلاین بودن)؛
   در آفلاین: کش، و برای ناوبری‌ها پوسته برنامه (index.html) یا صفحه آفلاین. */
const CACHE_NAME = 'saren-pwa-v29';

const PRECACHE = [
  './',
  'index.html',
  'offline.html',
  'manifest.webmanifest',
  'assets/styles.css',
  'assets/utils.js',
  'assets/state.js',
  'assets/views1.js',
  'assets/views2.js',
  'assets/views3.js',
  'assets/views4.js',
  'assets/views5.js',
  'assets/views6.js',
  'assets/app.js',
  'assets/label/label.css',
  'assets/vendor/jsbarcode.min.js',
  'assets/vendor/qrcode.min.js',
  'assets/label/label-core.js',
  'assets/label/label-storage.js',
  'assets/label/label-render.js',
  'assets/label/label-print.js',
  'assets/label/label-designer.js',
  'assets/label/label-views.js',
  'assets/logo-saren.jpg',
  'assets/hero-farm.jpg',
  'assets/fonts/Vazirmatn-Regular.woff2',
  'assets/fonts/Vazirmatn-Medium.woff2',
  'assets/fonts/Vazirmatn-SemiBold.woff2',
  'assets/fonts/Vazirmatn-Bold.woff2',
  'assets/fonts/Vazirmatn-ExtraBold.woff2',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const isNavigation = request.mode === 'navigate';

  event.respondWith((async () => {
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) {
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, fresh.clone());
        } catch (e) { void e; }
      }
      return fresh;
    } catch (err) {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (isNavigation) {
        const shell = (await caches.match('index.html')) || (await caches.match('./'));
        if (shell) return shell;
        const offline = await caches.match('offline.html');
        if (offline) return offline;
      }
      return Response.error ? Response.error() : undefined;
    }
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
