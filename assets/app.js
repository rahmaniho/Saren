/* Saren — هسته برنامه: روتینگ، پوسته، مودال، توست و رویدادهای سراسری */
'use strict';

/* ============ توست ============ */
function toast(msg, type) {
  const root = $('#toastRoot'); if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'error' ? 'toast-error' : 'toast-ok');
  el.innerHTML = icon(type === 'error' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
  root.appendChild(el);
  setTimeout(() => { el.classList.add('show'); }, 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, 3600);
}

/* ============ مودال ============ */
let _modalResolve = null;
function openModal(html) {
  const root = $('#modalRoot');
  root.innerHTML = '<div class="modal-overlay" data-modal-overlay><div class="modal-card">' + html + '</div></div>';
  const card = $('.modal-card', root);
  if (card) card.classList.add('show');
}
function closeModal(result) {
  const root = $('#modalRoot');
  root.innerHTML = '';
  if (_modalResolve) { const r = _modalResolve; _modalResolve = null; r(result); }
}
function confirmDialog(title, text, confirmLabel) {
  return new Promise((resolve) => {
    _modalResolve = resolve;
    openModal('<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="modal-actions"><button class="btn btn-ghost" data-modal-result="false">انصراف</button><button class="btn btn-primary" data-modal-result="true">' + esc(confirmLabel || 'تأیید') + '</button></div>');
  });
}
function promptDialog(title, label, initial) {
  return new Promise((resolve) => {
    _modalResolve = resolve;
    openModal('<form id="promptForm"><h3>' + esc(title) + '</h3><label class="fld"><span>' + esc(label) + '</span><input id="promptInput" class="inp" dir="ltr" value="' + esc(initial || '') + '"></label><div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-result="__cancel__">انصراف</button><button type="submit" class="btn btn-primary">ذخیره</button></div></form>');
    const f = $('#promptForm');
    if (f) f.addEventListener('submit', (e) => { e.preventDefault(); closeModal($('#promptInput').value.trim()); });
  });
}
document.addEventListener('click', (e) => {
  const mr = e.target.closest('[data-modal-result]');
  if (mr) {
    const v = mr.dataset.modalResult;
    closeModal(v === '__cancel__' ? null : v === 'true');
    return;
  }
  if (e.target.matches('[data-modal-overlay]')) closeModal(false);
});

/* ============ چاپ ============ */
window.addEventListener('afterprint', () => { document.body.classList.remove('printing'); });
function printWithPageStyle(sizeCss, marginMm) {
  let st = $('#printStyle');
  if (!st) { st = document.createElement('style'); st.id = 'printStyle'; document.head.appendChild(st); }
  st.textContent = '@page { size: ' + sizeCss + '; margin: ' + (marginMm || 10) + 'mm; }';
  document.body.classList.add('printing');
  setTimeout(() => {
    window.print();
    setTimeout(() => { document.body.classList.remove('printing'); }, 600);
  }, 60);
}
function printInvoice() {
  const tpl = (typeof state !== 'undefined' && state.invoiceTemplate) || {};
  const up = (typeof ui !== 'undefined') ? ui : {};
  const paper = (up.invPaper === 'A5' || (!up.invPaper && tpl.paper === 'A5')) ? 'A5' : 'A4';
  const orient = up.invOrient || tpl.orientation;
  printWithPageStyle(paper + (orient === 'افقی' ? ' landscape' : ' portrait'), paper === 'A5' ? 4 : 8);
}
function printPage() { printWithPageStyle('A4 portrait'); }

