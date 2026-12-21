/* Saren — وضعیت، داده نمونه، محاسبات حسابداری و ثبت اسناد */
'use strict';

/* نمودار حساب‌ها — دقیقاً با درخت حساب‌های اسکرین‌شات‌های مرجع (گروه‌های ۱ تا ۵) */
const ACCOUNT_GROUPS = [
  { code: '1', name: 'دارایی‌ها', tone: 'green', icon: 'wallet' },
  { code: '11', name: 'دارایی‌های جاری', parent: '1' },
  { code: '12', name: 'دارایی‌های ثابت', parent: '1' },
  { code: '2', name: 'بدهی‌ها', tone: 'red', icon: 'landmark' },
  { code: '21', name: 'بدهی‌های جاری', parent: '2' },
  { code: '22', name: 'بدهی‌های بلندمدت', parent: '2' },
  { code: '3', name: 'سرمایه', tone: 'purple', icon: 'piggy' },
  { code: '31', name: 'حقوق صاحبان سرمایه', parent: '3' },
  { code: '4', name: 'درآمدها', tone: 'blue', icon: 'trend' },
  { code: '41', name: 'درآمد عملیاتی', parent: '4' },
  { code: '42', name: 'درآمد غیرعملیاتی', parent: '4' },
  { code: '5', name: 'هزینه‌ها', tone: 'amber', icon: 'trendDown' },
  { code: '51', name: 'بهای تمام‌شده', parent: '5' },
  { code: '52', name: 'هزینه‌های عملیاتی', parent: '5' },
  { code: '53', name: 'هزینه‌های مالی', parent: '5' },
  { code: '59', name: 'سایر هزینه‌ها', parent: '5' },
];
const ACCOUNTS = {
  '1101': { name: 'صندوق', type: 'asset', group: '11' },
  '1102': { name: 'بانک', type: 'asset', group: '11' },
  '1103': { name: 'حساب‌های دریافتنی (مشتریان)', type: 'asset', group: '11' },
  '1104': { name: 'اسناد دریافتنی (چک)', type: 'asset', group: '11' },
  '1105': { name: 'موجودی کالا', type: 'asset', group: '11' },
  '1106': { name: 'پیش‌پرداخت‌ها', type: 'asset', group: '11' },
  '1107': { name: 'مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)', type: 'asset', group: '11' },
  '1201': { name: 'تجهیزات فروشگاه', type: 'asset', group: '12' },
  '1202': { name: 'وسایل نقلیه', type: 'asset', group: '12' },
  '1203': { name: 'استهلاک انباشته', type: 'contra-asset', group: '12' },
  '2101': { name: 'حساب‌های پرداختنی (تأمین‌کنندگان)', type: 'liability', group: '21' },
  '2102': { name: 'اسناد پرداختنی (چک)', type: 'liability', group: '21' },
  '2103': { name: 'مالیات بر ارزش افزوده فروش (پرداختنی)', type: 'liability', group: '21' },
  '2104': { name: 'پیش‌دریافت از مشتری', type: 'liability', group: '21' },
  '2201': { name: 'وام بانکی', type: 'liability', group: '22' },
  '3101': { name: 'سرمایه اولیه', type: 'equity', group: '31' },
  '3102': { name: 'سود انباشته', type: 'equity', group: '31' },
  '3103': { name: 'برداشت صاحب سرمایه', type: 'contra-equity', group: '31' },
  '3104': { name: 'مانده افتتاحیه', type: 'equity', group: '31' },
  '4101': { name: 'فروش کالا', type: 'income', group: '41' },
  '4102': { name: 'برگشت از فروش', type: 'contra-income', group: '41' },
  '4103': { name: 'تخفیفات فروش', type: 'contra-income', group: '41' },
  '4201': { name: 'سایر درآمدها', type: 'income', group: '42' },
  '4202': { name: 'درآمد مشاوره و بازدید', type: 'income', group: '42' },
  '5101': { name: 'بهای تمام‌شده کالای فروش‌رفته', type: 'cogs', group: '51' },
  '5102': { name: 'برگشت از خرید', type: 'contra-cogs', group: '51' },
  '5201': { name: 'اجاره', type: 'expense', group: '52' },
  '5202': { name: 'حقوق و دستمزد', type: 'expense', group: '52' },
  '5203': { name: 'آب، برق، گاز', type: 'expense', group: '52' },
  '5204': { name: 'حمل‌ونقل', type: 'expense', group: '52' },
  '5205': { name: 'تبلیغات', type: 'expense', group: '52' },
  '5206': { name: 'لوازم اداری', type: 'expense', group: '52' },
  '5301': { name: 'کارمزد بانکی', type: 'expense', group: '53' },
  '5302': { name: 'بهره وام', type: 'expense', group: '53' },
  '5303': { name: 'چک برگشتی', type: 'expense', group: '53' },
  '5901': { name: 'استهلاک', type: 'expense', group: '59' },
  '5902': { name: 'ضایعات انبار', type: 'expense', group: '59' },
  '5903': { name: 'اختلافات موجودی', type: 'expense', group: '59' },
  '5904': { name: 'سایر هزینه‌ها', type: 'expense', group: '59' },
};
function accMeta(code) {
  if (typeof state !== 'undefined' && state && state.customAccounts && state.customAccounts[code]) return state.customAccounts[code];
  return ACCOUNTS[code] || null;
}
const accName = (code) => { const m = accMeta(code); return m ? m.name : code; };
const accountType = (code) => { const m = accMeta(code); return m ? m.type : 'asset'; };
const expectedSign = (code) => (['asset', 'contra-equity', 'contra-income', 'cogs', 'expense'].includes(accountType(code)) ? 1 : -1);
const isAbnormalBalance = (code, balance) => balance !== 0 && Math.sign(balance) !== expectedSign(code);
function chartDetailCodes() {
  const codes = Object.keys(ACCOUNTS);
  if (typeof state !== 'undefined' && state && state.customAccounts) {
    Object.keys(state.customAccounts).forEach((c) => { if (!codes.includes(c)) codes.push(c); });
  }
  return codes.sort();
}
const methodAccount = (method) => (method === 'چک' ? '1104' : method === 'نقد' ? '1101' : '1102');
const methodAccountPayable = (method) => (method === 'چک' ? '2102' : method === 'نقد' ? '1101' : '1102');

let state = null;
const LS_KEY = 'saren-fa-v2';
const LS_V1 = 'saren-fa-v1';

