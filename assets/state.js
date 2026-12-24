/* Saren — وضعیت، حالت اولیه خالی، محاسبات حسابداری و ثبت اسناد */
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
  '4203': { name: 'درآمد تخلیه و بارگیری', type: 'income', group: '42' },
  '5101': { name: 'بهای تمام‌شده کالای فروش‌رفته', type: 'cogs', group: '51' },
  '5102': { name: 'برگشت از خرید', type: 'contra-cogs', group: '51' },
  '5201': { name: 'اجاره', type: 'expense', group: '52' },
  '5202': { name: 'حقوق و دستمزد', type: 'expense', group: '52' },
  '5203': { name: 'آب، برق، گاز', type: 'expense', group: '52' },
  '5204': { name: 'حمل‌ونقل', type: 'expense', group: '52' },
  '5205': { name: 'تبلیغات', type: 'expense', group: '52' },
  '5206': { name: 'لوازم اداری', type: 'expense', group: '52' },
  '5207': { name: 'هزینه تخلیه و بارگیری', type: 'expense', group: '52' },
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
/* حساب‌های قابل ویرایش/افزودن: نام هر حساب (از جمله سیستمی) با override در customAccounts ذخیره می‌شود (accMeta آن را مقدم می‌داند).
   شماره حساب فقط برای حساب‌های کاربرساخته قابل تغییر است و ارجاع‌های دفتر/اسناد/بانک مهاجرت می‌کنند؛ کدهای سیستمی ثابت‌اند چون اسناد خودکار به آن‌ها وصل‌اند. */
function upsertAccount(data) {
  const code = (data.code || '').trim();
  const name = (data.name || '').trim();
  if (!name) throw new Error('نام حساب را وارد کنید');
  if (!/^\d{3,6}$/.test(code)) throw new Error('شماره حساب باید ۳ تا ۶ رقم باشد');
  const oldCode = (data.oldCode || '').trim();
  if (!state.customAccounts) state.customAccounts = {};
  if (oldCode && oldCode !== code) {
    if (ACCOUNTS[oldCode]) throw new Error('شماره حساب‌های سیستمی قابل تغییر نیستند');
    if (ACCOUNTS[code] || state.customAccounts[code]) throw new Error('این شماره حساب قبلاً ثبت شده است');
    (state.journal || []).forEach((j) => (j.lines || []).forEach((l) => { if (l.code === oldCode) { l.code = code; l.name = name; } }));
    (state.expenses || []).forEach((e) => { if (e.accountCode === oldCode) e.accountCode = code; if (e.sourceAccount === oldCode) e.sourceAccount = code; });
    (state.banks || []).forEach((b) => { if (b.code === oldCode) b.code = code; });
    const prev = state.customAccounts[oldCode] || {};
    delete state.customAccounts[oldCode];
    state.customAccounts[code] = { name, type: data.type || prev.type || 'asset', group: data.group || prev.group || '11' };
  } else {
    if (!oldCode && (ACCOUNTS[code] || state.customAccounts[code])) throw new Error('این شماره حساب قبلاً ثبت شده است');
    const base = ACCOUNTS[code] || state.customAccounts[code] || {};
    state.customAccounts[code] = { name, type: data.type || base.type || 'asset', group: data.group || base.group || '11' };
  }
  saveState();
  return state.customAccounts[code];
}
function deleteAccount(code) {
  if (ACCOUNTS[code]) throw new Error('حساب سیستمی قابل حذف نیست');
  if (!state.customAccounts || !state.customAccounts[code]) throw new Error('حساب یافت نشد');
  if ((state.banks || []).some((b) => b.code === code)) throw new Error('این حساب متعلق به یک بانک است؛ ابتدا بانک را حذف کنید');
  if ((state.journal || []).some((j) => (j.lines || []).some((l) => l.code === code))) throw new Error('این حساب گردش دارد و قابل حذف نیست');
  if ((state.expenses || []).some((e) => e.accountCode === code || e.sourceAccount === code)) throw new Error('این حساب در اسناد هزینه استفاده شده است');
  delete state.customAccounts[code];
  saveState();
}
const methodAccount = (method) => (method === 'چک' ? '1104' : method === 'نقد' ? '1101' : '1102');
const methodAccountPayable = (method) => (method === 'چک' ? '2102' : method === 'نقد' ? '1101' : '1102');
/* بخش‌های انبار (فروشگاه/انبار/انبار امانی و بخش‌های افزوده کاربر): موجودی هر بچ به یک بخش وصل است؛ بچ‌های قدیمی بدون بخش، در «انبار» حساب می‌شوند. */
function warehouseList() { return (state && state.warehouses) || []; }
function defaultWarehouseId() {
  const list = warehouseList();
  const w = list.find((x) => x.name === 'انبار') || list[0];
  return w ? w.id : '';
}
function batchWarehouseId(b) {
  const id = b && b.warehouseId;
  return id && warehouseList().some((w) => w.id === id) ? id : defaultWarehouseId();
}
function warehouseName(id) {
  const w = warehouseList().find((x) => x.id === id);
  if (w) return w.name;
  const d = warehouseList().find((x) => x.id === defaultWarehouseId());
  return d ? d.name : 'انبار';
}
function warehouseOptionsHTML(selectedId) {
  return warehouseList().map((w) => '<option value="' + w.id + '"' + (w.id === selectedId ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('');
}
function deleteWarehouse(id) {
  const list = state.warehouses || [];
  if (list.length <= 1) throw new Error('حداقل یک بخش انبار باید وجود داشته باشد');
  const inUse = (state.products || []).some((p) => (p.batches || []).some((b) => batchWarehouseId(b) === id));
  if (inUse) throw new Error('این بخش موجودی دارد؛ ابتدا موجودی آن را به بخش دیگری منتقل کنید');
  state.warehouses = list.filter((w) => w.id !== id);
  saveState();
}
function transferBatch(productId, batchId, qty, targetWhId) {
  const p = findProduct(productId);
  if (!p) throw new Error('کالا یافت نشد');
  const b = (p.batches || []).find((x) => x.id === batchId);
  if (!b) throw new Error('بچ یافت نشد');
  qty = Math.floor(Number(qty) || 0);
  if (qty <= 0) throw new Error('مقدار انتقال باید بیشتر از صفر باشد');
  if (qty > b.qty) throw new Error('مقدار انتقال بیشتر از موجودی بچ است');
  const fromWh = batchWarehouseId(b);
  if (!targetWhId || targetWhId === fromWh) throw new Error('بخش مقصد را انتخاب کنید');
  if (!warehouseList().some((w) => w.id === targetWhId)) throw new Error('بخش مقصد معتبر نیست');
  b.qty -= qty;
  let tb = (p.batches || []).find((x) => x.batchNo === b.batchNo && batchWarehouseId(x) === targetWhId);
  if (tb) tb.qty += qty;
  else { tb = { id: uid('B'), batchNo: b.batchNo, qty, cost: b.cost || 0, productionDate: b.productionDate || '', expiryDate: b.expiryDate || '', warehouseId: targetWhId }; p.batches.push(tb); }
  if (b.qty <= 0) p.batches = p.batches.filter((x) => x.id !== b.id);
  recordStockEvent(p.id, 'انتقال بین انبارها', 0, 'از «' + warehouseName(fromWh) + '» به «' + warehouseName(targetWhId) + '» — بچ ' + b.batchNo);
  saveState();
  return tb;
}

let state = null;
const LS_KEY = 'saren-fa-v2';
const LS_V1 = 'saren-fa-v1';

function syncCurrency() { _currency = (state && state.appearance && state.appearance.currency) || 'تومان'; }
let _saveWarned = false;
function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); syncCurrency(); _saveWarned = false; }
  catch (e) {
    // پر بودن حافظه مرورگر (مثلاً لوگوی حجیم) — حداقل یک‌بار هشدار بده تا داده‌ای بی‌صدا گم نشود
    if (!_saveWarned) {
      _saveWarned = true;
      try { if (typeof toast === 'function') toast('هشدار: حافظه ذخیره‌سازی مرورگر پر است و تغییرات جدید ذخیره نمی‌شوند؛ از تنظیمات خروجی پشتیبان بگیرید.', 'error'); } catch (err) { void err; }
    }
  }
}
function ensureStateDefaults() {
  if (!state || typeof state !== 'object') return;
  // فیلدهای جاافتاده در داده‌های قدیمی/مهاجرت‌شده را با الگوی بذر پر کن؛ وگرنه ویوها روی undefined کرش می‌کنند
  const D = seedState();
  ['sales', 'purchases', 'receipts', 'customers', 'suppliers', 'products', 'journal', 'expenses', 'users'].forEach((k) => { if (!Array.isArray(state[k])) state[k] = []; });
  if (!state.shop || typeof state.shop !== 'object') state.shop = D.shop;
  if (!state.user || typeof state.user !== 'object') state.user = D.user;
  // مهاجرت نام برنامه «ساران» ← «سارن» (فقط مقادیر پیش‌فرض قدیمی؛ نام سفارشی کاربر دست نخورده می‌ماند)
  if (state.shop && state.shop.name === 'ساران') state.shop.name = 'سارن';
  if (state.user && state.user.name === 'مدیر ساران') state.user.name = 'مدیر سارن';
  if (Array.isArray(state.users)) state.users.forEach((u) => { if (u && u.name === 'مدیر ساران') u.name = 'مدیر سارن'; });
  state.appearance = Object.assign({}, D.appearance, (state.appearance && typeof state.appearance === 'object') ? state.appearance : {});
  state.dashboardPrefs = Object.assign({}, D.dashboardPrefs, (state.dashboardPrefs && typeof state.dashboardPrefs === 'object') ? state.dashboardPrefs : {});
  state.warehouse = Object.assign({}, D.warehouse, (state.warehouse && typeof state.warehouse === 'object') ? state.warehouse : {});
  if (!Array.isArray(state.warehouses) || !state.warehouses.length) state.warehouses = [{ id: 'WH-STORE', name: 'فروشگاه' }, { id: 'WH-MAIN', name: 'انبار' }, { id: 'WH-CUSTODY', name: 'انبار امانی کالا' }];
  state.invoiceTemplate = Object.assign({}, D.invoiceTemplate, (state.invoiceTemplate && typeof state.invoiceTemplate === 'object') ? state.invoiceTemplate : {});
  state.counters = Object.assign({}, D.counters, (state.counters && typeof state.counters === 'object') ? state.counters : {});
  (state.products || []).forEach((p2) => { if (p2 && !Array.isArray(p2.batches)) p2.batches = []; });
  (state.customers || []).forEach((cu) => { if (!cu) return; if (cu.clubBonus == null) cu.clubBonus = 0; if (cu.clubRedeemed == null) cu.clubRedeemed = 0; if (!('referredBy' in cu)) cu.referredBy = ''; });
  (state.sales || []).forEach((s3) => { if (s3 && s3.kind === 'return' && !('reason' in s3)) s3.reason = ''; });
  state.clubSettings = Object.assign({ pointValueToman: 1000, referralBonusPoints: 50 }, (state.clubSettings && typeof state.clubSettings === 'object') ? state.clubSettings : {});
  if (!state.banks) state.banks = [];
  if (!state.partners) state.partners = [];
  if (!state.cashClosings) state.cashClosings = [];
  if (!state.purchaseReturns) state.purchaseReturns = [];
  if (!state.customAccounts) state.customAccounts = {};
  if (!state.customCategories) state.customCategories = [];
  if (!state.counters) state.counters = { sale: 1001, ret: 2001, purchase: 301, product: 1 };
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
  if (!state.cheques) state.cheques = [];
  if (!state.visits) state.visits = [];
  // ماژول باغ: مجموعه‌ها و مهاجرت بازدیدهای قدیمی (در farm-core.js؛ اگر آن فایل هنوز لود نشده باشد در بوت بعدی تکمیل می‌شود)
  if (typeof ensureFarmState === 'function') ensureFarmState();
  if (!state.stockEvents) state.stockEvents = [];
  if (!state.stockCounts) state.stockCounts = [];
  if (!state.clubLevels) state.clubLevels = defaultClubLevels();
  if (!state.clubRules) state.clubRules = defaultClubRules();
  if (!state.counters.cheque) state.counters.cheque = 1001;
  if (!state.schemaVersion) state.schemaVersion = 3;
  if (!state.lockPin) state.lockPin = DEFAULT_LOCK_PIN_HASH;
  if (!state.assets) state.assets = seedAssetsDefault();
  if (!state.fiscal) state.fiscal = {};
  if (state.user && !state.user.password) state.user.password = DEFAULT_USER_PASS_HASH;
  // مهاجرت یک‌بارهٔ نسخهٔ دادهٔ ۳: حذف کامل داده‌های نمونه از نصب‌هایی که هنوز دست‌نخورده‌اند.
  // فقط وقتی دقیقاً همان مجموعهٔ بذریِ قدیم باشد؛ هر دادهٔ واقعیِ کاربر دست‌نخورده می‌ماند.
  if ((+state.schemaVersion || 2) < 3) {
    if (isPristineSeedState(state)) {
      try { localStorage.setItem('saren-fa-v2-prerestore', JSON.stringify(state)); } catch (e) { void e; }
      clearDemoData(state);
    }
    state.schemaVersion = 3;
    try { saveState(); } catch (e) { void e; }
  }
  // مهاجرت یک‌بارهٔ نسخهٔ دادهٔ ۴: خام‌سازی مقادیر پیش‌فرض بذری (نام فروشگاه/کاربر و آخرین ورود).
  // فقط وقتی دقیقاً همان پیش‌فرض قدیمی باشد خالی می‌شود؛ نام سفارشی کاربر دست‌نخورده می‌ماند.
  if ((+state.schemaVersion || 3) < 4) {
    if (state.shop && state.shop.name === 'سارن') state.shop.name = '';
    if (state.user && state.user.name === 'مدیر سارن') { state.user.name = ''; state.user.avatar = ''; }
    if (Array.isArray(state.users)) state.users.forEach((u) => {
      if (u && u.id === 'u1' && u.name === 'مدیر سارن') { u.name = ''; u.lastLogin = null; }
    });
    state.schemaVersion = 4;
    try { saveState(); } catch (e) { void e; }
  }
}
function migrateV1(old) {
  const map = { '1112': '1103', '1106': '1104', '2104': '2102', '3011': '3101', '4102': '4201', '6101': '5904', '6102': '5204', '6103': '5201', '6104': '5205' };
  old.journal.forEach((j) => j.lines.forEach((l) => { if (map[l.code]) l.code = map[l.code]; delete l.name; }));
  (old.expenses || []).forEach((e) => { if (map[e.accountCode]) e.accountCode = map[e.accountCode]; });
  return old;
}
/* داده‌های نمونهٔ نسخه‌های قدیم — فقط برای مهاجرت یک‌بارهٔ نسخهٔ دادهٔ ۳ */
function isPristineSeedState(s2) {
  if (!s2 || typeof s2 !== 'object') return false;
  const idsEq = (arr, expected) => Array.isArray(arr) && arr.length === expected.length && arr.map((x) => x && x.id).sort().join(',') === expected.slice().sort().join(',');
  if (!idsEq(s2.products, ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9', 'k10'])) return false;
  if (!idsEq(s2.customers, ['c1', 'c2', 'c3', 'c4', 'c5'])) return false;
  if (!idsEq(s2.suppliers, ['s1', 's2', 's3', 's4'])) return false;
  if (!idsEq(s2.sales, ['S1001', 'S1002', 'S1003', 'S1004', 'S1005', 'S1006', 'S1007', 'R2001'])) return false;
  if (!idsEq(s2.purchases, ['PU301', 'PU302', 'PU303'])) return false;
  if (!idsEq(s2.expenses, ['E1', 'E2', 'E3'])) return false;
  if (!idsEq(s2.cheques, ['CH1', 'CH2', 'CH3', 'CH4'])) return false;
  if (!idsEq(s2.visits, ['V1', 'V2', 'V3'])) return false;
  if (!idsEq(s2.stockEvents, ['SE1', 'SE2', 'SE3', 'SE4', 'SE5'])) return false;
  if (!idsEq(s2.assets, ['A1', 'A2', 'A3'])) return false;
  if (!idsEq(s2.banks, ['bank1'])) return false;
  if (!idsEq(s2.partners, ['pt1', 'pt2'])) return false;
  if (!Array.isArray(s2.receipts) || s2.receipts.length !== 11) return false;
  if (s2.receipts.filter((r) => r.type === 'customer').length !== 8 || s2.receipts.filter((r) => r.type === 'supplier').length !== 3) return false;
  if (!Array.isArray(s2.journal) || s2.journal.length !== 38) return false;
  return true;
}
function clearDemoData(s2) {
  ['products', 'customers', 'suppliers', 'sales', 'purchases', 'receipts', 'expenses', 'journal', 'cheques', 'visits', 'stockEvents', 'assets', 'banks', 'partners'].forEach((k) => { s2[k] = []; });
  s2.counters = Object.assign({}, s2.counters, { sale: 1001, ret: 2001, purchase: 301, product: 1, purchaseReturn: 1, journal: 1, cheque: 1001 });
}
function quarantineState(raw) {
  // دادهٔ خراب/ناقص دور ریخته نمی‌شود: عینِ خام نگه داشته می‌شود تا قابل بازیابی باشد
  try {
    localStorage.setItem('saren-fa-v2-quarantine', raw);
    window.__sarenQuarantineNotice = true;
  } catch (e) { void e; }
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      let parsed = null;
      try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (parsed.shop && parsed.products) { state = parsed; ensureStateDefaults(); syncCurrency(); return; }
        // دادهٔ واقعی با فیلد ناقص: به‌جای ریختن و بذر تازه، با پیش‌فرض‌ها ترمیم می‌شود (فقط فیلد اضافه می‌شود)
        const looksLikeState = ['shop', 'products', 'sales', 'purchases', 'journal', 'customers', 'suppliers'].some((k) => parsed[k] != null);
        if (looksLikeState) {
          quarantineState(raw);
          state = parsed; ensureStateDefaults(); saveState(); syncCurrency(); return;
        }
      }
      quarantineState(raw);
    }
  } catch (e) { /* ادامه به مهاجرت/بذر خالی */ }
  try {
    const raw1 = localStorage.getItem(LS_V1);
    if (raw1) {
      const parsed = JSON.parse(raw1);
      if (parsed && parsed.shop && parsed.products) { state = migrateV1(parsed); ensureStateDefaults(); saveState(); return; }
    }
  } catch (e) { /* بذر خالی */ }
  state = seedState();
  saveState();
}
function resetState() {
  // پیش از حذف کامل، وضعیت فعلی در نقطهٔ بازگردانی ذخیره می‌شود تا از صفحهٔ پشتیبان‌گیری قابل برگشت باشد
  try { localStorage.setItem('saren-fa-v2-prerestore', JSON.stringify(state)); } catch (e) { void e; }
  state = seedState();
  saveState();
}