/* ============ روتینگ ============ */
function parseRoute() {
  const h = (location.hash || '#/dashboard').replace(/^#\/?/, '');
  return h.split('/').filter((s) => s !== '');
}
function hashQuery() {
  const o = {};
  try {
    const q = (location.hash || '').split('?')[1] || '';
    q.split('&').forEach((p) => { if (!p) return; const i = p.indexOf('='); o[decodeURIComponent(p.slice(0, i < 0 ? p.length : i))] = decodeURIComponent(i < 0 ? '' : p.slice(i + 1)); });
  } catch (e) { void e; }
  return o;
}
function resolveView(seg) {
  seg = (seg || []).map((s) => String(s).split('?')[0]);
  const a = seg[0] || 'dashboard';
  const b = seg[1] || '';
  const c = seg[2] || '';
  if (a === 'sales') {
    if (b === 'new') return { html: viewSaleNew(), bind: bindSaleForm, nav: 'sales' };
    if (b) {
      if (c === 'print') return { html: viewSalePrint(b), bind: () => bindInvoicePrint('sale', b), nav: 'sales' };
      if (c === 'return') return { html: viewSaleReturn(b), bind: () => bindSaleReturn(b), nav: 'sales' };
      return { html: viewSaleDetail(b), nav: 'sales' };
    }
    return { html: viewSales(), bind: bindSalesList, nav: 'sales' };
  }
  if (a === 'products') {
    if (b === 'new') return { html: viewProductForm(null), bind: bindProductForm, nav: 'products' };
    if (b && c === 'edit') return { html: viewProductForm(b), bind: bindProductForm, nav: 'products' };
    if (b && c === 'ledger') return { html: viewProductLedger(b), nav: 'products' };
    if (b) return { html: viewProductDetail(b), bind: bindProductDetail, nav: 'products' };
    return { html: viewProducts(), bind: bindProductsList, nav: 'products' };
  }
  if (a === 'customers') {
    if (b === 'new') return { html: viewCustomerForm(null), bind: bindCustomerForm, nav: 'customers' };
    if (b && c === 'edit') return { html: viewCustomerForm(b), bind: bindCustomerForm, nav: 'customers' };
    if (b) return { html: viewCustomerDetail(b), nav: 'customers' };
    return { html: viewCustomers(), bind: bindCustomersList, nav: 'customers' };
  }
  if (a === 'suppliers') {
    if (b === 'new') return { html: viewSupplierForm('new'), bind: bindSupplierForm, nav: 'purchases' };
    if (b && c === 'edit') return { html: viewSupplierForm(b), bind: bindSupplierForm, nav: 'purchases' };
    if (b) return { html: viewSupplierDetail(b), nav: 'purchases' };
    return { html: viewSuppliers(), nav: 'purchases' };
  }
  if (a === 'purchases') {
    if (b === 'new') return { html: viewPurchaseNew(), bind: bindPurchaseForm, nav: 'purchases' };
    if (b && c === 'edit') return { html: viewPurchaseEdit(b), bind: () => bindPurchaseEdit(b), nav: 'purchases' };
    if (b && c === 'return') return { html: viewPurchaseReturnForm(b), bind: bindPurchaseReturnForm, nav: 'purchases' };
    if (b && c === 'print') return { html: viewPurchasePrint(b), bind: () => bindInvoicePrint('purchase', b), nav: 'purchases' };
    if (b) return { html: viewPurchaseDetail(b), nav: 'purchases' };
    return { html: viewPurchases(), bind: bindPurchases, nav: 'purchases' };
  }
  if (a === 'labels') {
    if (b === 'templates') return { html: viewLabelsTemplates(), bind: bindLabelsTemplates, nav: 'labels' };
    if (b === 'designer') return { html: viewLabelDesigner(c || null), bind: () => bindLabelDesigner(c || null), nav: 'labels' };
    if (b === 'print') return { html: viewLabelsPrint(), bind: bindLabelsPrint, nav: 'labels' };
    if (b === 'printers') return { html: viewLabelsPrinters(), bind: bindLabelsPrinters, nav: 'labels' };
    if (b === 'history') return { html: viewLabelsHistory(), bind: bindLabelsHistory, nav: 'labels' };
    return { html: viewLabelsHub(), bind: bindLabelsHub, nav: 'labels' };
  }
  if (a === 'payment' && b && c) return { html: viewPayment(b, c), bind: bindPayment, nav: b === 'sale' ? 'sales' : (b === 'purchase' || b === 'supplier' ? 'purchases' : 'customers') };
  if (a === 'cheques') {
    if (b === 'new') return { html: viewChequeForm(null), bind: bindChequeForm, nav: 'more' };
    if (b) return { html: viewChequeForm(b), bind: bindChequeForm, nav: 'more' };
    return { html: viewCheques(), nav: 'more' };
  }
  if (a === 'warehouse-ai') {
    if (b === 'count') return { html: viewStockCountForm(), bind: bindStockCountForm, nav: 'products' };
    return { html: viewWarehouseAI(), nav: 'products' };
  }
  if (a === 'installments') return { html: viewInstallments(), nav: 'sales' };
  if (a === 'proformas') return { html: viewProformas(), bind: bindProformas, nav: 'sales' };
  if (a === 'purchase-returns') {
    if (b === 'new') return { html: viewPurchaseReturnNew(), bind: bindPurchaseReturnNew, nav: 'purchases' };
    return { html: viewPurchaseReturns(), nav: 'purchases' };
  }
  if (a === 'club') return { html: viewClub(), nav: 'customers' };
  if (a === 'visits') {
    if (b === 'new') return { html: viewVisitWizard(null, hashQuery()), bind: () => bindVisitWizard(null), nav: 'farm' };
    if (b && c === 'edit') return { html: viewVisitWizard(b, hashQuery()), bind: () => bindVisitWizard(b), nav: 'farm' };
    if (b) return { html: viewVisitDetail(b), bind: bindVisitDetail, nav: 'farm' };
    return { html: viewFarmVisits(), bind: bindFarmVisits, nav: 'farm' };
  }
  if (a === 'farms') {
    if (b === 'new') return { html: viewFarmForm(null, hashQuery()), bind: () => bindFarmForm(null), nav: 'farm' };
    if (b && c === 'edit') return { html: viewFarmForm(b, hashQuery()), bind: () => bindFarmForm(b), nav: 'farm' };
    if (b && c === 'passport') return { html: viewFarmPassport(b), bind: bindFarmPassport, nav: 'farm' };
    if (b) return { html: viewFarmDetail(b), nav: 'farm' };
    return { html: viewFarmsList(hashQuery()), bind: bindFarmsList, nav: 'farm' };
  }
  if (a === 'prescriptions') {
    if (b === 'new') return { html: viewPrescriptionForm(null, c || ''), bind: () => bindPrescriptionForm(null), nav: 'farm' };
    if (b && c === 'edit') return { html: viewPrescriptionForm(b, ''), bind: () => bindPrescriptionForm(b), nav: 'farm' };
    if (b) return { html: viewPrescriptionDetail(b), bind: bindPrescriptionDetail, nav: 'farm' };
    return { html: viewPrescriptions(), nav: 'farm' };
  }
  if (a === 'farm') {
    if (b === 'farmers') return { html: viewFarmers(), nav: 'farm' };
    if (b === 'calendar') return { html: viewFarmCalendar(), bind: bindFarmCalendar, nav: 'farm' };
    if (b === 'pests') return { html: viewPestCatalog(), bind: bindPestCatalog, nav: 'farm' };
    if (b === 'tasks') return { html: viewFarmTasks(hashQuery()), bind: bindFarmTasks, nav: 'farm' };
    if (b === 'sales') return { html: viewFarmSales(), nav: 'farm' };
    if (b === 'map') return { html: viewFarmMap(), nav: 'farm' };
    if (b === 'reports') return { html: viewFarmReports(), bind: bindFarmReports, nav: 'farm' };
    if (b === 'settings') return { html: viewFarmSettings(), bind: bindFarmSettings, nav: 'farm' };
    return { html: viewFarmDashboard(), bind: bindFarmDashboard, nav: 'farm' };
  }
  if (a === 'reports') return { html: viewReports(), bind: bindReports, nav: 'reports' };
  if (a === 'warehouse') return { html: viewWarehouse(), bind: bindWarehouse, nav: 'products' };
  if (a === 'sales-returns') return { html: viewSaleReturns(), nav: 'sales' };
  if (a === 'help') return { html: viewHelp(), nav: 'settings' };
  if (a === 'accounting') {
    if (b === 'customers') return { html: viewAccountingCustomers(), nav: 'accounting' };
    if (b === 'suppliers') return { html: viewAccountingSuppliers(), nav: 'accounting' };
    if (b === 'partners') return { html: viewAccountingPartners(), bind: bindPartners, nav: 'accounting' };
    if (b === 'chart') return { html: viewChart(), bind: bindChart, nav: 'accounting' };
    if (b === 'journal') return { html: viewJournalList(), bind: bindJournalList, nav: 'accounting' };
    if (b === 'ledger' && c) return { html: viewLedger(c), bind: bindLedger, nav: 'accounting' };
    if (b === 'ledger') return { html: viewLedger(''), bind: bindLedger, nav: 'accounting' };
    if (b === 'subsidiary') return { html: viewSubsidiary(), bind: bindSubsidiary, nav: 'accounting' };
    if (b === 'voucher') return { html: viewVoucherForm(), bind: bindVoucherForm, nav: 'accounting' };
    if (b === 'ei' && c) return { html: viewExpenseIncome(c), bind: bindExpenseIncome, nav: 'accounting' };
    if (b === 'ei') return { html: viewExpenseIncome(), bind: bindExpenseIncome, nav: 'accounting' };
    if (b === 'banks') return { html: viewBanks(), bind: bindBanks, nav: 'accounting' };
    if (b === 'cash-close') return { html: viewCashClosing(), bind: bindCashClosing, nav: 'accounting' };
    if (b === 'assets') return { html: viewFixedAssets(), nav: 'accounting' };
    if (b === 'opening') return { html: viewOpening(), bind: bindOpening, nav: 'accounting' };
    if (b === 'reports') return { html: viewAccReports(), bind: bindAccReports, nav: 'reports' };
    return { html: viewAccountingOverview(), nav: 'accounting' };
  }
  if (a === 'journal') return { html: viewJournalList(), bind: bindJournalList, nav: 'accounting' };
  if (a === 'cash') return { html: viewCash(), nav: 'more' };
  if (a === 'expenses' && b === 'new') return { html: viewExpenseIncome(), bind: bindExpenseIncome, nav: 'accounting' };
  if (a === 'expenses' && b) return { html: viewExpenseIncome(b), bind: bindExpenseIncome, nav: 'accounting' };
  if (a === 'alerts') return { html: viewAlerts(), bind: bindAlerts, nav: 'dashboard' };
  if (a === 'reorder') return { html: viewReorder(), nav: 'products' };
  if (a === 'more') return { html: viewMore(), nav: 'more' };
  if (a === 'settings') {
    if (b === 'profile') return { html: viewProfile(), bind: bindProfile, nav: 'settings' };
    if (b === 'shop') return { html: viewShopSettings(), bind: bindShopSettings, nav: 'settings' };
    if (b === 'appearance') return { html: viewAppearance(), bind: bindAppearance, nav: 'settings' };
    if (b === 'dashboard') return { html: viewDashboardCustom(), bind: bindDashboardCustom, nav: 'settings' };
    if (b === 'security') return { html: viewSecurity(), bind: bindSecurity, nav: 'settings' };
    if (b === 'users' && c === 'new') return { html: viewUserForm(), bind: bindUserForm, nav: 'settings' };
    if (b === 'users') return { html: viewUsers(), nav: 'settings' };
    if (b === 'invoice-template') return { html: viewInvoiceTemplate(), bind: bindInvoiceTemplate, nav: 'settings' };
    if (b === 'warehouse') return { html: viewWarehouseSettings(), bind: bindWarehouseSettings, nav: 'settings' };
    if (b === 'import') return { html: viewImport(), bind: bindImport, nav: 'settings' };
    if (b === 'backup') return { html: viewBackup(), bind: bindBackup, nav: 'settings' };
    if (b === 'plan') return { html: viewPlan(), nav: 'settings' };
    return { html: viewSettingsHub(), nav: 'settings' };
  }
  return { html: viewDashboard(), nav: 'dashboard' };
}
let _lastHash = '';
function annotateTables() {
  // برچسب ستون‌ها روی سلول‌ها؛ در موبایل جدول‌ها با همین برچسب‌ها به کارت تبدیل می‌شوند
  $$('table.tbl').forEach((t) => {
    const heads = $$('thead th', t).map((th) => (th.textContent || '').trim());
    if (!heads.length) return;
    $$('tbody tr', t).forEach((tr) => {
      $$('td', tr).forEach((td, i) => { if (heads[i] && td.setAttribute) td.setAttribute('data-label', heads[i]); });
    });
  });
}
function render() {
  if (!state) return;
  syncCurrency();
  if (ui.locked) {
    document.body.classList.add('is-locked');
    const app = $('#app');
    if (app) app.innerHTML = viewLock();
    document.body.classList.remove('drawer-open');
    bindLock();
    return;
  }
  document.body.classList.remove('is-locked');
  const seg = parseRoute();
  const r = resolveView(seg);
  const app = $('#app');
  if (app) app.innerHTML = '<div class="page">' + r.html + '</div>';
  document.body.classList.remove('drawer-open');
  renderShell(r.nav);
  document.body.classList.add('nav-ready');
  if (r.bind) { try { r.bind(); } catch (err) { console.error(err); } }
  try { annotateTables(); } catch (err) { console.error(err); }
  try { enhanceDateInputs(document); } catch (err) { console.error(err); }
  if (location.hash !== _lastHash) { _lastHash = location.hash; window.scrollTo({ top: 0 }); }
}

/* ============ پوسته ============ */
const APP_THEMES = [
  { key: 'glass-green', name: 'Glass Green', sub: 'شیشه‌ای سبز', mode: 'dark', meta: '#0A1A12', bar: ['#34D399', '#0A6B48'] },
  { key: 'bento-grid', name: 'Bento Grid', sub: 'شبکه‌ای مدرن', mode: 'dark', meta: '#0C1210', bar: ['#22C55E', '#14532D'] },
  { key: 'minimal', name: 'Minimal', sub: 'مینیمال روشن', mode: 'light', meta: '#EDEDEF', bar: ['#D4D4D8', '#9AA3AD'] },
  { key: 'classic', name: 'Classic', sub: 'کلاسیک شرکتی', mode: 'light', meta: '#1E3A5F', bar: ['#2B5AA6', '#1E3A5F'] },
  { key: 'neumorphism', name: 'Neumorphism', sub: 'نرم و برجسته', mode: 'light', meta: '#E7E9EC', bar: ['#8E9BB0', '#54677D'] },
  { key: 'apple-white', name: 'Apple White Neumorphism', sub: 'سفید نئومورفیک اپل', mode: 'light', meta: '#EEF2F9', bar: ['#1DB57A', '#159B62'] },
  { key: 'dark-premium', name: 'Dark Premium', sub: 'تیره لوکس', mode: 'dark', meta: '#0A0A0C', bar: ['#C9A24B', '#6B5518'] },
  { key: 'swiss-modern', name: 'Swiss Modern', sub: 'هندسی', mode: 'light', meta: '#FFFFFF', bar: ['#BDBDBD', '#3D3D3D'] },
  { key: 'botanical', name: 'Botanical', sub: 'طبیعت کشاورزی', mode: 'light', meta: '#52796F', bar: ['#9DBE9B', '#52796F'] },
  { key: 'light', name: 'روشن', sub: 'Light • پیش‌فرض برنامه', mode: 'light', meta: '#153F32', bar: ['#27845D', '#153F32'] },
  { key: 'dark', name: 'تیره', sub: 'Dark • مناسب محیط کم‌نور', mode: 'dark', meta: '#101C18', bar: ['#63B889', '#0E241A'] },
];
function themeDef(key) {
  const k = key || 'light';
  for (let i = 0; i < APP_THEMES.length; i++) if (APP_THEMES[i].key === k) return APP_THEMES[i];
  return APP_THEMES.find((t) => t.key === 'light') || APP_THEMES[0];
}
function applyTheme(previewKey) {
  const def = themeDef(previewKey || (state.appearance && state.appearance.theme) || 'light');
  const root = document.documentElement;
  root.dataset.theme = def.key;
  root.dataset.mode = def.mode;
  try {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', def.meta);
  } catch (e) { void e; }
  const btn = $('#themeBtn');
  if (btn) btn.innerHTML = icon(def.mode === 'dark' ? 'sun' : 'moon');
}
/* گروه‌های تاشوی منوی کناری (آکاردئونی): وضعیت باز/بسته ذخیره می‌شود و گروه صفحه فعلی خودکار باز می‌گردد */
const NAV_GROUPS_KEY = 'saren-menu-groups';
let _navOpenGroups = null;
let _lastSideNav = null;
function navOpenGroups() {
  if (_navOpenGroups) return _navOpenGroups;
  _navOpenGroups = new Set();
  try {
    const v = JSON.parse(localStorage.getItem(NAV_GROUPS_KEY) || '[]');
    if (Array.isArray(v)) v.forEach((g) => _navOpenGroups.add(String(g)));
  } catch (e) { void e; }
  return _navOpenGroups;
}
function saveNavGroups() {
  try { localStorage.setItem(NAV_GROUPS_KEY, JSON.stringify(Array.from(navOpenGroups()))); } catch (e) { void e; }
}
function applyNavGroups() {
  const open = navOpenGroups();
  $$('.nav-group-body').forEach((b) => b.classList.toggle('open', open.has(b.dataset.group)));
  $$('.nav-group-toggle').forEach((t) => {
    const on = open.has(t.dataset.group);
    t.classList.toggle('open', on);
    t.setAttribute('aria-expanded', on ? 'true' : 'false');
  });
}
function syncNavGroups(activeNav) {
  applyNavGroups();
  if (activeNav && activeNav !== _lastSideNav) {
    const h = (location.hash || '').split('?')[0];
    let act = h ? document.querySelector('#sidebar .side-nav a[href="' + h + '"]') : null;
    if (!act) act = document.querySelector('#sidebar .side-nav a.active');
    const body = act ? act.closest('.nav-group-body') : null;
    if (body && body.dataset.group) {
      const set = navOpenGroups();
      if (!(set.size === 1 && set.has(body.dataset.group))) {
        set.clear();
        set.add(body.dataset.group);
        saveNavGroups();
        applyNavGroups();
      }
      if (act.closest && act.closest('.nav-acc-sub')) {
        const sub = act.closest('.nav-acc-sub');
        if (sub && !sub.classList.contains('open')) {
          sub.classList.add('open');
          const tg = document.querySelector('[data-action="acc-drawer-toggle"]');
          if (tg) tg.classList.add('open');
        }
      }
    }
  }
  if (activeNav) _lastSideNav = activeNav;
}
function renderShell(activeNav) {
  // نام فروشگاه و کاربر
  $$('.js-shop-name').forEach((el) => { el.textContent = state.shop.name; });
  const av = $('#sidebarAvatar');
  if (av) av.innerHTML = avatarHTML(state.user);
  const un = $('#sidebarUserName');
  if (un) un.textContent = state.user.name;
  const badgeEl = $('#bellBadge');
  if (badgeEl) {
    const n = unseenAlertCount();
    badgeEl.textContent = faNum(n);
    badgeEl.style.display = n ? '' : 'none';
    if (ui._prevUnseen === undefined) ui._prevUnseen = n;
    else if (n > ui._prevUnseen && !String(location.hash || '').startsWith('#/alerts')) {
      playNotifDing();
      const bb = $('.bell-btn');
      if (bb) { bb.classList.remove('ring'); void bb.offsetWidth; bb.classList.add('ring'); }
    }
    ui._prevUnseen = n;
  }
  const ad = $('#appbarDate');
  if (ad) { try { ad.textContent = new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) { void e; ad.textContent = fmtDate(todayISO()); } }
  const aav = $('#appbarAvatar'); if (aav) aav.innerHTML = avatarHTML(state.user);
  const aun = $('#appbarUserName'); if (aun) aun.textContent = state.user.name;
  const aur = $('#appbarUserRole'); if (aur) aur.textContent = state.user.role || 'مدیر';
  $$('.js-shop-phone').forEach((el) => { el.textContent = state.shop.phone || ''; el.style.display = state.shop.phone ? '' : 'none'; });
  $$('[data-nav]').forEach((el) => { el.classList.toggle('active', el.dataset.nav === activeNav); });
  try { syncNavGroups(activeNav); } catch (err) { void err; }
  applyTheme();
}
window.addEventListener('hashchange', render);

/* ============ رویدادهای سراسری ============ */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  const id = el.dataset.id || '';
  // قفل ضدتکرار: اجرای دوبارهٔ همان دکمه تا یک ثانیه نادیده گرفته می‌شود (جلوگیری از ثبت دوبل)
  if (act !== 'theme' && act !== 'collapse-side') {
    if (el.dataset.busy === '1') return;
    el.dataset.busy = '1';
    setTimeout(() => { el.dataset.busy = ''; }, 900);
  }
  switch (act) {
    case 'theme': {
      if (!state.appearance || typeof state.appearance !== 'object') state.appearance = { theme: 'light', currency: 'تومان', persianDigits: true };
      state.appearance.theme = themeDef(state.appearance.theme).mode === 'dark' ? 'light' : 'dark';
      saveState(); applyTheme();
      break;
    }
    case 'collapse-side': {
      const collapsed = document.body.classList.toggle('side-collapsed');
      closeAccFlyout();
      try { localStorage.setItem('saren-collapsed', collapsed ? '1' : '0'); } catch (e) { void e; }
      break;
    }
    case 'install-pwa': promptInstall(); break;
    case 'dash-preset': ui.dashPreset = el.dataset.value; render(); break;
    case 'menu': document.body.classList.toggle('drawer-open'); break;
    case 'back': if (history.length > 1) history.back(); else location.hash = '#/dashboard'; break;
    case 'close-drawer': document.body.classList.remove('drawer-open'); break;
    case 'chip': {
      const g = el.dataset.group;
      if (g === 'salesFilter') ui.salesFilter = el.dataset.value;
      if (g === 'productCat') ui.productCat = el.dataset.value;
      if (g === 'customerType') ui.customerType = el.dataset.value;
      if (g === 'productStatus') ui.productStatus = el.dataset.value;
      render();
      break;
    }
    case 'preset': ui.reportPreset = el.dataset.value; ui.drillAccount = ''; render(); break;
    case 'report-tab': ui.reportTab = el.dataset.value; render(); break;
    case 'finance-report': ui.financeReport = el.dataset.value; ui.drillAccount = ''; render(); break;
    case 'goto-finance': {
      e.preventDefault();
      ui.financeReport = el.dataset.value;
      if ((location.hash || '').includes('/reports')) { render(); }
      else location.hash = '#/reports';
      setTimeout(() => { const p = $('#financePanel'); if (p) p.scrollIntoView({ behavior: 'smooth' }); }, 80);
      break;
    }
    case 'toggle-custom-report': ui.showCustomReport = !ui.showCustomReport; render(); break;
    case 'export-report': exportReport(el.dataset.kind); break;
    case 'export-custom': {
      const t = ($('#rep-type') || {}).value || 'sales';
      exportReport({ sales: 'custom-sales', profit: 'profit', stock: 'custom-stock', customers: 'custom-customers', purchases: 'custom-purchases' }[t]);
      break;
    }
    case 'print-page': printPage(); break;
    case 'print-invoice': printInvoice(); break;
    case 'drill': ui.drillAccount = el.dataset.code; render(); setTimeout(() => { const d = $('.drill-card'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); break;
    case 'clear-drill': ui.drillAccount = ''; render(); break;
    case 'vat-settle': {
      const st = periodStats(ui.reportPreset, { from: ui.customFrom, to: ui.customTo });
      const settle = Math.min(st.vatSales, st.vatBuy);
      if (settle <= 0) { toast('در این بازه مالیات خرید و فروشی برای تهاتر وجود ندارد', 'error'); break; }
      const ok = await confirmDialog('ثبت سند تهاتر دوره', 'مبلغ ' + money(settle) + ' از مالیات خرید (1107) با مالیات فروش (2103) تهاتر می‌شود. ادامه می‌دهید؟', 'ثبت سند تهاتر');
      if (!ok) break;
      postJournal(todayISO(), 'سند تهاتر ارزش افزوده دوره (' + rangeLabel(ui.reportPreset) + ')', [
        { code: '2103', debit: settle }, { code: '1107', credit: settle },
      ], 'تهاتر ارزش افزوده');
      saveState();
      toast('سند تهاتر دوره ثبت شد');
      render();
      break;
    }
    case 'confirm-sale': {
      const s = findSale(id);
      if (!s) break;
      try { confirmSale(s); toast('فاکتور ' + s.number + ' تأیید و موجودی کم شد'); render(); }
      catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'delete-sale': {
      const ok = await confirmDialog('حذف پیش‌فاکتور', 'پیش‌فاکتور انتخاب‌شده حذف می‌شود. ادامه می‌دهید؟', 'حذف پیش‌فاکتور');
      if (!ok) break;
      state.sales = state.sales.filter((s) => s.id !== id);
      saveState(); toast('پیش‌فاکتور حذف شد');
      location.hash = '#/sales';
      break;
    }
    case 'delete-product': {
      const p = findProduct(id);
      const used = state.sales.some((s) => s.items.some((i) => i.productId === id)) || state.purchases.some((x) => x.items.some((i) => i.productId === id));
      if (used) { toast('این کالا در فاکتور یا خرید استفاده شده و قابل حذف نیست؛ آن را ویرایش کنید.', 'error'); break; }
      const ok = await confirmDialog('حذف کالا', 'کالای «' + p.name + '» برای همیشه حذف می‌شود.', 'حذف کالا');
      if (!ok) break;
      state.products = state.products.filter((x) => x.id !== id);
      saveState(); toast('کالا حذف شد');
      location.hash = '#/products';
      break;
    }
    case 'run-depreciation': {
      const okDep = await confirmDialog('ثبت استهلاک دوره', 'استهلاک یک ماه برای همه دارایی‌های فعال ثبت می‌شود (۵۹۰۱ بدهکار / ۱۲۰۳ بستانکار). ادامه می‌دهید؟', 'ثبت استهلاک');
      if (!okDep) break;
      const rd = runDepreciation();
      toast(rd.total > 0 ? 'استهلاک ' + money(rd.total) + ' برای ' + faNum(rd.count) + ' قلم دارایی ثبت شد' : 'دارایی فعالی برای استهلاک این دوره نیست', rd.total > 0 ? undefined : 'error');
      render();
      break;
    }
    case 'close-fiscal': {
      const okClose = await confirmDialog('بستن سال مالی', 'همه حساب‌های درآمد و هزینه بسته و خالص سود و زیان به سود انباشته (۳۱۰۲) منتقل می‌شود؛ پس از آن مانده حساب‌های سود و زیانی صفر خواهد بود. ادامه می‌دهید؟', 'بستن سال مالی');
      if (!okClose) break;
      const rc = closeFiscalYear();
      if (!rc) { toast('حساب درآمد/هزینه‌ای با مانده برای بستن وجود ندارد', 'error'); break; }
      toast(rc.profit >= 0 ? 'سال مالی بسته شد — سود ' + money(rc.profit) + ' به ۳۱۰۲ منتقل شد' : 'سال مالی بسته شد — زیان ' + money(-rc.profit) + ' به ۳۱۰۲ منتقل شد');
      render();
      break;
    }
    case 'pay-installment': {
      ui.preselectInst = { saleId: id, no: el.dataset.value };
      location.hash = '#/payment/sale/' + id;
      break;
    }
    case 'order-group': {
      const gItems = reorderCalculations().filter((r) => r.suggested > 0 && (r.product.supplierId || '') === id).map((r) => ({ productId: r.product.id, qty: r.suggested }));
      if (!gItems.length) { toast('قلم فعالی برای این تأمین‌کننده در پیشنهاد خرید نیست', 'error'); break; }
      ui.preselectPurchaseItems = gItems;
      ui.preselectSupplier = id;
      location.hash = '#/purchases/new';
      break;
    }
    case 'adjust-batch': {
      e.preventDefault();
      if (el.dataset.pid) {
        const bs = $('#ba-batch');
        if (bs && el.dataset.bid) bs.value = el.dataset.bid;
        const f2 = $('#batchAdjustForm');
        if (f2) { f2.scrollIntoView({ behavior: 'smooth', block: 'center' }); const d2 = $('#ba-delta'); if (d2) d2.focus(); }
        break;
      }
      ui.warehouseTab = 'بچ‌ها';
      ui.adjustProduct = id;
      ui.adjustBatch = el.dataset.batch || '';
      render();
      setTimeout(() => {
        const f = $('#batchAdjustForm');
        if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); const d = $('#ba-delta'); if (d) d.focus(); }
      }, 40);
      break;
    }
    case 'prefill-product': ui.preselectProduct = id; { const p = findProduct(id); if (p) ui.preselectSupplier = p.supplierId || ''; } break;
    case 'prefill-product-sale': ui.preselectProduct = id; break;
    case 'new-sale-for': ui.preselectCustomer = id; location.hash = '#/sales/new'; break;
    case 'new-purchase-for': ui.preselectSupplier = id; location.hash = '#/purchases/new'; break;
    case 'issue-cheque-for': ui.preselectCheque = { kind: 'پرداختی', partyType: 'supplier', partyId: id }; location.hash = '#/cheques/new'; break;
    case 'order-product': {
      ui.preselectProduct = id;
      const p = findProduct(id); if (p) ui.preselectSupplier = p.supplierId || '';
      location.hash = '#/purchases/new';
      break;
    }
    case 'receipt-del': {
      const r = state.receipts.find((x) => x.id === id);
      if (!r || r.fromChequeId) break;
      const party = r.type === 'customer' ? findCustomer(r.partyId) : findSupplier(r.partyId);
      const extra = r.type === 'supplier' ? ' مبلغ به بدهی تأمین‌کننده برمی‌گردد.' : ' مبلغ از دریافتِ مشتری کسر می‌شود.';
      const ok = await confirmDialog('حذف پرداخت', 'پرداخت ' + money(r.amount) + (party ? (r.type === 'supplier' ? ' به ' : ' از ') + party.name : '') + ' حذف می‌شود.' + (r.cleared && r.method === 'چک' ? ' سند وصول و سند ثبت آن خنثی می‌شود؛' : ' سند ثبت آن خنثی می‌شود؛') + extra, 'حذف پرداخت');
      if (!ok) break;
      try { deleteReceipt(id); toast('پرداخت حذف شد'); render(); }
      catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'clear-cheque': {
      const r = state.receipts.find((x) => x.id === id);
      if (!r || r.cleared || r.fromChequeId) break;
      if (r.type === 'supplier') {
        const sup = findSupplier(r.partyId);
        postJournal(todayISO(), 'وصول چک پرداختی' + (sup ? ' — ' + sup.name : ''), [
          { code: '2102', debit: r.amount }, { code: '1102', credit: r.amount },
        ], 'وصول چک');
        r.cleared = true; r.clearedDate = todayISO();
        saveState(); toast('چک پرداخت و از بانک کسر شد');
      } else {
        const cust = findCustomer(r.partyId);
        postJournal(todayISO(), 'وصول چک مشتری' + (cust ? ' — ' + cust.name : ''), [
          { code: '1101', debit: r.amount }, { code: '1104', credit: r.amount },
        ], 'وصول چک');
        r.cleared = true; r.clearedDate = todayISO();
        saveState(); toast('چک وصول و به صندوق اضافه شد');
      }
      render();
      break;
    }
    case 'reset-user-pass': {
      const u = state.users.find((x) => x.id === id);
      const temp = Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
      _modalResolve = () => {};
      openModal('<h3>' + icon('key') + ' بازنشانی رمز عبور</h3><p>رمز موقت برای <strong>' + esc(u ? u.name : '') + '</strong> ساخته شد:</p><div class="temp-pass" dir="ltr">' + temp + '</div><p class="muted small">این رمز را از طریق کانال امن به کاربر برسانید؛ در اولین ورود باید آن را تغییر دهد.</p><div class="modal-actions"><button class="btn btn-primary" data-modal-result="true">متوجه شدم</button></div>');
      break;
    }
    case 'edit-username': {
      const u = state.users.find((x) => x.id === id);
      if (!u) break;
      const v = await promptDialog('تغییر نام کاربری', 'شماره موبایل جدید', u.mobile);
      if (!v) break;
      const mob = toEnDigits(v);
      if (!/^09\d{9}$/.test(mob)) { toast('شماره موبایل معتبر وارد کنید', 'error'); break; }
      if (state.users.some((x) => x.mobile === mob && x.id !== u.id)) { toast('کاربری با این شماره وجود دارد', 'error'); break; }
      u.mobile = mob;
      if (state.users[0] && u.id === state.users[0].id) state.user.mobile = mob;
      saveState(); toast('نام کاربری به‌روز شد'); render();
      break;
    }
    case 'toggle-user': {
      const u = state.users.find((x) => x.id === id);
      if (u) { u.active = !u.active; saveState(); toast(u.active ? 'کاربر فعال شد' : 'کاربر غیرفعال شد'); render(); }
      break;
    }
    case 'destroy-session': {
      const li = el.closest('li');
      if (li) li.remove();
      toast('نشست بسته شد');
      break;
    }
    case 'import-tab': ui.importKind = el.dataset.value; ui.importParsed = null; render(); break;
    case 'download-sample': downloadSample(el.dataset.value); break;
    case 'confirm-import': confirmImport(); break;
    case 'cancel-import': ui.importParsed = null; render(); break;
    case 'plan-info': {
      const activeUsers = state.users.filter((u) => u.active).length;
      openModal('<div class="modal-head"><h3>' + icon('crown') + ' مدیریت اشتراک</h3><button class="icon-btn" data-modal-result="false" aria-label="بستن">' + icon('x') + '</button></div>' +
        '<div class="plan-usage">' +
        sumRow('فروشگاه:', esc(state.shop.name)) +
        sumRow('پلن:', 'نامحدود') +
        sumRow('وضعیت:', badge('فعال', 'b-green'), '') +
        sumRow('کاربران فعال:', faNum(activeUsers) + ' کاربر') +
        sumRow('کالاها:', faNum(state.products.length) + ' قلم') +
        sumRow('فاکتورهای ثبت‌شده:', faNum(state.sales.length)) +
        sumRow('حجم داده:', faNum(Math.round(JSON.stringify(state).length / 1024)) + ' کیلوبایت') +
        '</div><p class="muted small">در نسخهٔ تجاری، پرداخت و تمدید اشتراک از درگاه بانکی انجام می‌شود.</p>' +
        '<div class="modal-actions"><button class="btn btn-primary" data-modal-result="false">بستن</button></div>');
      break;
    }
    case 'journal-detail': {
      e.preventDefault();
      openJournalDetail(id);
      break;
    }
    case 'stop-link': {
      e.preventDefault();
      const h = el.getAttribute('href');
      if (h && h.charAt(0) === '#') {
        if (document.querySelector('#modalRoot .modal-card')) closeModal(false);
        location.hash = h;
      }
      break;
    }
    case 'chart-filter': ui.chartFilter = el.dataset.value; render(); break;
    case 'acc-group-filter': ui.chartFilter = el.dataset.value; break;
    case 'sub-goto': ui.subAccount = el.dataset.value; break;
    case 'sub-sync': {
      const n = subsidiaryParties(ui.subAccount || '1103').length;
      toast('تاریخچه طرف‌حساب‌ها به‌روز شد: ' + faNum(n) + ' طرف‌حساب');
      render();
      break;
    }
    case 'voucher-add-row': {
      e.preventDefault();
      ui.voucherRows = collectVoucherRows();
      ui.voucherRows.push({ code: '', debit: '', credit: '', desc: '' });
      render();
      break;
    }
    case 'voucher-del-row': {
      e.preventDefault();
      ui.voucherRows = collectVoucherRows();
      const ix = +el.dataset.index;
      if (ui.voucherRows.length > 1) ui.voucherRows.splice(ix, 1);
      render();
      break;
    }
    case 'voucher-info': {
      e.preventDefault();
      const ok = await confirmDialog('سند حسابداری چیست؟', 'سند، ردیف‌های بدهکار و بستانکار یک رویداد مالی است. برای انتقال بین صندوق و بانک: بدهکار بانک 1102 و بستانکار صندوق 1101. برای ثبت وام: بدهکار صندوق/بانک و بستانکار وام بانکی 2201. برای برداشت صاحب سرمایه: بدهکار 3103 و بستانکار صندوق. جمع بدهکار و بستانکار همیشه باید برابر باشد.', 'متوجه شدم');
      break;
    }
    case 'ei-del': {
      const ex2 = (state.expenses || []).find((x) => x.id === id);
      if (!ex2) break;
      const okDel = await confirmDialog('حذف سند هزینه/درآمد', 'سند «' + ex2.title + '» (' + money(ex2.amount) + ') حذف و سند حسابداری آن خنثی می‌شود.', 'حذف سند');
      if (!okDel) break;
      try { deleteExpenseIncome(id); toast('سند حذف شد'); render(); } catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'acc-new': ui.accForm = { mode: 'new' }; render(); break;
    case 'acc-edit': e.preventDefault(); e.stopPropagation(); ui.accForm = { mode: 'edit', code: id }; render(); break;
    case 'acc-cancel': ui.accForm = null; render(); break;
    case 'acc-del': {
      const okAcc = await confirmDialog('حذف حساب', 'حساب ' + id + ' (' + esc(accName(id)) + ') حذف می‌شود.', 'حذف حساب');
      if (!okAcc) break;
      try { deleteAccount(id); toast('حساب حذف شد'); ui.accForm = null; render(); } catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'wh-add': {
      const nm = await promptDialog('افزودن بخش انبار', 'نام بخش جدید (مثلاً انبار امانی کالا)', '');
      if (!nm || !nm.trim()) break;
      if (!state.warehouses) state.warehouses = [];
      state.warehouses.push({ id: uid('WH'), name: nm.trim() });
      saveState(); toast('بخش «' + nm.trim() + '» افزوده شد'); render();
      break;
    }
    case 'wh-rename': {
      const w2 = (state.warehouses || []).find((x) => x.id === id); if (!w2) break;
      const nm2 = await promptDialog('تغییر نام بخش انبار', 'نام جدید', w2.name);
      if (!nm2 || !nm2.trim()) break;
      w2.name = nm2.trim(); saveState(); toast('نام بخش به‌روز شد'); render();
      break;
    }
    case 'wh-del': {
      const w3 = (state.warehouses || []).find((x) => x.id === id); if (!w3) break;
      const okWh = await confirmDialog('حذف بخش انبار', 'بخش «' + w3.name + '» حذف می‌شود.', 'حذف بخش');
      if (!okWh) break;
      try { deleteWarehouse(id); toast('بخش حذف شد'); render(); } catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'ei-kind': { if (typeof stashEiDraft === 'function') stashEiDraft(); ui.eiKind = el.dataset.value || 'expense'; ui.eiKindEdited = true; if (ui.eiDraft) { ui.eiDraft.cat = ''; ui.eiDraft.source = ''; } render(); break; }
    case 'ei-method': { if (typeof stashEiDraft === 'function') stashEiDraft(); ui.eiMethod = el.dataset.value || 'نقد'; ui.eiMethodEdited = true; if (ui.eiDraft) ui.eiDraft.source = ''; render(); break; }
    case 'add-category': e.preventDefault(); addCategoryPrompt(); break;
    case 'bank-new-toggle': {
      const f = $('#bankForm');
      if (f) {
        if (f.dataset.editId) bankFormReset();
        f.style.display = f.style.display === 'none' ? '' : 'none';
        if (f.style.display !== 'none') { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = $('#bk-name'); if (i) i.focus(); }
      }
      break;
    }
    case 'bank-edit': bankFormSetEdit(el.dataset.id); break;
    case 'bank-edit-cancel': bankFormReset(); break;
    case 'notif-dismiss': e.preventDefault(); dismissAlert(el.dataset.key); toast('اعلان رد شد'); render(); break;
    case 'notif-dismiss-all': dismissAllAlerts(); toast('همه اعلان‌ها رد شدند'); render(); break;
    case 'notif-sound-toggle': state.notifSound = !(state.notifSound !== false); saveState(); if (state.notifSound) playNotifDing(); render(); break;
    case 'bank-del': {
      const bid = el.dataset.id;
      const bb = (state.banks || []).find((x) => x.id === bid);
      if (!bb) break;
      confirmDialog('حذف حساب بانکی', 'حساب «' + (bb.bankName || bb.name || '') + '» حذف شود؟ اگر گردش (سند) داشته باشد حذف انجام نمی‌شود.', 'حذف').then((ok) => {
        if (!ok) return;
        try { deleteBank(bid); toast('حساب بانکی حذف شد'); render(); } catch (err) { toast(err.message, 'error'); }
      });
      break;
    }
    case 'ledger-clear-range': ui.ledgerFrom = ''; ui.ledgerTo = ''; render(); break;
    case 'nav-group-toggle': {
      const set = navOpenGroups();
      if (set.has(el.dataset.group)) set.delete(el.dataset.group); else { set.clear(); set.add(el.dataset.group); }
      saveNavGroups();
      applyNavGroups();
      break;
    }
    case 'acc-drawer-toggle': {
      const sub = el.nextElementSibling;
      if (sub) sub.classList.toggle('open');
      el.classList.toggle('open');
      break;
    }
    case 'cheque-kind': ui.chequeKind = el.dataset.value; render(); break;
    case 'cheque-status-filter': ui.chequeStatus = el.dataset.value; render(); break;
    case 'cheque-edit': location.hash = '#/cheques/' + id; render(); break;
    case 'cheque-del': {
      const ch = (state.cheques || []).find((c2) => c2.id === id);
      if (!ch) break;
      const extra = ch.status === 'وصول‌شده'
        ? ' سند وصول و سند ثبت آن خنثی می‌شود' + ((ch.kind === 'پرداختی' && ch.partyType === 'supplier') ? ' و مبلغ به بدهی تأمین‌کننده برمی‌گردد.' : '.')
        : ((ch.kind === 'پرداختی' && ch.partyType === 'supplier') ? ' سند ثبت آن خنثی و مبلغ به بدهی تأمین‌کننده برمی‌گردد.' : ' سند ثبت آن هم در صورت وجود خنثی خواهد شد.');
      const ok = await confirmDialog('حذف چک', 'چک ' + ch.number + ' (' + money(ch.amount) + ') حذف می‌شود.' + extra, 'حذف چک');
      if (!ok) break;
      try { deleteCheque(id); toast('چک حذف شد'); location.hash = '#/cheques'; render(); }
      catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'cheque-set': {
      const st = el.dataset.value;
      const ch = (state.cheques || []).find((c2) => c2.id === id);
      const labels = { 'وصول‌شده': 'وصول شد', 'در جریان': 'در جریان شدن', 'برگشت-خورده': 'برگشت خورد', 'ابطال': 'ابطال' };
      const ok = await confirmDialog('تغییر وضعیت چک', 'چک ' + (ch ? ch.number : '') + ' به وضعیت «' + (labels[st] || st) + '» تغییر می‌کند.' + (st === 'در جریان' ? ' برای چک پرداختیِ متصل به تأمین‌کننده، مبلغ از بدهی او کم می‌شود.' : ' سند مالی آن در دفتر ثبت می‌شود.'), 'ثبت تغییر وضعیت');
      if (!ok) break;
      try { setChequeStatus(id, st); toast('وضعیت چک به‌روز شد'); location.hash = '#/cheques'; render(); }
      catch (err) { toast(err.message, 'error'); }
      break;
    }
    case 'wh-preset': ui.whPreset = el.dataset.value; render(); break;
    case 'wh-stagnation': ui.whStagnation = +el.dataset.value; render(); break;
    case 'wh-refresh': render(); toast('شاخص‌های انبار به‌روز شد'); break;
    case 'wh-info': {
      const infos = {
        'گردش موجودی': 'بهای فروش‌رفتهٔ دوره تقسیم بر میانگین ارزش موجودی. معیار مطلوب در این نسخه ۴ بار در دوره است؛ عدد بالاتر یعنی سرمایه سریع‌تر می‌چرخد.',
        'نرخ کسری موجودی': 'سهم کالاهای با موجودی صفر از کل کالاها. کسری بالا یعنی قفسه خالی و فروش ازدست‌رفته.',
        'دقت موجودی': 'از آخرین انبارگردانی محاسبه می‌شود: ۱۰۰ منهای درصد اختلاف شمارش واقعی با موجودی دفتری.',
        'نرخ ضایعات': 'ارزش ضایعات انبار (حساب ۵۹۰۲) نسبت به فروش دوره. کمتر از ۲ درصد مطلوب است.',
        'سرمایه خوابیده (کالای راکد)': 'ارزش کالاهایی که در آستانهٔ رکود (پیش‌فرض ۹۰ روز) فروشی نداشته‌اند.',
        'ارزش کل موجودی': 'بهای تمام‌شدهٔ موجودی فعلی انبار بر اساس بچ‌ها؛ «قبل» یعنی ارزش ابتدای بازه.',
      };
      toast(infos[el.dataset.value] || 'شاخص کلیدی انبارداری', 'info');
      break;
    }
    case 'visit-filter': ui.visitFilter = el.dataset.value; render(); break;
    case 'visit-follow': {
      const v = (state.visits || []).find((x) => x.id === id);
      if (v) { v.status = 'پیگیری‌شده'; saveState(); toast('بازدید پیگیری‌شده علامت خورد'); render(); }
      break;
    }
    case 'pr-reason': ui.prReason = el.dataset.value; render(); break;
    case 'proforma-preset': ui.proformaPreset = el.dataset.value; render(); break;
    case 'proforma-filters-toggle': ui.proformaShowFilters = !ui.proformaShowFilters; render(); break;
    case 'purchase-clear-filter': ui.purchaseFrom = ''; ui.purchaseTo = ''; render(); break;
    case 'dash-more-toggle': ui.dashMoreOpen = !ui.dashMoreOpen; render(); break;
    case 'print-labels': location.hash = '#/labels/print'; break;
    case 'acc-overview-preset': ui.accOverviewPreset = el.dataset.value; render(); break;
    case 'acc-refresh': render(); toast('دفاتر به‌روز شد'); break;
    case 'club-add-level': {
      const name = await promptDialog('تعریف سطح باشگاه', 'نام سطح (مثلاً مشتری VIP)', '');
      if (!name) break;
      const pts = await promptDialog('حد نصاب امتیاز', 'حداقل امتیاز ورود به این سطح', '0');
      if (pts === null || pts === undefined) break;
      const disc = await promptDialog('تخفیف ویژه سطح (٪)', 'درصد تخفیف اعضای این سطح', '0');
      if (disc === null || disc === undefined) break;
      state.clubLevels.push({ id: uid('cl'), name: name.trim(), minPoints: parseNum(pts) || 0, discountPercent: parseNum(disc) || 0 });
      saveState(); toast('سطح «' + name.trim() + '» تعریف شد'); render();
      break;
    }
    case 'club-add-rule': {
      const title = await promptDialog('قانون امتیازدهی جدید', 'عنوان قانون (مثلاً امتیاز پرداخت نقدی)', '');
      if (!title) break;
      const per = await promptDialog('مبلغ مبنا (تومان)', 'به ازای هر چند تومان؟', '100000');
      if (per === null || per === undefined) break;
      const pts = await promptDialog('امتیاز', 'چند امتیاز به ازای مبلغ مبنا؟', '1');
      if (pts === null || pts === undefined) break;
      state.clubRules.push({ id: uid('cr'), title: title.trim(), kind: title.trim(), perAmount: parseNum(per) || 100000, points: parseNum(pts) || 1, active: true });
      saveState(); toast('قانون امتیازدهی افزوده شد'); render();
      break;
    }
    case 'warehouse-section': ui.warehouseSection = el.dataset.value || ''; render(); break;
    case 'warehouse-tab': ui.warehouseTab = el.dataset.value; render(); break;
    case 'help-toggle': ui.helpOpen = ui.helpOpen === el.dataset.value ? '' : el.dataset.value; render(); break;
    case 'logout': {
      const ok = await confirmDialog('خروج از حساب', 'صفحه قفل می‌شود و برای ورود دوباره به رمز نیاز دارید. ادامه می‌دهید؟', 'قفل کردن صفحه');
      if (!ok) break;
      ui.locked = true;
      try { sessionStorage.setItem('saren-locked', '1'); } catch (e) { void e; }
      render();
      break;
    }
    case 'factory-reset': {
      const ok = await confirmDialog('حذف همه داده‌ها و شروع از صفر', 'همه اطلاعات فعلی (کالا، مشتری، فاکتور، خرید، اسناد و…) حذف می‌شود و برنامه کاملاً خالی شروع می‌شود. پیش از حذف، یک نقطهٔ بازگردانی در صفحهٔ «پشتیبان‌گیری» ذخیره می‌شود تا در صورت نیاز برگردید.', 'حذف همه و شروع تازه');
      if (!ok) break;
      resetState();
      ui.locked = false;
      try { sessionStorage.removeItem('saren-locked'); } catch (e) { void e; }
      toast('همه داده‌ها حذف شد؛ برنامه خالی و آمادهٔ ورود اطلاعات واقعی است');
      location.hash = '#/dashboard';
      render();
      break;
    }
  }
});

/* جستجوی منوی سایدبار */
document.addEventListener('input', (e) => {
  if (e.target.id !== 'menuSearch') return;
  const q = e.target.value.trim();
  $$('#sidebar .side-nav a, #sidebar .side-nav button').forEach((el) => {
    const txt = el.textContent || '';
    el.style.display = !q || txt.includes(q) ? '' : 'none';
  });
  $$('#sidebar .nav-label').forEach((el) => { el.style.display = q ? 'none' : ''; });
  const sb = $('#sidebar'); if (sb) sb.classList.toggle('menu-searching', !!q);
});

/* جست‌وجوی سراسری هدر */
function gsNormalize(v) { return String(v ?? '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase(); }
function globalSearch(q) {
  const nq = gsNormalize(q).trim();
  if (nq.length < 2) return [];
  const pick = (arr, fields, map) => arr.filter((x) => fields.some((f) => gsNormalize(x[f]).includes(nq))).slice(0, 5).map(map);
  const groups = [
    { t: 'مشتریان', items: pick(state.customers, ['name', 'mobile', 'city'], (c) => ({ label: c.name, sub: c.mobile || '', href: '#/customers/' + c.id })) },
    { t: 'کالاها', items: pick(state.products, ['name', 'code'], (p) => ({ label: p.name, sub: p.code || '', href: '#/products/' + p.id })) },
    { t: 'تأمین‌کنندگان', items: pick(state.suppliers, ['name', 'mobile'], (s2) => ({ label: s2.name, sub: s2.mobile || '', href: '#/suppliers/' + s2.id })) },
    { t: 'فاکتورها', items: state.sales.filter((s) => gsNormalize(s.number).includes(nq)).slice(0, 5).map((s) => { const c = findCustomer(s.customerId); return { label: 'فاکتور ' + s.number, sub: c ? c.name : '', href: '#/sales/' + s.id }; }) },
  ];
  return groups.filter((g) => g.items.length);
}
function gsRender() {
  const inp = $('#globalSearch'); const box = $('#globalSearchResults');
  if (!inp || !box) return;
  const groups = globalSearch(inp.value);
  if (!groups.length) { box.hidden = true; box.innerHTML = ''; return; }
  box.innerHTML = groups.map((g) => '<div class="gs-group">' + esc(g.t) + '</div>' + g.items.map((it) => '<a class="gs-item" href="' + it.href + '"><span class="gs-item-tx"><strong>' + esc(it.label) + '</strong>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span></a>').join('')).join('');
  box.hidden = false;
}
function gsHide() { const box = $('#globalSearchResults'); if (box) box.hidden = true; }
document.addEventListener('input', (e) => { if (e.target.id === 'globalSearch') gsRender(); });
document.addEventListener('click', (e) => {
  if (!e.target.closest || !e.target.closest('.appbar-search')) gsHide();
  if (e.target.closest && e.target.closest('.gs-results a')) gsHide();
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'globalSearch') {
    if (e.key === 'Escape') { gsHide(); e.target.blur(); }
    if (e.key === 'Enter') {
      const first = document.querySelector('#globalSearchResults a');
      if (first) { e.preventDefault(); location.hash = first.getAttribute('href'); gsHide(); }
    }
  }
});
window.addEventListener('hashchange', gsHide);

/* فلای‌اوت زیرمنوی حسابداری در حالت آیکونی (جمع‌شده) */
let _accFlyoutTimer = null;
function closeAccFlyout() {
  if (_accFlyoutTimer) { clearTimeout(_accFlyoutTimer); _accFlyoutTimer = null; }
  const f = $('#accFlyout'); if (f) f.remove();
}
function openAccFlyout(toggle) {
  if (!document.body.classList.contains('side-collapsed') || window.innerWidth < 1024) return;
  if ($('#accFlyout')) return;
  const sub = $('.nav-acc-sub'); if (!sub || !toggle) return;
  const fly = document.createElement('div');
  fly.className = 'acc-flyout'; fly.id = 'accFlyout';
  $$('a', sub).forEach((a) => { const c = a.cloneNode(true); c.classList.add('acc-flyout-link'); fly.appendChild(c); });
  document.body.appendChild(fly);
  const r = toggle.getBoundingClientRect();
  fly.style.top = Math.max(8, r.top - 6) + 'px';
  fly.style.right = (window.innerWidth - r.left + 12) + 'px';
  fly.addEventListener('mouseenter', () => { if (_accFlyoutTimer) { clearTimeout(_accFlyoutTimer); _accFlyoutTimer = null; } });
  fly.addEventListener('mouseleave', () => { _accFlyoutTimer = setTimeout(closeAccFlyout, 120); });
}
window.addEventListener('hashchange', closeAccFlyout);
document.addEventListener('mouseover', (e) => {
  const t = e.target.closest ? e.target.closest('.nav-acc-toggle') : null;
  if (t && document.body.classList.contains('side-collapsed')) openAccFlyout(t);
});
document.addEventListener('mouseout', (e) => {
  const t = e.target.closest ? e.target.closest('.nav-acc-toggle') : null;
  if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) _accFlyoutTimer = setTimeout(closeAccFlyout, 160);
});

/* میانبر جست‌وجوی منو: / یا Ctrl+K */
document.addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if ((e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && (e.key || '').toLowerCase() === 'k')) {
    let inp = $('#menuSearch');
    const gs = $('#globalSearch');
    if (gs) { const wrap = gs.closest('.appbar-search'); let disp = ''; try { disp = wrap ? window.getComputedStyle(wrap).display : 'none'; } catch (e) { void e; } if (disp !== 'none') inp = gs; }
    if (inp) { e.preventDefault(); inp.focus(); inp.select(); }
  }
});

/* میانبرهای صفحه‌کلید: ناوبری سریع (Alt+عدد)، ثبت فرم (Ctrl+S)، جمع‌کردن منو (Ctrl+B)، بستن (Esc) و راهنما (?) */
const SIDE_NAV_SHORTCUTS = { Digit1: '#/dashboard', Digit2: '#/sales', Digit3: '#/products', Digit4: '#/customers', Digit5: '#/warehouse', Digit6: '#/cheques', Digit7: '#/reports', Digit8: '#/settings' };
function submitCurrentForm() {
  const form = document.querySelector('#modalRoot form') || document.querySelector('#app form.form-card') || document.querySelector('#app form');
  if (!form) { toast('فرمی برای ثبت در این صفحه نیست', 'error'); return false; }
  const btn = form.querySelector('[type="submit"]');
  if (form.requestSubmit) form.requestSubmit(btn || undefined);
  return true;
}
document.addEventListener('keydown', (e) => {
  const t = e.target;
  const inField = !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  const modalOpen = !!document.querySelector('#modalRoot .modal-card');
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey) {
    const k = (e.key || '').toLowerCase();
    if (k === 's') { e.preventDefault(); submitCurrentForm(); return; }
    if (k === 'b' && window.innerWidth >= 1024) {
      e.preventDefault();
      const collapsed = document.body.classList.toggle('side-collapsed');
      try { localStorage.setItem('saren-collapsed', collapsed ? '1' : '0'); } catch (err) { void err; }
    }
    return;
  }
  if (e.key === 'Escape') {
    if (modalOpen) { closeModal(false); return; }
    if (document.body.classList.contains('drawer-open')) { document.body.classList.remove('drawer-open'); return; }
    const gs = $('#globalSearchResults');
    if (gs && !gs.hidden) { gs.hidden = true; return; }
    closeAccFlyout();
    if (document.activeElement && (document.activeElement.id === 'menuSearch' || document.activeElement.id === 'globalSearch')) document.activeElement.blur();
    return;
  }
  if (modalOpen || inField || e.ctrlKey || e.metaKey) return;
  if (e.altKey) {
    const dest = SIDE_NAV_SHORTCUTS[e.code];
    if (dest) { e.preventDefault(); if (location.hash !== dest) location.hash = dest; }
    return;
  }
  if (e.key === '?' || e.key === '؟') {
    e.preventDefault();
    ui.helpOpen = 'shortcuts';
    if ((location.hash || '').indexOf('#/help') === 0) render(); else location.hash = '#/help';
  }
});

/* بستن دراور موبایل با کلیک روی لینک‌های ناوبری */
document.addEventListener('click', (e) => {
  if (e.target.closest('#sidebar a')) document.body.classList.remove('drawer-open');
});

/* ============ PWA: نصب روی گوشی و اجرای آفلاین ============ */
let deferredInstallPrompt = null;
function pwaStandalone() {
  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch (e) { void e; }
  return !!(window.navigator && window.navigator.standalone === true);
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstallPrompt = e; });
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; toast('سارن نصب شد'); });
function promptInstall() {
  if (pwaStandalone()) { toast('سارن همین حالا نصب است'); return; }
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    Promise.resolve(deferredInstallPrompt.userChoice).then((c) => {
      deferredInstallPrompt = null;
      if (c && c.outcome === 'accepted') toast('سارن در حال نصب است');
    }).catch(() => { deferredInstallPrompt = null; });
    return;
  }
  toast('برای نصب سارن: از منوی مرورگر «نصب برنامه» یا «افزودن به صفحه اصلی» را انتخاب کنید؛ در آیفون دکمه اشتراک‌گذاری را بزنید و «افزودن به صفحه اصلی» را انتخاب کنید.');
}
function registerPWA() {
  if (pwaStandalone()) document.body.classList.add('pwa-standalone');
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('ثبت سرویس‌ورکر PWA ناموفق:', err));
  });
}

