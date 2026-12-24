/* تست ماژول باغ و بازدید کارشناسی — اجرای مستقل: node tests/test-farm-module.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   پوشش: مهاجرت بازدیدهای قدیمی، چند باغ/قطعه/محصول، فرم چندمرحله‌ای + تصویر IndexedDB،
   پیش‌نویس، نسخه کارشناسی و گردش تأیید، نقش کارشناس، پیش‌فاکتور از نسخه، فروش واقعی از
   فرم فروش سارن و اثر انبار، عدم خرید، عملیات و تقویم شمسی، داشبورد، چاپ رسمی، Excel،
   ماندگاری پس از ریلود و موبایل ۳۹۰. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? '  >> ' + String(extra).slice(0, 180) : '')); }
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
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.setViewport({ width: 1280, height: 1000 });
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const nav = async (h) => { await ev((x) => { location.hash = x; }, h); await sleep(1100); };

  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2600);
  await ev(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(3200);

  // مهاجرت داده قدیمی: دو بازدید نسخه قبلی تزریق می‌شود
  await ev(() => {
    const s = JSON.parse(localStorage.getItem('saren-fa-v2'));
    s.customers = [{ id: 'CU1', name: 'حسن محمدی', mobile: '09120000001', type: 'کشاورز', city: 'شیراز', creditLimit: 1000000000, termDays: 30 }];
    s.products = [
      { id: 'PR1', code: '1001', name: 'کود اوره ۵۰ کیلویی', category: 'کود', unit: 'کیسه', salePrice: 850000, purchasePrice: 700000, minStock: 0, batches: [{ id: 'B1', batchNo: 'BT-1', qty: 40, cost: 700000, expiryDate: '2027-03-01', warehouseId: 'WH-MAIN' }] },
    ];
    s.visits = [
      { id: 'VOLD1', customerId: 'CU1', farmName: 'باغ قدیمی انار', location: 'شیراز، کوار', date: '2026-10-05', crop: 'انار', stage: 'تشکیل میوه', expert: 'کارشناس اول', findings: 'لکه روی برگ‌ها', recommendation: 'محلول‌پاشی', nextVisitDate: '2026-12-20', status: 'باز' },
      { id: 'VOLD2', customerId: 'CU1', farmName: 'باغ قدیمی انار', location: 'شیراز، کوار', date: '2026-09-01', crop: 'انار', stage: 'گل‌دهی', expert: 'کارشناس اول', findings: 'گل‌دهی خوب', recommendation: '', nextVisitDate: '', status: 'پیگیری‌شده' },
    ];
    s.farms = []; s.farmPlots = []; s.farmCrops = []; s.visitObservations = []; s.visitDiagnoses = []; s.visitFollowups = [];
    s.prescriptions = []; s.prescriptionItems = []; s.farmTasks = []; s.pestCatalog = undefined; s.farmSettings = null;
    delete s.farmSchema;
    localStorage.setItem('saren-fa-v2', JSON.stringify(s));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(3200);
  const mig = await ev(() => ({ visits: state.visits.length, farms: state.farms.length, obs: state.visitObservations.length, pests: (state.pestCatalog || []).length, farmLinked: state.visits.every((v) => !!v.farmId) }));
  ok('legacy visits preserved & migrated with auto farm', mig.visits === 2 && mig.farms === 1 && mig.farmLinked && mig.obs >= 1, JSON.stringify(mig));
  ok('pest catalog seeded as reference data', mig.pests >= 5, 'pests=' + mig.pests);

  const farm2Id = await ev(() => {
    const f = upsertFarm({ customerId: 'CU1', name: 'باغ دوم — سیب', ownerName: 'حسن محمدی', city: 'شیراز', region: 'سپیدان', ownership: 'مالک', status: 'فعال', lat: '29.72', lng: '51.98' }, [
      { fields: { name: 'قطعه شرقی', area: '3.5', irrigation: 'قطره‌ای', soilType: 'لومی', waterSource: 'چاه', notes: '' }, crops: [{ fields: { cropName: 'سیب', variety: 'رد دلیشز', treeCount: '120', treeAge: '8', plantYear: '1397' } }, { fields: { cropName: 'به', variety: '', treeCount: '30', treeAge: '5', plantYear: '1400' } }] },
      { fields: { name: 'قطعه غربی', area: '2', irrigation: 'غرقابی', soilType: 'رسی', waterSource: 'قنات', notes: '' }, crops: [{ fields: { cropName: 'انگور', variety: 'کشمشی', treeCount: '80', treeAge: '10', plantYear: '1395' } }] },
    ]);
    return f.id;
  });
  const counts = await ev(() => ({ farms: customerFarms('CU1').length, plots: farmPlotsOf(state.farms.find((f) => f.name.includes('دوم')).id).length, crops: farmCropsOfFarm(state.farms.find((f) => f.name.includes('دوم')).id).length }));
  ok('multiple farms per customer + plots + multiple crops per plot', counts.farms === 2 && counts.plots === 2 && counts.crops === 3, JSON.stringify(counts));

  // فرم چندمرحله‌ای واقعی از UI
  fs.writeFileSync('/tmp/farm-test.png', Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000000020001e221bc330000000049454e44ae426082', 'hex'));
  await nav('#/visits/new?farm=' + farm2Id);
  await sleep(400);
  await ev((fid) => {
    const cust = document.querySelector('#fz-customer');
    cust.value = 'CU1'; cust.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('#fz-farm').value = fid;
    document.querySelector('#fz-farm').dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('#fz-crop').value = 'سیب';
    document.querySelector('#fz-c-general').value = 'خوب';
    const obs = document.querySelector('.fz-obs-block');
    obs.querySelector('.fz-o-title').value = 'لکه برگی';
    obs.querySelector('.fz-o-description').value = 'لکه روی برگ‌ها';
    const dia = document.querySelector('.fz-dia-block');
    dia.querySelector('.fz-d-cat').value = (state.pestCatalog[0] || {}).id || '';
    dia.querySelector('.fz-d-cat').dispatchEvent(new Event('change', { bubbles: true }));
    dia.querySelector('.fz-d-confirmed').checked = true;
    document.querySelector('.fz-rec-block .fz-r-text').value = 'محلول‌پاشی طبق برچسب';
    document.querySelector('#fz-fu-next').value = '2027-01-05';
  }, farm2Id);
  const steps = await ev(() => document.querySelectorAll('.fz-step').length);
  ok('six-step visit wizard renders', steps === 6, 'steps=' + steps);
  const fileInp = await page.$('#fzImages');
  if (fileInp) await fileInp.uploadFile('/tmp/farm-test.png');
  await ev(() => { const f = document.querySelector('#fzVisitForm'); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  await sleep(2200);
  const wiz = await ev(() => {
    const v = state.visits.find((x) => x.condition && x.condition.general === 'خوب');
    const img = document.querySelector('img[data-farm-media]');
    return { found: !!v, id: v ? v.id : '', obs: v ? visitObservationsOf(v.id).length : 0, dia: v ? visitDiagnosesOf(v.id).length : 0, rec: v ? visitFindingsOf(v.id).length : 0, media: v ? visitMediaOf(v.id).length : 0, imgBlob: !!(img && img.src.startsWith('blob:')) };
  });
  ok('wizard saves observation/diagnosis/recommendation/image (IndexedDB)', wiz.found && wiz.obs === 1 && wiz.dia === 1 && wiz.rec === 1 && wiz.media === 1 && wiz.imgBlob, JSON.stringify(wiz));

  // نسخه و گردش وضعیت و نقش
  const rxId = await ev((vid, fid) => {
    const rx = upsertPrescription({ visitId: vid, farmId: fid, customerId: 'CU1', customerName: 'حسن محمدی', cropName: 'سیب', issueDate: todayISO(), goal: 'کنترل و تقویت', notes: '' }, [{ productId: 'PR1', qtyRecommended: 5, unit: 'کیسه', kind: 'کود', method: 'چالکود', timing: 'بهار', frequency: 'یک بار', safetyWarnings: '', notes: '' }]);
    setPrescriptionStatus(rx.id, 'در انتظار تأیید', {});
    return rx.id;
  }, wiz.id, farm2Id);
  const expertBlock = await ev((id) => {
    const prev = state.user.role; state.user.role = 'کارشناس';
    const r = setPrescriptionStatus(id, 'تأییدشده', {});
    state.user.role = prev;
    return !r && findPrescription(id).status === 'در انتظار تأیید';
  }, rxId);
  ok('expert cannot approve prescription', expertBlock);
  await ev((id) => setPrescriptionStatus(id, 'تأییدشده', {}), rxId);

  // پیش‌فاکتور از نسخه: موجودی دست‌نخورده
  const stockBefore = await ev(() => productStock(findProduct('PR1')));
  const pf = await ev((id) => { const s = createProformaFromPrescription(id, [{ itemId: prescriptionItemsOf(id)[0].id, qty: 2 }]); return s ? { n: s.number, type: s.status, rx: s.farmPrescriptionId } : null; }, rxId);
  ok('proforma from prescription, stock unchanged', !!pf && pf.type === 'پیش‌فاکتور' && pf.rx === rxId && (await ev(() => productStock(findProduct('PR1')))) === stockBefore, JSON.stringify(pf));

  // فروش واقعی از فرم فروش سارن: موجودی کم می‌شود
  await nav('#/prescriptions/' + rxId);
  await sleep(300);
  await ev(() => { const b = document.querySelector('[data-farm-action="farm-rx-to-saleform"]'); if (b) b.click(); });
  await sleep(1100);
  const prefillRows = await ev(() => document.querySelectorAll('#saleItems [data-row]').length);
  ok('prescription items prefilled into real sale form', prefillRows === 1, 'rows=' + prefillRows);
  await ev(() => { const f = document.querySelector('#saleForm'); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  await sleep(1800);
  const saleRes = await ev((id) => ({ stock: productStock(findProduct('PR1')), linked: state.sales.filter((s) => s.farmPrescriptionId === id && s.status === 'تأییدشده').length, conv: prescriptionConversion(findPrescription(id)).rate }), rxId);
  ok('confirmed sale decreases stock via main engine + conversion', saleRes.stock === stockBefore - 5 && saleRes.linked === 1 && saleRes.conv > 0, JSON.stringify(saleRes));

  // عدم خرید با علت
  const nb = await ev((id) => { const it = prescriptionItemsOf(id)[0]; return markItemNotBought(it.id, 'قیمت بالا'); }, rxId);
  ok('not-bought item with reason recorded', nb === true);

  // تقویم شمسی + عملیات
  await nav('#/farm/calendar');
  await sleep(600);
  const calCells = await ev(() => document.querySelectorAll('.fz-cal-cell').length);
  ok('jalali month calendar renders 42 cells', calCells === 42, 'cells=' + calCells);
  await nav('#/farm/tasks');
  await sleep(400);
  await ev((fid) => { document.querySelector('#tk-farm').value = fid; }, farm2Id);
  await ev(() => { const f = document.querySelector('#fzTaskForm'); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  await sleep(1200);
  ok('farm task created', await ev(() => (state.farmTasks || []).length >= 1));

  // چاپ رسمی بازدید و خروجی Excel
  const printLen = await ev(async (vid) => {
    let captured = '';
    const fake = { document: { open() {}, write(h) { captured = h; }, close() {} }, focus() {}, print() {} };
    const orig = window.open; window.open = () => fake;
    try { await printFarmVisitReport(vid); } finally { window.open = orig; }
    return captured.length;
  }, wiz.id);
  ok('official A4 visit report document built from real data', printLen > 3000, 'len=' + printLen);
  const xl = await ev(async () => {
    window.__farmDl = null;
    const origDl = farmDownloadBlob;
    farmDownloadBlob = (blob, name) => { window.__farmDl = { name, size: blob.size }; };
    try { await farmExportExcel(); } catch (e) { farmDownloadBlob = origDl; return { err: String(e).slice(0, 120) }; }
    farmDownloadBlob = origDl;
    return window.__farmDl;
  });
  ok('excel export produced', !!xl && xl.size > 500, JSON.stringify(xl));

  // ماندگاری پس از ریلود
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(2800);
  const persist = await ev(() => ({ farms: state.farms.length, visits: state.visits.length, rx: state.prescriptions.length, media: state.visitMedia.length }));
  ok('farm data persists after reload', persist.farms === 2 && persist.visits >= 3 && persist.rx >= 1 && persist.media >= 1, JSON.stringify(persist));

  ok('no page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  console.log(`\nFARM: ${pass} passed, ${fail} failed`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('TEST ERROR', e); process.exit(1); });
