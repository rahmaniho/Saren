/* تست موبایل‌فرندلی + چاپ تک‌صفحه‌ای فاکتور (فاز ۷) — اجرای مستقل: node tests/test-mobile-print.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   چک‌ها: بدون سرریز افقی در روت‌های کلیدی موبایل ۳۹۰px؛ اسکرول افقی جدول فاکتور موبایل؛
   جا شدن فاکتورهای ۳/۸/۱۵ قلمی در یک صفحه A4 (حاشیه ۸mm)؛ حاشیه چاپ ۸mm؛ صفر خطای صفحه. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const A4_PRINTABLE_PX = Math.round((297 - 16) / 25.4 * 96); // ۱۰۶۲px با مارجین ۸mm

let pass = 0, fail = 0;
const pageErrors = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? '  >> ' + String(extra).slice(0, 160) : '')); }
}
async function waitBoot(page, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (timeoutMs || 15000)) {
    const ready = await page.evaluate(() => !document.querySelector('#sarenLoader') && !!document.querySelector('#app .page, .page-head, .dash-hero-banner')).catch(() => false);
    if (ready) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}
async function nav(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await new Promise((r) => setTimeout(r, 750));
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
  const BASE = `http://127.0.0.1:${server.address().port}/`;

  const exe = await (chromium.default || chromium).executablePath();
  const env = Object.assign({}, process.env);
  if (fs.existsSync('/tmp/chromlibs/lib')) env.LD_LIBRARY_PATH = '/tmp/chromlibs/lib';
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--disable-gpu'], env });
  const page = await browser.newPage();
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  ok('app boots', await waitBoot(page));

  const ids = await page.evaluate(() => {
    const sup = { id: uid('sup'), name: 'شرکت کود پارس', mobile: '09121112233' };
    state.suppliers.push(sup);
    const prods = [];
    for (let i = 1; i <= 15; i++) {
      const p = { id: uid('P'), name: 'کالای نمونه ' + i, code: 'P' + i, unit: 'کیسه', category: 'کود شیمیایی', supplierId: sup.id, salePrice: 500000, purchasePrice: 400000, batches: [] };
      state.products.push(p); prods.push(p);
    }
    receivePurchase({ supplierId: sup.id, date: todayISO(), shipping: 0, vatRate: 10, items: prods.map((p) => ({ productId: p.id, qty: 30, unitPrice: 400000, batchNo: 'B-' + p.code, expiryDate: addDaysISO(200) })) });
    const cust = { id: uid('c'), name: 'علی رضایی', type: 'کشاورز', mobile: '09120000001', creditLimit: 900000000, termDays: 30, clubBonus: 0, clubRedeemed: 0 };
    state.customers.push(cust);
    const mk = (n) => createSale({ customerId: cust.id, date: todayISO(), items: prods.slice(0, n).map((p) => ({ productId: p.id, qty: 2, unitPrice: 500000 })), discountAmount: 0, shipping: 50000, vatRate: 10 }, true);
    const s = { s3: mk(3).id, s8: mk(8).id, s15: mk(15).id };
    saveState();
    return s;
  });

  // --- موبایل ۳۹۰px: کراول بدون سرریز ---
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await new Promise((r) => setTimeout(r, 400));
  for (const h of ['#/dashboard', '#/sales', '#/sales/new', '#/customers', '#/products', '#/purchases/new', '#/reports', '#/club']) {
    await nav(page, h);
    const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, has: !!document.querySelector('.page') }));
    ok('mobile ' + h + ' renders, no h-overflow', info.has && info.sw <= info.iw + 1, JSON.stringify(info));
  }
  // جدول فاکتور در موبایل: اسکرول افقی داخل کانتینر، نه فشردگی و نه سرریز صفحه
  await nav(page, '#/sales/' + ids.s3 + '/print');
  const tbl = await page.evaluate(() => {
    const w = document.querySelector('.inv2-tablewrap');
    return w ? { scrollW: w.scrollWidth, clientW: w.clientWidth, pageSw: document.documentElement.scrollWidth, iw: window.innerWidth } : null;
  });
  console.log('mobile invoice table:', JSON.stringify(tbl));
  ok('invoice table scrolls horizontally on mobile', !!tbl && tbl.scrollW > tbl.clientW, JSON.stringify(tbl));
  ok('invoice page itself has no h-overflow on mobile', !!tbl && tbl.pageSw <= tbl.iw + 1);

  // --- چاپ: جا شدن در یک صفحه A4 ---
  await page.setViewport({ width: 794, height: 1123 });
  for (const [label, id] of [['3 items', ids.s3], ['8 items', ids.s8], ['15 items', ids.s15]]) {
    await page.evaluate((h) => { location.hash = h; }, '#/sales/' + id + '/print');
    await new Promise((r) => setTimeout(r, 900));
    await page.emulateMediaType('print');
    const hgt = await page.evaluate(() => { const el = document.querySelector('.inv2'); return el ? Math.round(el.getBoundingClientRect().height) : -1; });
    await page.emulateMediaType(null);
    ok('invoice fits one A4 page (' + label + '= ' + hgt + 'px <= ' + A4_PRINTABLE_PX + ')', hgt > 0 && hgt <= A4_PRINTABLE_PX);
  }
  // مارجین چاپ فاکتور ۸mm تنظیم می‌شود
  const marginOk = await page.evaluate(() => {
    try { printInvoice(); } catch (e) { return 'err:' + e.message; }
    const st = document.querySelector('#printStyle');
    return st ? st.textContent : '';
  });
  ok('printInvoice sets @page margin 8mm', /margin:\s*8mm/.test(marginOk || ''), marginOk);

  console.log('\nPAGE ERRORS:', pageErrors.length ? pageErrors.join(' | ') : 'none');
  ok('zero page errors', pageErrors.length === 0);
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('HARNESS ERROR:', e.message); process.exit(2); });