/* ================= حالت اولیه خالی (بدون هیچ داده نمونه/فرضی) =================
   نصب تازه کاملاً خالی شروع می‌شود؛ فقط ساختارهای پایه (تنظیمات، کاربر مدیر و
   کدینگ حساب‌ها در ACCOUNTS) وجود دارد و همه مجموعه‌های عملیاتی خالی‌اند. */
function seedState() {
  return {
    shop: { name: '', phone: '', email: '', address: '', econCode: '', nationalId: '', logoData: null },
    user: { name: '', mobile: '', email: '', avatar: '', password: DEFAULT_USER_PASS_HASH },
    users: [
      { id: 'u1', name: '', mobile: '', role: 'مدیر', active: true, lastLogin: null, access: ['داشبورد', 'فروش', 'کالاها', 'مشتریان', 'خرید', 'گزارش‌ها', 'تنظیمات'] },
    ],
    appearance: { theme: 'light', currency: 'تومان', persianDigits: true },
    dashboardPrefs: { salesKpi: true, profitChart: true, customers: true, purchases: true, alerts: true, quick: true, farmWidget: true },
    warehouses: [{ id: 'WH-STORE', name: 'فروشگاه' }, { id: 'WH-MAIN', name: 'انبار' }, { id: 'WH-CUSTODY', name: 'انبار امانی کالا' }],
    warehouse: { windowDays: 30, safetyDays: 3, coverDays: 14, defaultLeadDays: 7 },
    invoiceTemplate: { type: 'فاکتور فروش', headerText: '', footerText: 'با تشکر از خرید شما', terms: '', showLogo: true, showBarcode: true, showSignature: true, showStamp: false, amountInWords: true, paper: 'A4', orientation: 'عمودی', primary: '#153F32', secondary: '#27845D' },
    products: [], customers: [], suppliers: [], sales: [], purchases: [], receipts: [], expenses: [], journal: [],
    banks: [], partners: [],
    cashClosings: [], purchaseReturns: [], customAccounts: {}, customCategories: [],
    cheques: [], visits: [], stockEvents: [], stockCounts: [], assets: [],
    farms: [], farmPlots: [], farmCrops: [], visitObservations: [], visitMedia: [], pestCatalog: null, visitDiagnoses: [],
    prescriptions: [], prescriptionItems: [], farmTasks: [], visitFindings: [], visitFollowups: [], farmLocations: [], visitAuditLogs: [],
    farmSettings: null, farmSchema: 0,
    clubLevels: defaultClubLevels(), clubRules: defaultClubRules(), clubSettings: { pointValueToman: 1000, referralBonusPoints: 50 },
    schemaVersion: 4, lockPin: DEFAULT_LOCK_PIN_HASH, fiscal: {},
    notifSeen: [], notifDismissed: [], notifSound: true,
    counters: { sale: 1001, ret: 2001, purchase: 301, product: 1, purchaseReturn: 1, journal: 1, cheque: 1001, visit: 1001, rx: 1001, farm: 1001 },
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
  const disc = Math.min(Math.max(s.discountAmount || 0, 0), sub);
  const vat = s.vatApplies === false ? 0 : Math.round(Math.max(sub - disc, 0) * (s.vatRate ?? 10) / 100);
  const shipping = Math.max(s.shipping || 0, 0);
  const unloading = Math.max(s.unloading || 0, 0);
  return { sub, discount: disc, discountPercent: s.discountPercent || 0, vat, shipping, unloading, total: sub - disc + vat + shipping + unloading, revenue: sub - disc };
}
function purchaseCalc(p) {
  const goods = (p.items || []).reduce((a, i) => a + i.qty * i.unitPrice, 0);
  const vat = p.vatApplies === false ? 0 : Math.round(goods * (p.vatRate ?? 10) / 100);
  const shipping = Math.max(p.shipping || 0, 0);
  const unloading = Math.max(p.unloading || 0, 0);
  return { goods, vat, shipping, unloading, total: goods + vat + shipping + unloading };
}
const saleCogs = (s) => (s.items || []).reduce((a, i) => a + (i.allocations || []).reduce((x, al) => x + al.qty * al.unitCost, 0), 0);
const salePaid = (saleId) => state.receipts.filter((r) => r.type === 'customer' && r.saleId === saleId).reduce((a, r) => a + r.amount, 0);
const saleRemaining = (s) => (s.kind === 'return' ? saleCalc(s).total - salePaid(s.id) : saleCalc(s).total - salePaid(s.id));
function saleInstallments(s) {
  // وضعیت هر قسط از روی مجموع دریافتی‌های فاکتور اشتقاق می‌شود (تخصیص به ترتیب سررسید)
  if (!s || !s.installments || !s.installments.length) return [];
  let remain = salePaid(s.id);
  return s.installments.map((inst) => {
    const paid = Math.min(inst.amount, Math.max(remain, 0));
    remain -= paid;
    return { no: inst.no, dueDate: inst.dueDate, amount: inst.amount, paidAmount: paid, remaining: inst.amount - paid, status: paid >= inst.amount ? 'تسویه‌شده' : paid > 0 ? 'نیمه‌پرداخت' : 'باز' };
  });
}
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
  // گارد توازن: سند نامتوازن هرگز ثبت نمی‌شود و شمارهٔ JV هم مصرف نمی‌کند
  const totD = clean.reduce((a, l) => a + l.debit, 0);
  const totC = clean.reduce((a, l) => a + l.credit, 0);
  if (totD !== totC) throw new Error('سند «' + desc + '» متوازن نیست (بدهکار ' + faNum(totD) + ' ≠ بستانکار ' + faNum(totC) + ')؛ ثبت سند متوقف شد');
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
  // اعتبارسنجی موجودی پیش از هر کسر: فروش ناموفق نباید انبار را خالی کند
  const needByProduct = {};
  items.forEach((item) => {
    if (!findProduct(item.productId)) throw new Error('کالا یافت نشد');
    needByProduct[item.productId] = (needByProduct[item.productId] || 0) + (item.qty || 0);
  });
  Object.keys(needByProduct).forEach((pid) => {
    const p = findProduct(pid);
    const avail = (p.batches || []).reduce((a, b) => a + Math.max(0, b.qty || 0), 0);
    if (avail < needByProduct[pid]) throw new Error('موجودی «' + p.name + '» کافی نیست');
  });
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
    if (c.unloading) lines.push({ code: '4203', credit: c.unloading });
    postJournal(s.date, 'فاکتور فروش ' + s.number + ' — ' + cust, lines, 'فروش ' + s.number);
    postJournal(s.date, 'بهای تمام‌شده فاکتور ' + s.number, [
      { code: '5101', debit: saleCogs(s) }, { code: '1105', credit: saleCogs(s) },
    ], 'فروش ' + s.number);
  }
}
function createSale(data, confirmed) {
  const s = Object.assign({ id: uid('S'), kind: 'sale', status: confirmed ? 'تأییدشده' : 'پیش‌فاکتور', vatRate: 10, vatApplies: true, discountAmount: 0, discountPercent: 0, shipping: 0, unloading: 0, note: '', items: [], date: todayISO(), dueDate: addDaysISO(30) }, data);
  if (!(s.items || []).length) throw new Error('حداقل یک قلم کالا لازم است');
  s.items.forEach((i) => { if (!(i.qty > 0)) throw new Error('تعداد هر قلم باید بیشتر از صفر باشد'); if ((i.unitPrice || 0) < 0) throw new Error('قیمت واحد نمی‌تواند منفی باشد'); });
  // امتیاز باشگاه: تبدیل امتیاز درخواستی به تخفیف (منبع حقیقت موتور است، نه فرم)
  const clubReq = Math.max(0, Math.floor(+data.clubPoints || 0));
  s.clubPointsUsed = 0; s.clubDiscount = 0;
  if (clubReq > 0) {
    const cust0 = findCustomer(s.customerId);
    if (!cust0) throw new Error('مشتری یافت نشد');
    const avail0 = clubAvailablePoints(cust0.id);
    if (clubReq > avail0) throw new Error('امتیاز باشگاه مشتری کافی نیست (قابل استفاده: ' + faNum(avail0) + ' امتیاز)');
    const cs0 = clubSettings();
    const sub0 = s.items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
    const baseDisc0 = Math.min(Math.max(+s.discountAmount || 0, 0), sub0);
    const t0 = Math.min(clubReq * cs0.pointValueToman, Math.max(0, sub0 - baseDisc0));
    if (t0 > 0) { s.clubDiscount = t0; s.clubPointsUsed = Math.ceil(t0 / cs0.pointValueToman); s.discountAmount = baseDisc0 + t0; }
  }
  s.number = String(state.counters.sale++);
  const instN = parseInt(data && data.installmentsCount, 10) || 1;
  if (instN > 1 && s.kind === 'sale') {
    const tot = saleCalc(s).total;
    const base = Math.floor(tot / instN);
    const firstTerm = parseInt(data && data.termDays, 10) || 30;
    s.installments = [];
    for (let ii = 0; ii < instN; ii++) {
      s.installments.push({ no: ii + 1, dueDate: addDaysISO(firstTerm + ii * 30, s.date), amount: ii === instN - 1 ? tot - base * (instN - 1) : base });
    }
    s.dueDate = s.installments[instN - 1].dueDate;
  }
  if (confirmed) { applyStockOut(s.items); s.items.forEach((i) => recordStockEvent(i.productId, 'فروش', -i.qty, 'فاکتور ' + s.number)); }
  state.sales.push(s);
  if (confirmed) postSaleJournal(s);
  if (confirmed && s.clubPointsUsed > 0) {
    const cust1 = findCustomer(s.customerId);
    if (cust1) cust1.clubRedeemed = (cust1.clubRedeemed || 0) + s.clubPointsUsed;
  }
  saveState();
  return s;
}
function confirmSale(s) {
  if (s.status !== 'پیش‌فاکتور') return;
  if (s.clubPointsUsed > 0) {
    const cust2 = findCustomer(s.customerId);
    if (!cust2 || s.clubPointsUsed > clubAvailablePoints(cust2.id)) throw new Error('امتیاز باشگاه مشتری برای تأیید این فاکتور کافی نیست');
  }
  applyStockOut(s.items);
  s.items.forEach((i) => recordStockEvent(i.productId, 'فروش', -i.qty, 'فاکتور ' + s.number));
  s.status = 'تأییدشده';
  postSaleJournal(s);
  if (s.clubPointsUsed > 0) {
    const cust3 = findCustomer(s.customerId);
    if (cust3) cust3.clubRedeemed = (cust3.clubRedeemed || 0) + s.clubPointsUsed;
  }
  saveState();
}
function returnedQtyForBatch(origSaleId, batchId) {
  return state.sales.filter((r) => r.kind === 'return' && r.refSaleId === origSaleId)
    .reduce((a, r) => a + r.items.reduce((x, i) => x + (i.allocations || []).filter((al) => al.batchId === batchId).reduce((y, al) => y + al.qty, 0), 0), 0);
}
function createReturn(orig, returnItems, opts) {
  // returnItems: [{productId, qty}] — برگشت بچ‌به‌بچ به همان بچ‌های فاکتور اصلی
  if (!(returnItems || []).length) throw new Error('حداقل یک قلم برای برگشت لازم است');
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
    reason: (opts && opts.reason) || 'سایر',
  };
  state.sales.push(r);
  items.forEach((i) => recordStockEvent(i.productId, 'برگشت از فروش', i.qty, 'برگشت ' + r.number));
  postSaleJournal(r);
  if (opts && opts.refund > 0) {
    recordReceipt({ type: 'customer', partyId: orig.customerId, saleId: r.id, amount: opts.refund, method: opts.refundMethod || 'نقد', date: r.date, note: 'استرداد وجه برگشت از فروش ' + r.number });
  }
  saveState();
  return r;
}