/* اسکرین لودینگ: تراکتور در ۲٫۷ ثانیه مسیر را طی می‌کند و درصد ۰ تا ۱۰۰ هم‌گام پر می‌شود */
function startLoaderAnimation() {
  const el = document.getElementById('sarenLoader');
  if (!el) return Promise.resolve();
  const pctEl = el.querySelector('.loader-pct');
  const barEl = el.querySelector('.loader-bar-fill');
  const tractor = el.querySelector('#loaderTractor');
  const road = el.querySelector('#loaderRoadProg');
  const path = el.querySelector('#loaderRoadPath');
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const DURATION = reduced ? 400 : 2700;
  let len = 0;
  try { len = path ? path.getTotalLength() : 0; } catch (e) { void e; }
  if (road && len) { road.style.strokeDasharray = len; road.style.strokeDashoffset = len; }
  return new Promise((resolve) => {
    const t0 = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - t0) / DURATION);
      const e2 = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pct = Math.round(e2 * 100);
      if (pctEl) pctEl.textContent = faNum(pct) + '٪';
      el.setAttribute('aria-valuenow', String(pct));
      if (barEl) barEl.style.transform = 'scaleX(' + e2 + ')';
      if (len && tractor && path) {
        const d = len * e2;
        const pt = path.getPointAtLength(d);
        const pa = path.getPointAtLength(Math.max(0, d - 2));
        const pb = path.getPointAtLength(Math.min(len, d + 2));
        const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180 / Math.PI;
        tractor.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ') rotate(' + (ang - 180).toFixed(1) + ')');
        if (road) road.style.strokeDashoffset = len * (1 - e2);
      }
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}
function hideLoader() {
  const el = document.getElementById('sarenLoader');
  if (!el) return;
  el.classList.add('loader-hide');
  setTimeout(() => { try { el.remove(); } catch (e) { void e; } }, 600);
}