function syncCurrency() { _currency = (state && state.appearance && state.appearance.currency) || 'تومان'; }
function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); syncCurrency(); }
  catch (e) { /* پر بودن حافظه (لوگوی بزرگ) — بی‌صدا رد می‌شود */ }
}
function ensureStateDefaults() {
  if (!state.banks) state.banks = [{ id: 'bank1', name: 'حساب جاری بانک ملی', bankName: 'بانک ملی', accountNo: '010123456789', code: '1102' }];
  if (!state.partners) state.partners = [
    { id: 'pt1', name: 'شریک اول — مدیریت', type: 'حقیقی', sharePercent: 60, contribution: 0 },
    { id: 'pt2', name: 'شریک دوم — سرمایه‌گذار', type: 'حقیقی', sharePercent: 40, contribution: 0 },
  ];
  if (!state.cashClosings) state.cashClosings = [];
  if (!state.purchaseReturns) state.purchaseReturns = [];
  if (!state.customAccounts) state.customAccounts = {};
  if (!state.customCategories) state.customCategories = [];
  if (!state.counters) state.counters = { sale: 1008, ret: 2002, purchase: 304, product: 11 };
  if (!state.counters.purchaseReturn) state.counters.purchaseReturn = 1;
  // حساب معین هر بانک در درخت حساب‌ها
  state.banks.forEach((b) => {
    if (b.code && b.code !== '1102' && !state.customAccounts[b.code]) {
      state.customAccounts[b.code] = { name: 'بانک ' + (b.bankName || ''), type: 'asset', group: '11' };
    }
  });
  // شماره سندها (JV-xxxxx)
  const sorted = state.journal.slice().sort((a, b) => a.date.localeCompare(b.date));
  sorted.forEach((j, i) => { if (!j.number) j.number = 'JV-' + String(i + 1).padStart(5, '0'); });
  if (!state.counters.journal) state.counters.journal = state.journal.length + 1;
  state.expenses.forEach((e) => { if (!e.kind) e.kind = 'expense'; });
}
function migrateV1(old) {
  const map = { '1112': '1103', '1106': '1104', '2104': '2102', '3011': '3101', '4102': '4201', '6101': '5904', '6102': '5204', '6103': '5201', '6104': '5205' };
  old.journal.forEach((j) => j.lines.forEach((l) => { if (map[l.code]) l.code = map[l.code]; delete l.name; }));
  (old.expenses || []).forEach((e) => { if (map[e.accountCode]) e.accountCode = map[e.accountCode]; });
  return old;
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.shop && parsed.products) { state = parsed; ensureStateDefaults(); syncCurrency(); return; }
    }
  } catch (e) { /* داده خراب: ادامه به مهاجرت/نمونه‌سازی */ }
  try {
    const raw1 = localStorage.getItem(LS_V1);
    if (raw1) {
      const parsed = JSON.parse(raw1);
      if (parsed && parsed.shop && parsed.products) { state = migrateV1(parsed); ensureStateDefaults(); saveState(); return; }
    }
  } catch (e) { /* نمونه‌سازی مجدد */ }
  state = seedState();
  saveState();
}
function resetState() { state = seedState(); saveState(); }