/* ================= عملیات خرید ================= */
function receivePurchase(data, initialPayment) {
  const p = Object.assign({ id: uid('PU'), number: String(state.counters.purchase++), date: todayISO(), shipping: 0, unloading: 0, vatRate: 10, vatApplies: true, items: [] }, data);
  if (!(p.items || []).length) throw new Error('حداقل یک قلم کالا لازم است');
  p.items.forEach((i) => {
    const prod = findProduct(i.productId);
    if (!prod) return;
    prod.batches = prod.batches || [];
    prod.batches.push({ id: uid('B'), batchNo: i.batchNo || ('B-' + Math.floor(Math.random() * 9000 + 1000)), qty: i.qty, cost: i.unitPrice, productionDate: i.productionDate || todayISO(), expiryDate: i.expiryDate || '', warehouseId: i.warehouseId || defaultWarehouseId() });
    prod.purchasePrice = i.unitPrice;
    if (!i.name) i.name = prod.name;
    if (!i.unit) i.unit = prod.unit;
  });
  state.purchases.push(p);
  p.items.forEach((i) => recordStockEvent(i.productId, 'ورود خرید', i.qty, 'خرید ' + p.number));
  const c = purchaseCalc(p);
  const sup = (findSupplier(p.supplierId) || {}).name || '';
  const lines = [{ code: '1105', debit: c.goods }, { code: '1107', debit: c.vat }];
  if (c.shipping) lines.push({ code: '5204', debit: c.shipping });
  if (c.unloading) lines.push({ code: '5207', debit: c.unloading });
  lines.push({ code: '2101', credit: c.total });
  postJournal(p.date, 'خرید از ' + sup + ' — فاکتور خرید ' + p.number, lines, 'خرید ' + p.number);
  saveState();
  if (initialPayment && initialPayment.amount > 0) {
    recordReceipt({ type: 'supplier', partyId: p.supplierId, purchaseId: p.id, amount: initialPayment.amount, method: initialPayment.method || 'حواله بانکی', date: p.date, note: 'پرداخت فاکتور خرید ' + p.number });
  }
  return p;
}


