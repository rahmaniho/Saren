/* تست آفلاین کامل PWA (فاز ۶) — اجرای مستقل: node tests/test-phase6.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   سناریو: آنلاین → انتظار فعال‌شدن SW و کش → ثبت داده واقعی → آفلاین →
   ریلود و پیمایش روت‌ها از کش → فونت وزیرمتن از کش → بازگشت آنلاین و حفظ داده. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? '  >> ' + String(extra).slice(0, 160) : '')); }
}
async function waitBoot(page, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (timeoutMs || 15000)) {
    const ready = await page.evaluate(() => {
      const loaderGone = !document.querySelector('#sarenLoader');
      const hasPage = !!document.querySelector('#app .page, .page-head, .dash-hero-banner');
      return loaderGone && hasPage;
    }).catch(() => false);
    if (ready) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}
async function nav(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await new Promise((r) => setTimeout(r, 800));
}

(async () => {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const BASE = `http://127.0.0.1:${port}/`;
  console.log('serving', BASE);

  const exe = await (chromium.default || chromium).executablePath();
  const env = Object.assign({}, process.env);
  if (fs.existsSync('/tmp/chromlibs/lib')) env.LD_LIBRARY_PATH = '/tmp/chromlibs/lib';
  const browser = await puppeteer.launch({
    executablePath: exe, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
    env,
  });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.setViewport({ width: 1280, height: 900 });

  // ۱) آنلاین: بوت + انتظار SW فعال و کش کامل
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  ok('app boots online', await waitBoot(page));
  const swState = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const cacheNames = (await caches.keys()).filter((k) => k.startsWith('saren-pwa-')).sort();
    const cacheName = cacheNames[cacheNames.length - 1] || 'saren-pwa-v13';
    const cache = await caches.open(cacheName).catch(() => null);
    const keys = cache ? (await cache.keys()).map((r) => new URL(r.url).pathname) : [];
    return {
      hasSW: !!reg.active,
      cacheNamePresent: !!cache,
      precachedJS: keys.filter((k) => k.endsWith('.js')).length,
      hasFont: keys.some((k) => k.includes('Vazirmatn-Bold.woff2')),
      hasCSS: keys.some((k) => k.endsWith('styles.css')),
      hasHero: keys.some((k) => k.includes('hero-farm.jpg')),
    };
  });
  console.log('sw:', JSON.stringify(swState));
  ok('service worker active', swState.hasSW === true);
  ok('pwa cache created with shell assets', swState.cacheNamePresent && swState.precachedJS >= 9 && swState.hasCSS && swState.hasHero);
  ok('webfonts precached', swState.hasFont === true);

  // ۲) فونت آنلاین از همین دامنه
  const fontOnline = await page.evaluate(async () => {
    await document.fonts.load('700 16px Vazirmatn');
    return document.fonts.check('700 16px Vazirmatn');
  });
  ok('Vazirmatn loads online (self-hosted)', fontOnline === true);

  // ۳) داده واقعی ثبت کن
  const before = await page.evaluate(() => {
    const sup = { id: uid('sup'), name: 'شرکت کود پارس', mobile: '09121112233' };
    state.suppliers.push(sup);
    const prod = { id: uid('P'), name: 'کود اوره ۴۶٪', code: 'UREA-46', unit: 'کیسه', category: 'کود شیمیایی', supplierId: sup.id, salePrice: 950000, purchasePrice: 800000, batches: [] };
    state.products.push(prod);
    receivePurchase({ supplierId: sup.id, supplierInvoice: 'INV-1', date: todayISO(), shipping: 0, vatRate: 10, items: [{ productId: prod.id, qty: 10, unitPrice: 800000, batchNo: 'B-1', expiryDate: addDaysISO(180) }] });
    const cust = { id: uid('c'), name: 'مشتری آفلاین', type: 'کشاورز', mobile: '09120000009', creditLimit: 900000000, termDays: 30, clubBonus: 0, clubRedeemed: 0 };
    state.customers.push(cust);
    const sale = createSale({ customerId: cust.id, date: todayISO(), items: [{ productId: prod.id, qty: 2, unitPrice: 950000 }], discountAmount: 0, shipping: 0, vatRate: 10 }, true);
    saveState();
    return { customers: state.customers.length, sales: state.sales.length, journal: state.journal.length, saleNo: sale.number };
  });
  console.log('before offline:', JSON.stringify(before));

  // ۴) آفلاین شو و ریلود کن
  const errsBeforeOffline = pageErrors.length;
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  ok('app boots OFFLINE after reload', await waitBoot(page, 20000));
  const offlineData = await page.evaluate(() => ({
    customers: state.customers.length,
    sales: state.sales.length,
    journal: state.journal.length,
    hasTestCustomer: state.customers.some((c) => c.name === 'مشتری آفلاین'),
  }));
  console.log('offline data:', JSON.stringify(offlineData));
  ok('data intact offline (localStorage)', offlineData.hasTestCustomer && offlineData.sales === before.sales && offlineData.journal === before.journal);

  for (const h of ['#/dashboard', '#/sales', '#/customers', '#/reports', '#/products']) {
    await nav(page, h);
    const has = await page.evaluate(() => !!document.querySelector('.page'));
    ok('offline route renders ' + h, has);
  }
  const fontOffline = await page.evaluate(async () => {
    await document.fonts.load('700 16px Vazirmatn');
    return document.fonts.check('700 16px Vazirmatn');
  });
  ok('Vazirmatn available OFFLINE (from cache)', fontOffline === true);
  ok('zero page errors while offline', pageErrors.length === errsBeforeOffline, pageErrors.slice(errsBeforeOffline).join(' | '));

  // ۵) بازگشت آنلاین: داده هنوز هست
  await page.setOfflineMode(false);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await waitBoot(page, 20000);
  const afterOnline = await page.evaluate(() => state.customers.some((c) => c.name === 'مشتری آفلاین'));
  ok('data persists after back online', afterOnline === true);
  ok('zero page errors overall', pageErrors.length === 0, pageErrors.join(' | '));

  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('HARNESS ERROR:', e.message); process.exit(2); });