/* ================= داده نمونه منسجم ================= */
function seedState() {
  const J = [];
  const post = (date, desc, lines, ref) => {
    J.push({ id: uid('JE'), date, desc, ref: ref || '', lines });
  };
  post(addDaysISO(-120), 'سند افتتاحیه', [
    { code: '1101', debit: 400000000, credit: 0 }, { code: '1102', debit: 400000000, credit: 0 }, { code: '1105', debit: 1200000000, credit: 0 },
    { code: '3101', debit: 0, credit: 2000000000 },
  ], 'افتتاحیه');

  const B = (batchNo, qty, cost, prodDays, expDays) => ({ id: uid('B'), batchNo, qty, cost, productionDate: addDaysISO(prodDays), expiryDate: addDaysISO(expDays) });
  const products = [
    { id: 'k1', code: 'KD-001', name: 'کود مایع کامل', category: 'کود', unit: 'لیتر', purchasePrice: 185000, salePrice: 250000, minStock: 20, reorderMode: 'خودکار', leadDays: 5, supplierId: 's4', registrationNo: '', desc: 'کود کامل مایع NPK برای محلول‌پاشی و آبیاری.', batches: [B('MF-1405-012', 96, 180000, -60, 200), B('MF-1405-031', 54, 185000, -15, 335)] },
    { id: 'k2', code: 'SM-001', name: 'سم قارچ‌کش', category: 'سم', unit: 'لیتر', purchasePrice: 230000, salePrice: 320000, minStock: 12, reorderMode: 'خودکار', leadDays: 7, supplierId: 's2', registrationNo: '32145', desc: 'قارچ‌کش سیستمیک برای غلات و سبزیجات.', batches: [B('FG-1405-077', 38, 225000, -45, 150), B('FG-1405-102', 22, 230000, -10, 280)] },
    { id: 'k3', code: 'KD-002', name: 'کود اوره ۴۶٪', category: 'کود', unit: 'کیسه', purchasePrice: 1080000, salePrice: 1380000, minStock: 40, reorderMode: 'خودکار', leadDays: 10, supplierId: 's1', registrationNo: '', desc: 'کود ازته اوره، کیسه ۵۰ کیلوگرمی.', batches: [B('UR-1405-08', 140, 1050000, -70, 540), B('UR-1405-19', 60, 1080000, -12, 600)] },
    { id: 'k4', code: 'KD-003', name: 'کود فسفاته DAP', category: 'کود', unit: 'کیسه', purchasePrice: 2400000, salePrice: 2950000, minStock: 25, reorderMode: 'دستی', manualReorder: 60, manualQty: 100, leadDays: 14, supplierId: 's1', registrationNo: '', desc: 'کود فسفاته کامل، کیسه ۵۰ کیلوگرمی. نقطه سفارش دستی.', batches: [B('DP-1405-03', 48, 2350000, -30, 500)] },
    { id: 'k5', code: 'BZ-001', name: 'بذر گندم رقم سردار', category: 'بذر', unit: 'کیسه', purchasePrice: 980000, salePrice: 1290000, minStock: 50, reorderMode: 'خودکار', leadDays: 12, supplierId: 's3', registrationNo: '', desc: 'بذر گندم آبی، کیسه ۴۰ کیلوگرمی، گواهی‌شده.', batches: [B('WG-1405-21', 180, 950000, -50, 240), B('WG-1405-29', 70, 980000, -20, 260)] },
    { id: 'k6', code: 'BZ-002', name: 'بذر گوجه‌فرنگی هیبرید', category: 'بذر', unit: 'بسته', purchasePrice: 420000, salePrice: 610000, minStock: 100, reorderMode: 'خودکار', leadDays: 14, supplierId: 's3', registrationNo: '', desc: 'بذر گوجه هیبرید وارداتی، بسته ۵۰۰۰ عددی.', batches: [B('TM-1404-118', 160, 410000, -300, 18), B('TM-1405-06', 90, 420000, -25, 150)] },
    { id: 'k7', code: 'SM-002', name: 'سم علف‌کش انتخابی', category: 'سم', unit: 'لیتر', purchasePrice: 310000, salePrice: 460000, minStock: 15, reorderMode: 'خودکار', leadDays: 7, supplierId: 's2', registrationNo: '29876', desc: 'علف‌کش انتخابی گندم و جو.', batches: [B('HB-1404-204', 26, 300000, -260, 11), B('HB-1405-11', 40, 310000, -18, 190)] },
    { id: 'k8', code: 'SM-003', name: 'سم حشره‌کش سیستمیک', category: 'سم', unit: 'لیتر', purchasePrice: 540000, salePrice: 760000, minStock: 10, reorderMode: 'خودکار', leadDays: 9, supplierId: 's2', registrationNo: '27410', desc: 'حشره‌کش سیستمیک برای آفات مکنده.', batches: [B('IN-1405-09', 6, 530000, -35, 120)] },
    { id: 'k9', code: 'KD-004', name: 'کود پتاسه', category: 'کود', unit: 'کیسه', purchasePrice: 1650000, salePrice: 2100000, minStock: 30, reorderMode: 'خودکار', leadDays: 10, supplierId: 's1', registrationNo: '', desc: 'کود پتاسه، کیسه ۵۰ کیلوگرمی.', batches: [B('PT-1405-14', 85, 1620000, -40, 700)] },
    { id: 'k10', code: 'BZ-003', name: 'بذر ذرت علوفه‌ای', category: 'بذر', unit: 'کیسه', purchasePrice: 720000, salePrice: 940000, minStock: 40, reorderMode: 'خودکار', leadDays: 12, supplierId: 's3', registrationNo: '', desc: 'بذر ذرت علوفه‌ای، کیسه ۱۰ کیلوگرمی.', batches: [B('CN-1405-17', 120, 700000, -22, 200)] },
  ];
  const P = (id) => products.find((p) => p.id === id);
  const al = (prodId, bi, qty) => { const b = P(prodId).batches[bi]; return { batchId: b.id, batchNo: b.batchNo, qty, unitCost: b.cost, expiryDate: b.expiryDate }; };
  const IT = (prodId, qty, price, allocs) => ({ productId: prodId, name: P(prodId).name, unit: P(prodId).unit, qty, unitPrice: price, allocations: allocs });

  const customers = [
    { id: 'c1', name: 'احمد رضایی', type: 'کشاورز', mobile: '09123456701', nationalId: '', city: 'ورامین', address: 'روستای علی‌آباد، مزرعه گندم ۱۲ هکتاری', creditLimit: 80000000, termDays: 30 },
    { id: 'c2', name: 'فروشگاه سم‌فروشی سبز پیشرو', type: 'فروشگاه', mobile: '09123456702', nationalId: '14007890123', city: 'کرج', address: 'خیابان شهید بهشتی، پلاک ۴۲', creditLimit: 250000000, termDays: 45 },
    { id: 'c3', name: 'تعاونی روستایی دشت سبز', type: 'تعاونی', mobile: '09123456703', nationalId: '10320876543', city: 'قزوین', address: 'شهرک صنعتی، انبار شماره ۳', creditLimit: 400000000, termDays: 60 },
    { id: 'c4', name: 'محمد کریمی', type: 'کشاورز', mobile: '09123456704', nationalId: '', city: 'شیراز', address: 'روستای قصرالدشت', creditLimit: 60000000, termDays: 30 },
    { id: 'c5', name: 'مریم حسینی', type: 'کشاورز', mobile: '09123456705', nationalId: '', city: 'اصفهان', address: 'روستای ولندان، گلخانه سبزیجات', creditLimit: 50000000, termDays: 30 },
  ];
  const suppliers = [
    { id: 's1', name: 'شرکت کود شیمیایی پارس', mobile: '02188776655', contact: 'آقای صادقی', address: 'تهران، خیابان مطهری', termDays: 30 },
    { id: 's2', name: 'پخش سموم گیاه‌شیمی', mobile: '03136667788', contact: 'خانم نادری', address: 'اصفهان، شهرک صنعتی مورچه‌خورت', termDays: 30 },
    { id: 's3', name: 'واردکننده بذر آریا', mobile: '05138889900', contact: 'آقای محمدی', address: 'مشهد، بلوار فردوسی', termDays: 45 },
    { id: 's4', name: 'تأمین کود مایع ساحل', mobile: '01334445566', contact: 'آقای دریایی', address: 'رشت، شهر صنعتی رشت', termDays: 20 },
  ];

  const mkSale = (o) => Object.assign({ kind: 'sale', status: 'تأییدشده', vatRate: 10, vatApplies: true, discountAmount: 0, shipping: 0, note: '' }, o);
  const sales = [
    mkSale({ id: 'S1001', number: '1001', date: addDaysISO(-28), customerId: 'c3', dueDate: addDaysISO(32), items: [IT('k3', 40, 1380000, [al('k3', 0, 40)]), IT('k9', 10, 2100000, [al('k9', 0, 10)])], discountAmount: 1524000 }),
    mkSale({ id: 'S1002', number: '1002', date: addDaysISO(-21), customerId: 'c2', dueDate: addDaysISO(24), items: [IT('k1', 30, 250000, [al('k1', 0, 30)]), IT('k2', 12, 320000, [al('k2', 0, 12)])] }),
    mkSale({ id: 'S1003', number: '1003', date: addDaysISO(-14), customerId: 'c1', dueDate: addDaysISO(16), items: [IT('k5', 25, 1290000, [al('k5', 0, 25)]), IT('k3', 15, 1380000, [al('k3', 0, 15)])] }),
    mkSale({ id: 'S1004', number: '1004', date: addDaysISO(-13), customerId: 'c4', dueDate: addDaysISO(17), items: [IT('k2', 8, 320000, [al('k2', 0, 8)]), IT('k7', 6, 460000, [al('k7', 0, 6)])] }),
    mkSale({ id: 'S1005', number: '1005', date: addDaysISO(-5), customerId: 'c2', dueDate: addDaysISO(40), items: [IT('k1', 20, 250000, [al('k1', 1, 20)]), IT('k6', 40, 610000, [al('k6', 0, 40)])] }),
    mkSale({ id: 'S1006', number: '1006', date: addDaysISO(-2), customerId: 'c1', dueDate: addDaysISO(-12), items: [IT('k4', 12, 2950000, [al('k4', 0, 12)]), IT('k10', 10, 940000, [al('k10', 0, 10)])] }),
    mkSale({ id: 'S1007', number: '1007', date: addDaysISO(-7), customerId: 'c5', dueDate: addDaysISO(23), items: [IT('k8', 14, 760000, [al('k8', 0, 14)]), IT('k10', 12, 940000, [al('k10', 0, 12)]), IT('k1', 10, 250000, [al('k1', 1, 10)])] }),
    mkSale({ id: 'R2001', number: '2001', kind: 'return', refSaleId: 'S1004', date: addDaysISO(-6), customerId: 'c4', dueDate: addDaysISO(-6), items: [IT('k7', 2, 460000, [al('k7', 0, 2)])], note: 'برگشت سم علف‌کش به علت تغییر برنامه سم‌پاشی' }),
  ];

  const purchases = [
    { id: 'PU301', number: '301', date: addDaysISO(-25), supplierId: 's1', shipping: 4000000, vatRate: 10, items: [{ productId: 'k3', name: 'کود اوره ۴۶٪', unit: 'کیسه', qty: 100, unitPrice: 1050000, batchNo: 'UR-1405-08', expiryDate: addDaysISO(540) }, { productId: 'k4', name: 'کود فسفاته DAP', unit: 'کیسه', qty: 60, unitPrice: 2350000, batchNo: 'DP-1405-03', expiryDate: addDaysISO(500) }] },
    { id: 'PU302', number: '302', date: addDaysISO(-12), supplierId: 's3', shipping: 2000000, vatRate: 10, items: [{ productId: 'k5', name: 'بذر گندم رقم سردار', unit: 'کیسه', qty: 150, unitPrice: 950000, batchNo: 'WG-1405-21', expiryDate: addDaysISO(240) }, { productId: 'k10', name: 'بذر ذرت علوفه‌ای', unit: 'کیسه', qty: 80, unitPrice: 700000, batchNo: 'CN-1405-17', expiryDate: addDaysISO(200) }] },
    { id: 'PU303', number: '303', date: addDaysISO(-3), supplierId: 's2', shipping: 1500000, vatRate: 10, items: [{ productId: 'k2', name: 'سم قارچ‌کش', unit: 'لیتر', qty: 50, unitPrice: 225000, batchNo: 'FG-1405-077', expiryDate: addDaysISO(150) }, { productId: 'k7', name: 'سم علف‌کش انتخابی', unit: 'لیتر', qty: 40, unitPrice: 300000, batchNo: 'HB-1405-11', expiryDate: addDaysISO(190) }] },
  ];
  const receipts = [];
  const rec = (type, partyId, refId, amount, method, dateOff, extra) => receipts.push(Object.assign({ id: uid('RC'), type, partyId, refId: refId || '', saleId: refId || '', purchaseId: refId || '', amount, method, date: addDaysISO(dateOff), note: '', chequeDue: '', cleared: method !== 'چک' }, extra || {}));
  // دریافت از مشتریان
  rec('customer', 'c3', 'S1001', 82143600, 'حواله بانکی', -27);
  rec('customer', 'c2', 'S1002', 6000000, 'نقد', -20);
  rec('customer', 'c1', 'S1003', 20000000, 'حواله بانکی', -10);
  rec('customer', 'c4', 'S1004', 5852000, 'نقد', -13);
  rec('customer', 'c2', 'S1005', 12340000, 'حواله بانکی', -4);
  rec('customer', 'c1', 'S1006', 9280000, 'نقد', -1);
  rec('customer', 'c5', 'S1007', 10000000, 'چک', -6, { chequeDue: addDaysISO(18) });
  rec('customer', 'c4', 'R2001', 1012000, 'نقد', -6, { note: 'استرداد وجه برگشت از فروش' });
  // پرداخت به تأمین‌کنندگان
  rec('supplier', 's1', 'PU301', 150000000, 'حواله بانکی', -24);
  rec('supplier', 's3', 'PU302', 100000000, 'حواله بانکی', -11);
  rec('supplier', 's2', 'PU303', 60000000, 'نقد', -2);

  const expenses = [
    { id: 'E1', date: addDaysISO(-18), title: 'کرایه حمل کود اوره به تعاونی دشت سبز', accountCode: '5204', amount: 8500000, method: 'نقد', adjustment: false },
    { id: 'E2', date: addDaysISO(-8), title: 'هزینه تبلیغات نمایشگاه کشاورزی', accountCode: '5205', amount: 4200000, method: 'حواله بانکی', adjustment: false },
    { id: 'E3', date: addDaysISO(-4), title: 'اختلاف موجودی انبارگردانی', accountCode: '5903', amount: 7500000, method: 'نقد', adjustment: true },
  ];

  /* ساخت سندهای حسابداری نمونه از روی فروش/خرید/دریافت/هزینه */
  const saleCalcLocal = (s) => {
    const sub = s.items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
    const vat = s.vatApplies ? Math.round(Math.max(sub - (s.discountAmount || 0), 0) * (s.vatRate || 0) / 100) : 0;
    return { sub, vat, total: sub - (s.discountAmount || 0) + vat + (s.shipping || 0), revenue: sub - (s.discountAmount || 0) };
  };
  purchases.forEach((p) => {
    const goods = p.items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
    const vat = Math.round(goods * p.vatRate / 100);
    const lines = [{ code: '1105', debit: goods, credit: 0 }, { code: '1107', debit: vat, credit: 0 }];
    if (p.shipping) lines.push({ code: '5204', debit: p.shipping, credit: 0 });
    lines.push({ code: '2101', debit: 0, credit: goods + vat + (p.shipping || 0) });
    post(addDaysISO(-30 + (p.number - 300) * 10 - 5), 'خرید از ' + (suppliers.find((x) => x.id === p.supplierId) || {}).name + ' — فاکتور خرید ' + p.number, lines, 'خرید ' + p.number);
  });
  // تاریخ واقعی سند خریدها را اصلاح می‌کنیم
  J.forEach((j) => {
    const m = /خرید (\d+)/.exec(j.desc);
    if (m) { const p = purchases.find((x) => x.number === m[1]); if (p) j.date = p.date; }
  });
  sales.forEach((s) => {
    const c = saleCalcLocal(s);
    const cogs = s.items.reduce((a, i) => a + (i.allocations || []).reduce((x, alx) => x + alx.qty * alx.unitCost, 0), 0);
    const cust = (customers.find((x) => x.id === s.customerId) || {}).name || '';
    if (s.kind === 'return') {
      post(s.date, 'برگشت از فروش ' + s.number + ' — ' + cust, [
        { code: '4102', debit: c.revenue, credit: 0 }, { code: '2103', debit: c.vat, credit: 0 }, { code: '1103', debit: 0, credit: c.total },
      ], 'برگشت ' + s.number);
      post(s.date, 'بازگشت بهای تمام‌شده برگشت ' + s.number, [{ code: '1105', debit: cogs, credit: 0 }, { code: '5101', debit: 0, credit: cogs }], 'برگشت ' + s.number);
    } else {
      const lines = [{ code: '1103', debit: c.total, credit: 0 }, { code: '4101', debit: 0, credit: c.revenue + (s.discountAmount || 0) }, { code: '2103', debit: 0, credit: c.vat }];
      if (s.discountAmount) lines.push({ code: '4103', debit: s.discountAmount, credit: 0 });
      if (s.shipping) lines.push({ code: '4201', debit: 0, credit: s.shipping });
      post(s.date, 'فاکتور فروش ' + s.number + ' — ' + cust, lines, 'فروش ' + s.number);
      post(s.date, 'بهای تمام‌شده فاکتور ' + s.number, [{ code: '5101', debit: cogs, credit: 0 }, { code: '1105', debit: 0, credit: cogs }], 'فروش ' + s.number);
    }
  });
  receipts.forEach((r) => {
    if (r.type === 'customer') {
      const isReturn = r.saleId.startsWith('R');
      post(r.date, isReturn ? (r.note || 'استرداد وجه برگشت') : 'دریافت از مشتری — ' + (r.note || 'فاکتور ' + (r.refId || '')), isReturn ? [
        { code: '1103', debit: r.amount, credit: 0 }, { code: methodAccount(r.method), debit: 0, credit: r.amount },
      ] : [
        { code: methodAccount(r.method), debit: r.amount, credit: 0 }, { code: '1103', debit: 0, credit: r.amount },
      ], r.refId);
    } else {
      post(r.date, 'پرداخت به تأمین‌کننده — فاکتور خرید ' + r.refId, [
        { code: '2101', debit: r.amount, credit: 0 }, { code: methodAccountPayable(r.method), debit: 0, credit: r.amount },
      ], 'خرید ' + r.refId);
    }
  });
  expenses.forEach((e) => {
    if (e.adjustment) {
      post(e.date, e.title, [{ code: e.accountCode, debit: e.amount, credit: 0 }, { code: '1105', debit: 0, credit: e.amount }], e.title);
    } else {
      post(e.date, e.title, [{ code: e.accountCode, debit: e.amount, credit: 0 }, { code: methodAccount(e.method), debit: 0, credit: e.amount }], e.title);
    }
  });

  J.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((j, i) => { j.number = 'JV-' + String(i + 1).padStart(5, '0'); });
  return {
    shop: { name: 'ساران', phone: '021-12345678', email: 'info@saran-agri.ir', address: '', econCode: '', nationalId: '', logoData: null },
    user: { name: 'مدیر ساران', mobile: '', email: '', avatar: 'flower' },
    users: [
      { id: 'u1', name: 'مدیر ساران', mobile: '', role: 'مدیر', active: true, lastLogin: addDaysISO(0), access: ['داشبورد', 'فروش', 'کالاها', 'مشتریان', 'خرید', 'گزارش‌ها', 'تنظیمات'] },
    ],
    appearance: { theme: 'light', currency: 'تومان', persianDigits: true },
    dashboardPrefs: { salesKpi: true, profitChart: true, customers: true, purchases: true, alerts: true, quick: true },
    warehouse: { windowDays: 30, safetyDays: 3, coverDays: 14, defaultLeadDays: 7 },
    invoiceTemplate: { type: 'فاکتور فروش', headerText: '', footerText: 'با تشکر از خرید شما', terms: '', showLogo: true, showBarcode: true, showSignature: true, showStamp: false, amountInWords: true, paper: 'A4', orientation: 'عمودی', primary: '#16a34a', secondary: '#22c55e' },
    products, customers, suppliers, sales, purchases, receipts, expenses, journal: J,
    banks: [{ id: 'bank1', name: 'حساب جاری بانک ملی', bankName: 'بانک ملی', accountNo: '010123456789', code: '1102' }],
    partners: [
      { id: 'pt1', name: 'شریک اول — مدیریت', type: 'حقیقی', sharePercent: 60, contribution: 0 },
      { id: 'pt2', name: 'شریک دوم — سرمایه‌گذار', type: 'حقیقی', sharePercent: 40, contribution: 0 },
    ],
    cashClosings: [], purchaseReturns: [], customAccounts: {}, customCategories: [],
    counters: { sale: 1008, ret: 2002, purchase: 304, product: 11, purchaseReturn: 1, journal: J.length + 1 },
  };
}