function editPurchase(purchase, data) {
  // ویرایش فاکتور خرید ثبت‌شده: تعدیل موجودی بچ‌ها بر اساس اختلاف اقلام + سند اصلاحی برای اختلاف مبالغ.
  // همه اعتبارسنجی‌ها پیش از هر تغییر انجام می‌شود؛ در صورت خطا هیچ داده‌ای عوض نمی‌شود.
  if (!purchase) throw new Error('خرید یافت نشد');
  const sup = findSupplier(data.supplierId);
  if (!sup) throw new Error('تأمین‌کننده یافت نشد');
  const items = data.items || [];
  if (!items.length) throw new Error('حداقل یک قلم کالا لازم است');
  if ((state.purchaseReturns || []).some((x) => x.purchaseId === purchase.id)) throw new Error('این خرید برگشت ثبت‌شده دارد و قابل ویرایش نیست');
  const paid = purchasePaid(purchase.id);
  if (data.supplierId !== purchase.supplierId && paid > 0) throw new Error('این خرید پرداخت ثبت‌شده دارد؛ تغییر تأمین‌کننده ممکن نیست');
  items.forEach((it) => {
    const prod = findProduct(it.productId);
    if (!prod) throw new Error('کالا یافت نشد');
    if (!(it.qty > 0)) throw new Error('تعداد «' + prod.name + '» معتبر نیست');
    if (!(it.unitPrice > 0)) throw new Error('قیمت خرید «' + prod.name + '» معتبر نیست');
  });
  const oldItems = purchase.items || [];
  const findBatchFor = (oi) => {
    const prod = findProduct(oi.productId);
    if (!prod) return null;
    const cands = (prod.batches || []).filter((b) => b.batchNo === oi.batchNo);
    return cands.find((b) => b.cost === oi.unitPrice && b.qty > 0) || cands.find((b) => b.qty > 0) || cands.find((b) => b.cost === oi.unitPrice) || cands[0] || null;
  };
  const usedOld = new Set();
  const steps = [];
  items.forEach((it) => {
    const oi = it.oldIndex != null && oldItems[it.oldIndex] ? oldItems[it.oldIndex] : null;
    if (oi && !usedOld.has(it.oldIndex) && oi.productId === it.productId) {
      usedOld.add(it.oldIndex);
      steps.push({ type: 'match', oldItem: oi, newItem: it, batch: findBatchFor(oi) });
    } else {
      if (oi && !usedOld.has(it.oldIndex)) usedOld.add(it.oldIndex);
      steps.push({ type: 'add', newItem: it });
    }
  });
  oldItems.forEach((oi, idx) => { if (!usedOld.has(idx)) steps.push({ type: 'remove', oldItem: oi, batch: findBatchFor(oi) }); });
  steps.forEach((st) => {
    if (st.type === 'match') {
      const delta = st.newItem.qty - st.oldItem.qty;
      if (delta < 0) {
        if (!st.batch) throw new Error('بچ «' + st.oldItem.name + '» در انبار یافت نشد');
        if (st.batch.qty + delta < 0) throw new Error('موجودی بچ ' + st.batch.batchNo + ' کافی نیست (بخشی فروخته شده است)');
      }
    } else if (st.type === 'remove') {
      if (!st.batch) throw new Error('بچ «' + st.oldItem.name + '» در انبار یافت نشد');
      if (st.batch.qty < st.oldItem.qty) throw new Error('موجودی بچ ' + st.oldItem.batchNo + ' کافی نیست (بخشی فروخته شده است)؛ حذف قلم ممکن نیست');
    }
  });
  const oldCalc = purchaseCalc(purchase);
  const newItems = [];
  steps.forEach((st) => {
    if (st.type === 'match') {
      const prod = findProduct(st.newItem.productId);
      const it = st.newItem;
      const delta = it.qty - st.oldItem.qty;
      if (st.batch) {
        st.batch.qty += delta;
        st.batch.cost = it.unitPrice;
        if (it.batchNo) st.batch.batchNo = it.batchNo;
        if (it.productionDate) st.batch.productionDate = it.productionDate;
        if (it.expiryDate) st.batch.expiryDate = it.expiryDate;
        if (it.warehouseId) st.batch.warehouseId = it.warehouseId;
      } else if (delta > 0) {
        prod.batches = prod.batches || [];
        prod.batches.push({ id: uid('B'), batchNo: it.batchNo || st.oldItem.batchNo, qty: delta, cost: it.unitPrice, productionDate: it.productionDate || todayISO(), expiryDate: it.expiryDate || '', warehouseId: it.warehouseId || defaultWarehouseId() });
      }
      if (delta !== 0) recordStockEvent(it.productId, 'ویرایش خرید', delta, 'اصلاح خرید ' + purchase.number);
      prod.purchasePrice = it.unitPrice;
      newItems.push({ productId: it.productId, name: prod.name, unit: prod.unit, qty: it.qty, unitPrice: it.unitPrice, batchNo: it.batchNo || st.oldItem.batchNo, productionDate: it.productionDate || '', expiryDate: it.expiryDate || '', warehouseId: it.warehouseId || batchWarehouseId(st.batch) });
    } else if (st.type === 'remove') {
      st.batch.qty -= st.oldItem.qty;
      recordStockEvent(st.oldItem.productId, 'ویرایش خرید', -st.oldItem.qty, 'حذف قلم از خرید ' + purchase.number);
    } else {
      const prod = findProduct(st.newItem.productId);
      const it = st.newItem;
      prod.batches = prod.batches || [];
      prod.batches.push({ id: uid('B'), batchNo: it.batchNo || ('B-' + Math.floor(Math.random() * 9000 + 1000)), qty: it.qty, cost: it.unitPrice, productionDate: it.productionDate || todayISO(), expiryDate: it.expiryDate || '', warehouseId: it.warehouseId || defaultWarehouseId() });
      prod.purchasePrice = it.unitPrice;
      recordStockEvent(it.productId, 'ویرایش خرید', it.qty, 'افزودن قلم به خرید ' + purchase.number);
      const nb = prod.batches[prod.batches.length - 1];
      newItems.push({ productId: it.productId, name: prod.name, unit: prod.unit, qty: it.qty, unitPrice: it.unitPrice, batchNo: nb.batchNo, productionDate: it.productionDate || '', expiryDate: it.expiryDate || '', warehouseId: nb.warehouseId || defaultWarehouseId() });
    }
  });
  purchase.supplierId = data.supplierId;
  purchase.supplierInvoice = data.supplierInvoice || '';
  purchase.date = data.date || purchase.date;
  purchase.shipping = Math.max(parseNum(data.shipping) || 0, 0);
  purchase.unloading = Math.max(parseNum(data.unloading) || 0, 0);
  if (data.vatApplies !== undefined) purchase.vatApplies = data.vatApplies !== false;
  purchase.vatRate = data.vatRate == null ? (purchase.vatRate ?? 10) : data.vatRate;
  purchase.items = newItems;
  const newCalc = purchaseCalc(purchase);
  const dG = newCalc.goods - oldCalc.goods, dV = newCalc.vat - oldCalc.vat, dS = newCalc.shipping - oldCalc.shipping, dU = newCalc.unloading - oldCalc.unloading, dT = newCalc.total - oldCalc.total;
  if (dG || dV || dS || dU || dT) {
    const lines = [];
    if (dG > 0) lines.push({ code: '1105', debit: dG }); else if (dG < 0) lines.push({ code: '1105', credit: -dG });
    if (dV > 0) lines.push({ code: '1107', debit: dV }); else if (dV < 0) lines.push({ code: '1107', credit: -dV });
    if (dS > 0) lines.push({ code: '5204', debit: dS }); else if (dS < 0) lines.push({ code: '5204', credit: -dS });
    if (dU > 0) lines.push({ code: '5207', debit: dU }); else if (dU < 0) lines.push({ code: '5207', credit: -dU });
    if (dT > 0) lines.push({ code: '2101', credit: dT }); else if (dT < 0) lines.push({ code: '2101', debit: -dT });
    postJournal(purchase.date, 'اصلاح خرید ' + purchase.number + ' — ' + sup.name, lines, 'اصلاح خرید ' + purchase.number);
  }
  saveState();
  return purchase;
}