/* قفل ضدتکرار فرم‌ها: ارسال دوم در کمتر از یک ثانیه (دابل‌کلیک/اینتر دوباره) جلویش گرفته می‌شود */
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!f || f.tagName !== 'FORM') return;
  if (f.dataset.busy === '1') { e.preventDefault(); e.stopImmediatePropagation(); return; }
  f.dataset.busy = '1';
  setTimeout(() => { f.dataset.busy = ''; }, 900);
}, true);

/* ============ شروع ============ */
const loaderPromise = startLoaderAnimation();
loadState();
if (window.__sarenQuarantineNotice) {
  try { toast('هشدار: دادهٔ ذخیره‌شدهٔ قبلی خراب یا ناقص تشخیص داده شد و نسخهٔ خام آن نگه داشته شد تا قابل بازیابی باشد.', 'error'); } catch (e) { void e; }
}
verifySecret('123456', state.user.password).then((b) => { if (b) ui.defaultPassWarn = true; }).catch(() => {});
try { if (localStorage.getItem('saren-collapsed') === '1') document.body.classList.add('side-collapsed'); } catch (e) { void e; }
applyTheme();
registerPWA();
try { if (sessionStorage.getItem('saren-locked') === '1') ui.locked = true; } catch (e) { void e; }
render();
loaderPromise.then(hideLoader);