/* ================= یابنده‌ها و محاسبات پایه ================= */
const findProduct = (id) => state.products.find((p) => p.id === id);
const findCustomer = (id) => state.customers.find((c) => c.id === id);
const findSupplier = (id) => state.suppliers.find((s) => s.id === id);
const findSale = (id) => state.sales.find((s) => s.id === id);

const productStock = (p) => (p.batches || []).reduce((a, b) => a + (+b.qty || 0), 0);
const batchCostValue = (p) => (p.batches || []).reduce((a, b) => a + b.qty * b.cost, 0);
function nearestBatch(p) {
  const bs = (p.batches || []).filter((b) => b.qty > 0).sort((x, y) => (x.expiryDate || '9999').localeCompare(y.expiryDate || '9999'));
  return bs[0] || null;
}
function saleCalc(s) {
  const sub = (s.items || []).reduce((a, i) => a + i.qty * i.unitPrice, 0);
  const disc = s.discountAmount || 0;
  const vat = s.vatApplies === false ? 0 : Math.round(Math.max(sub - disc, 0) * (s.vatRate ?? 10) / 100);
  const shipping = s.shipping || 0;
  return { sub, discount: disc, vat, shipping, total: sub - disc + vat + shipping, revenue: sub - disc };
}
function purchaseCalc(p) {
  const goods = (p.items || []).reduce((a, i) => a + i.qty * i.unitPrice, 0);
  const vat = Math.round(goods * (p.vatRate ?? 10) / 100);
  return { goods, vat, shipping: p.shipping || 0, total: goods + vat + (p.shipping || 0) };
}
const saleCogs = (s) => (s.items || []).reduce((a, i) => a + (i.allocations || []).reduce((x, al) => x + al.qty * al.unitCost, 0), 0);
const salePaid = (saleId) => state.receipts.filter((r) => r.type === 'customer' && r.saleId === saleId).reduce((a, r) => a + r.amount, 0);
const saleRemaining = (s) => (s.kind === 'return' ? saleCalc(s).total - salePaid(s.id) : saleCalc(s).total - salePaid(s.id));
const purchasePaid = (pid) => state.receipts.filter((r) => r.type === 'supplier' && r.purchaseId === pid).reduce((a, r) => a + r.amount, 0);