/* ================= دریافت / پرداخت / هزینه ================= */
function recordReceipt(r) {
  if (!r || !(Number(r.amount) > 0)) throw new Error('مبلغ دریافت باید بیشتر از صفر باشد');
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
/* حذف رسید پرداخت (از جمله رسید چکیِ بدون رکورد چک — ثبت‌شده از فرم پرداخت) با خنثی‌سازی اسناد مالی:
   سند ثبت برعکس می‌شود و اگر رسید وصول شده باشد، سند وصولِ واقعیِ موجود در دفتر (با امضای خطوطش) پیدا و برعکس می‌شود؛
   بنابراین رسیدهای قدیمیِ وصول‌شده با هر دو مسیر (درست و نادرستِ گذشته) تمیز خنثی می‌شوند. رسیدِ متعلق به چک (fromChequeId) از این مسیر حذف نمی‌شود. */
function deleteReceipt(id) {
  const r = (state.receipts || []).find((x) => x.id === id);
  if (!r) throw new Error('پرداخت یافت نشد');
  if (r.fromChequeId) throw new Error('این پرداخت مربوط به یک چک است؛ آن را از بخش چک‌ها حذف کنید');
  const amt = r.amount || 0;
  if (amt > 0) {
    if (r.cleared && r.method === 'چک') {
      const near = (v) => Math.abs((v || 0) - amt) < 0.5;
      const sig = (j) => {
        if (!j || !Array.isArray(j.lines)) return false;
        const has = (code, isDebit) => j.lines.some((l) => l.code === code && near(isDebit ? l.debit : l.credit));
        return (has('1101', true) && has('1104', false)) || (has('2102', true) && has('1102', false));
      };
      const findClear = (needRef) => (state.journal || []).slice().reverse().find((j) => sig(j) && (!needRef || j.ref === 'وصول چک'));
      const cj = findClear(true) || findClear(false);
      const cl = cj ? cj.lines.map((l) => ({ code: l.code, debit: l.credit || 0, credit: l.debit || 0 })).filter((l) => l.debit || l.credit) : [];
      postJournal(todayISO(), 'حذف پرداخت — خنثی‌سازی وصول چک ' + money(amt) + (r.note ? ' — ' + r.note : ''), cl.length ? cl : [{ code: '1104', debit: amt }, { code: '1101', credit: amt }], r.note || 'حذف پرداخت');
    }
    if (r.type === 'customer') {
      const sale = r.saleId ? findSale(r.saleId) : null;
      const isReturn = sale && sale.kind === 'return';
      const lines = isReturn
        ? [{ code: methodAccount(r.method), debit: amt }, { code: '1103', credit: amt }]
        : [{ code: '1103', debit: amt }, { code: methodAccount(r.method), credit: amt }];
      postJournal(todayISO(), 'حذف رسید دریافتی ' + money(amt) + (r.note ? ' — ' + r.note : ''), lines, r.note || 'حذف پرداخت');
    } else {
      postJournal(todayISO(), 'حذف رسید پرداختی ' + money(amt) + (r.note ? ' — ' + r.note : ''), [{ code: '2101', credit: amt }, { code: methodAccountPayable(r.method), debit: amt }], r.note || 'حذف پرداخت');
    }
  }
  state.receipts = state.receipts.filter((x) => x.id !== id);
  saveState();
  return r;
}
function expenseCreditCode(e) {
  if (e.adjustment || e.accountCode === '5903' || e.accountCode === '5902') return '1105';
  return e.sourceAccount || methodAccountPayable(e.method);
}
function updateExpenseIncome(e, upd) {
  if (!e) throw new Error('سند هزینه یافت نشد');
  const oldAmt = e.amount || 0;
  if (oldAmt > 0) {
    if (e.kind === 'income') {
      postJournal(todayISO(), 'اصلاح سند درآمد ' + e.title, [{ code: e.accountCode, debit: oldAmt }, { code: e.sourceAccount || methodAccount(e.method), credit: oldAmt }], e.title, 'ثبت هزینه/درآمد');
    } else {
      postJournal(todayISO(), 'اصلاح سند هزینه ' + e.title, [{ code: expenseCreditCode(e), debit: oldAmt }, { code: e.accountCode, credit: oldAmt }], e.title, 'ثبت هزینه/درآمد');
    }
  }
  Object.assign(e, upd);
  const amt = e.amount || 0;
  if (amt > 0) {
    if (e.kind === 'income') {
      postJournal(e.date, e.title, [{ code: e.sourceAccount || methodAccount(e.method), debit: amt }, { code: e.accountCode, credit: amt }], e.title, 'ثبت هزینه/درآمد');
    } else {
      postJournal(e.date, e.title, [{ code: e.accountCode, debit: amt }, { code: expenseCreditCode(e), credit: amt }], e.title, 'ثبت هزینه/درآمد');
    }
  }
  saveState();
  return e;
}
function deleteExpenseIncome(id) {
  const e = (state.expenses || []).find((x) => x.id === id);
  if (!e) throw new Error('سند هزینه یافت نشد');
  const amt = e.amount || 0;
  if (amt > 0) {
    if (e.kind === 'income') {
      postJournal(todayISO(), 'حذف سند درآمد ' + e.title, [{ code: e.accountCode, debit: amt }, { code: e.sourceAccount || methodAccount(e.method), credit: amt }], e.title, 'ثبت هزینه/درآمد');
    } else {
      postJournal(todayISO(), 'حذف سند هزینه ' + e.title, [{ code: expenseCreditCode(e), debit: amt }, { code: e.accountCode, credit: amt }], e.title, 'ثبت هزینه/درآمد');
    }
  }
  state.expenses = state.expenses.filter((x) => x.id !== id);
  saveState();
  return e;
}
function recordExpense(data) {
  const e = Object.assign({ id: uid('E'), date: todayISO(), method: 'نقد', adjustment: false, title: 'هزینه', accountCode: '5904', amount: 0 }, data);
  state.expenses.push(e);
  if (e.adjustment || e.accountCode === '5903' || e.accountCode === '5902') {
    postJournal(e.date, e.title, [{ code: e.accountCode, debit: e.amount }, { code: '1105', credit: e.amount }], e.title, 'ثبت هزینه/درآمد');
  } else {
    postJournal(e.date, e.title, [{ code: e.accountCode, debit: e.amount }, { code: expenseCreditCode(e), credit: e.amount }], e.title, 'ثبت هزینه/درآمد');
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
      out.push({ key: 'stock:' + r.product.id, type: 'stock', title: 'موجودی کم: ' + r.product.name, desc: 'موجودی فعلی ' + faNum(r.stock) + ' ' + r.product.unit + ' (حداقل موجودی ' + faNum(r.product.minStock) + ')', link: '#/products' });
    } else if (r.suggested > 0 && !r.manual) {
      out.push({ key: 'reorder:' + r.product.id, type: 'reorder', title: 'پیشنهاد خرید: ' + r.product.name, desc: 'موجودی ' + faNum(r.stock) + ' و نقطه سفارش ' + faNum(Math.round(r.point)) + ' — پیشنهاد ' + faNum(r.suggested) + ' ' + r.product.unit, link: '#/reorder' });
    }
  });
  state.products.forEach((p) => {
    (p.batches || []).filter((b) => b.qty > 0 && b.expiryDate).forEach((b) => {
      const d = daysDiff(t, b.expiryDate);
      if (d < 0) out.push({ key: 'expiry:' + p.id + ':' + b.batchNo, type: 'expiry', title: 'منقضی شده: ' + p.name, desc: 'بچ ' + b.batchNo + ' — ' + faNum(b.qty) + ' ' + p.unit + '، انقضاء ' + fmtDate(b.expiryDate), link: '#/products' });
      else if (d <= 30) out.push({ key: 'expiry:' + p.id + ':' + b.batchNo, type: 'expiry', title: 'انقضای نزدیک: ' + p.name, desc: 'بچ ' + b.batchNo + ' — ' + faNum(b.qty) + ' ' + p.unit + '، ' + faNum(d) + ' روز مانده تا انقضاء (' + fmtDate(b.expiryDate) + ')', link: '#/products' });
    });
  });
  state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده').forEach((s) => {
    const rem = saleRemaining(s);
    if (rem > 0 && s.dueDate && s.dueDate < t) {
      const cust = (findCustomer(s.customerId) || {}).name || '';
      out.push({ key: 'overdue:' + s.id, type: 'overdue', title: 'مطالبه سررسیدگذشته — فاکتور ' + s.number, desc: cust + ' — مانده ' + money(rem) + '، سررسید ' + fmtDate(s.dueDate), link: '#/sales/' + s.id });
    }
  });
  state.receipts.filter((r) => r.type === 'customer' && r.method === 'چک' && !r.cleared && r.chequeDue).forEach((r) => {
    const d = daysDiff(t, r.chequeDue);
    if (d <= 7) {
      const cust = (findCustomer(r.partyId) || {}).name || '';
      out.push({ key: 'cheque:' + (r.id || ((r.partyId || '') + ':' + r.amount + ':' + r.chequeDue)), type: 'cheque', title: (d < 0 ? 'چک سررسید گذشته' : 'چک در راه: ') + money(r.amount), desc: cust + ' — سررسید ' + fmtDate(r.chequeDue), link: '#/cash' });
    }
  });
  // هشدارهای ماژول باغ: پیگیری‌های عقب‌افتاده، عملیات عقب‌افتاده و نسخه‌های در انتظار تأیید (مدیر)
  if (typeof farmIsOverdue === 'function' && (!state.farmSettings || state.farmSettings.notifyOverdue !== false)) {
    (state.visits || []).filter((v) => farmIsOverdue(v)).forEach((v) => {
      const fm = (state.farms || []).find((x) => x.id === v.farmId);
      out.push({ key: 'farmfup:' + v.id, type: 'farm', title: 'پیگیری بازدید عقب افتاده: ' + (fm ? fm.name : (v.farmName || 'باغ')), desc: 'مهلت مراجعه بعدی ' + fmtDate(v.nextVisitDate) + ' گذشته است' + (v.expert ? ' — کارشناس: ' + v.expert : ''), link: '#/visits/' + v.id });
    });
    (state.farmTasks || []).filter((x) => typeof farmTaskOverdue === 'function' && farmTaskOverdue(x)).forEach((x) => {
      out.push({ key: 'farmtask:' + x.id, type: 'farm', title: 'عملیات عقب‌افتاده: ' + (x.type || 'عملیات کشاورزی'), desc: 'مهلت ' + fmtDate(x.dueDate) + (x.assignee ? ' — مسئول: ' + x.assignee : ''), link: '#/farm/tasks' });
    });
    if (typeof farmCurrentRole === 'function' && farmCurrentRole() === 'مدیر') {
      const pend = (state.prescriptions || []).filter((r) => r.status === 'در انتظار تأیید');
      if (pend.length) out.push({ key: 'farmrx:pending', type: 'farm', title: 'نسخه کارشناسی در انتظار تأیید: ' + faNum(pend.length) + ' مورد', desc: 'نسخه‌های جدید منتظر بررسی و تأیید مدیر هستند', link: '#/prescriptions' });
    }
  }
  // هشدار پشتیبان فقط وقتی داده‌ای برای از دست دادن هست؛ در حالت خام (بدون هیچ رکوردی) نمایش داده نمی‌شود
  const hasAnyData = ['products', 'customers', 'suppliers', 'sales', 'purchases', 'receipts', 'expenses', 'journal', 'banks', 'cheques', 'assets', 'visits'].some((k) => Array.isArray(state[k]) && state[k].length > 0);
  if (backupOverdue() && hasAnyData) {
    const lastB = lastBackupISO();
    out.push({ key: 'backup', type: 'backup', title: 'پشتیبان‌گیری انجام نشده است', desc: lastB ? ('آخرین پشتیبان ' + fmtDate(lastB.slice(0, 10)) + ' بوده و بیش از ۷ روز گذشته است') : 'هنوز هیچ پشتیبانی تهیه نشده است؛ برای حفظ اطلاعات همین حالا نسخه پشتیبان بگیرید', link: '#/settings/backup' });
  }
  return out;
}

