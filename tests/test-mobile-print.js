/* تست موبایل‌فرندلی + چاپ فاکتور با سیستم جدید (.invp) — اجرای مستقل: node tests/test-mobile-print.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   چک‌ها: بدون سرریز افقی در روت‌های کلیدی موبایل ۳۹۰px؛ برگه فاکتور روی موبایل زوم و داخل کانتینر اسکرول می‌شود
   (بدون سرریز خود صفحه)؛ فاکتور ۳ قلمی A4 تک‌برگه و ۱۵ قلمی با صفحه‌بندی درست (همه ردیف‌ها + جمع کل فقط آخر)؛
   حاشیه چاپ A4 هشت میلی‌متر و A5 چهار میلی‌متر؛ صفر خطای صفحه. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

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
  await new Promise((r) => setTimeout(r, 900));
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
    const s = { s3: mk(3).id, s15: mk(15).id };
    saveState();
    return s;
  });

  // --- موبایل ۳۹۰px: کراول بدون سرریز ---
  const client = await page.createCDPSession();
  await client.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await nav(page, '#/dashboard');
  for (const h of ['#/dashboard', '#/sales', '#/sales/new', '#/customers', '#/products', '#/purchases/new', '#/reports', '#/club']) {
    await nav(page, h);
    const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, has: !!document.querySelector('.page') }));
    ok('mobile ' + h + ' renders, no h-overflow', info.has && info.sw <= info.iw + 1, JSON.stringify(info));
  }
  // برگه فاکتور در موبایل: به‌صورت زوم‌شده داخل .invp-scroll اسکرول افقی می‌خورد، خود صفحه سرریز نمی‌کند
  await nav(page, '#/sales/' + ids.s3 + '/print');
  const mob = await page.evaluate(() => {
    const sc = document.querySelector('.invp-scroll');
    const sheet = document.querySelector('#invpMount .invp-sheet');
    return {
      sheets: document.querySelectorAll('#invpMount .invp-sheet').length,
      scrollW: sc ? sc.scrollWidth : -1, clientW: sc ? sc.clientWidth : -1,
      pageSw: document.documentElement.scrollWidth, iw: window.innerWidth,
      sheetW: sheet ? Math.round(sheet.getBoundingClientRect().width) : -1,
    };
  });
  console.log('mobile invoice print:', JSON.stringify(mob));
  ok('mobile: invoice sheet renders', mob.sheets >= 1, JSON.stringify(mob));
  ok('mobile: invoice page itself has no h-overflow', mob.pageSw <= mob.iw + 1, JSON.stringify(mob));
  ok('mobile: sheet scrolls horizontally inside its container', mob.scrollW > mob.clientW && mob.clientW > 0, JSON.stringify(mob));
  await client.send('Emulation.clearDeviceMetricsOverride');
  await page.setViewport({ width: 1280, height: 950 });

  // --- دسکتاپ: صفحه‌بندی A4 ---
  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.s3 + '/print');
  const p3 = await page.evaluate(() => ({
    sheets: document.querySelectorAll('#invpMount .invp-sheet').length,
    rows: document.querySelectorAll('#invpMount .invp-table tbody tr').length,
  }));
  ok('A4: 3-item invoice is a single sheet', p3.sheets === 1 && p3.rows === 3, JSON.stringify(p3));

  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.s15 + '/print');
  const p15 = await page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll('#invpMount .invp-sheet'));
    return {
      sheets: sheets.length,
      rows: document.querySelectorAll('#invpMount .invp-table tbody tr').length,
      grandSheets: sheets.map((s) => !!s.querySelector('.invp-grand')),
      overflow: sheets.map((s) => s.scrollWidth - s.clientWidth),
    };
  });
  console.log('A4 sale15:', JSON.stringify(p15));
  ok('A4: 15-item invoice renders all rows across sheets', p15.rows === 15 && p15.sheets >= 1, JSON.stringify(p15));
  ok('A4: 15-item grand total only on last sheet', p15.grandSheets.filter(Boolean).length === 1 && p15.grandSheets[p15.grandSheets.length - 1] === true, JSON.stringify(p15.grandSheets));
  ok('A4: 15-item sheets have no horizontal overflow', p15.overflow.every((o) => o <= 1), JSON.stringify(p15.overflow));

  // مارجین چاپ: A4‏ ۸mm و A5‏ ۴mm
  const margins = await page.evaluate(() => {
    const out = {};
    ui.invPaper = 'A4'; ui.invOrient = 'عمودی'; printInvoice();
    out.a4 = (document.querySelector('#printStyle') || {}).textContent || '';
    ui.invPaper = 'A5'; ui.invOrient = 'عمودی'; printInvoice();
    out.a5 = (document.querySelector('#printStyle') || {}).textContent || '';
    ui.invPaper = 'A4';
    return out;
  });
  console.log('print margins:', JSON.stringify(margins));
  ok('printInvoice A4: @page margin 8mm', /margin:\s*8mm/.test(margins.a4), margins.a4);
  ok('printInvoice A5: @page margin 4mm', /margin:\s*4mm/.test(margins.a5), margins.a5);

  console.log('\nPAGE ERRORS:', pageErrors.length ? pageErrors.join(' | ') : 'none');
  ok('zero page errors', pageErrors.length === 0);
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('HARNESS ERROR:', e.message); process.exit(2); });