function customerBalance(cid) {
  let bal = 0;
  state.sales.filter((s) => s.customerId === cid && s.status === 'تأییدشده').forEach((s) => {
    const t = saleCalc(s).total;
    bal += s.kind === 'return' ? -t : t;
  });
  state.receipts.filter((r) => r.type === 'customer' && r.partyId === cid).forEach((r) => {
    const rf = state.sales.find((s) => s.id === r.saleId);
    bal += rf && rf.kind === 'return' ? r.amount : -r.amount;
  });
  return bal;
}
function supplierBalance(sid) {
  let bal = 0;
  state.purchases.filter((p) => p.supplierId === sid).forEach((p) => { bal += purchaseCalc(p).total; });
  state.receipts.filter((r) => r.type === 'supplier' && r.partyId === sid).forEach((r) => { bal -= r.amount; });
  (state.purchaseReturns || []).filter((x) => x.supplierId === sid).forEach((x) => { bal += -(x.total || 0) + (x.refundAmount || 0); });
  return bal;
}
const totalCustomerDebt = () => state.customers.reduce((a, c) => a + Math.max(customerBalance(c.id), 0), 0);
const totalSupplierDebt = () => state.suppliers.reduce((a, s) => a + Math.max(supplierBalance(s.id), 0), 0);

/* ================= سند حسابداری ================= */
function postJournal(date, desc, lines, ref, source) {
  const clean = lines.filter((l) => l.debit || l.credit).map((l) => ({ code: l.code, name: accName(l.code), debit: Math.round(l.debit || 0), credit: Math.round(l.credit || 0) }));
  if (!state.counters) state.counters = {};
  const num = state.counters.journal || (state.journal.length + 1);
  state.counters.journal = num + 1;
  state.journal.push({ id: uid('JE'), number: 'JV-' + String(num).padStart(5, '0'), date: date || todayISO(), desc, ref: ref || '', source: source || '', lines: clean });
}
function accountBalances() {
  const map = {};
  state.journal.forEach((j) => j.lines.forEach((l) => {
    if (!map[l.code]) map[l.code] = { code: l.code, name: accName(l.code), debit: 0, credit: 0 };
    map[l.code].debit += l.debit; map[l.code].credit += l.credit;
  }));
  Object.values(map).forEach((a) => { a.balance = a.debit - a.credit; });
  return map;
}

