/* تست استودیو گزارش سارن — اجرای مستقل: node tests/test-report-studio.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   سناریو: روت #/reports → کاتالوگ گزارش‌ها → بذر داده واقعی → ساخت گزارش‌ها با فیلتر →
   خروجی PDF/XLSX/DOCX واقعی → آرشیو (نمایش نسخه ذخیره‌شده) → بدون خطای صفحه */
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
  else { fail++; console.log('  FAIL  ' + name + (extra !== undefined ? '  >> ' + String(extra).slice(0, 160) : '')); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const BASE = 'http://127.0.0.1:' + server.address().port + '/';
  const exe = await (chromium.default || chromium).executablePath();
  const env = Object.assign({}, process.env);
  if (fs.existsSync('/tmp/chromlibs/lib')) env.LD_LIBRARY_PATH = '/tmp/chromlibs/lib';
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--disable-gpu'], env });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });

  await page.goto(BASE + '#/reports', { waitUntil: 'networkidle0', timeout: 60000 });
  await sleep(2500);
  ok('استودیو گزارش نمایش داده می‌شود', await page.evaluate(() => !!document.querySelector('#rsStudio')));
  ok('کاتالوگ حداقل ۲۵ گزارش واقعی دارد', await page.evaluate(() => document.querySelectorAll('.rs-cat-btn').length >= 25));

  /* حالت خالی: ساخت گزارش بدون داده نباید خطا بدهد */
  ok('ساخت گزارش در حالت خالی بدون خطا', await page.evaluate(() => {
    try { rsState.type = 'summary'; rsState.preset = 'all'; const m = rsCurrentModel(); return m && m.title.indexOf('خلاصه') === 0; }
    catch (e) { return 'ERR:' + e.message; }
  }));

  await page.evaluate(() => {
    const t = todayISO();
    state.products = [
      { id: 'P1', name: 'اوره', code: '1001', category: 'کود', unit: 'کیسه', minStock: 10, salePrice: 95000, batches: [{ batchNo: 'B-1', qty: 96, cost: 80000, expiryDate: addDaysISO(200) }] },
      { id: 'P2', name: 'گندم', code: '1002', category: 'بذر', unit: 'کیسه', minStock: 5, salePrice: 125000, batches: [{ batchNo: 'B-2', qty: 49, cost: 100000, expiryDate: addDaysISO(20) }] },
    ];
    state.customers = [{ id: 'C1', name: 'فروشگاه مرکزی', type: 'فروشگاه', mobile: '09120000000' }];
    state.suppliers = [{ id: 'S1', name: 'شرکت کود پارس', mobile: '02188000000', nationalId: '10100000000' }];
    state.sales = [{ id: 'SA1', number: '1001', kind: 'sale', status: 'تأییدشده', date: t, dueDate: addDaysISO(30), customerId: 'C1', vatRate: 10, vatApplies: true, discountAmount: 5000, discountPercent: 0, shipping: 0, unloading: 0, items: [{ productId: 'P1', name: 'اوره', qty: 4, unitPrice: 90000, allocations: [{ qty: 4, unitCost: 80000 }] }, { productId: 'P2', name: 'گندم', qty: 1, unitPrice: 120000, allocations: [{ qty: 1, unitCost: 100000 }] }] }];
    state.purchases = [{ id: 'PU1', number: '301', date: t, supplierId: 'S1', vatRate: 10, vatApplies: true, shipping: 10000, unloading: 5000, items: [{ productId: 'P1', qty: 10, unitPrice: 80000 }] }];
    state.journal = [];
    postJournal(t, 'فروش', [{ code: '1103', debit: 522500 }, { code: '4101', credit: 475000 }, { code: '2103', credit: 47500 }], '1001');
    saveState();
  });
  await page.evaluate(() => { rsState.preset = 'today'; rsState.type = 'summary'; render(); });
  await sleep(700);
  await page.evaluate(() => document.querySelector('[data-rs-action="build"]').click());
  await sleep(500);
  ok('خلاصه مدیریتی: فروش خالص ۴۷۵٬۰۰۰', await page.evaluate(() => document.querySelector('#rsPreview').textContent.includes('۴۷۵٬۰۰۰')));
  ok('خلاصه مدیریتی: سود ناخالص ۵۵٬۰۰۰', await page.evaluate(() => document.querySelector('#rsPreview').textContent.includes('۵۵٬۰۰۰')));

  const sizes = await page.evaluate(async () => {
    const out = {};
    const pdf = await rsExportPDF(rsBuildModel('balance')); out.pdf = pdf.size;
    const xlsx = await rsExportXLSX(rsBuildModel('salesByProduct')); out.xlsx = xlsx.size;
    const docx = await rsExportDOCX(rsBuildModel('balance')); out.docx = docx.size;
    return out;
  });
  ok('خروجی PDF واقعی ساخته می‌شود', sizes.pdf > 20000, JSON.stringify(sizes));
  ok('خروجی Excel واقعی ساخته می‌شود', sizes.xlsx > 5000, JSON.stringify(sizes));
  ok('خروجی Word واقعی ساخته می‌شود', sizes.docx > 5000, JSON.stringify(sizes));

  await page.evaluate(() => document.querySelector('[data-rs-action="archive"]').click());
  await sleep(700);
  ok('گزارش در آرشیو ذخیره می‌شود', await page.evaluate(() => rsArchiveList().length === 1));
  ok('zero page errors', errors.length === 0, errors.join(' | '));

  console.log('\nREPORT-STUDIO: ' + pass + ' passed, ' + fail + ' failed');
  await browser.close(); server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
