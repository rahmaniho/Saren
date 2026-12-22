/* تست صفحه تنظیمات «قالب فاکتور»: رفع بهم‌ریختگی موبایل + انتخاب طرح فاکتور — اجرای مستقل: node tests/test-invoice-templates.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   چک‌ها: در موبایل ۳۹۰px صفحه قالب با نام طولانی فروشگاه innerWidth را باد نمی‌کند (رفع باگ 668px)؛
   چهار طرح (کلاسیک/مدرن/تیره/سازمانی) در پیش‌نمایش اعمال و پس از ذخیره ماندگار می‌شوند؛
   هر طرح روی فاکتور فروش و خرید چاپ می‌شود و در یک صفحه A4 جا می‌شود؛
   چاپ A5 فاکتور ۱۵ قلمی با فیت خودکار تک‌صفحه و بدون اعمال چیدمان موبایل؛
   مبلغ به حروف بدون «تومان تومان» تکراری؛ بدون سرریز دسکتاپ و خطای صفحه. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const A4_PRINTABLE_PX = Math.round((297 - 16) / 25.4 * 96); // ۱۰۶۲px با مارجین ۸mm
const STYLES = ['classic', 'modern', 'dark', 'ocean', 'ref'];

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
  await new Promise((r) => setTimeout(r, 850));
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
    const s = createSale({ customerId: cust.id, date: todayISO(), items: prods.slice(0, 8).map((p) => ({ productId: p.id, qty: 2, unitPrice: 500000 })), discountAmount: 0, shipping: 50000, vatRate: 10 }, true);
    const s15 = createSale({ customerId: cust.id, date: todayISO(), items: prods.map((p) => ({ productId: p.id, qty: 2, unitPrice: 500000 })), discountAmount: 0, shipping: 50000, vatRate: 10 }, true);
    saveState();
    return { saleId: s.id, sale15Id: s15.id, purchaseId: state.purchases[state.purchases.length - 1].id };
  });

  // --- صفحه قالب فاکتور در دسکتاپ: کارت‌های طرح + فریم پیش‌نمایش + بدون سرریز ---
  await nav(page, '#/settings/invoice-template');
  const desk = await page.evaluate(() => ({
    iw: window.innerWidth, sw: document.documentElement.scrollWidth,
    cards: document.querySelectorAll('.tpl-style-card[data-tplstyle]').length,
    frame: !!document.querySelector('.tpl-preview-frame #tplPreview'),
    hiddenStyle: (document.querySelector('#tpl-style') || {}).value || '',
  }));
  console.log('desktop template page:', JSON.stringify(desk));
  ok(STYLES.length + ' style cards shown', desk.cards === STYLES.length, JSON.stringify(desk));
  ok('desktop: preview frame present', desk.frame === true);
  ok('desktop: no horizontal overflow (long shop name)', desk.sw <= desk.iw + 1, JSON.stringify(desk));

  // --- انتخاب هر طرح: پیش‌نمایش زنده همان کلاس را می‌گیرد ---
  for (const key of STYLES) {
    const r = await page.evaluate((k) => {
      const btn = document.querySelector('[data-tplstyle="' + k + '"]');
      if (!btn) return null;
      btn.click();
      const inv = document.querySelector('#tplPreview .inv2');
      return {
        cls: inv ? inv.className : '',
        hidden: (document.querySelector('#tpl-style') || {}).value || '',
        active: (document.querySelector('.tpl-style-card.active') || {}).dataset.tplstyle || '',
      };
    }, key);
    ok('pick style "' + key + '" updates live preview', !!r && r.cls.indexOf('inv2--' + key) >= 0 && r.hidden === key && r.active === key, JSON.stringify(r));
  }

  // --- طرح نمونه مرجع: ساختار شبیه نمونهٔ ارسالی ---
  const refInfo = await page.evaluate(() => {
    document.querySelector('[data-tplstyle="ref"]').click();
    const inv = document.querySelector('#tplPreview .inv2--ref');
    const ths = Array.from(document.querySelectorAll('#tplPreview .inv2r-table th')).map((t) => t.textContent.trim());
    return {
      isRef: !!inv,
      frame: !!document.querySelector('#tplPreview .inv2r-frame'),
      badge: (document.querySelector('#tplPreview .inv2r-badge') || {}).textContent || '',
      ths: ths,
      wordsBox: !!document.querySelector('#tplPreview .inv2r-words'),
      grand: (document.querySelector('#tplPreview .inv2r-grand span') || {}).textContent || '',
    };
  });
  ok('ref style: framed layout with amount-in-words dashed box', refInfo.isRef && refInfo.frame && refInfo.wordsBox, JSON.stringify(refInfo));
  ok('ref style: item table matches sample columns (no brand column)', refInfo.ths.indexOf('شرح کالا / خدمت') >= 0 && refInfo.ths.join(' ').indexOf('برند') === -1, JSON.stringify(refInfo.ths));
  ok('ref style: grand total bar present', refInfo.grand.indexOf('قابل پرداخت') >= 0, refInfo.grand);

  // --- ذخیره و ماندگاری پس از ریلود ---
  await page.evaluate(() => { document.querySelector('[data-tplstyle="ocean"]').click(); });
  await new Promise((r) => setTimeout(r, 300));
  await page.evaluate(() => {
    const b = document.querySelector('#invoiceTplForm .form-actions button[type="submit"]');
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 900));
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
  await waitBoot(page);
  await nav(page, '#/settings/invoice-template');
  const persisted = await page.evaluate(() => ({
    style: state.invoiceTemplate.style,
    active: (document.querySelector('.tpl-style-card.active') || {}).dataset.tplstyle || '',
    invCls: (document.querySelector('#tplPreview .inv2') || {}).className || '',
  }));
  ok('chosen style persists after save + reload', persisted.style === 'ocean' && persisted.active === 'ocean' && persisted.invCls.indexOf('inv2--ocean') >= 0, JSON.stringify(persisted));

  // --- موبایل ۳۹۰px: باگ اصلی (بادشدن layout viewport تا 668px) ---
  const client = await page.createCDPSession();
  await client.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await nav(page, '#/dashboard');
  await nav(page, '#/settings/invoice-template');
  const mob = await page.evaluate(() => ({
    iw: window.innerWidth, sw: document.documentElement.scrollWidth,
    frame: !!document.querySelector('.tpl-preview-frame'),
    cards: document.querySelectorAll('.tpl-style-card').length,
  }));
  console.log('mobile390 template page:', JSON.stringify(mob));
  ok('mobile: layout viewport stays 390 (no blowout)', mob.iw === 390, JSON.stringify(mob));
  ok('mobile: no horizontal overflow', mob.sw <= mob.iw + 1, JSON.stringify(mob));
  ok('mobile: style picker + preview frame render', mob.frame && mob.cards === STYLES.length, JSON.stringify(mob));
  await client.send('Emulation.clearDeviceMetricsOverride');
  await page.setViewport({ width: 794, height: 1123 });

  // --- چاپ هر طرح: کلاس درست + جا شدن در یک صفحه A4 (فاکتور ۸ قلمی) ---
  await page.emulateMediaType('print');
  for (const key of STYLES) {
    await page.evaluate((k) => { state.invoiceTemplate.style = k; saveState(); }, key);
    await nav(page, '#/dashboard');
    await nav(page, '#/sales/' + ids.saleId + '/print');
    const pr = await page.evaluate(() => { const el = document.querySelector('.inv2'); return el ? { cls: el.className, h: Math.round(el.getBoundingClientRect().height) } : null; });
    ok('print sale style "' + key + '" fits one A4 page', !!pr && pr.cls.indexOf('inv2--' + key) >= 0 && pr.h > 0 && pr.h <= A4_PRINTABLE_PX, JSON.stringify(pr));
  }
  // چاپ خرید هم همان طرح را می‌گیرد
  await page.evaluate(() => { state.invoiceTemplate.style = 'dark'; saveState(); });
  await nav(page, '#/dashboard');
  await nav(page, '#/purchases/' + ids.purchaseId + '/print');
  const purPr = await page.evaluate(() => { const el = document.querySelector('.inv2'); return el ? el.className : ''; });
  ok('print purchase uses chosen style (dark)', purPr.indexOf('inv2--dark') >= 0, purPr);

  // --- چاپ A5: قوانین موبایل نباید در پرینت اعمال شوند + فیت خودکار در یک صفحه ---
  await page.setViewport({ width: 559, height: 794 }); // عرض A5 در 96dpi
  await page.evaluate(() => { state.invoiceTemplate = Object.assign({}, state.invoiceTemplate, { paper: 'A5', orientation: 'عمودی', style: 'classic' }); saveState(); });
  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.sale15Id + '/print');
  const a5 = await page.evaluate(() => {
    printInvoice(); // printPaperPx را برای A5/8mm تنظیم می‌کند (window.print در headless بی‌اثر است)
    window.dispatchEvent(new Event('beforeprint'));
    const el = document.querySelector('.inv2');
    const boxes = document.querySelector('.inv2-boxes');
    const words = document.querySelector('.inv2-words');
    const out = {
      h: el ? Math.round(el.getBoundingClientRect().height) : -1,
      boxesDir: boxes ? getComputedStyle(boxes).flexDirection : '-',
      words: words ? words.textContent : '',
      pz: document.documentElement.style.getPropertyValue('--pz') || '',
    };
    window.dispatchEvent(new Event('afterprint'));
    return out;
  });
  const A5_PRINTABLE_PX = Math.round((210 - 16) / 25.4 * 96);
  console.log('A5 print (15 items):', JSON.stringify(a5), 'limit', A5_PRINTABLE_PX);
  ok('A5 print: boxes stay side-by-side (no mobile stacking in print)', a5.boxesDir === 'row', JSON.stringify(a5));
  ok('A5 print: 15-item invoice fits one page (auto zoom-fit)', a5.h > 0 && a5.h <= A5_PRINTABLE_PX, JSON.stringify(a5));
  ok('amount in words has no duplicated "تومان تومان"', a5.words.indexOf('تومان تومان') === -1, a5.words);
  // طرح نمونه روی A5 هم تک‌صفحه فیت می‌شود
  await page.evaluate(() => { state.invoiceTemplate.style = 'ref'; saveState(); });
  await nav(page, '#/dashboard');
  await nav(page, '#/sales/' + ids.sale15Id + '/print');
  const a5r = await page.evaluate(() => {
    printInvoice();
    window.dispatchEvent(new Event('beforeprint'));
    const el = document.querySelector('.inv2');
    const out = { cls: el ? el.className : '', h: el ? Math.round(el.getBoundingClientRect().height) : -1 };
    window.dispatchEvent(new Event('afterprint'));
    return out;
  });
  ok('A5 print: ref style also fits one page', a5r.cls.indexOf('inv2--ref') >= 0 && a5r.h > 0 && a5r.h <= A5_PRINTABLE_PX, 'A5 ref: ' + JSON.stringify(a5r));
  await page.emulateMediaType('screen');

  console.log('\nPAGE ERRORS:', pageErrors.length ? pageErrors.join(' | ') : 'none');
  ok('zero page errors', pageErrors.length === 0);
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('HARNESS ERROR:', e.message); process.exit(2); });