/* ================= عملیات فروش ================= */
function applyStockOut(items) {
  // FEFO: نزدیک‌ترین انقضاء اول خارج می‌شود — حیاتی برای سم و بذر
  items.forEach((item) => {
    const p = findProduct(item.productId);
    if (!p) throw new Error('کالا یافت نشد');
    let need = item.qty;
    const batches = (p.batches || []).filter((b) => b.qty > 0).sort((x, y) => (x.expiryDate || '9999-12-31').localeCompare(y.expiryDate || '9999-12-31'));
    item.allocations = [];
    for (const b of batches) {
      if (need <= 0) break;
      const take = Math.min(b.qty, need);
      b.qty -= take; need -= take;
      item.allocations.push({ batchId: b.id, batchNo: b.batchNo, qty: take, unitCost: b.cost, expiryDate: b.expiryDate });
    }
    if (need > 0) throw new Error('موجودی «' + p.name + '» کافی نیست');
  });
}
function postSaleJournal(s) {
  const c = saleCalc(s);
  const cust = (findCustomer(s.customerId) || {}).name || '';
  if (s.kind === 'return') {
    postJournal(s.date, 'برگشت از فروش ' + s.number + ' — ' + cust, [
      { code: '4102', debit: c.revenue }, { code: '2103', debit: c.vat }, { code: '1103', credit: c.total },
    ], 'برگشت ' + s.number);
    postJournal(s.date, 'بازگشت بهای تمام‌شده برگشت ' + s.number, [
      { code: '1105', debit: saleCogs(s) }, { code: '5101', credit: saleCogs(s) },
    ], 'برگشت ' + s.number);
  } else {
    const lines = [{ code: '1103', debit: c.total }, { code: '4101', credit: c.revenue + c.discount }, { code: '2103', credit: c.vat }];
    if (c.discount) lines.push({ code: '4103', debit: c.discount });
    if (c.shipping) lines.push({ code: '4201', credit: c.shipping });
    postJournal(s.date, 'فاکتور فروش ' + s.number + ' — ' + cust, lines, 'فروش ' + s.number);
    postJournal(s.date, 'بهای تمام‌شده فاکتور ' + s.number, [
      { code: '5101', debit: saleCogs(s) }, { code: '1105', credit: saleCogs(s) },
    ], 'فروش ' + s.number);
  }
}
function createSale(data, confirmed) {
  const s = Object.assign({ id: uid('S'), kind: 'sale', status: confirmed ? 'تأییدشده' : 'پیش‌فاکتور', vatRate: 10, vatApplies: true, discountAmount: 0, shipping: 0, note: '', items: [], date: todayISO(), dueDate: addDaysISO(30) }, data);
  s.number = String(state.counters.sale++);
  if (confirmed) { applyStockOut(s.items); }
  state.sales.push(s);
  if (confirmed) postSaleJournal(s);
  saveState();
  return s;
}
function confirmSale(s) {
  if (s.status !== 'پیش‌فاکتور') return;
  applyStockOut(s.items);
  s.status = 'تأییدشده';
  postSaleJournal(s);
  saveState();
}
function returnedQtyForBatch(origSaleId, batchId) {
  return state.sales.filter((r) => r.kind === 'return' && r.refSaleId === origSaleId)
    .reduce((a, r) => a + r.items.reduce((x, i) => x + (i.allocations || []).filter((al) => al.batchId === batchId).reduce((y, al) => y + al.qty, 0), 0), 0);
}
function createReturn(orig, returnItems, opts) {
  // returnItems: [{productId, qty}] — برگشت بچ‌به‌بچ به همان بچ‌های فاکتور اصلی
  const items = [];
  returnItems.forEach((ri) => {
    const oi = orig.items.find((i) => i.productId === ri.productId);
    if (!oi) throw new Error('قلم در فاکتور اصلی یافت نشد');
    const already = (oi.allocations || []).reduce((a, al) => a + returnedQtyForBatch(orig.id, al.batchId), 0);
    const soldQty = (oi.allocations || []).reduce((a, al) => a + al.qty, 0);
    if (already + ri.qty > soldQty) throw new Error('مقدار برگشتی بیش از فروش است');
    let need = ri.qty;
    const allocs = [];
    (oi.allocations || []).forEach((al) => {
      if (need <= 0) return;
      const avail = al.qty - returnedQtyForBatch(orig.id, al.batchId);
      const take = Math.min(Math.max(avail, 0), need);
      if (take > 0) { allocs.push({ batchId: al.batchId, batchNo: al.batchNo, qty: take, unitCost: al.unitCost, expiryDate: al.expiryDate }); need -= take; }
    });
    allocs.forEach((al) => {
      const p = findProduct(ri.productId);
      const b = p && (p.batches || []).find((x) => x.id === al.batchId);
      if (b) b.qty += al.qty;
    });
    items.push({ productId: ri.productId, name: oi.name, unit: oi.unit, qty: ri.qty, unitPrice: oi.unitPrice, allocations: allocs });
  });
  const r = {
    id: uid('R'), kind: 'return', status: 'تأییدشده', number: String(state.counters.ret++), refSaleId: orig.id,
    date: (opts && opts.date) || todayISO(), customerId: orig.customerId, dueDate: todayISO(),
    items, discountAmount: 0, shipping: 0, vatRate: orig.vatRate ?? 10, vatApplies: orig.vatApplies !== false,
    note: (opts && opts.note) || 'برگشت از فروش فاکتور ' + orig.number,
  };
  state.sales.push(r);
  postSaleJournal(r);
  if (opts && opts.refund > 0) {
    recordReceipt({ type: 'customer', partyId: orig.customerId, saleId: r.id, amount: opts.refund, method: opts.refundMethod || 'نقد', date: r.date, note: 'استرداد وجه برگشت از فروش ' + r.number });
  }
  saveState();
  return r;
}

/* ================= عملیات خرید ================= */
function receivePurchase(data, initialPayment) {
  const p = Object.assign({ id: uid('PU'), number: String(state.counters.purchase++), date: todayISO(), shipping: 0, vatRate: 10, items: [] }, data);
  p.items.forEach((i) => {
    const prod = findProduct(i.productId);
    if (!prod) return;
    prod.batches = prod.batches || [];
    prod.batches.push({ id: uid('B'), batchNo: i.batchNo || ('B-' + Math.floor(Math.random() * 9000 + 1000)), qty: i.qty, cost: i.unitPrice, productionDate: i.productionDate || todayISO(), expiryDate: i.expiryDate || '' });
    prod.purchasePrice = i.unitPrice;
    if (!i.name) i.name = prod.name;
    if (!i.unit) i.unit = prod.unit;
  });
  state.purchases.push(p);
  const c = purchaseCalc(p);
  const sup = (findSupplier(p.supplierId) || {}).name || '';
  const lines = [{ code: '1105', debit: c.goods }, { code: '1107', debit: c.vat }];
  if (c.shipping) lines.push({ code: '5204', debit: c.shipping });
  lines.push({ code: '2101', credit: c.total });
  postJournal(p.date, 'خرید از ' + sup + ' — فاکتور خرید ' + p.number, lines, 'خرید ' + p.number);
  saveState();
  if (initialPayment && initialPayment.amount > 0) {
    recordReceipt({ type: 'supplier', partyId: p.supplierId, purchaseId: p.id, amount: initialPayment.amount, method: initialPayment.method || 'حواله بانکی', date: p.date, note: 'پرداخت فاکتور خرید ' + p.number });
  }
  return p;
}