/* اعلان‌ها: دیده‌شده / ردشده / صدا — کلید هر هشدار در alertsList مشخص می‌شود */
function pruneNotifKeys(curKeys) {
  const cur = new Set(curKeys);
  let changed = false;
  ['notifSeen', 'notifDismissed'].forEach((f) => {
    const arr = Array.isArray(state[f]) ? state[f] : [];
    const kept = arr.filter((k) => cur.has(k));
    if (kept.length !== arr.length) { state[f] = kept; changed = true; }
  });
  if (changed) saveState();
}
function visibleAlerts() {
  const all = alertsList();
  pruneNotifKeys(all.map((a) => a.key));
  const dis = new Set(state.notifDismissed || []);
  return all.filter((a) => !dis.has(a.key));
}
function unseenAlertCount() {
  const all = alertsList();
  pruneNotifKeys(all.map((a) => a.key));
  const seen = new Set(state.notifSeen || []);
  const dis = new Set(state.notifDismissed || []);
  return all.filter((a) => !seen.has(a.key) && !dis.has(a.key)).length;
}
function markAlertsSeen() {
  const keys = visibleAlerts().map((a) => a.key);
  state.notifSeen = [...new Set([...(state.notifSeen || []), ...keys])];
  saveState();
}
function dismissAlert(key) {
  if (!key) return;
  state.notifDismissed = [...new Set([...(state.notifDismissed || []), key])];
  saveState();
}
function dismissAllAlerts() {
  const keys = visibleAlerts().map((a) => a.key);
  state.notifDismissed = [...new Set([...(state.notifDismissed || []), ...keys])];
  saveState();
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
/* فهرست بانک‌های ازپیش‌تعریف‌شده: لوگوها در assets/banks/<key>.jpg */
const BANKS_CATALOG = [
  { key: 'pasargad', name: 'بانک پاسارگاد' },
  { key: 'ansar', name: 'بانک انصار' },
  { key: 'day', name: 'بانک دی' },
  { key: 'khavarmiyaneh', name: 'بانک خاورمیانه' },
  { key: 'meli', name: 'بانک ملی ایران' },
  { key: 'saderat', name: 'بانک صادرات ایران' },
  { key: 'saman', name: 'بانک سامان' },
  { key: 'shahr', name: 'بانک شهر' },
  { key: 'tejarat', name: 'بانک تجارت' },
  { key: 'maskan', name: 'بانک مسکن' },
  { key: 'mellat', name: 'بانک ملت' },
  { key: 'parsian', name: 'بانک پارسیان' },
  { key: 'ayandeh', name: 'بانک آینده' },
  { key: 'gardeshgari', name: 'بانک گردشگری' },
  { key: 'iranzamin', name: 'بانک ایران زمین' },
  { key: 'mehriran', name: 'بانک قرض‌الحسنه مهر ایران' },
  { key: 'refah', name: 'بانک رفاه کارگران' },
  { key: 'resalat', name: 'بانک قرض‌الحسنه رسالت' },
  { key: 'sarmaye', name: 'بانک سرمایه' },
  { key: 'sepah', name: 'بانک سپه' },
  { key: 'melal', name: 'مؤسسه اعتباری ملل' },
  { key: 'noor', name: 'مؤسسه اعتباری نور' },
  { key: 'tosee-taavon', name: 'بانک توسعه تعاون' },
  { key: 'ghavamin', name: 'بانک قوامین' },
  { key: 'export-development', name: 'بانک توسعه صادرات ایران' },
  { key: 'keshavarzi', name: 'بانک کشاورزی' },
  { key: 'hekmat', name: 'بانک حکمت ایرانیان' },
  { key: 'blu', name: 'بلوبانک' },
  { key: 'eghtesad-novin', name: 'بانک اقتصاد نوین' },
  { key: 'karafarin', name: 'بانک کارآفرین' },
  { key: 'postbank', name: 'پست بانک ایران' },
  { key: 'sm', name: 'بانک صنعت و معدن' },
  { key: 'sina', name: 'بانک سینا' },
];
function normalizeBankName(s) {
  return String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .replace(/بانک/g, ' ').replace(/مؤسسه/g, ' ').replace(/موسسه/g, ' ')
    .replace(/اعتباری/g, ' ').replace(/قرض‌الحسنه/g, ' ').replace(/قرض الحسنه/g, ' ')
    .replace(/[^؀-ۿ0-9]/g, '');
}
function bankCatalogMatch(name) {
  const q = normalizeBankName(name);
  if (!q) return null;
  for (const c of BANKS_CATALOG) if (normalizeBankName(c.name) === q) return c;
  if (q.length >= 3) for (const c of BANKS_CATALOG) { const cn = normalizeBankName(c.name); if (cn.includes(q) || q.includes(cn)) return c; }
  return null;
}
function bankLogoKey(bank) {
  if (!bank) return '';
  if (bank.logoKey) return bank.logoKey;
  const m = bankCatalogMatch(bank.bankName || bank.name || '');
  return m ? m.key : '';
}
function normCardNo(s) { return toEnDigits(String(s || '')).replace(/[^0-9]/g, '').slice(0, 19); }
function fmtCardNo(s) { const d = normCardNo(s); return (d.match(/.{1,4}/g) || []).join(' '); }
function normCardExpiry(s) {
  const raw = toEnDigits(String(s || '')).trim();
  const d = raw.replace(/[^0-9]/g, '');
  if (!d) return '';
  let y, m;
  if (d.length === 6) { y = d.slice(0, 4); m = d.slice(4, 6); }
  else if (d.length === 5) { y = d.slice(0, 4); m = d.slice(4).padStart(2, '0'); }
  else if (d.length === 4) { m = d.slice(0, 2); y = '14' + d.slice(2, 4); }
  else return raw;
  const mi = parseInt(m, 10);
  if (!(mi >= 1 && mi <= 12)) return raw;
  return y + '/' + String(mi).padStart(2, '0');
}
function cardExpiryInfo(s) {
  const n = normCardExpiry(s);
  const mm = /^(\d{4})\/(\d{2})$/.exec(n);
  if (!mm) return null;
  const diff = ((+mm[1]) * 12 + (+mm[2])) - (jalaliParts().jy * 12 + jalaliParts().jm);
  return { text: n, monthsLeft: diff, expired: diff < 0, expiringSoon: diff >= 0 && diff <= 2 };
}
function createBank(data) {


  let code = data.code || '';
  if (!code) {
    let n = 1;
    while (state.customAccounts['1102' + n] || state.banks.some((b) => b.code === '1102' + n)) n++;
    code = '1102' + n;
  }
  const bank = { id: uid('bank'), name: data.name, bankName: data.bankName, accountNo: data.accountNo || '', code, logoKey: data.logoKey || '', cardNo: normCardNo(data.cardNo), cardExpiry: normCardExpiry(data.cardExpiry) };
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
function updateBank(id, upd) {
  const bank = (state.banks || []).find((b) => b.id === id);
  if (!bank) throw new Error('حساب بانکی یافت نشد');
  if (upd.bankName !== undefined) bank.bankName = String(upd.bankName || '').trim();
  if (upd.name !== undefined) bank.name = String(upd.name || '').trim() || ('حساب ' + (bank.bankName || ''));
  if (upd.accountNo !== undefined) bank.accountNo = String(upd.accountNo || '').trim();
  if (upd.cardNo !== undefined) bank.cardNo = normCardNo(upd.cardNo);
  if (upd.cardExpiry !== undefined) bank.cardExpiry = normCardExpiry(upd.cardExpiry);

  if (upd.logoKey !== undefined) bank.logoKey = upd.logoKey;
  else if (upd.bankName !== undefined) bank.logoKey = (bankCatalogMatch(bank.bankName) || {}).key || '';

  if (bank.code && state.customAccounts && state.customAccounts[bank.code]) {
    state.customAccounts[bank.code].name = 'بانک ' + (bank.bankName || bank.name || '');
  }
  saveState();
  return bank;
}
function deleteBank(id) {
  const bank = (state.banks || []).find((b) => b.id === id);
  if (!bank) throw new Error('حساب بانکی یافت نشد');
  const hasJournal = (state.journal || []).some((j) => (j.lines || []).some((l) => l.code === bank.code));
  if (hasJournal) throw new Error('این حساب بانکی گردش (سند حسابداری) دارد و قابل حذف نیست؛ می‌توانید مشخصاتش را ویرایش کنید');
  state.banks = state.banks.filter((b) => b.id !== id);
  if (bank.code && bank.code !== '1102' && state.customAccounts) delete state.customAccounts[bank.code];
  saveState();
  return true;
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
    { name: 'آب، برق، گاز', code: '5203' }, { name: 'حمل‌ونقل', code: '5204' }, { name: 'هزینه تخلیه و بارگیری', code: '5207' }, { name: 'تبلیغات', code: '5205' },
    { name: 'لوازم اداری', code: '5206' }, { name: 'کارمزد بانکی', code: '5301' }, { name: 'بهره وام', code: '5302' },
    { name: 'چک برگشتی', code: '5303' }, { name: 'استهلاک', code: '5901' }, { name: 'ضایعات انبار', code: '5902' },
    { name: 'اختلافات موجودی', code: '5903' },
  ];
  const income = [
    { name: 'سایر درآمدها', code: '4201' }, { name: 'درآمد حمل و خدمات', code: '4201' }, { name: 'درآمد مشاوره و بازدید', code: '4202' }, { name: 'درآمد تخلیه و بارگیری', code: '4203' },
  ];
  const base = kind === 'income' ? income : expense;
  return base.concat((state.customCategories || []).filter((c) => c.kind === kind));
}
function recordIncome(data) {
  const e = Object.assign({ id: uid('E'), kind: 'income', date: todayISO(), method: 'نقد', title: 'درآمد جانبی', accountCode: '4201', amount: 0 }, data, { kind: 'income' });
  state.expenses.push(e);
  postJournal(e.date, e.title, [
    { code: e.sourceAccount || methodAccount(e.method), debit: e.amount }, { code: e.accountCode, credit: e.amount },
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
    refundAmount: Math.round(opts.refund || 0), refundMethod: opts.refundMethod || 'نقد', note: opts.note || '', reason: opts.reason || 'سایر',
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

/* ================= فاز ۳: چک‌ها، باشگاه مشتریان، هوش انبار، رویداد انبار ================= */
function nowTimeStr() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function recordStockEvent(productId, kind, delta, ref) {
  const prod = findProduct(productId);
  if (!prod) return;
  if (!state.stockEvents) state.stockEvents = [];
  const after = productStock(prod);
  state.stockEvents.push({
    id: uid('SE'), productId, name: prod.name, date: todayISO(), time: nowTimeStr(),
    by: (state.user && state.user.name) || 'مدیر', kind, delta, before: after - delta, after, ref: ref || '',
  });
}
/* ---- چک‌ها: ثبت مستقل؛ اثر مالی هنگام وصول/برگشت ---- */
/* رسید پرداخت تأمین‌کننده برای چک پرداختیِ وصل به تأمین‌کننده:
   سند GL خودِ چک (2101/2102) را createCheque/setChequeStatus می‌زند؛ این رسید فقط سطح اسناد است
   (بدون سند دوبل) تا ماندهٔ تأمین‌کننده (خریدها − رسیدها) هم‌زمان با صدور چک به‌روز شود.
   برگشت/ابطال چک رسید را حذف می‌کند و مانده برمی‌گردد. */
function chequeSupplierReceipt(ch) {
  if (!ch || ch.kind !== 'پرداختی' || ch.partyType !== 'supplier' || !ch.partyId) return null;
  if (ch.status === 'برگشت-خورده' || ch.status === 'ابطال') return null;
  let rec = ch.receiptId ? state.receipts.find((r) => r.id === ch.receiptId) : null;
  if (rec) {
    rec.amount = ch.amount; rec.date = ch.date || rec.date; rec.chequeDue = ch.dueDate || ''; rec.partyId = ch.partyId;
    return rec;
  }
  rec = {
    id: uid('RC'), type: 'supplier', partyId: ch.partyId, amount: ch.amount, date: ch.date || todayISO(),
    method: 'چک', note: 'پرداخت با چک شماره ' + ch.number, saleId: '', purchaseId: ch.refId || '',
    chequeDue: ch.dueDate || '', cleared: false, fromChequeId: ch.id,
  };
  state.receipts.push(rec);
  ch.receiptId = rec.id;
  return rec;
}
function removeChequeSupplierReceipt(ch) {
  if (!ch || !ch.receiptId) return;
  state.receipts = state.receipts.filter((r) => r.id !== ch.receiptId);
  ch.receiptId = '';
}
function createCheque(data) {
  const ch = Object.assign({
    id: uid('CH'), kind: 'دریافتی', partyType: 'manual', partyId: '', partyName: '',
    bank: '', number: '', amount: 0, date: todayISO(), dueDate: '', status: 'در انتظار', refId: '', note: '', posted: false,
    sayadId: '', issuerFirst: '', issuerLast: '',
  }, data);
  if (!ch.partyName && ch.partyId) {
    const party = ch.partyType === 'customer' ? findCustomer(ch.partyId) : findSupplier(ch.partyId);
    ch.partyName = party ? party.name : '';
  }
  state.cheques.push(ch);
  // سند ثبت چک: دریافتی وصل به فاکتور -> 1103؛ دستی -> پیش‌دریافت 2104. پرداختی وصل به خرید -> 2101؛ دستی -> پیش‌پرداخت 1106
  if (ch.kind === 'دریافتی') {
    const creditCode = ch.refId ? '1103' : '2104';
    postJournal(ch.date, 'ثبت چک دریافتی ' + ch.number + ' — ' + ch.partyName, [{ code: '1104', debit: ch.amount }, { code: creditCode, credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    ch.posted = true; ch.postedCredit = creditCode;
  } else {
    const debitCode = ch.refId ? '2101' : (ch.partyType === 'supplier' ? '2101' : '1106');
    postJournal(ch.date, 'ثبت چک پرداختی ' + ch.number + ' — ' + ch.partyName, [{ code: debitCode, debit: ch.amount }, { code: '2102', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    ch.posted = true; ch.postedCredit = debitCode;
  }
  chequeSupplierReceipt(ch);
  saveState();
  return ch;
}
function setChequeStatus(id, status) {
  const ch = (state.cheques || []).find((c2) => c2.id === id);
  if (!ch) throw new Error('چک یافت نشد');
  if (status === 'وصول‌شده') {
    if (ch.kind === 'دریافتی') {
      postJournal(todayISO(), 'وصول چک دریافتی ' + ch.number + ' — ' + ch.partyName, [{ code: '1101', debit: ch.amount }, { code: '1104', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    } else {
      postJournal(todayISO(), 'پرداخت چک ' + ch.number + ' از بانک — ' + ch.partyName, [{ code: '2102', debit: ch.amount }, { code: '1102', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    }
    ch.status = 'وصول‌شده'; ch.settledDate = todayISO();
    chequeSupplierReceipt(ch);
  } else if (status === 'برگشت-خورده') {
    if (ch.kind === 'دریافتی') {
      const backCode = ch.postedCredit && ch.postedCredit !== '1103' ? '2104' : '1103';
      postJournal(todayISO(), 'برگشت چک دریافتی ' + ch.number + ' — ' + ch.partyName, [{ code: backCode, debit: ch.amount }, { code: '1104', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    } else {
      postJournal(todayISO(), 'برگشت چک پرداختی ' + ch.number + ' — ' + ch.partyName, [{ code: '2102', debit: ch.amount }, { code: ch.postedCredit === '2101' ? '2101' : '1106', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    }
    removeChequeSupplierReceipt(ch);
    ch.status = 'برگشت-خورده'; ch.settledDate = todayISO();
  } else if (status === 'ابطال') {
    if (ch.posted) {
      const lines = ch.kind === 'دریافتی'
        ? [{ code: ch.postedCredit || '2104', debit: ch.amount }, { code: '1104', credit: ch.amount }]
        : [{ code: '2102', debit: ch.amount }, { code: ch.postedCredit || '1106', credit: ch.amount }];
      postJournal(todayISO(), 'ابطال چک ' + ch.number + ' — ' + ch.partyName, lines, 'چک ' + ch.number, 'چک‌ها');
      ch.posted = false;
    }
    removeChequeSupplierReceipt(ch);
    ch.status = 'ابطال'; ch.settledDate = todayISO();
  } else if (status === 'در جریان' || status === 'در انتظار') {
    // در جریان: چک صادر و در گردش است؛ برای پرداختیِ متصل به تأمین‌کننده مبلغ از بدهی کم می‌شود (رسید همگام می‌شود، سند GL تازه‌ای نیست)
    ch.status = status;
    chequeSupplierReceipt(ch);
  } else {
    ch.status = status;
  }
  saveState();
  return ch;
}
/* ویرایش چک (از جمله وصول‌شده) با اصلاح خودکار اسناد مالی:
   اگر مبلغ/نوع/طرف حساب/بابت عوض شده باشد و سند ثبت زنده باشد، اسناد قبلی (وصول و ثبت) برعکس و با مقادیر جدید از نو ثبت می‌شوند تا دفتر کل همیشه با مبلغ فعلی چک جور باشد. وضعیت و تاریخ وصول دست‌نخورده می‌مانند. */
function updateCheque(ch, upd) {
  if (!ch) throw new Error('چک یافت نشد');
  const finChanged = upd.amount !== ch.amount || upd.kind !== ch.kind || upd.partyType !== ch.partyType || upd.partyId !== ch.partyId || (upd.refId || '') !== (ch.refId || '');
  const wasCleared = ch.status === 'وصول‌شده';
  const issuanceLive = ch.posted && ch.status !== 'برگشت-خورده' && ch.status !== 'ابطال';
  const doGL = finChanged && (issuanceLive || wasCleared) && (ch.amount > 0);
  if (doGL) {
    const oldAmt = ch.amount;
    if (wasCleared) {
      if (ch.kind === 'دریافتی') postJournal(todayISO(), 'اصلاح چک وصول‌شده ' + ch.number + ' — ' + ch.partyName, [{ code: '1104', debit: oldAmt }, { code: '1101', credit: oldAmt }], 'چک ' + ch.number, 'چک‌ها');
      else postJournal(todayISO(), 'اصلاح چک وصول‌شده ' + ch.number + ' — ' + ch.partyName, [{ code: '2102', credit: oldAmt }, { code: '1102', debit: oldAmt }], 'چک ' + ch.number, 'چک‌ها');
    }
    if (issuanceLive) {
      const rlines = ch.kind === 'دریافتی'
        ? [{ code: ch.postedCredit || '2104', debit: oldAmt }, { code: '1104', credit: oldAmt }]
        : [{ code: '2102', debit: oldAmt }, { code: ch.postedCredit || '1106', credit: oldAmt }];
      postJournal(todayISO(), 'اصلاح ثبت چک ' + ch.number + ' — ' + ch.partyName, rlines, 'چک ' + ch.number, 'چک‌ها');
    }
  }
  Object.assign(ch, upd);
  if (doGL) {
    if (ch.kind === 'دریافتی') {
      const creditCode = ch.refId ? '1103' : '2104';
      postJournal(ch.date, 'ثبت چک دریافتی ' + ch.number + ' — ' + ch.partyName, [{ code: '1104', debit: ch.amount }, { code: creditCode, credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
      ch.posted = true; ch.postedCredit = creditCode;
    } else {
      const debitCode = ch.refId ? '2101' : (ch.partyType === 'supplier' ? '2101' : '1106');
      postJournal(ch.date, 'ثبت چک پرداختی ' + ch.number + ' — ' + ch.partyName, [{ code: debitCode, debit: ch.amount }, { code: '2102', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
      ch.posted = true; ch.postedCredit = debitCode;
    }
    if (wasCleared) {
      if (ch.kind === 'دریافتی') postJournal(todayISO(), 'وصول چک دریافتی ' + ch.number + ' — ' + ch.partyName, [{ code: '1101', debit: ch.amount }, { code: '1104', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
      else postJournal(todayISO(), 'پرداخت چک ' + ch.number + ' از بانک — ' + ch.partyName, [{ code: '2102', debit: ch.amount }, { code: '1102', credit: ch.amount }], 'چک ' + ch.number, 'چک‌ها');
    }
  }
  if (ch.kind === 'پرداختی' && ch.partyType === 'supplier' && ch.partyId && ch.status !== 'برگشت-خورده' && ch.status !== 'ابطال') chequeSupplierReceipt(ch);
  else removeChequeSupplierReceipt(ch);
  saveState();
  return ch;
}
/* حذف چک (از جمله وصول‌شده) با خنثی‌سازی کامل اثرات مالی:
   سند وصول برگردانده می‌شود، سند ثبت اولیه (اگر هنوز زنده است) خنثی می‌شود، رسید تأمین‌کننده حذف و مانده برمی‌گردد. */
function deleteCheque(id) {
  const ch = (state.cheques || []).find((c2) => c2.id === id);
  if (!ch) throw new Error('چک یافت نشد');
  const amt = ch.amount || 0;
  if (amt > 0) {
    if (ch.status === 'وصول‌شده') {
      if (ch.kind === 'دریافتی') {
        postJournal(todayISO(), 'حذف چک دریافتی وصول‌شده ' + ch.number + ' — ' + ch.partyName, [{ code: '1104', debit: amt }, { code: '1101', credit: amt }], 'چک ' + ch.number, 'چک‌ها');
      } else {
        postJournal(todayISO(), 'حذف چک پرداختی وصول‌شده ' + ch.number + ' — ' + ch.partyName, [{ code: '2102', credit: amt }, { code: '1102', debit: amt }], 'چک ' + ch.number, 'چک‌ها');
      }
    }
    const issuanceLive = ch.posted && ch.status !== 'برگشت-خورده' && ch.status !== 'ابطال';
    if (issuanceLive) {
      const lines = ch.kind === 'دریافتی'
        ? [{ code: ch.postedCredit || '2104', debit: amt }, { code: '1104', credit: amt }]
        : [{ code: '2102', debit: amt }, { code: ch.postedCredit || '1106', credit: amt }];
      postJournal(todayISO(), 'حذف چک ' + ch.number + ' — ' + ch.partyName, lines, 'چک ' + ch.number, 'چک‌ها');
    }
  }
  removeChequeSupplierReceipt(ch);
  state.cheques = state.cheques.filter((c2) => c2.id !== id);
  saveState();
  return ch;
}
function chequeTotals() {
  const all = state.cheques || [];
  const inAll = all.filter((c2) => c2.kind === 'دریافتی' && (c2.status === 'در انتظار' || c2.status === 'در جریان'));
  const outAll = all.filter((c2) => c2.kind === 'پرداختی' && (c2.status === 'در انتظار' || c2.status === 'در جریان'));
  const weekStart = addDaysISO(-7);
  return {
    inTotal: inAll.reduce((a, c2) => a + c2.amount, 0),
    outTotal: outAll.reduce((a, c2) => a + c2.amount, 0),
    inCount: inAll.length, outCount: outAll.length,
    thisWeek: all.filter((c2) => c2.dueDate && c2.dueDate >= weekStart && c2.dueDate <= addDaysISO(7) && (c2.status === 'در انتظار' || c2.status === 'در جریان')).length,
    overdue: all.filter((c2) => c2.dueDate && c2.dueDate < todayISO() && (c2.status === 'در انتظار' || c2.status === 'در جریان')).length,
  };
}
/* ---- باشگاه مشتریان ---- */
function defaultClubLevels() {
  return [
    { id: 'cl1', name: 'سطح پایه', minPoints: 0, discountPercent: 0 },
    { id: 'cl2', name: 'مشتری نقره‌ای', minPoints: 100, discountPercent: 2 },
    { id: 'cl3', name: 'مشتری طلایی', minPoints: 500, discountPercent: 5 },
  ];
}
function defaultClubRules() {
  return [
    { id: 'cr1', title: 'امتیاز خرید', kind: 'هر ۱۰۰ هزار تومان خرید', perAmount: 100000, points: 1, active: true },
    { id: 'cr2', title: 'امتیاز پرداخت نقدی', kind: 'هر ۱۰۰ هزار تومان پرداخت نقدی/کارت', perAmount: 100000, points: 1, active: true },
  ];
}
function clubPointsForCustomer(cid) {
  let pts = 0;
  const rules = (state.clubRules || []).filter((r) => r.active);
  const purchaseBase = state.sales.filter((s) => s.customerId === cid && s.status === 'تأییدشده' && s.kind === 'sale')
    .reduce((a, s) => a + saleCalc(s).revenue, 0);
  const cashBase = state.receipts.filter((r) => r.type === 'customer' && r.partyId === cid && r.method !== 'چک')
    .reduce((a, r) => a + r.amount, 0);
  rules.forEach((r) => {
    const base = r.kind.includes('پرداخت') ? cashBase : purchaseBase;
    pts += Math.floor(base / (r.perAmount || 100000)) * (r.points || 1);
  });
  return pts;
}
function clubSettings() {
  const d = { pointValueToman: 1000, referralBonusPoints: 50 };
  const s2 = (state && state.clubSettings && typeof state.clubSettings === 'object') ? state.clubSettings : {};
  return { pointValueToman: (+s2.pointValueToman || d.pointValueToman), referralBonusPoints: (+s2.referralBonusPoints || d.referralBonusPoints) };
}
function clubEarnedPoints(cid) {
  // مجموع امتیاز کسب‌شده در عمر رابطه: خرید/پرداخت (محاسباتی) + پاداش معرفی (ذخیره‌شده)
  return clubPointsForCustomer(cid) + (((findCustomer(cid) || {}).clubBonus) || 0);
}
function clubAvailablePoints(cid) {
  // امتیاز قابل خرج‌کردن در خرید بعدی = کسب‌شده − مصرف‌شده
  const c = findCustomer(cid);
  if (!c) return 0;
  return Math.max(0, clubPointsForCustomer(cid) + (c.clubBonus || 0) - (c.clubRedeemed || 0));
}
function clubLevelForCustomer(cid) {
  const pts = clubEarnedPoints(cid);
  const levels = (state.clubLevels || []).slice().sort((a, b) => b.minPoints - a.minPoints);
  return levels.find((l) => pts >= l.minPoints) || null;
}
/* ---- هوش انبار ---- */
function inventoryValueAt(isoDate) {
  // مانده حساب 1105 تا تاریخ مشخص از روی دفتر
  let bal = 0;
  state.journal.forEach((j) => {
    if (isoDate && j.date > isoDate) return;
    j.lines.forEach((l) => { if (l.code === '1105') bal += (l.debit || 0) - (l.credit || 0); });
  });
  return bal;
}
function warehouseKPIs(preset, stagnationDays) {
  const rd = rangeDates(preset, {});
  const stagn = stagnationDays || 90;
  const stockValue = state.products.reduce((a, p) => a + batchCostValue(p), 0);
  // بهای فروش‌رفته دوره از دفتر (5101 خالص)
  let cogs = 0, wasteCost = 0, purchIn = 0;
  state.journal.forEach((j) => {
    const inR = j.date >= rd.from && j.date <= rd.to;
    j.lines.forEach((l) => {
      if (!inR) return;
      if (l.code === '5101') cogs += l.debit || 0;
      if (l.code === '5102') cogs -= l.debit || 0;
      if (l.code === '5902') wasteCost += l.debit || 0;
      if (l.code === '1105' && l.debit) purchIn += l.debit;
    });
  });
  const beforeValue = inventoryValueAt(addDaysISO(-1, rd.from));
  const avgValue = (beforeValue + stockValue) / 2;
  const turnover = avgValue > 0 ? cogs / avgValue : 0;
  // کالای راکد: آخرین فروش قدیمی‌تر از آستانه یا بدون فروش
  const lastSaleDate = (pid) => {
    const ss = state.sales.filter((s) => s.status === 'تأییدشده' && s.kind === 'sale' && s.items.some((i) => i.productId === pid)).map((s) => s.date).sort();
    return ss.length ? ss[ss.length - 1] : '';
  };
  const stagnant = state.products.filter((p) => {
    const ls = lastSaleDate(p.id);
    return !ls || daysDiff(ls, todayISO()) > stagn;
  });
  const stagnantValue = stagnant.filter((p) => productStock(p) > 0).reduce((a, p) => a + batchCostValue(p), 0);
  const zeroStock = state.products.filter((p) => productStock(p) <= 0).length;
  const shortageRate = state.products.length ? (zeroStock / state.products.length) * 100 : 0;
  // نرخ ضایعات: (ضایعات 5902) نسبت به فروش دوره
  let salesRev = 0;
  state.sales.filter((s) => s.status === 'تأییدشده' && s.date >= rd.from && s.date <= rd.to).forEach((s) => {
    salesRev += s.kind === 'return' ? -saleCalc(s).revenue : saleCalc(s).revenue;
  });
  const wasteRate = salesRev > 0 ? (wasteCost / salesRev) * 100 : 0;
  // دقت موجودی از آخرین انبارگردانی
  const counts = (state.stockCounts || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const lastCount = counts[0] || null;
  let accuracy = null;
  if (lastCount) {
    const totBook = lastCount.lines.reduce((a, l) => a + Math.abs(l.bookQty || 0), 0);
    const totDiff = lastCount.lines.reduce((a, l) => a + Math.abs((l.actualQty || 0) - (l.bookQty || 0)), 0);
    accuracy = totBook > 0 ? Math.max(0, 100 - (totDiff / totBook) * 100) : 100;
  }
  // برآورد فروش ازدست‌رفته از کسری: ارزش فروش اخیر کالاهای ناموجود در بازه
  let lostSales = 0;
  state.sales.filter((s) => s.status === 'تأییدشده' && s.kind === 'sale' && s.date >= rd.from && s.date <= rd.to).forEach((s) => {
    s.items.forEach((i) => {
      const p = findProduct(i.productId);
      if (p && productStock(p) <= 0) lostSales += (i.unitPrice || 0);
    });
  });
  return {
    period: rd, stockValue, beforeValue, cogs, turnover, wasteCost, wasteRate, salesRev,
    stagnantCount: stagnant.filter((p) => productStock(p) > 0).length, stagnantTotal: stagnant.length,
    stagnantValue, stagnantShare: stockValue > 0 ? (stagnantValue / stockValue) * 100 : 0,
    zeroStock, totalProducts: state.products.length, shortageRate,
    accuracy, lastCount, lostSales, purchIn,
  };
}
function warehouseTrend6m() {
  // روند ۶ ماه جلالی اخیر: گردش ماهانه و ارزش پایان ماه (از دفتر)
  const months = [];
  const cur = jalaliParts(todayISO());
  for (let k = 5; k >= 0; k--) {
    let jy = cur.jy, jm = cur.jm - k;
    while (jm <= 0) { jm += 12; jy -= 1; }
    // اول و آخر ماه جلالی
    let first = todayISO();
    // پیدا کردن روز اول ماه با جستجوی ساده از امروز به عقب/جلو
    const base = todayISO();
    // شروع ماه: گام به عقب تا روز ۱
    let d = base;
    for (let i = 0; i < 40; i++) {
      const p = jalaliParts(d);
      if (p.jm === jm && p.jy === jy && p.jd === 1) break;
      // جهت حرکت: اگر ماه هدف عقب‌تر است عقب برو، جلوتر برو
      const diff = (p.jy - jy) * 12 + (p.jm - jm);
      if (diff > 0) d = addDaysISO(-1, d);
      else if (diff < 0) d = addDaysISO(1, d);
      else { if (p.jd > 1) d = addDaysISO(-1, d); else break; }
    }
    first = d;
    let last = first;
    for (let i = 0; i < 32; i++) {
      const nx = addDaysISO(1, last);
      const p = jalaliParts(nx);
      if (p.jm !== jm || p.jy !== jy) break;
      last = nx;
    }
    let cogsM = 0;
    state.journal.forEach((j) => {
      if (j.date < first || j.date > last) return;
      j.lines.forEach((l) => {
        if (l.code === '5101') cogsM += l.debit || 0;
        if (l.code === '5102') cogsM -= l.debit || 0;
      });
    });
    const valEnd = inventoryValueAt(last);
    const t = turnoverOf(cogsM, valEnd);
    months.push({ jy, jm, label: MONTH_NAMES_J[jm - 1] + ' ' + faYear(jy), from: first, to: last, cogs: cogsM, value: valEnd, turnover: t });
  }
  return months;
}
function turnoverOf(cogs, value) { return value > 0 ? cogs / value : 0; }
function adjustBatch(productId, batchNo, delta, reason) {
  // تعدیل مستقیم یک بچ: مقدار مثبت = موجودی بیشتر از دفتر پیدا شده، منفی = کسری/ضایعات
  const p = findProduct(productId);
  if (!p) return null;
  const b = (p.batches || []).find((x) => x.batchNo === batchNo || x.id === batchNo);
  if (!b) return null;
  const before = b.qty;
  const after = Math.max(0, before + (delta || 0));
  const applied = after - before;
  if (applied === 0) return { applied: 0, before, after, product: p, batch: b };
  b.qty = after;
  const cost = b.cost || p.purchasePrice || 0;
  recordStockEvent(p.id, 'تعدیل', applied, 'تعدیل بچ ' + b.batchNo + (reason ? ' — ' + reason : ''));
  const v = Math.abs(applied) * cost;
  if (v > 0) {
    if (applied < 0) postJournal(todayISO(), 'کسری تعدیل انبار: ' + p.name + ' (بچ ' + b.batchNo + ')', [{ code: '5903', debit: v }, { code: '1105', credit: v }], 'تعدیل انبار', 'تعدیل انبار');
    else postJournal(todayISO(), 'اضافی تعدیل انبار: ' + p.name + ' (بچ ' + b.batchNo + ')', [{ code: '1105', debit: v }, { code: '5903', credit: v }], 'تعدیل انبار', 'تعدیل انبار');
  }
  saveState();
  return { applied, before, after, product: p, batch: b };
}
function seedAssetsDefault() {
  // دارایی نمونه وجود ندارد؛ برنامه خالی شروع می‌شود
  return [];
}
function runDepreciation(date) {
  // استهلاک خط مستقیم یک دوره برای همه دارایی‌ها: بدهکار ۵۹۰۱ / بستانکار ۱۲۰۳ استهلاک انباشته
  date = date || todayISO();
  let total = 0, count = 0;
  (state.assets || []).forEach((a) => {
    const life = Math.max(1, a.lifeMonths || 60);
    if ((a.monthsDone || 0) >= life) return;
    const monthly = Math.round((a.cost || 0) / life);
    const amount = Math.min(monthly, (a.cost || 0) - (a.accumulated || 0));
    if (amount <= 0) return;
    a.accumulated = (a.accumulated || 0) + amount;
    a.monthsDone = (a.monthsDone || 0) + 1;
    a.lastDep = date;
    total += amount; count++;
  });
  if (total > 0) postJournal(date, 'استهلاک دارایی‌های ثابت دوره (' + faNum(count) + ' قلم)', [{ code: '5901', debit: total }, { code: '1203', credit: total }], 'استهلاک', 'استهلاک دوره‌ای');
  saveState();
  return { total, count };
}
function postOpeningVoucher(date, entries) {
  // entries: [{code, amount, side:'debit'|'credit'}] — مانده طرف مقابل خودکار روی ۳۱۰۴ (مانده افتتاحیه)
  const lines = []; let d = 0, c = 0;
  (entries || []).forEach((e) => {
    if (!e.code || !e.amount) return;
    if (e.side === 'debit') { lines.push({ code: e.code, debit: e.amount }); d += e.amount; }
    else { lines.push({ code: e.code, credit: e.amount }); c += e.amount; }
  });
  if (!lines.length) return null;
  const diff = d - c;
  if (diff > 0) lines.push({ code: '3104', credit: diff });
  else if (diff < 0) lines.push({ code: '3104', debit: -diff });
  postJournal(date || todayISO(), 'سند افتتاحیه — ثبت مانده‌های اول دوره', lines, 'افتتاحیه', 'سند افتتاحیه');
  saveState();
  return { lines: lines.length };
}
function closeFiscalYear(date) {
  // بستن همه حساب‌های درآمد/هزینه (شامل بهای تمام‌شده) و انتقال خالص به سود انباشته ۳۱۰۲
  date = date || todayISO();
  const bals = accountBalances();
  const lines = [];
  let sumD = 0, sumC = 0;
  Object.keys(ACCOUNTS).concat(Object.keys(state.customAccounts || {})).forEach((code) => {
    const meta = accMeta(code);
    if (!meta || ['income', 'expense', 'cogs'].indexOf(meta.type) < 0) return;
    const b = bals[code] ? bals[code].balance : 0;
    if (!b) return;
    if (b > 0) { lines.push({ code, credit: b }); sumC += b; }
    else { lines.push({ code, debit: -b }); sumD += -b; }
  });
  if (!lines.length) return null;
  const diff = sumD - sumC; // مثبت = سود، منفی = زیان
  if (diff > 0) lines.push({ code: '3102', credit: diff });
  else if (diff < 0) lines.push({ code: '3102', debit: -diff });
  postJournal(date, 'بستن سال مالی — انتقال خالص سود و زیان به سود انباشته (3102)', lines, 'بستن سال', 'بستن سال مالی');
  state.fiscal = state.fiscal || {};
  state.fiscal.lastClose = date;
  saveState();
  return { profit: diff, lines: lines.length };
}
function recordStockCount(lines, date, note) {
  // lines: [{productId, bookQty, actualQty}]
  const rec = { id: uid('SC'), date: date || todayISO(), note: note || '', by: (state.user && state.user.name) || 'مدیر', lines };
  state.stockCounts.push(rec);
  let diffCost = 0;
  lines.forEach((l) => {
    const p = findProduct(l.productId);
    if (!p) return;
    const delta = (l.actualQty || 0) - (l.bookQty || 0);
    if (delta === 0) return;
    // تنظیم بچ‌ها: FIFO سطر موجودی را کم/زیاد می‌کنیم (نزدیک‌ترین بچ)
    const batches = (p.batches || []).slice().sort((a, b) => (a.expiryDate || '9999').localeCompare(b.expiryDate || '9999'));
    if (delta < 0) {
      let need = -delta;
      batches.forEach((b) => { const take = Math.min(b.qty, need); b.qty -= take; need -= take; });
    } else {
      const b0 = batches[0] || { id: uid('B'), batchNo: 'COUNT-' + p.code, qty: 0, cost: p.purchasePrice || 0, productionDate: todayISO(), expiryDate: '' };
      if (!p.batches.includes(b0)) p.batches.push(b0);
      b0.qty += delta;
    }
    diffCost += delta * (p.purchasePrice || 0);
    recordStockEvent(p.id, 'انبارگردانی', delta, 'شمارش ' + rec.date);
  });
  if (diffCost < 0) {
    postJournal(rec.date, 'کسری انبارگردانی', [{ code: '5903', debit: -diffCost }, { code: '1105', credit: -diffCost }], 'انبارگردانی', 'انبارگردانی');
  } else if (diffCost > 0) {
    postJournal(rec.date, 'اضافی انبارگردانی', [{ code: '1105', debit: diffCost }, { code: '5903', credit: diffCost }], 'انبارگردانی', 'انبارگردانی');
  } else {
    postJournal(rec.date, 'انبارگردانی بدون اختلاف', [{ code: '1105', debit: 0 }], 'انبارگردانی', 'انبارگردانی');
  }
  saveState();
  return rec;
}
