/* Saren PWA — سرویس‌ورکر: کش پوسته برنامه برای اجرای آفلاین و نصب روی موبایل
   استراتژی: اول شبکه، سپس کش (برای دریافت سریع به‌روزرسانی‌ها هنگام آنلاین بودن)؛
   در آفلاین: کش، و برای ناوبری‌ها پوسته برنامه (index.html) یا صفحه آفلاین. */
const CACHE_NAME = 'saren-pwa-v58';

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
  'assets/farm/farm-core.js',
  'assets/farm/farm-views.js',
  'assets/farm/farm-print.js',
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
  'assets/report-studio/rs.css',
  'assets/report-studio/rs-shaper-data.js',
  'assets/report-studio/rs-shaper.js',
  'assets/report-studio/rs-font.js',
  'assets/report-studio/rs-metrics.js',
  'assets/report-studio/rs-data.js',
  'assets/report-studio/rs-export-pdf.js',
  'assets/report-studio/rs-export-xlsx.js',
  'assets/report-studio/rs-export-docx.js',
  'assets/report-studio/rs-views.js',
  'assets/vendor/jspdf.min.js',
  'assets/vendor/exceljs.min.js',
  'assets/vendor/docx.min.js',
  'assets/logo-saren.jpg',
  'assets/hero-farm.jpg',
  'assets/avatars/profit.jpg',
  'assets/avatars/tractor.jpg',
  'assets/avatars/checklist.jpg',
  'assets/avatars/barn.jpg',
  'assets/avatars/growth.jpg',
  'assets/avatars/seedbag.jpg',
  'assets/avatars/droplet.jpg',
  'assets/avatars/report.jpg',
  'assets/avatars/sprout.jpg',
  'assets/avatars/hat.jpg',
  'assets/banks/pasargad.jpg',
  'assets/banks/ansar.jpg',
  'assets/banks/day.jpg',
  'assets/banks/khavarmiyaneh.jpg',
  'assets/banks/meli.jpg',
  'assets/banks/saderat.jpg',
  'assets/banks/saman.jpg',
  'assets/banks/shahr.jpg',
  'assets/banks/tejarat.jpg',
  'assets/banks/maskan.jpg',
  'assets/banks/mellat.jpg',
  'assets/banks/parsian.jpg',
  'assets/banks/ayandeh.jpg',
  'assets/banks/gardeshgari.jpg',
  'assets/banks/iranzamin.jpg',
  'assets/banks/mehriran.jpg',
  'assets/banks/refah.jpg',
  'assets/banks/resalat.jpg',
  'assets/banks/sarmaye.jpg',
  'assets/banks/sepah.jpg',
  'assets/banks/melal.jpg',
  'assets/banks/noor.jpg',
  'assets/banks/tosee-taavon.jpg',
  'assets/banks/ghavamin.jpg',
  'assets/banks/export-development.jpg',
  'assets/banks/keshavarzi.jpg',
  'assets/banks/hekmat.jpg',
  'assets/banks/blu.jpg',
  'assets/banks/eghtesad-novin.jpg',
  'assets/banks/karafarin.jpg',
  'assets/banks/postbank.jpg',
  'assets/banks/sm.jpg',
  'assets/banks/sina.jpg',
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