/* ================= دریافت / پرداخت / هزینه ================= */
function recordReceipt(r) {
  const rec = Object.assign({ id: uid('RC'), date: todayISO(), method: 'نقد', note: '', saleId: '', purchaseId: '', chequeDue: '', cleared: r.method !== 'چک' }, r);
  state.receipts.push(rec);
  if (rec.type === 'customer') {
    const sale = rec.saleId ? findSale(rec.saleId) : null;
    const isReturn = sale && sale.kind === 'return';
    postJournal(rec.date, (isReturn ? 'استرداد وجه برگشت به مشتری' : 'دریافت از مشتری') + (rec.note ? ' \u2014 ' + rec.note : ''), isReturn ? [
      { code: '1103', debit: rec.amount }, { code: methodAccount(rec.method), credit: rec.amount },
    ] : [
      { code: methodAccount(rec.method), debit: rec.amount }, { code: '1103', credit: rec.amount },
    ], rec.note || 'دریافت مشتری');
  } else {
    postJournal(rec.date, 'پرداخت به تأمین‌کننده' + (rec.note ? ' — ' + rec.note : ''), [
      { code: '2101', debit: rec.amount }, { code: methodAccountPayable(rec.method), credit: rec.amount },
    ], rec.note || 'پرداخت تأمین‌کننده');
  }
  saveState();
  return rec;
}
function recordExpense(data) {
  const e = Object.assign({ id: uid('E'), date: todayISO(), method: 'نقد', adjustment: false, title: 'هزینه', accountCode: '5904', amount: 0 }, data);
  state.expenses.push(e);
  if (e.adjustment || e.accountCode === '5903' || e.accountCode === '5902') {
    postJournal(e.date, e.title, [{ code: e.accountCode, debit: e.amount }, { code: '1105', credit: e.amount }], e.title, 'ثبت هزینه/درآمد');
  } else {
    postJournal(e.date, e.title, [{ code: e.accountCode, debit: e.amount }, { code: methodAccountPayable(e.method), credit: e.amount }], e.title, 'ثبت هزینه/درآمد');
  }
  saveState();
  return e;
}

/* ================= نقطه سفارش و پیشنهاد خرید (فرمول اسکرین‌شات تنظیمات انبار) ================= */
function netQtySold(productId, windowDays) {
  const from = addDaysISO(-(windowDays - 1));
  let q = 0;
  state.sales.filter((s) => s.status === 'تأییدشده' && s.date >= from).forEach((s) => {
    s.items.forEach((i) => {
      if (i.productId !== productId) return;
      q += s.kind === 'return' ? -i.qty : i.qty;
    });
  });
  return q;
}
function reorderCalculations() {
  const w = state.warehouse;
  return state.products.map((p) => {
    const stock = productStock(p);
    const lead = p.leadDays || w.defaultLeadDays;
    if (p.reorderMode === 'دستی') {
      const point = p.manualReorder || 0;
      const suggested = stock < point ? (p.manualQty || Math.ceil(point - stock)) : 0;
      const daily = netQtySold(p.id, w.windowDays) / w.windowDays;
      return { product: p, stock, lead, daily, safety: 0, point, suggested, manual: true };
    }
    const daily = netQtySold(p.id, w.windowDays) / Math.max(w.windowDays, 1);
    const safety = daily * w.safetyDays;
    const point = daily * lead + safety;
    const suggested = Math.max(0, Math.ceil(daily * (lead + w.coverDays) + safety - stock));
    return { product: p, stock, lead, daily, safety, point, suggested, manual: false };
  }).sort((a, b) => b.suggested - a.suggested);
}

/* ================= اعلان‌ها ================= */
function alertsList() {
  const out = [];
  const t = todayISO();
  reorderCalculations().forEach((r) => {
    if (r.stock <= r.product.minStock) {
      out.push({ type: 'stock', title: 'موجودی کم: ' + r.product.name, desc: 'موجودی فعلی ' + faNum(r.stock) + ' ' + r.product.unit + ' (حداقل موجودی ' + faNum(r.product.minStock) + ')', link: '#/products' });
    } else if (r.suggested > 0 && !r.manual) {
      out.push({ type: 'reorder', title: 'پیشنهاد خرید: ' + r.product.name, desc: 'موجودی ' + faNum(r.stock) + ' و نقطه سفارش ' + faNum(Math.round(r.point)) + ' — پیشنهاد ' + faNum(r.suggested) + ' ' + r.product.unit, link: '#/reorder' });
    }
  });
  state.products.forEach((p) => {
    (p.batches || []).filter((b) => b.qty > 0 && b.expiryDate).forEach((b) => {
      const d = daysDiff(t, b.expiryDate);
      if (d < 0) out.push({ type: 'expiry', title: 'منقضی شده: ' + p.name, desc: 'بچ ' + b.batchNo + ' — ' + faNum(b.qty) + ' ' + p.unit + '، انقضاء ' + fmtDate(b.expiryDate), link: '#/products' });
      else if (d <= 30) out.push({ type: 'expiry', title: 'انقضای نزدیک: ' + p.name, desc: 'بچ ' + b.batchNo + ' — ' + faNum(b.qty) + ' ' + p.unit + '، ' + faNum(d) + ' روز مانده تا انقضاء (' + fmtDate(b.expiryDate) + ')', link: '#/products' });
    });
  });
  state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده').forEach((s) => {
    const rem = saleRemaining(s);
    if (rem > 0 && s.dueDate && s.dueDate < t) {
      const cust = (findCustomer(s.customerId) || {}).name || '';
      out.push({ type: 'overdue', title: 'مطالبه سررسیدگذشته — فاکتور ' + s.number, desc: cust + ' — مانده ' + money(rem) + '، سررسید ' + fmtDate(s.dueDate), link: '#/sales/' + s.id });
    }
  });
  state.receipts.filter((r) => r.type === 'customer' && r.method === 'چک' && !r.cleared && r.chequeDue).forEach((r) => {
    const d = daysDiff(t, r.chequeDue);
    if (d <= 7) {
      const cust = (findCustomer(r.partyId) || {}).name || '';
      out.push({ type: 'cheque', title: (d < 0 ? 'چک سررسید گذشته' : 'چک در راه: ') + money(r.amount), desc: cust + ' — سررسید ' + fmtDate(r.chequeDue), link: '#/cash' });
    }
  });
  return out;
}

