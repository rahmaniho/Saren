/* تست سیستم چاپ فاکتور جدید (طرح مرجع سازمانی — .invp) — اجرای مستقل: node tests/test-invoice-templates.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   چک‌ها: صفحه قالب بدون کارت طرح قدیمی و با پیش‌نمایش زنده .invp-sheet؛ چاپ A4 فاکتور ۳ قلمی تک‌صفحه؛
   فاکتور ۳۰ قلمی چندصفحه با سربرگ ادامه و جمع کل فقط در صفحه آخر؛ تعویض زنده کاغذ/orientation؛
   چاپ خرید با فروشنده=تأمین‌کننده؛ PDF واقعی با اندازه درست A4/A5 و تعداد صفحات برابر برگه‌ها؛
   مبلغ به حروف بدون «تومان تومان»؛ بدون سرریز موبایل/دسکتاپ و خطای صفحه. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

let pass = 0, fail = 0;
const pageErrors = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? '  >> ' + String(extra).slice(0, 180) : '')); }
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pdfInfo(page, sizeCss, marginMm) {
  await page.evaluate((css) => {
    let st = document.getElementById('printStyle');
    if (!st) { st = document.createElement('style'); st.id = 'printStyle'; document.head.appendChild(st); }
    st.textContent = css;
  }, '@page { size: ' + sizeCss + '; margin: ' + marginMm + 'mm; }');
  const buf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
  const raw = Buffer.from(buf).toString('latin1');
  let txt = raw;
  const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m;
  while ((m = re.exec(raw))) {
    try { txt += '\n' + zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch (e) { /* ignore */ }
  }
  const pages = (txt.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  const mb = txt.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
  return { pages, w: mb ? Math.round(+mb[1]) : 0, h: mb ? Math.round(+mb[2]) : 0 };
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
  await page.setViewport({ width: 1280, height: 950 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  ok('app boots', await waitBoot(page));

  const ids = await page.evaluate(() => {
    state.shop = Object.assign(state.shop || {}, { name: 'شرکت پخش نهاده‌های کشاورزی سارن', nationalId: '14001234567', econCode: '411234567890', address: 'تهران، خیابان کشاورزی، پلاک ۱۲، واحد ۳', phone: '021-88776655' });
    state.banks = [{ id: uid('b'), name: 'بانک ملی', bankName: 'بانک ملی', accountNo: '1234567890' }];
    const sup = { id: uid('sup'), name: 'شرکت کود پارس', mobile: '09121112233' };
    state.suppliers.push(sup);
    const prods = [];
    for (let i = 1; i <= 30; i++) {
      const p = { id: uid('P'), name: 'کالای نمونه ' + i, code: 'P' + i, unit: 'کیسه', category: 'کود شیمیایی', supplierId: sup.id, salePrice: 500000, purchasePrice: 400000, batches: [] };
      state.products.push(p); prods.push(p);
    }
    receivePurchase({ supplierId: sup.id, date: todayISO(), supplierInvoice: 'INV-99', shipping: 0, vatRate: 10, items: prods.map((p) => ({ productId: p.id, qty: 30, unitPrice: 400000, batchNo: 'B-' + p.code, expiryDate: addDaysISO(200) })) });
    const cust = { id: uid('c'), name: 'علی رضایی', type: 'کشاورز', mobile: '09120000001', creditLimit: 900000000, termDays: 30, clubBonus: 0, clubRedeemed: 0 };
    state.customers.push(cust);
    const mk = (n) => createSale({ customerId: cust.id, date: todayISO(), items: prods.slice(0, n).map((p) => ({ productId: p.id, qty: 2, unitPrice: 500000 })), discountAmount: 0, shipping: 50000, vatRate: 10 }, true);
    const s3 = mk(3), s30 = mk(30);
    saveState();
    return { sale3Id: s3.id, sale30Id: s30.id, purchaseId: state.purchases[state.purchases.length - 1].id };
  });

  // --- صفحه قالب فاکتور (دسکتاپ): بدون کارت طرح قدیمی، پیش‌نمایش .invp زنده ---
  await nav(page, '#/settings/invoice-template');
  const desk = await page.evaluate(() => ({
    iw: window.innerWidth, sw: document.documentElement.scrollWidth,
    styleCards: document.querySelectorAll('.tpl-style-card').length,
    paperChips: Array.from(document.querySelectorAll('#tpl-paper option')).map((o) => o.textContent.trim()),
    sheets: document.querySelectorAll('#tplPreview .invp-sheet').length,
    ths: Array.from(document.querySelectorAll('#tplPreview .invp-table th')).map((t) => t.textContent.replace(/\s+/g, ' ').trim()),
    title: (document.querySelector('#tplPreview .invp-title-pill') || {}).textContent || '',
  }));
  console.log('desktop template page:', JSON.stringify(desk));
  ok('template page: no legacy style cards', desk.styleCards === 0, JSON.stringify(desk));
  ok('template page: paper options are exactly [A4, A5]', desk.paperChips.join(',') === 'A4,A5', JSON.stringify(desk.paperChips));
  ok('template preview renders .invp-sheet', desk.sheets >= 1, JSON.stringify(desk));
  ok('preview table has reference columns (شرح کالا + برند)', desk.ths.length >= 7 && desk.ths.join(' ').indexOf('شرح کالا') >= 0 && desk.ths.join(' ').indexOf('برند') >= 0, JSON.stringify(desk.ths));
  ok('preview title pill is فاکتور فروش', desk.title.indexOf('فاکتور فروش') >= 0, desk.title);
  ok('desktop: no horizontal overflow (long shop name)', desk.sw <= desk.iw + 1, JSON.stringify(desk));

  // --- موبایل ۳۹۰px ---
  const client = await page.createCDPSession();
  await client.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await nav(page, '#/dashboard');
  await nav(page, '#/settings/invoice-template');
  const mob = await page.evaluate(() => ({
    iw: window.innerWidth, sw: document.documentElement.scrollWidth,
    sheets: document.querySelectorAll('#tplPreview .invp-sheet').length,
  }));
  console.log('mobile390 template page:', JSON.stringify(mob));
  ok('mobile: layout viewport stays 390 (no blowout)', mob.iw === 390, JSON.stringify(mob));
  ok('mobile: no horizontal overflow', mob.sw <= mob.iw + 1, JSON.stringify(mob));
  ok('mobile: preview sheet still renders', mob.sheets >= 1, JSON.stringify(mob));
  await client.send('Emulation.clearDeviceMetricsOverride');
  await page.setViewport({ width: 1280, height: 950 });

  // --- چاپ فروش A4: فاکتور ۳ قلمی تک‌صفحه ---
  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.sale3Id + '/print');
  const p3 = await page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll('#invpMount .invp-sheet'));
    return {
      count: sheets.length,
      cls: sheets.length ? sheets[0].className : '',
      info: (document.querySelector('#invpPageInfo') || {}).textContent || '',
      grandSheets: sheets.map((s) => !!s.querySelector('.invp-grand')),
      words: (document.querySelector('.invp-box--words') || {}).textContent || '',
      legacy: document.querySelectorAll('.inv2').length,
      legacyFn: typeof INVOICE_STYLES,
      overflow: sheets.map((s) => s.scrollWidth - s.clientWidth),
    };
  });
  console.log('A4 sale3:', JSON.stringify(p3));
  ok('A4 3-item sale: exactly one sheet', p3.count === 1, JSON.stringify(p3));
  ok('A4 3-item sale: sheet is A4 portrait', p3.cls.indexOf('invp--a4') >= 0 && p3.cls.indexOf('invp--a4l') === -1, p3.cls);
  ok('A4 3-item sale: page info says single-page', p3.info.indexOf('تک‌صفحه‌ای') >= 0, p3.info);
  ok('grand total only on last sheet', p3.grandSheets.length === 1 && p3.grandSheets[0] === true, JSON.stringify(p3.grandSheets));
  ok('no sheet horizontal overflow', p3.overflow.every((o) => o <= 1), JSON.stringify(p3.overflow));
  ok('amount in words has no duplicated «تومان تومان»', p3.words.indexOf('تومان تومان') === -1, p3.words);
  ok('legacy engine fully removed (no .inv2 / INVOICE_STYLES)', p3.legacy === 0 && p3.legacyFn === 'undefined', p3.legacyFn);

  // --- PDF واقعی A4 ---
  const pdfA4 = await pdfInfo(page, 'A4 portrait', 8);
  console.log('PDF A4 (sale3):', JSON.stringify(pdfA4));
  ok('PDF A4: one page', pdfA4.pages === 1, JSON.stringify(pdfA4));
  ok('PDF A4: page size 595×842pt', Math.abs(pdfA4.w - 595) <= 2 && Math.abs(pdfA4.h - 842) <= 2, JSON.stringify(pdfA4));

  // --- چاپ فروش A4: فاکتور ۳۰ قلمی چندصفحه ---
  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.sale30Id + '/print');
  const p30 = await page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll('#invpMount .invp-sheet'));
    return {
      count: sheets.length,
      rows: document.querySelectorAll('#invpMount .invp-table tbody tr').length,
      grandSheets: sheets.map((s) => !!s.querySelector('.invp-grand')),
      badge2: sheets[1] ? (sheets[1].querySelector('.invp-pagebadge') || {}).textContent || '' : '',
      contHead2: sheets[1] ? !!sheets[1].querySelector('.invp-conthead') : false,
      info: (document.querySelector('#invpPageInfo') || {}).textContent || '',
    };
  });
  console.log('A4 sale30:', JSON.stringify(p30));
  ok('A4 30-item sale: multiple sheets', p30.count >= 2, JSON.stringify(p30));
  ok('A4 30-item sale: all 30 rows rendered across sheets', p30.rows === 30, 'rows=' + p30.rows);
  ok('A4 30-item sale: grand total only on last sheet', p30.grandSheets.filter(Boolean).length === 1 && p30.grandSheets[p30.grandSheets.length - 1] === true, JSON.stringify(p30.grandSheets));
  ok('continuation header + page badge on page 2', p30.contHead2 && p30.badge2.indexOf('صفحه') >= 0 && p30.badge2.indexOf('از') >= 0, p30.badge2);

  // --- تعویض زنده کاغذ/جهت در صفحه چاپ ---
  const swA5 = await page.evaluate(() => {
    document.querySelector('[data-invp-paper="A5"]').click();
    const sheets = Array.from(document.querySelectorAll('#invpMount .invp-sheet'));
    return { cls: sheets.length ? sheets[0].className : '', uiPaper: ui.invPaper, count: sheets.length };
  });
  await sleep(500);
  ok('switch paper to A5: sheets re-render as A5', swA5.cls.indexOf('invp--a5') >= 0 && swA5.uiPaper === 'A5', JSON.stringify(swA5));
  const swLand = await page.evaluate(() => {
    document.querySelector('[data-invp-orient="افقی"]').click();
    const sheets = Array.from(document.querySelectorAll('#invpMount .invp-sheet'));
    return { cls: sheets.length ? sheets[0].className : '', uiOrient: ui.invOrient };
  });
  await sleep(500);
  ok('switch orientation to landscape: A5 landscape sheets', swLand.cls.indexOf('invp--a5l') >= 0 && swLand.uiOrient === 'افقی', JSON.stringify(swLand));
  const swBack = await page.evaluate(() => {
    document.querySelector('[data-invp-paper="A4"]').click();
    document.querySelector('[data-invp-orient="عمودی"]').click();
    const sheets = Array.from(document.querySelectorAll('#invpMount .invp-sheet'));
    return { cls: sheets.length ? sheets[0].className : '' };
  });
  await sleep(500);
  ok('switch back to A4 portrait', swBack.cls.indexOf('invp--a4') >= 0 && swBack.cls.indexOf('invp--a4l') === -1, swBack.cls);

  // --- PDF واقعی A5 (۳۰ قلمی): صفحات PDF برابر برگه‌های نمایش ---
  const a5Sheets = await page.evaluate(() => {
    document.querySelector('[data-invp-paper="A5"]').click();
    return document.querySelectorAll('#invpMount .invp-sheet').length;
  });
  await sleep(600);
  const pdfA5 = await pdfInfo(page, 'A5 portrait', 4);
  console.log('PDF A5 (sale30):', JSON.stringify(pdfA5), 'DOM sheets:', a5Sheets);
  ok('PDF A5: page size 420×595pt', Math.abs(pdfA5.w - 420) <= 2 && Math.abs(pdfA5.h - 595) <= 2, JSON.stringify(pdfA5));
  ok('PDF A5: PDF pages equal on-screen sheets', pdfA5.pages === a5Sheets && pdfA5.pages >= 2, JSON.stringify(pdfA5) + ' vs sheets ' + a5Sheets);

  // --- چاپ خرید: فروشنده=تأمین‌کننده، خریدار=فروشگاه ---
  await nav(page, '#/dashboard');
  await nav(page, '#/purchases/' + ids.purchaseId + '/print');
  const pur = await page.evaluate(() => {
    const first = document.querySelector('#invpMount .invp-sheet');
    return {
      sheets: document.querySelectorAll('#invpMount .invp-sheet').length,
      title: (document.querySelector('.invp-title-pill') || {}).textContent || '',
      text: first ? first.textContent : '',
    };
  });
  console.log('purchase print:', JSON.stringify({ sheets: pur.sheets, title: pur.title }));
  ok('purchase print renders sheets', pur.sheets >= 1, JSON.stringify(pur));
  ok('purchase print: supplier shown as seller side', pur.text.indexOf('شرکت کود پارس') >= 0, pur.text.slice(0, 120));
  ok('purchase print: shop shown as buyer side', pur.text.indexOf('شرکت پخش نهاده‌های کشاورزی سارن') >= 0, pur.text.slice(0, 120));
  ok('purchase print: title is رسید خرید', pur.title.indexOf('خرید') >= 0, pur.title);

  // --- استقلال قالب چاپ از تم برنامه: زیر Apple White هم رنگ سازمانی فاکتور ثابت می‌ماند ---
  await page.evaluate(() => { state.appearance.theme = 'apple-white'; saveState(); });
  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.sale3Id + '/print');
  const indep = await page.evaluate(() => {
    applyTheme();
    const sheet = document.querySelector('#invpMount .invp-sheet');
    const pill = document.querySelector('.invp-title-pill');
    return {
      theme: document.documentElement.dataset.theme,
      ip: sheet ? getComputedStyle(sheet).getPropertyValue('--ip').trim() : '',
      pillBg: pill ? getComputedStyle(pill).backgroundColor : '',
    };
  });
  console.log('print under apple-white:', JSON.stringify(indep));
  ok('print independent of app theme (apple-white active, invoice colors unchanged)', indep.theme === 'apple-white' && indep.ip === '#153F32' && indep.pillBg === 'rgb(21, 63, 50)', JSON.stringify(indep));

  console.log('\nPAGE ERRORS:', pageErrors.length ? pageErrors.join(' | ') : 'none');
  ok('zero page errors', pageErrors.length === 0);
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('HARNESS ERROR:', e.message); process.exit(2); });