/* ================= ماژول حسابداری: ثبت سند دستی، بستن صندوق، بانک‌ها، برگشت از خرید ================= */
function journalAmount(j) { return (j.lines || []).reduce((a, l) => a + (l.debit || 0), 0); }
function journalSourceLabel(j) {
  if (j.source) return j.source;
  const ref = j.ref || '';
  if (ref.startsWith('فروش')) return 'فاکتور فروش';
  if (ref.startsWith('خرید')) return 'سفارش خرید';
  if (ref.startsWith('برگشت خرید')) return 'برگشت از خرید';
  if (ref.startsWith('برگشت')) return 'برگشت از فروش';
  if (ref.startsWith('تهاتر')) return 'تهاتر ارزش افزوده';
  if (ref === 'افتتاحیه') return 'افتتاحیه';
  if (j.desc && j.desc.startsWith('دریافت')) return 'دریافت وجه';
  if (j.desc && j.desc.startsWith('پرداخت')) return 'پرداخت';
  return 'ثبت دستی';
}
function validateJournalLines(lines) {
  let td = 0, tc = 0, err = '';
  (lines || []).forEach((l, i) => {
    if (!l.code) err = err || ('حساب ردیف ' + faNum(i + 1) + ' انتخاب نشده است');
    const d = Math.round(parseNum(l.debit) || 0), c = Math.round(parseNum(l.credit) || 0);
    if (d && c) err = err || ('ردیف ' + faNum(i + 1) + ' فقط بدهکار یا فقط بستانکار می‌تواند باشد');
    if (!d && !c) err = err || ('برای ردیف ' + faNum(i + 1) + ' مبلغ بدهکار یا بستانکار وارد کنید');
    td += d; tc += c;
  });
  if (!err && td <= 0) err = 'حداقل یک مبلغ در سند وارد کنید';
  if (!err && Math.abs(td - tc) > 0) err = 'جمع بدهکار و بستانکار برابر نیست (اختلاف ' + money(Math.abs(td - tc)) + ')';
  return { ok: !err, error: err, debit: td, credit: tc };
}
function applyCashClose(date, counted) {
  const book = (accountBalances()['1101'] || { balance: 0 }).balance;
  const diff = Math.round(counted) - book;
  const rec = { id: uid('CC'), date: date || todayISO(), counted: Math.round(counted), book, diff };
  state.cashClosings.push(rec);
  if (diff < 0) {
    postJournal(rec.date, 'کسری صندوق — بستن روزانه', [{ code: '5904', debit: -diff }, { code: '1101', credit: -diff }], 'بستن صندوق', 'بستن صندوق');
  } else if (diff > 0) {
    postJournal(rec.date, 'اضافی صندوق — بستن روزانه', [{ code: '1101', debit: diff }, { code: '4201', credit: diff }], 'بستن صندوق', 'بستن صندوق');
  }
  saveState();
  return rec;
}
function createBank(data) {
  let code = data.code || '';
  if (!code) {
    let n = 1;
    while (state.customAccounts['1102' + n] || state.banks.some((b) => b.code === '1102' + n)) n++;
    code = '1102' + n;
  }
  const bank = { id: uid('bank'), name: data.name, bankName: data.bankName, accountNo: data.accountNo || '', code };
  state.banks.push(bank);
  if (code !== '1102') state.customAccounts[code] = { name: 'بانک ' + (data.bankName || ''), type: 'asset', group: '11' };
  if (data.opening > 0) {
    postJournal(data.date || todayISO(), 'مانده اول دوره — ' + (data.bankName || '') + ' ' + (data.accountNo || ''), [
      { code, debit: Math.round(data.opening) }, { code: '3104', credit: Math.round(data.opening) },
    ], 'افتتاحیه بانک', 'بانک‌ها');
  }
  saveState();
  return bank;
}
function addPartner(data) {
  const partner = { id: uid('pt'), name: data.name, type: data.type || 'حقیقی', sharePercent: parseNum(data.sharePercent) || 0, contribution: Math.round(data.contribution || 0) };
  state.partners.push(partner);
  if (partner.contribution > 0) {
    postJournal(todayISO(), 'آورده شریک — ' + partner.name, [
      { code: '1101', debit: partner.contribution }, { code: '3101', credit: partner.contribution },
    ], 'شرکا و سهام', 'شرکا و سهام');
  }
  saveState();
  return partner;
}
function getExpenseCategories(kind) {
  const expense = [
    { name: 'سایر هزینه‌ها', code: '5904' }, { name: 'اجاره', code: '5201' }, { name: 'حقوق و دستمزد', code: '5202' },
    { name: 'آب، برق، گاز', code: '5203' }, { name: 'حمل‌ونقل', code: '5204' }, { name: 'تبلیغات', code: '5205' },
    { name: 'لوازم اداری', code: '5206' }, { name: 'کارمزد بانکی', code: '5301' }, { name: 'بهره وام', code: '5302' },
    { name: 'چک برگشتی', code: '5303' }, { name: 'استهلاک', code: '5901' }, { name: 'ضایعات انبار', code: '5902' },
    { name: 'اختلافات موجودی', code: '5903' },
  ];
  const income = [
    { name: 'سایر درآمدها', code: '4201' }, { name: 'درآمد حمل و خدمات', code: '4201' }, { name: 'درآمد مشاوره و بازدید', code: '4202' },
  ];
  const base = kind === 'income' ? income : expense;
  return base.concat((state.customCategories || []).filter((c) => c.kind === kind));
}
function recordIncome(data) {
  const e = Object.assign({ id: uid('E'), kind: 'income', date: todayISO(), method: 'نقد', title: 'درآمد جانبی', accountCode: '4201', amount: 0 }, data, { kind: 'income' });
  state.expenses.push(e);
  postJournal(e.date, e.title, [
    { code: methodAccount(e.method), debit: e.amount }, { code: e.accountCode, credit: e.amount },
  ], e.title, 'ثبت هزینه/درآمد');
  saveState();
  return e;
}
function createPurchaseReturn(purchase, returnItems, opts) {
  opts = opts || {};
  const alreadyFor = (idx, pid) => (state.purchaseReturns || []).filter((x) => x.purchaseId === purchase.id)
    .reduce((a, x) => a + x.items.filter((i) => (i.itemIndex !== undefined ? i.itemIndex === idx : i.productId === pid)).reduce((y, i) => y + i.qty, 0), 0);
  const items = [];
  (returnItems || []).forEach((ri) => {
    const idx = ri.index !== undefined && ri.index !== null ? ri.index : purchase.items.findIndex((i) => i.productId === ri.productId);
    const pi = purchase.items[idx];
    if (!pi) throw new Error('قلم در فاکتور خرید یافت نشد');
    if (alreadyFor(idx, pi.productId) + ri.qty > pi.qty) throw new Error('مقدار برگشتی «' + pi.name + '» بیش از خرید است');
    const prod = findProduct(pi.productId);
    if (!prod) throw new Error('کالا یافت نشد');
    const batch = (prod.batches || []).find((b) => b.batchNo === pi.batchNo && b.qty > 0) || (prod.batches || []).find((b) => b.batchNo === pi.batchNo);
    if (!batch) throw new Error('بچ «' + pi.name + '» در انبار یافت نشد');
    if (batch.qty < ri.qty) throw new Error('موجودی بچ ' + batch.batchNo + ' کافی نیست (بخشی فروخته شده است)');
    batch.qty -= ri.qty;
    items.push({ itemIndex: idx, productId: pi.productId, name: pi.name, unit: pi.unit, qty: ri.qty, unitPrice: pi.unitPrice, batchNo: pi.batchNo, batchId: batch.id, expiryDate: pi.expiryDate || batch.expiryDate || '' });
  });
  if (!items.length) throw new Error('حداقل یک قلم برگشتی وارد کنید');
  const goods = items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
  const vat = Math.round(goods * (purchase.vatRate ?? 10) / 100);
  const total = goods + vat;
  const num = 'PR-' + String(state.counters.purchaseReturn++).padStart(5, '0');
  const rec = {
    id: uid('PR'), number: num, purchaseId: purchase.id, supplierId: purchase.supplierId,
    date: opts.date || todayISO(), items, goods, vat, total,
    refundAmount: Math.round(opts.refund || 0), refundMethod: opts.refundMethod || 'نقد', note: opts.note || '',
  };
  state.purchaseReturns.push(rec);
  postJournal(rec.date, 'برگشت از خرید ' + num + ' — خرید ' + purchase.number, [
    { code: '2101', debit: total }, { code: '1105', credit: goods }, { code: '1107', credit: vat },
  ], 'برگشت خرید ' + num, 'برگشت از خرید');
  if (rec.refundAmount > 0) {
    postJournal(rec.date, 'استرداد وجه برگشت از خرید ' + num, [
      { code: methodAccount(rec.refundMethod), debit: rec.refundAmount }, { code: '2101', credit: rec.refundAmount },
    ], 'برگشت خرید ' + num, 'برگشت از خرید');
  }
  saveState();
  return rec;
}
