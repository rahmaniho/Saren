/* ================= SAREN — ماژول باغ: نماها =================
   داشبورد بازدید، کشاورزان، پرونده باغ‌ها، بازدید چندمرحله‌ای، بانک آفات،
   نسخه کارشناسی، تقویم، عملیات، نقشه، گزارش‌ها و تنظیمات کشاورزی. */
'use strict';

/* ---------- کمکی‌های نمایش ---------- */
function fzOpts(list, selected, emptyLabel) {
  return (emptyLabel !== undefined ? '<option value="">' + esc(emptyLabel) + '</option>' : '') +
    list.map((x) => '<option value="' + esc(x) + '"' + (x === selected ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
}
function fzBars(rows, unit) {
  if (!rows.length) return '<p class="muted small">داده‌ای نیست</p>';
  const max = Math.max(1, ...rows.map((r) => +r.value || 0));
  return '<div class="fz-bars">' + rows.map((r) =>
    '<div class="fz-bar-row"><span class="fz-bar-label">' + esc(r.label) + '</span><span class="fz-bar-track"><span class="fz-bar-fill" style="width:' + Math.max(2, Math.round((+r.value || 0) / max * 100)) + '%"></span></span><strong>' + faNum(r.value) + (unit ? ' ' + esc(unit) : '') + '</strong></div>').join('') + '</div>';
}
function fzStatusBadge(v) {
  const map = { 'پیش‌نویس': 'b-gray', 'برنامه‌ریزی‌شده': 'b-blue', 'در حال انجام': 'b-amber', 'انجام‌شده': 'b-green', 'لغوشده': 'b-red' };
  return badge(v.visitStatus || 'انجام‌شده', map[v.visitStatus] || 'b-gray');
}
function fzRxBadge(rx) {
  const s = rxEffectiveStatus(rx);
  const map = { 'پیش‌نویس': 'b-gray', 'در انتظار تأیید': 'b-amber', 'تأییدشده': 'b-green', 'ابلاغ‌شده': 'b-blue', 'منقضی‌شده': 'b-red', 'لغوشده': 'b-red' };
  return badge(s, map[s] || 'b-gray');
}
function fzFarmSubMenu() {
  const perm = farmPerms();
  const items = [
    ['#/farm', 'grid', 'داشبورد بازدید'],
    ['#/farm/farmers', 'users', 'کشاورزان و مالکان باغ'],
    ['#/farms', 'tree', 'پرونده باغ‌ها'],
    ['#/visits', 'sprout', 'بازدیدهای میدانی'],
    ['#/farm/calendar', 'calendar', 'تقویم بازدید'],
    ['#/farm/pests', 'bug', 'آفات و بیماری‌ها'],
    ['#/prescriptions', 'doc', 'نسخه‌های کارشناسی'],
    ['#/farm/tasks', 'checkCircle', 'برنامه عملیات کشاورزی'],
    ['#/farm/sales', 'cart', 'فروش حاصل از بازدید'],
    ['#/farm/map', 'pin', 'نقشه باغ‌ها'],
    ['#/farm/reports', 'chart', 'گزارش‌های تخصصی'],
  ];
  if (perm.canSettings) items.push(['#/farm/settings', 'sliders', 'تنظیمات کشاورزی']);
  return '<nav class="fz-subnav">' + items.map((it) =>
    '<a class="fz-subnav-link" href="' + it[0] + '">' + icon(it[1]) + esc(it[2]) + '</a>').join('') + '</nav>';
}
function fzCustomerName(id) { const c = id ? findCustomer(id) : null; return c ? c.name : ''; }
function fzVisitCustomerName(v) {
  const f = v.farmId ? findFarm(v.farmId) : null;
  return fzCustomerName((f && f.customerId) || v.customerId);
}

/* ================= داشبورد بازدید ================= */
function viewFarmDashboard() {
  const f = ui.farmDash || (ui.farmDash = { from: '', to: '', expert: '', crop: '' });
  const s = farmDashboardStats(f);
  const fa = jalaliParts(todayISO());
  let h = pageHead('داشبورد بازدید و مدیریت باغ', 'نمای مدیریتی از داده‌های واقعی باغ‌ها، بازدیدها، نسخه‌ها و فروش حاصل از بازدید',
    '<a class="btn btn-primary" href="#/visits/new">' + icon('plus') + ' بازدید جدید</a> <a class="btn btn-ghost" href="#/farms/new">' + icon('tree') + ' باغ جدید</a>');
  h += fzFarmSubMenu();
  h += '<form id="fzDashFilter" class="card fz-filter-card"><div class="form-grid">' +
    '<label class="fld"><span>از تاریخ</span><input type="date" class="inp" id="fzf-from" value="' + esc(f.from || '') + '"></label>' +
    '<label class="fld"><span>تا تاریخ</span><input type="date" class="inp" id="fzf-to" value="' + esc(f.to || '') + '"></label>' +
    '<label class="fld"><span>کارشناس</span><select class="inp" id="fzf-expert">' + fzOpts(farmExpertsList(), f.expert, 'همه کارشناسان') + '</select></label>' +
    '<label class="fld"><span>محصول</span><select class="inp" id="fzf-crop">' + fzOpts(farmCropsNamesList(), f.crop, 'همه محصولات') + '</select></label>' +
    '</div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">' + icon('search') + ' اعمال فیلتر</button>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-farm-action="farm-dash-reset">حذف فیلتر</button></div></form>';
  const cards = [
    ['users', 'کشاورزان دارای باغ', s.farmersWithFarm, 'green', 'نفر'],
    ['tree', 'باغ‌های ثبت‌شده', s.farmsCount, 'green', 'باغ'],
    ['scale', 'مساحت کل باغ‌ها', s.totalArea ? faNum(Math.round(s.totalArea * 10) / 10) : '۰', 'blue', 'واحد مساحت ثبت‌شده'],
    ['checkCircle', 'بازدید امروز', s.todayVisits, 'green', fmtDate(todayISO())],
    ['calendar', 'بازدید این هفته', s.weekVisits, 'amber', ''],
    ['calendar', 'بازدید این ماه (' + MONTH_NAMES_J[fa.jm - 1] + ')', s.monthVisits, 'blue', ''],
    ['alert', 'پیگیری‌های عقب‌افتاده', s.overdueFollowups, 'red', 'اقدام لازم'],
    ['users', 'باغ‌های نیازمند توجه', s.attentionFarms, 'red', 'باغ'],
    ['doc', 'نسخه‌های صادرشده', s.rxIssued, 'green', 'تأیید/ابلاغ‌شده'],
    ['clock', 'نسخه‌های در انتظار تأیید', s.rxPending, 'amber', 'بررسی مدیر'],
    ['bell', 'پیگیری‌های باز', s.openFollowups, 'blue', 'مورد'],
    ['wallet', 'فروش حاصل از بازدید', money(s.visitSalesValue), 'green', faNum(s.visitSalesCount) + ' فاکتور'],
    ['trend', 'نرخ تبدیل نسخه به فروش', faNum(s.conversionRate) + '٪', 'amber', faNum(s.proformaCount) + ' پیش‌فاکتور'],
  ];
  h += '<div class="fz-kpis">' + cards.map((c) =>
    '<div class="stat-card tone-' + c[3] + '"><span class="stat-ic">' + icon(c[0]) + '</span><span class="stat-label">' + esc(c[1]) + '</span><strong class="stat-value">' + c[2] + '</strong>' + (c[4] ? '<span class="stat-sub">' + esc(c[4]) + '</span>' : '') + '</div>').join('') + '</div>';
  const followed = (state.visits || []).filter((v) => farmFollowupStatus(v) === 'انجام‌شده').length;
  const openF = (state.visits || []).filter((v) => farmFollowupStatus(v) === 'باز').length;
  h += '<section class="fz-grid2">' +
    '<div class="card"><h3>روند ماهانه بازدیدها (۶ ماه شمسی اخیر)</h3>' + fzBars(s.monthly.map((m) => ({ label: m.label, value: m.count })), 'بازدید') + '</div>' +
    '<div class="card"><h3>بازدید به تفکیک کارشناس</h3>' + fzBars(Object.keys(s.byExpert).map((k) => ({ label: k, value: s.byExpert[k] })), 'بازدید') + '</div>' +
    '<div class="card"><h3>توزیع محصولات باغی (بر اساس مساحت قطعات)</h3>' + fzBars(Object.keys(s.byCrop).filter((k) => s.byCrop[k] > 0).map((k) => ({ label: k, value: Math.round(s.byCrop[k] * 10) / 10 }))) + '</div>' +
    '<div class="card"><h3>فراوانی آفات و بیماری‌ها (تشخیص‌های ثبت‌شده)</h3>' + fzBars(Object.keys(s.byPest).map((k) => ({ label: k, value: s.byPest[k] })), 'تشخیص') + '</div>' +
    '<div class="card"><h3>پیگیری‌ها</h3><p class="small">پیگیری موفق: <strong>' + faNum(followed) + '</strong> · باز: <strong>' + faNum(openF) + '</strong></p>' +
    fzBars([{ label: 'انجام‌شده', value: followed }, { label: 'باز', value: openF }, { label: 'عقب‌افتاده', value: s.overdueFollowups }]) + '</div>' +
    '<div class="card"><h3>فروش حاصل از بازدید</h3><p class="small">فاکتورهای تأییدشده متصل به نسخه کارشناسی: <strong>' + faNum(s.visitSalesCount) + '</strong> · ارزش: <strong>' + money(s.visitSalesValue) + '</strong><br>پیش‌فاکتورهای صادرشده از نسخه: <strong>' + faNum(s.proformaCount) + '</strong></p>' +
    '<div class="head-actions"><a class="btn btn-ghost btn-sm" href="#/farm/sales">مشاهده جزئیات فروش</a><a class="btn btn-ghost btn-sm" href="#/farm/reports">گزارش عملکرد</a></div></div>' +
    '</section>';
  const overdue = (state.visits || []).filter(farmIsOverdue).slice(0, 8);
  h += '<div class="card"><h3>پیگیری‌های عقب‌افتاده و بازدیدهای پیش رو</h3>';
  if (!overdue.length) h += '<p class="muted small">پیگیری عقب‌افتاده‌ای وجود ندارد.</p>';
  else h += '<div class="list-stack">' + overdue.map((v) => {
    const fm = farmOfVisit(v);
    return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-red">' + icon('alert') + '</span><div><strong>' + esc(fm ? fm.name : (v.farmName || 'باغ')) + '</strong><small>' + esc(fzVisitCustomerName(v)) + ' · مراجعه بعدی: ' + fmtDate(v.nextVisitDate) + (v.expert ? ' · ' + esc(v.expert) : '') + '</small></div></div><div class="visit-side"><a class="btn btn-primary btn-sm" href="#/visits/' + v.id + '">پیگیری</a></div></article>';
  }).join('') + '</div>';
  h += '</div>';
  return h;
}
function bindFarmDashboard() {
  const f = $('#fzDashFilter'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    ui.farmDash = { from: $('#fzf-from').value, to: $('#fzf-to').value, expert: $('#fzf-expert').value, crop: $('#fzf-crop').value };
    render();
  });
}

/* ================= کشاورزان و مالکان باغ ================= */
function viewFarmers() {
  let h = pageHead('کشاورزان و مالکان باغ', 'مشتریان سارن و باغ‌های هر کشاورز (اطلاعات تماس مستقیماً از پرونده مشتری خوانده می‌شود)',
    '<a class="btn btn-primary" href="#/farms/new">' + icon('plus') + ' ثبت باغ جدید</a>');
  h += fzFarmSubMenu();
  const rows = (state.customers || []).slice().sort((a, b) => customerFarms(b.id).length - customerFarms(a.id).length);
  if (!rows.length) h += emptyState('users', 'مشتری ثبت نشده است', 'ابتدا از بخش مشتریان، کشاورز را ثبت کنید.', '<a class="btn btn-primary" href="#/customers/new">ثبت مشتری</a>');
  else h += '<div class="list-stack">' + rows.map((c) => {
    const farms = customerFarms(c.id);
    const area = farms.reduce((a, fm) => a + farmTotalArea(fm), 0);
    const last = (state.visits || []).filter((v) => v.customerId === c.id || farms.some((fm) => fm.id === v.farmId)).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
    return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-green">' + icon('users') + '</span><div><strong>' + esc(c.name) + '</strong>' +
      '<small>' + esc(c.type || '') + (c.mobile ? ' · ' + esc(c.mobile) : '') + (c.city ? ' · ' + esc(c.city) : '') + '</small>' +
      '<p class="visit-findings">' + faNum(farms.length) + ' باغ' + (area ? ' · مجموع مساحت ' + faNum(Math.round(area * 10) / 10) : '') + (last ? ' · آخرین بازدید: ' + fmtDate(last.date) : ' · بازدیدی ثبت نشده است') + '</p></div></div>' +
      '<div class="visit-side">' + (farms.length ? '<a class="btn btn-ghost btn-sm" href="#/farms?customer=' + c.id + '">باغ‌ها (' + faNum(farms.length) + ')</a>' : '<a class="btn btn-ghost btn-sm" href="#/farms/new?customer=' + c.id + '">ثبت باغ</a>') +
      '<a class="btn btn-ghost btn-sm" href="#/customers/' + c.id + '">پرونده مشتری</a></div></article>';
  }).join('') + '</div>';
  return h;
}

/* ================= پرونده باغ‌ها ================= */
function viewFarmsList(query) {
  const q = (query && query.customer) ? query.customer : '';
  const search = (ui.farmSearch || '').trim();
  let list = (state.farms || []).filter((f) => !f.deletedAt);
  if (q) list = list.filter((f) => f.customerId === q);
  if (search) list = list.filter((f) => [f.name, f.ownerName, f.province, f.city, f.region, fzCustomerName(f.customerId)].join(' ').indexOf(search) > -1);
  let h = pageHead('پرونده باغ‌ها', (q ? 'باغ‌های ' + esc(fzCustomerName(q)) + ' — ' : '') + faNum(list.length) + ' باغ ثبت‌شده',
    '<a class="btn btn-primary" href="#/farms/new' + (q ? '?customer=' + q : '') + '">' + icon('plus') + ' ثبت باغ جدید</a>');
  h += fzFarmSubMenu();
  h += '<div class="card fz-filter-card"><label class="fld grow"><span>جست‌وجوی باغ، مالک، شهر یا کشاورز</span><input id="fzFarmSearch" class="inp" type="search" value="' + esc(search) + '" placeholder="مثلاً: علی، شیراز، باغ پسته…"></label></div>';
  if (!list.length) h += emptyState('tree', 'باغی یافت نشد', 'با «ثبت باغ جدید» اولین پرونده باغ را بسازید؛ هر مشتری می‌تواند چند باغ داشته باشد.', '<a class="btn btn-primary" href="#/farms/new">ثبت باغ جدید</a>');
  else h += '<div class="list-stack">' + list.map((f) => {
    const plots = farmPlotsOf(f.id);
    const crops = farmCropsOfFarm(f.id).map((c) => c.cropName).filter(Boolean);
    const visits = (state.visits || []).filter((v) => v.farmId === f.id).length;
    const needs = (state.visits || []).some((v) => v.farmId === f.id && farmIsOverdue(v));
    return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-green">' + icon('tree') + '</span><div><strong>' + esc(f.name) + '</strong>' +
      '<small>' + esc(fzCustomerName(f.customerId)) + (f.ownerName && f.ownerName !== fzCustomerName(f.customerId) ? ' · بهره‌بردار: ' + esc(f.ownerName) : '') + ' · ' + esc(farmLocationText(f)) + '</small>' +
      '<p class="visit-findings">' + faNum(plots.length) + ' قطعه' + (farmTotalArea(f) ? ' · ' + faNum(Math.round(farmTotalArea(f) * 10) / 10) + ' واحد مساحت' : '') + (crops.length ? ' · ' + esc(Array.from(new Set(crops)).join('، ')) : '') + ' · ' + faNum(visits) + ' بازدید' + (needs ? ' · <span class="text-danger">دارای پیگیری عقب‌افتاده</span>' : '') + '</p></div></div>' +
      '<div class="visit-side">' + badge(f.status || 'فعال', f.status === 'فعال' ? 'b-green' : 'b-gray') + '<small>ثبت: ' + fmtDate((f.createdAt || '').slice(0, 10)) + '</small>' +
      '<span class="visit-btns"><a class="btn btn-primary btn-sm" href="#/farms/' + f.id + '/passport">شناسنامه دیجیتال</a><a class="btn btn-ghost btn-sm" href="#/farms/' + f.id + '">پرونده باغ</a><a class="btn btn-ghost btn-sm" href="#/visits/new?farm=' + f.id + '">بازدید جدید</a></span></div></article>';
  }).join('') + '</div>';
  return h;
}
function bindFarmsList() {
  const inp = $('#fzFarmSearch'); if (!inp) return;
  inp.addEventListener('input', () => { ui.farmSearch = inp.value; const pos = inp.selectionStart; render(); const n = $('#fzFarmSearch'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } });
}
function fzPlotBlockHTML(plot, crops) {
  const p = plot || {}, cs = crops || [];
  const cropRow = (c) => { c = c || {};
    return '<div class="fz-crop-row" data-crop-id="' + esc(c.id || '') + '">' +
      '<label class="fld"><span>نوع محصول *</span><input class="inp fz-c-cropName" value="' + esc(c.cropName || '') + '" placeholder="سیب، پسته، گندم…"></label>' +
      '<label class="fld"><span>رقم</span><input class="inp fz-c-variety" value="' + esc(c.variety || '') + '"></label>' +
      '<label class="fld"><span>تعداد درخت/بوته</span><input class="inp fz-c-treeCount" type="number" min="0" value="' + esc(c.treeCount || '') + '"></label>' +
      '<label class="fld"><span>سن درختان (سال)</span><input class="inp fz-c-treeAge" type="number" min="0" value="' + esc(c.treeAge || '') + '"></label>' +
      '<label class="fld"><span>سال کاشت</span><input class="inp fz-c-plantYear" value="' + esc(c.plantYear || '') + '" placeholder="۱۴۰۱"></label>' +
      '<button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del" title="حذف محصول">' + icon('trash') + '</button></div>';
  };
  return '<div class="card fz-plot-block" data-plot-id="' + esc(p.id || '') + '">' +
    '<div class="fz-block-head"><strong>قطعه</strong><button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del" title="حذف قطعه">' + icon('trash') + '</button></div>' +
    '<input type="hidden" class="fz-p-id" value="' + esc(p.id || '') + '">' +
    '<div class="form-grid">' +
    '<label class="fld"><span>نام/شماره قطعه</span><input class="inp fz-p-name" value="' + esc(p.name || '') + '" placeholder="قطعه ۱ — ضلع شرقی"></label>' +
    '<label class="fld"><span>مساحت</span><input class="inp fz-p-area" type="number" step="any" min="0" value="' + esc(p.area || '') + '"></label>' +
    '<label class="fld"><span>سیستم آبیاری</span><select class="inp fz-p-irrigation">' + fzOpts(FARM_IRRIGATIONS, p.irrigation || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>نوع خاک</span><select class="inp fz-p-soil">' + fzOpts(FARM_SOILS, p.soilType || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>منبع آب</span><select class="inp fz-p-water">' + fzOpts(FARM_WATER_SOURCES, p.waterSource || '', 'انتخاب…') + '</select></label>' +
    '</div><label class="fld"><span>توضیحات تخصصی قطعه</span><input class="inp fz-p-notes" value="' + esc(p.notes || '') + '"></label>' +
    '<h4>محصولات این قطعه</h4><div class="fz-crops">' + (cs.length ? cs.map(cropRow).join('') : cropRow(null)) + '</div>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-crop-add">' + icon('plus') + ' افزودن محصول به قطعه</button></div>';
}
function viewFarmForm(farmId, query) {
  const f = farmId ? findFarm(farmId) : null;
  const preCust = (!f && query && query.customer) ? query.customer : '';
  const plots = f ? farmPlotsOf(f.id) : [];
  let h = backLink('#/farms', 'بازگشت به پرونده باغ‌ها');
  h += pageHead(f ? 'ویرایش باغ' : 'ثبت باغ جدید', 'پرونده مستقل باغ؛ اطلاعات تماس از پرونده مشتری خوانده می‌شود');
  h += '<form id="fzFarmForm" class="card form-card"><div class="form-grid">' +
    '<label class="fld"><span>مشتری مرتبط *</span><select id="frm-customer" class="inp" required><option value="">انتخاب مشتری…</option>' +
      (state.customers || []).map((c) => '<option value="' + c.id + '"' + (((f && f.customerId) || preCust) === c.id ? ' selected' : '') + '>' + esc(c.name) + (c.mobile ? ' — ' + esc(c.mobile) : '') + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>نام باغ *</span><input id="frm-name" class="inp" required value="' + esc(f ? f.name : '') + '" placeholder="باغ پسته احمدآباد"></label>' +
    '<label class="fld"><span>نام مالک/بهره‌بردار</span><input id="frm-owner" class="inp" value="' + esc(f ? f.ownerName : '') + '"></label>' +
    '<label class="fld"><span>نوع مالکیت</span><select id="frm-ownership" class="inp">' + fzOpts(FARM_OWNERSHIP, f ? f.ownership : 'مالک') + '</select></label>' +
    '<label class="fld"><span>وضعیت فعالیت</span><select id="frm-status" class="inp">' + fzOpts(FARM_ACT_STATUSES, f ? f.status : 'فعال') + '</select></label>' +
    '<label class="fld"><span>استان</span><input id="frm-province" class="inp" value="' + esc(f ? f.province : '') + '"></label>' +
    '<label class="fld"><span>شهرستان</span><input id="frm-city" class="inp" value="' + esc(f ? f.city : '') + '"></label>' +
    '<label class="fld"><span>منطقه</span><input id="frm-region" class="inp" value="' + esc(f ? f.region : '') + '"></label>' +
    '<label class="fld"><span>مساحت کل (در صورت نبود قطعه)</span><input id="frm-area" class="inp" type="number" step="any" min="0" value="' + esc(f ? f.area : '') + '"></label>' +
    '<label class="fld"><span>عرض جغرافیایی (اختیاری)</span><input id="frm-lat" class="inp" dir="ltr" inputmode="decimal" value="' + esc(f ? f.lat : '') + '" placeholder="35.6892"></label>' +
    '<label class="fld"><span>طول جغرافیایی (اختیاری)</span><input id="frm-lng" class="inp" dir="ltr" inputmode="decimal" value="' + esc(f ? f.lng : '') + '" placeholder="51.3890"></label>' +
    '</div>' +
    '<div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-geolocate">' + icon('pin') + ' دریافت موقعیت دستگاه</button><span class="muted tiny">مختصات اختیاری است و نبود آن هیچ محدودیتی ایجاد نمی‌کند.</span></div>' +
    '<label class="fld"><span>آدرس کامل</span><input id="frm-address" class="inp" value="' + esc(f ? f.address : '') + '"></label>' +
    '<label class="fld"><span>توضیحات</span><textarea id="frm-notes" class="inp" rows="2">' + esc(f ? f.notes : '') + '</textarea></label>' +
    '<div id="fzPlotsWrap">' + (plots.length ? plots.map((p) => fzPlotBlockHTML(p, farmCropsOfPlot(p.id))).join('') : fzPlotBlockHTML(null, [])) + '</div>' +
    '<button type="button" class="btn btn-ghost" data-farm-action="farm-plot-add">' + icon('plus') + ' افزودن قطعه و محصول</button>' +
    '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + (f ? ' ذخیره تغییرات باغ' : ' ثبت باغ') + '</button></div></form>';
  return h;
}
function fzReadPlots() {
  return $$('#fzPlotsWrap .fz-plot-block').map((blk) => ({
    id: $('.fz-p-id', blk).value || '',
    fields: {
      name: $('.fz-p-name', blk).value.trim(), area: $('.fz-p-area', blk).value,
      irrigation: $('.fz-p-irrigation', blk).value, soilType: $('.fz-p-soil', blk).value,
      waterSource: $('.fz-p-water', blk).value, notes: $('.fz-p-notes', blk).value.trim(),
    },
    crops: $$('.fz-crop-row', blk).map((r) => ({
      id: r.dataset.cropId || '',
      fields: {
        cropName: $('.fz-c-cropName', r).value.trim(), variety: $('.fz-c-variety', r).value.trim(),
        treeCount: $('.fz-c-treeCount', r).value, treeAge: $('.fz-c-treeAge', r).value, plantYear: $('.fz-c-plantYear', r).value.trim(),
      },
    })).filter((c) => c.fields.cropName),
  })).filter((p) => p.fields.name || p.fields.area || p.crops.length);
}
function bindFarmForm(farmId) {
  const form = $('#fzFarmForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const custId = $('#frm-customer').value;
    if (!custId) { toast('مشتری مرتبط را انتخاب کنید', 'error'); return; }
    const cust = findCustomer(custId);
    const data = {
      customerId: custId, name: $('#frm-name').value.trim(), ownerName: $('#frm-owner').value.trim() || (cust ? cust.name : ''),
      ownership: $('#frm-ownership').value, status: $('#frm-status').value,
      province: $('#frm-province').value.trim(), city: $('#frm-city').value.trim(), region: $('#frm-region').value.trim(),
      area: $('#frm-area').value, address: $('#frm-address').value.trim(), notes: $('#frm-notes').value.trim(),
      lat: $('#frm-lat').value.trim(), lng: $('#frm-lng').value.trim(),
    };
    const farm = upsertFarm(data, fzReadPlots(), farmId || null);
    if (!farm) return;
    toast(farmId ? 'باغ به‌روزرسانی شد' : 'باغ ثبت شد');
    location.hash = '#/farms/' + farm.id; render();
  });
}
function viewFarmDetail(id) {
  const f = findFarm(id);
  if (!f) return emptyState('tree', 'باغ یافت نشد', 'ممکن است باغ بایگانی یا حذف شده باشد.');
  const cust = f.customerId ? findCustomer(f.customerId) : null;
  const plots = farmPlotsOf(f.id);
  const visits = (state.visits || []).filter((v) => v.farmId === f.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const tasks = farmTasksOfFarm(f.id).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  const rxs = (state.prescriptions || []).filter((r) => r.farmId === f.id);
  let h = backLink('#/farms', 'بازگشت به باغ‌ها');
  h += pageHead(f.name, farmLocationText(f) + (farmTotalArea(f) ? ' · ' + faNum(Math.round(farmTotalArea(f) * 10) / 10) + ' واحد مساحت' : ''),
    '<a class="btn btn-primary" href="#/visits/new?farm=' + f.id + '">' + icon('plus') + ' بازدید جدید</a> <a class="btn btn-ghost" href="#/farms/' + f.id + '/edit">' + icon('pencil') + ' ویرایش</a> <a class="btn btn-ghost" href="#/farms/' + f.id + '/passport">' + icon('shield') + ' شناسنامه دیجیتال</a> <button type="button" class="btn btn-ghost" data-farm-action="farm-print-checklist" data-id="' + f.id + '">' + icon('printer') + ' چک‌لیست کاغذی</button> <button type="button" class="btn btn-ghost" data-farm-action="farm-print-history" data-id="' + f.id + '">' + icon('printer') + ' تاریخچه کامل باغ</button>');
  h += fzFarmSubMenu();
  const lat = parseFloat(f.lat), lng = parseFloat(f.lng);
  const hasCoord = isFinite(lat) && isFinite(lng) && (lat || lng);
  h += '<section class="fz-grid2"><div class="card"><h3>مشخصات پرونده</h3><dl class="fz-dl">' +
    '<dt>کشاورز</dt><dd>' + (cust ? '<a href="#/customers/' + cust.id + '">' + esc(cust.name) + '</a>' : '—') + '</dd>' +
    '<dt>مالک/بهره‌بردار</dt><dd>' + esc(f.ownerName || (cust ? cust.name : '—')) + '</dd>' +
    '<dt>تماس (از پرونده مشتری)</dt><dd>' + esc(cust && cust.mobile ? cust.mobile : 'ثبت نشده') + '</dd>' +
    '<dt>منطقه</dt><dd>' + esc(farmLocationText(f)) + '</dd>' +
    '<dt>آدرس</dt><dd>' + esc(f.address || '—') + '</dd>' +
    '<dt>نوع مالکیت</dt><dd>' + esc(f.ownership || '—') + ' · ' + badge(f.status || 'فعال', f.status === 'فعال' ? 'b-green' : 'b-gray') + '</dd>' +
    '<dt>شناسه پرونده</dt><dd dir="ltr">' + esc(f.code || f.id) + '</dd>' +
    '<dt>تاریخ ثبت</dt><dd>' + fmtDate((f.createdAt || '').slice(0, 10)) + (f.createdBy ? ' — ' + esc(f.createdBy) : '') + '</dd>' +
    (f.notes ? '<dt>توضیحات</dt><dd>' + esc(f.notes) + '</dd>' : '') +
    '</dl>' +
    (hasCoord ? '<div class="head-actions"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=15/' + lat + '/' + lng + '">' + icon('pin') + ' مشاهده موقعیت در نقشه خارجی</a></div>' : '<p class="muted small">مختصات جغرافیایی ثبت نشده است؛ آدرس متنی جایگزین آن در بالا آمده است.</p>') +
    '</div><div class="card"><h3>قطعات و محصولات</h3>';
  if (!plots.length) h += '<p class="muted small">قطعه‌ای ثبت نشده است. <a href="#/farms/' + f.id + '/edit">ویرایش باغ</a> و افزودن قطعه.</p>';
  else h += plots.map((p) => {
    const crops = farmCropsOfPlot(p.id);
    return '<div class="fz-plot-card"><strong>' + esc(p.name || 'قطعه بدون نام') + '</strong> <small>' + (p.area ? faNum(p.area) + ' واحد مساحت · ' : '') + esc([p.irrigation, p.soilType, p.waterSource].filter(Boolean).join(' · ')) + '</small>' +
      (crops.length ? '<ul class="fz-mini-list">' + crops.map((c) => '<li><strong>' + esc(c.cropName) + '</strong>' + (c.variety ? ' (' + esc(c.variety) + ')' : '') + ' — ' + [c.treeCount ? faNum(c.treeCount) + ' درخت/بوته' : '', c.treeAge ? 'سن ' + faNum(c.treeAge) + ' سال' : '', c.plantYear ? 'کاشت ' + esc(c.plantYear) : ''].filter(Boolean).join('، ') + '</li>').join('') + '</ul>' : '<p class="muted tiny">محصولی برای این قطعه ثبت نشده است.</p>') +
      (p.notes ? '<p class="muted small">' + esc(p.notes) + '</p>' : '') + '</div>';
  }).join('');
  h += '</div></section>';
  h += '<div class="card"><h3>بازدیدهای این باغ</h3>';
  h += visits.length ? '<div class="list-stack">' + visits.slice(0, 10).map((v) => '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-green">' + icon('sprout') + '</span><div><strong>' + esc(v.visitNo || '') + ' — ' + fmtDate(v.date) + '</strong><small>' + esc(v.crop || '') + (v.expert ? ' · ' + esc(v.expert) : '') + '</small></div></div><div class="visit-side">' + fzStatusBadge(v) + '<a class="btn btn-ghost btn-sm" href="#/visits/' + v.id + '">مشاهده</a></div></article>').join('') + '</div>' : '<p class="muted small">هنوز بازدیدی برای این باغ ثبت نشده است.</p>';
  h += '</div>';
  h += '<section class="fz-grid2"><div class="card"><h3>عملیات و برنامه‌ها</h3>' +
    (tasks.length ? '<ul class="fz-mini-list">' + tasks.slice(0, 10).map((t) => '<li><strong>' + esc(t.type) + '</strong> — ' + fmtDate(t.dueDate) + ' · ' + badge(t.status, farmTaskOverdue(t) ? 'b-red' : 'b-blue') + ' <a href="#/farm/tasks">مدیریت</a></li>').join('') + '</ul>' : '<p class="muted small">عملیاتی ثبت نشده است.</p>') +
    '</div><div class="card"><h3>نسخه‌های کارشناسی این باغ</h3>' +
    (rxs.length ? '<ul class="fz-mini-list">' + rxs.slice(0, 10).map((r) => '<li><a href="#/prescriptions/' + r.id + '">' + esc(r.number) + '</a> — ' + fmtDate(r.issueDate) + ' ' + fzRxBadge(r) + '</li>').join('') + '</ul>' : '<p class="muted small">نسخه‌ای برای این باغ صادر نشده است.</p>') +
    '</div></section>';
  if (farmPerms().canManageFarms) h += '<div class="form-actions"><button type="button" class="btn btn-ghost text-danger" data-farm-action="farm-archive" data-id="' + f.id + '">بایگانی باغ (بازدیدها و فروش حفظ می‌شوند)</button></div>';
  return h;
}

/* ================= شناسنامه دیجیتال باغ =================
   پروندهٔ دائمی هر باغ: هویت و کد یکتا، سیر رشد و سلامت در بازدیدها، مشکلات
   تکرارشونده، اقدامات انجام‌شده، عملکرد و تایم‌لاین کامل تاریخچه — همه مشتق‌شده
   از رکوردهای واقعی (بازدید، مشاهده، تشخیص، توصیه، نسخه، عملیات، پیگیری، فروش)
   تا با هر بازدید جدید، شناسنامه خودکار کامل‌تر شود. */
function viewFarmPassport(id) {
  const f = findFarm(id);
  if (!f) return emptyState('tree', 'باغ یافت نشد', 'ممکن است باغ بایگانی یا حذف شده باشد.', '<a class="btn btn-primary" href="#/farms">بازگشت به پرونده باغ‌ها</a>');
  const code = farmEnsurePassportCode(f);
  const st = farmPassportStats(f.id);
  const cust = f.customerId ? findCustomer(f.customerId) : null;
  const plots = farmPlotsOf(f.id);
  const lat = parseFloat(f.lat), lng = parseFloat(f.lng);
  const hasCoord = isFinite(lat) && isFinite(lng) && (lat || lng);
  const filter = ui.farmPassportFilter || 'همه';
  const events = farmTimeline(f.id).filter((e) => filter === 'همه' || e.group === filter);
  const generalBadge = (g) => g === 'عالی' || g === 'خوب' ? 'b-green' : (g === 'ضعیف' || g === 'بحرانی') ? 'b-red' : 'b-blue';
  const healthCls = (s) => s >= 80 ? 'good' : s >= 55 ? 'mid' : 'bad';
  let h = backLink('#/farms/' + f.id, 'بازگشت به پرونده باغ');
  // --- هدر شناسنامه ---
  h += '<section class="card fzpass-hero"><div class="fzpass-hero-ic">' + icon('tree') + '</div><div class="fzpass-hero-main">' +
    '<h2>' + esc(f.name) + '</h2>' +
    '<p>' + esc([farmLocationText(f), f.address].filter(Boolean).join(' · ') || 'موقعیت ثبت نشده است') + '</p>' +
    '<div class="fzpass-meta"><span>' + icon('shield') + ' شناسنامه دیجیتال باغ</span>' +
    '<span>کد یکتا: <b dir="ltr">' + esc(code) + '</b></span>' +
    '<span>صدور: ' + fmtDate(f.passportSince || (f.createdAt || '').slice(0, 10)) + '</span>' +
    badge(f.status || 'فعال', f.status === 'فعال' ? 'b-green' : 'b-gray') + '</div>' +
    '<div class="head-actions"><a class="btn btn-primary btn-sm" href="#/visits/new?farm=' + f.id + '">' + icon('plus') + ' ثبت بازدید جدید</a>' +
    '<a class="btn btn-ghost btn-sm" href="#/farms/' + f.id + '/edit">' + icon('pencil') + ' ویرایش باغ</a>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-print-history" data-id="' + f.id + '">' + icon('printer') + ' چاپ شناسنامه و تاریخچه</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-print-checklist" data-id="' + f.id + '">' + icon('doc') + ' چک‌لیست کاغذی</button>' +
    (hasCoord ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=15/' + lat + '/' + lng + '">' + icon('pin') + ' موقعیت در نقشه</a>' : '') +
    '</div></div>' +
    '<div class="fzpass-qrbox"><div id="fzpassQr" class="fzpass-qr" data-code="' + esc(code + '|' + f.id) + '"></div><small dir="ltr">' + esc(code) + '</small></div></section>';
  // --- شاخص‌های کلیدی پرونده ---
  const kpis = [
    ['calendar', 'بازدیدهای ثبت‌شده', faNum(st.visits.length)],
    ['doc', 'نسخه‌های تأییدشده', faNum(st.rxApproved.length)],
    ['check', 'عملیات انجام‌شده', faNum(st.tasksDone) + ' از ' + faNum(st.tasks.length)],
    ['clock', 'پیگیری‌های باز', faNum(st.followupsOpen)],
    ['cart', 'فروش حاصل از بازدید', money(st.salesValue)],
    ['leaf', 'تصویر در پرونده', faNum(st.media.length)],
  ];
  h += '<section class="fzpass-kpis">' + kpis.map((k) => '<div class="card fzpass-kpi"><span class="fzpass-kpi-ic">' + icon(k[0]) + '</span><b>' + esc(k[2]) + '</b><small>' + k[1] + '</small></div>').join('') + '</section>';
  // --- سیر رشد و سلامت | مشکلات تکرارشونده ---
  h += '<section class="fz-grid2"><div class="card"><h3>' + icon('trend') + ' سیر رشد و سلامت باغ</h3>';
  if (!st.visits.length) h += '<p class="muted small">هنوز بازدیدی ثبت نشده است؛ با اولین بازدید، سیر رشد و سلامت باغ در اینجا ثبت و در طول سال‌ها کامل می‌شود.</p>';
  else {
    h += st.visits.map((v) => {
      const cond = v.condition || {}, sc = farmVisitHealth(v);
      return '<div class="fzpass-growth"><div class="fzpass-gtop"><strong>' + fmtDate(v.date) + '</strong>' +
        (cond.growthStage ? '<span class="fzpass-stage">' + esc(cond.growthStage) + '</span>' : '') +
        (cond.general ? badge(cond.general, generalBadge(cond.general)) : '') + '</div>' +
        (sc != null ? '<div class="fzpass-bar"><i class="' + healthCls(sc) + '" style="width:' + sc + '%"></i></div>' : '') +
        '<small>' + esc(v.visitNo || '') + (v.expert ? ' · ' + esc(v.expert) : '') + (v.crop ? ' · ' + esc(v.crop) : '') + '</small></div>';
    }).join('');
    if (st.healthFirst && st.healthLast && st.healthFirst.v.id !== st.healthLast.v.id) {
      h += '<p class="muted small">روند سلامت از «' + esc((st.healthFirst.v.condition || {}).general || '') + '» در ' + fmtDate(st.healthFirst.v.date) + ' به «' + esc((st.healthLast.v.condition || {}).general || '') + '» در ' + fmtDate(st.healthLast.v.date) + ' رسیده است.</p>';
    }
  }
  h += '</div><div class="card"><h3>' + icon('flask') + ' مشکلات تکرارشونده باغ</h3>';
  const probRows = (obj, label) => {
    const rows = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    if (!rows.length) return '';
    const max = rows[0][1];
    return '<h4 class="fzpass-sub">' + label + '</h4>' + rows.map((r) => '<div class="fzpass-probrow"><span>' + esc(r[0]) + '</span><span class="fzpass-probbar"><i style="width:' + Math.round(r[1] / max * 100) + '%"></i></span><b>' + faNum(r[1]) + '</b></div>').join('');
  };
  const probs = probRows(st.byDiag, 'تشخیص‌های کارشناسی') + probRows(st.byObsType, 'انواع مشاهده ثبت‌شده');
  h += probs || '<p class="muted small">هنوز تشخیص یا مشاهده‌ای ثبت نشده است؛ مشکلات شناسایی‌شده در بازدیدها به‌صورت تجمیعی اینجا نمایش داده می‌شوند تا الگوی تکرار آن‌ها در طول زمان دیده شود.</p>';
  h += '</div></section>';
  // --- اقدامات انجام‌شده | عملکرد باغ ---
  h += '<section class="fz-grid2"><div class="card"><h3>' + icon('check') + ' اقدامات انجام‌شده</h3>';
  h += st.tasksByType.length ? st.tasksByType.map((t) => '<div class="fzpass-probrow"><span>' + esc(t.type) + '</span><span class="fzpass-probbar"><i style="width:' + (t.total ? Math.round(t.done / t.total * 100) : 0) + '%"></i></span><b>' + faNum(t.done) + ' از ' + faNum(t.total) + '</b></div>').join('') : '<p class="muted small">هنوز عملیاتی برای این باغ برنامه‌ریزی نشده است.</p>';
  h += '<h4 class="fzpass-sub">اقلام نسخه‌های تأییدشده</h4>' + (st.prescribedList.length ? '<ul class="fz-mini-list">' + st.prescribedList.map((p) => '<li><strong>' + esc(p.name) + '</strong> — مجموع توصیه‌شده: ' + faNum(p.qty) + (p.unit ? ' ' + esc(p.unit) : '') + '</li>').join('') + '</ul>' : '<p class="muted small">نسخه تأییدشده‌ای صادر نشده است.</p>');
  h += '</div><div class="card"><h3>' + icon('chart') + ' عملکرد باغ</h3><dl class="fz-dl">' +
    '<dt>کارشناسان بازدیدکننده</dt><dd>' + (st.experts.length ? esc(st.experts.join('، ')) : '—') + '</dd>' +
    '<dt>اولین بازدید</dt><dd>' + (st.firstVisit ? fmtDate(st.firstVisit.date) : '—') + '</dd>' +
    '<dt>آخرین بازدید</dt><dd>' + (st.lastVisit ? fmtDate(st.lastVisit.date) + ' — ' + esc(st.lastVisit.visitNo || '') : '—') + '</dd>' +
    '<dt>عملیات عقب‌افتاده</dt><dd>' + faNum(st.tasksOverdue) + '</dd>' +
    '<dt>پیگیری‌های عقب‌افتاده</dt><dd>' + faNum(st.overdueVisits) + '</dd>' +
    '<dt>نرخ تبدیل نسخه به فروش</dt><dd>' + faNum(st.conversionRate) + '٪</dd>' +
    '<dt>عمر پرونده</dt><dd>' + faNum(st.passportAgeDays) + ' روز</dd>' +
    '</dl></div></section>';
  // --- مشخصات شناسنامه | قطعات و محصولات ---
  h += '<section class="fz-grid2"><div class="card"><h3>' + icon('shield') + ' مشخصات شناسنامه</h3><dl class="fz-dl">' +
    '<dt>کد شناسنامه</dt><dd dir="ltr">' + esc(code) + '</dd>' +
    '<dt>تاریخ صدور شناسنامه</dt><dd>' + fmtDate(f.passportSince || (f.createdAt || '').slice(0, 10)) + '</dd>' +
    '<dt>کشاورز</dt><dd>' + (cust ? '<a href="#/customers/' + cust.id + '">' + esc(cust.name) + '</a>' : '—') + '</dd>' +
    '<dt>مالک/بهره‌بردار</dt><dd>' + esc(f.ownerName || (cust ? cust.name : '—')) + '</dd>' +
    '<dt>تماس (از پرونده مشتری)</dt><dd>' + esc(cust && cust.mobile ? cust.mobile : 'ثبت نشده') + '</dd>' +
    '<dt>منطقه</dt><dd>' + esc(farmLocationText(f) || '—') + '</dd>' +
    '<dt>آدرس</dt><dd>' + esc(f.address || '—') + '</dd>' +
    '<dt>نوع مالکیت</dt><dd>' + esc(f.ownership || '—') + ' · ' + badge(f.status || 'فعال', f.status === 'فعال' ? 'b-green' : 'b-gray') + '</dd>' +
    '<dt>مجموع مساحت</dt><dd>' + (farmTotalArea(f) ? faNum(Math.round(farmTotalArea(f) * 10) / 10) + ' واحد مساحت' : '—') + '</dd>' +
    '<dt>ثبت‌کننده</dt><dd>' + esc(f.createdBy || '—') + ' · ' + fmtDate((f.createdAt || '').slice(0, 10)) + '</dd>' +
    '<dt>آخرین به‌روزرسانی</dt><dd>' + fmtDate((f.updatedAt || '').slice(0, 10)) + '</dd>' +
    (f.notes ? '<dt>توضیحات</dt><dd>' + esc(f.notes) + '</dd>' : '') +
    '</dl></div><div class="card"><h3>' + icon('tree') + ' قطعات و محصولات</h3>';
  if (!plots.length) h += '<p class="muted small">قطعه‌ای ثبت نشده است. <a href="#/farms/' + f.id + '/edit">ویرایش باغ</a> و افزودن قطعه.</p>';
  else h += plots.map((p) => {
    const crops = farmCropsOfPlot(p.id);
    return '<div class="fz-plot-card"><strong>' + esc(p.name || 'قطعه بدون نام') + '</strong> <small>' + (p.area ? faNum(p.area) + ' واحد مساحت · ' : '') + esc([p.irrigation, p.soilType, p.waterSource].filter(Boolean).join(' · ')) + '</small>' +
      (crops.length ? '<ul class="fz-mini-list">' + crops.map((c) => '<li><strong>' + esc(c.cropName) + '</strong>' + (c.variety ? ' (' + esc(c.variety) + ')' : '') + ' — ' + [c.treeCount ? faNum(c.treeCount) + ' درخت/بوته' : '', c.treeAge ? 'سن ' + faNum(c.treeAge) + ' سال' : '', c.plantYear ? 'کاشت ' + esc(c.plantYear) : ''].filter(Boolean).join('، ') + '</li>').join('') + '</ul>' : '<p class="muted tiny">محصولی برای این قطعه ثبت نشده است.</p>') +
      (p.notes ? '<p class="muted small">' + esc(p.notes) + '</p>' : '') + '</div>';
  }).join('');
  h += '</div></section>';
  // --- گالری تصاویر بازدیدها ---
  h += '<section class="card"><h3>' + icon('leaf') + ' گالری تصاویر باغ در بازدیدها</h3>';
  h += st.media.length ? '<div class="fzpass-gallery">' + st.media.map((m) => { const v = findVisit(m.visitId); return '<a class="fzpass-photo" href="#/visits/' + m.visitId + '"><img data-farm-media="' + m.id + '" alt="' + esc(m.name || 'تصویر باغ') + '" loading="lazy"><small>' + esc(m.name || 'تصویر بازدید') + (v && v.date ? ' · ' + fmtDate(v.date) : '') + '</small></a>'; }).join('') + '</div>'
    : '<p class="muted small">تصویری از بازدیدهای این باغ هنوز ثبت نشده است؛ تصاویر هر بازدید به‌صورت خودکار به گالری شناسنامه اضافه می‌شوند.</p>';
  h += '</section>';
  // --- تایم‌لاین تاریخچه ---
  const chips = [['همه', 'همه'], ['بازدید و سابقه فنی', 'visit'], ['نسخه‌ها', 'rx'], ['عملیات', 'task'], ['فروش', 'sale']];
  h += '<section class="card"><h3>' + icon('clock') + ' تاریخچه باغ (تایم‌لاین)</h3>' +
    '<div class="fzpass-fchips">' + chips.map((c) => '<button type="button" class="fzpass-fchip' + (filter === c[1] ? ' active' : '') + '" data-farm-action="farm-passport-filter" data-filter="' + c[1] + '">' + c[0] + '</button>').join('') + '</div>';
  h += events.length ? '<div class="fzpass-timeline">' + events.map((e) =>
    '<div class="fzpass-ev tone-' + e.tone + '"><span class="fzpass-dot">' + icon(e.icon) + '</span><div class="fzpass-evtx"><div class="fzpass-evtop"><strong>' + esc(e.title) + '</strong><small>' + fmtDate(e.date) + '</small></div>' +
    (e.detail ? '<p>' + esc(e.detail) + '</p>' : '') + '</div>' + badge(e.kind, e.group === 'sale' ? 'b-green' : e.group === 'rx' ? 'b-blue' : 'b-gray') +
    (e.href ? '<a class="btn btn-ghost btn-sm" href="' + e.href + '">مشاهده</a>' : '') + '</div>').join('') + '</div>'
    : '<p class="muted small">در این دسته رویدادی ثبت نشده است.</p>';
  h += '</section>';
  return h;
}
function bindFarmPassport() {
  hydrateFarmMedia(document);
  const el = $('#fzpassQr');
  if (!el) return;
  try {
    if (typeof qrcode !== 'undefined') {
      const mk = (tn) => { const qr = qrcode(tn, 'M'); qr.addData(el.dataset.code || ''); qr.make(); return qr; };
      let qr = null;
      try { qr = mk(0); } catch (e) { for (let tn = 1; tn <= 40 && !qr; tn++) { try { qr = mk(tn); } catch (e2) { void e2; } } }
      el.innerHTML = qr ? qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }).replace('<svg', '<svg style="width:104px;height:104px;display:block"') : (el.dataset.code || '');
    } else el.textContent = el.dataset.code || '';
  } catch (e) { el.textContent = el.dataset.code || ''; }
}

/* ================= بازدیدهای میدانی ================= */
function viewFarmVisits() {
  const t = todayISO();
  const all = (state.visits || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.visitNo || '').localeCompare(a.visitNo || ''));
  const drafts = all.filter((v) => v.visitStatus === 'پیش‌نویس');
  const filter = ui.farmVisitFilter || 'همه';
  const expert = ui.farmVisitExpert || '';
  let list = all.filter((v) => v.visitStatus !== 'پیش‌نویس');
  if (filter === 'باز') list = list.filter((v) => farmFollowupStatus(v) === 'باز');
  else if (filter === 'عقب‌افتاده') list = list.filter(farmIsOverdue);
  else if (filter === 'امروز') list = list.filter((v) => v.date === t);
  else if (filter === 'این ماه') list = list.filter((v) => { const a = jalaliParts(v.date), b = jalaliParts(t); return a.jy === b.jy && a.jm === b.jm; });
  else if (filter === 'انجام‌شده') list = list.filter((v) => v.visitStatus === 'انجام‌شده');
  else if (filter === 'برنامه‌ریزی‌شده') list = list.filter((v) => v.visitStatus === 'برنامه‌ریزی‌شده');
  if (expert) list = list.filter((v) => (v.expert || '') === expert);
  const chips = ['همه', 'باز', 'عقب‌افتاده', 'امروز', 'این ماه', 'انجام‌شده', 'برنامه‌ریزی‌شده'];
  let h = pageHead('بازدیدهای میدانی', 'بازدیدهای کارشناسی، پیگیری‌ها و پیش‌نویس‌های ناتمام — بازدیدهای قدیمی نیز در همین فهرست حفظ شده‌اند',
    '<a class="btn btn-primary" href="#/visits/new">' + icon('plus') + ' ثبت بازدید جدید</a> <button type="button" class="btn btn-ghost" data-farm-action="farm-print-checklist">' + icon('printer') + ' چک‌لیست کاغذی خام</button>');
  h += fzFarmSubMenu();
  h += '<div class="fz-filter-row">' + chips.map((c) => '<button type="button" class="chip' + (filter === c ? ' active' : '') + '" data-farm-action="farm-visit-chip" data-value="' + esc(c) + '">' + esc(c) + '</button>').join('') +
    '<label class="fld fz-inline-fld"><span>کارشناس</span><select id="fzVisitExpertSel" class="inp">' + fzOpts(farmExpertsList(), expert, 'همه کارشناسان') + '</select></label></div>';
  if (drafts.length) {
    h += '<div class="card"><h3>پیش‌نویس‌های ناتمام (' + faNum(drafts.length) + ')</h3><div class="list-stack">' + drafts.map((v) => {
      const fm = farmOfVisit(v);
      return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-amber">' + icon('doc') + '</span><div><strong>' + esc(v.visitNo || '') + ' — ' + esc(fm ? fm.name : (v.farmName || 'باغ')) + '</strong><small>' + esc(fzVisitCustomerName(v)) + ' · ' + fmtDate(v.date) + '</small></div></div><div class="visit-side">' + fzStatusBadge(v) + '<a class="btn btn-primary btn-sm" href="#/visits/' + v.id + '/edit">ادامه تکمیل</a></div></article>';
    }).join('') + '</div></div>';
  }
  if (!list.length) h += emptyState('sprout', 'بازدیدی در این فیلتر نیست', 'با «ثبت بازدید جدید» گزارش کارشناسی را در شش مرحله ثبت کنید.');
  else h += '<div class="list-stack">' + list.map((v) => {
    const fm = farmOfVisit(v);
    const due = farmIsOverdue(v);
    const fu = farmFollowupStatus(v);
    return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-green">' + icon('sprout') + '</span><div><strong>' + esc(v.visitNo || '') + ' — ' + esc(fm ? fm.name : (v.farmName || 'باغ')) + '</strong>' +
      '<small>' + esc(fzVisitCustomerName(v)) + ' · ' + esc(v.crop || '') + (v.stage ? ' — ' + esc(v.stage) : '') + (v.legacyMigrated ? ' · پرونده قبلی' : '') + '</small>' +
      '<p class="visit-findings">' + esc((v.condition && v.condition.notes) || v.findings || '') + '</p>' +
      (v.recommendation ? '<p class="visit-rec">' + icon('sparkles') + ' ' + esc(v.recommendation) + '</p>' : '') +
      '</div></div><div class="visit-side">' + fzStatusBadge(v) + (fu === 'باز' ? badge('پیگیری باز', 'b-blue') : badge('پیگیری انجام‌شده', 'b-green')) +
      '<small>' + fmtDate(v.date) + (v.expert ? ' · ' + esc(v.expert) : '') + '</small>' +
      (v.nextVisitDate ? '<small class="' + (due ? 'text-danger' : '') + '">مراجعه بعدی: ' + fmtDate(v.nextVisitDate) + '</small>' : '') +
      '<span class="visit-btns">' + (fu === 'باز' ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-follow-done" data-id="' + v.id + '">پیگیری شد</button>' : '') +
      '<a class="btn btn-primary btn-sm" href="#/visits/' + v.id + '">پرونده بازدید</a></span></div></article>';
  }).join('') + '</div>';
  return h;
}
function bindFarmVisits() {
  const sel = $('#fzVisitExpertSel'); if (!sel) return;
  sel.addEventListener('change', () => { ui.farmVisitExpert = sel.value; render(); });
}
function fzMediaThumbs(visitId, detail) {
  const medias = visitMediaOf(visitId);
  if (!medias.length) return '<p class="muted small">تصویری ثبت نشده است.</p>';
  return '<div class="fz-media-grid">' + medias.map((m) =>
    '<figure class="fz-media-item"><img data-farm-media="' + m.id + '" alt="' + esc(m.name || 'تصویر بازدید') + '" loading="lazy">' +
    '<figcaption>' + esc(m.name || '') + ' · ' + fmtDate((m.createdAt || '').slice(0, 10)) +
    (detail ? ' <button type="button" class="icon-btn danger-ghost btn-sm" data-farm-action="farm-media-del" data-id="' + m.id + '" title="حذف تصویر">' + icon('trash') + '</button>' : '') + '</figcaption></figure>').join('') + '</div>';
}
function viewVisitDetail(id) {
  const v = findVisit(id);
  if (!v) return emptyState('sprout', 'بازدید یافت نشد', 'ممکن است بازدید حذف شده باشد.');
  const fm = farmOfVisit(v);
  const cust = farmCustomerOfVisit(v);
  const plot = v.plotId ? findPlot(v.plotId) : null;
  const obs = visitObservationsOf(v.id), dias = visitDiagnosesOf(v.id), recs = visitFindingsOf(v.id), fus = visitFollowupsOf(v.id);
  const rxs = prescriptionsOfVisit(v.id);
  const c = v.condition || {};
  const perm = farmPerms();
  let h = backLink('#/visits', 'بازگشت به بازدیدها');
  h += pageHead('بازدید ' + (v.visitNo || ''), esc(fm ? fm.name : (v.farmName || 'باغ')) + ' · ' + fmtDate(v.date) + (v.time ? ' ساعت ' + esc(v.time) : ''),
    (perm.canEditVisits ? '<a class="btn btn-ghost" href="#/visits/' + v.id + '/edit">' + icon('pencil') + ' ویرایش/تکمیل</a>' : '') +
    ' <a class="btn btn-ghost" href="#/prescriptions/new/' + v.id + '">' + icon('doc') + ' صدور نسخه کارشناسی</a> ' +
    '<button type="button" class="btn btn-primary" data-farm-action="farm-print-visit" data-id="' + v.id + '">' + icon('printer') + ' گزارش رسمی بازدید</button>');
  h += '<div class="fz-detail-badges">' + fzStatusBadge(v) + badge(v.visitType || 'بازدید', 'b-blue') + badge(v.visitMode || '', 'b-gray') +
    (farmFollowupStatus(v) === 'باز' ? badge('پیگیری باز', 'b-amber') : badge('پیگیری انجام‌شده', 'b-green')) + (v.legacyMigrated ? badge('از نسخه قبلی', 'b-gray') : '') + '</div>';
  h += '<section class="fz-grid2"><div class="card"><h3>اطلاعات مراجعه</h3><dl class="fz-dl">' +
    '<dt>کشاورز</dt><dd>' + (cust ? '<a href="#/customers/' + cust.id + '">' + esc(cust.name) + '</a>' : esc(fzVisitCustomerName(v) || '—')) + '</dd>' +
    '<dt>باغ</dt><dd>' + (fm ? '<a href="#/farms/' + fm.id + '">' + esc(fm.name) + '</a>' : esc(v.farmName || '—')) + '</dd>' +
    '<dt>قطعه</dt><dd>' + esc(plot ? (plot.name || 'قطعه') : '—') + '</dd>' +
    '<dt>محصول مورد بررسی</dt><dd>' + esc(v.crop || '—') + '</dd>' +
    '<dt>کارشناس مسئول</dt><dd>' + esc(v.expert || '—') + '</dd>' +
    '<dt>تاریخ و ساعت</dt><dd>' + fmtDate(v.date) + (v.time ? ' — ' + esc(v.time) : '') + '</dd>' +
    '<dt>ایجادکننده</dt><dd>' + esc(v.createdBy || '—') + '</dd></dl></div>' +
    '<div class="card"><h3>وضعیت باغ در این بازدید</h3><dl class="fz-dl">' +
    '<dt>مرحله رشد</dt><dd>' + esc(c.growthStage || v.stage || '—') + '</dd>' +
    '<dt>وضعیت عمومی</dt><dd>' + esc(c.general || '—') + '</dd>' +
    '<dt>آبیاری</dt><dd>' + esc(c.irrigation || '—') + '</dd>' +
    '<dt>تغذیه</dt><dd>' + esc(c.nutrition || '—') + '</dd>' +
    '<dt>رشد</dt><dd>' + esc(c.growth || '—') + '</dd>' +
    '<dt>آب‌وهوا</dt><dd>' + esc(c.weather || '—') + '</dd>' +
    '<dt>خاک</dt><dd>' + esc(c.soil || '—') + '</dd>' +
    '<dt>درختان</dt><dd>' + esc(c.trees || '—') + '</dd>' +
    '<dt>گل‌دهی/میوه‌دهی</dt><dd>' + esc(c.flowering || '—') + '</dd></dl>' +
    (c.notes || v.findings ? '<p class="visit-findings"><strong>توضیحات کارشناسی:</strong> ' + esc(c.notes || v.findings) + '</p>' : '') + '</div></section>';
  h += '<div class="card"><h3>مشاهدات (' + faNum(obs.length) + ')</h3>' +
    (obs.length ? obs.map((o) => '<div class="fz-record"><strong>' + esc(o.title || o.type) + '</strong> ' + badge(o.type || '', 'b-amber') + (o.severity ? ' ' + badge('شدت: ' + o.severity, 'b-red') : '') + (o.spread ? ' ' + badge('پراکندگی: ' + o.spread, 'b-blue') : '') +
      '<p>' + esc(o.description || '') + '</p>' + (o.part ? '<small>قسمت آسیب‌دیده: ' + esc(o.part) + '</small><br>' : '') + (o.result ? '<small>نتیجه بررسی: ' + esc(o.result) + '</small>' : '') + '</div>').join('') : '<p class="muted small">مشاهده‌ای ثبت نشده است.</p>') + '</div>';
  h += '<div class="card"><h3>تصاویر و مستندات بازدید</h3>' + fzMediaThumbs(v.id, true) +
    (perm.canEditVisits ? '<div class="fz-upload-row"><label class="fld grow"><span>افزودن تصویر جدید</span><input type="file" id="fzDetailImages" class="inp" accept="image/*" multiple></label><button type="button" class="btn btn-primary btn-sm" data-farm-action="farm-detail-upload" data-id="' + v.id + '">' + icon('upload') + ' بارگذاری</button></div><p class="muted tiny">تصاویر با فشرده‌سازی در حافظه داخلی دستگاه (IndexedDB) ذخیره می‌شوند و در داده اصلی برنامه قرار نمی‌گیرند.</p>' : '') + '</div>';
  h += '<div class="card"><h3>تشخیص‌ها (' + faNum(dias.length) + ')</h3>' +
    (dias.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>نام آفت/بیماری</th><th>نوع</th><th>اطمینان</th><th>شدت</th><th>وضعیت تأیید</th></tr></thead><tbody>' +
      dias.map((d) => '<tr><td><strong>' + esc(d.name) + '</strong>' + (d.symptoms ? '<small class="cell-sub">' + esc(d.symptoms) + '</small>' : '') + '</td><td>' + esc(d.type || '') + '</td><td>' + (d.confidence ? faNum(d.confidence) + '٪' : '—') + '</td><td>' + esc(d.severity || '—') + '</td><td>' + (d.confirmedByExpert ? badge('قطعی (تأیید کارشناس)', 'b-green') : badge('نیازمند تأیید کارشناس', 'b-amber')) + '</td></tr>').join('') +
      '</tbody></table></div><p class="muted tiny">تشخیص بدون تأیید کارشناس، قطعی محسوب نمی‌شود.</p>' : '<p class="muted small">تشخیصی ثبت نشده است.</p>') + '</div>';
  h += '<div class="card"><h3>توصیه‌های کارشناسی (' + faNum(recs.length) + ')</h3>' +
    (recs.length ? recs.map((r) => '<div class="fz-record"><strong>' + esc(r.title || r.type) + '</strong> ' + badge(r.type || '', 'b-blue') + '<p>' + esc(r.text || r.description || '') + '</p></div>').join('') : (v.recommendation ? '<div class="fz-record"><p>' + esc(v.recommendation) + '</p></div>' : '<p class="muted small">توصیه‌ای ثبت نشده است.</p>')) + '</div>';
  h += '<section class="fz-grid2"><div class="card"><h3>پیگیری</h3>' +
    '<dl class="fz-dl"><dt>مراجعه بعدی</dt><dd>' + (v.nextVisitDate ? fmtDate(v.nextVisitDate) : '—') + '</dd>' +
    '<dt>اقدام مورد انتظار</dt><dd>' + esc((fus[0] || {}).expectedAction || v.recommendation || '—') + '</dd>' +
    '<dt>مسئول پیگیری</dt><dd>' + esc((fus[0] || {}).followBy || v.expert || '—') + '</dd>' +
    '<dt>اولویت</dt><dd>' + esc((fus[0] || {}).priority || 'عادی') + '</dd>' +
    '<dt>وضعیت</dt><dd>' + esc(farmFollowupStatus(v)) + '</dd></dl>' +
    (farmFollowupStatus(v) === 'باز' && perm.canEditVisits ? '<button type="button" class="btn btn-primary btn-sm" data-farm-action="farm-follow-done" data-id="' + v.id + '">ثبت انجام پیگیری</button>' : '') +
    (fus.length > 1 ? '<h4>سوابق پیگیری</h4><ul class="fz-mini-list">' + fus.map((x) => '<li>' + fmtDate(x.nextDate) + ' — ' + esc(x.status) + (x.expectedAction ? ' · ' + esc(x.expectedAction) : '') + '</li>').join('') + '</ul>' : '') +
    '</div><div class="card"><h3>نسخه‌های کارشناسی مرتبط</h3>' +
    (rxs.length ? '<ul class="fz-mini-list">' + rxs.map((r) => '<li><a href="#/prescriptions/' + r.id + '">' + esc(r.number) + '</a> — ' + fmtDate(r.issueDate) + ' ' + fzRxBadge(r) + '</li>').join('') + '</ul>' : '<p class="muted small">هنوز نسخه‌ای از این بازدید صادر نشده است.</p>') +
    (perm.canPrescribe ? '<a class="btn btn-primary btn-sm" href="#/prescriptions/new/' + v.id + '">' + icon('doc') + ' صدور نسخه از این بازدید</a>' : '') + '</div></section>';
  return h;
}
function bindVisitDetail() { hydrateFarmMedia(document); }

/* ---------- فرم چندمرحله‌ای بازدید ---------- */
function fzObsBlockHTML(o) {
  o = o || {};
  return '<div class="card fz-obs-block"><div class="fz-block-head"><strong>مشاهده</strong><button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del">' + icon('trash') + '</button></div>' +
    '<div class="form-grid">' +
    '<label class="fld"><span>نوع مشاهده</span><select class="inp fz-o-type">' + fzOpts(FARM_OBS_TYPES, o.type || 'مشاهده عمومی') + '</select></label>' +
    '<label class="fld"><span>عنوان</span><input class="inp fz-o-title" value="' + esc(o.title || '') + '" placeholder="مثلاً: لکه برگی روی برگ‌های بالایی"></label>' +
    '<label class="fld"><span>قسمت آسیب‌دیده</span><select class="inp fz-o-part">' + fzOpts(FARM_PARTS, o.part || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>میزان شدت</span><select class="inp fz-o-severity">' + fzOpts(FARM_SEVERITIES, o.severity || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>میزان پراکندگی</span><select class="inp fz-o-spread">' + fzOpts(FARM_SEVERITIES, o.spread || '', 'انتخاب…') + '</select></label>' +
    '</div><label class="fld"><span>شرح کامل مشاهده</span><textarea class="inp fz-o-description" rows="3">' + esc(o.description || '') + '</textarea></label>' +
    '<label class="fld"><span>نتیجه بررسی</span><input class="inp fz-o-result" value="' + esc(o.result || '') + '"></label></div>';
}
function fzDiaBlockHTML(d) {
  d = d || {};
  const catOpts = '<option value="">انتخاب از بانک آفات…</option>' + (state.pestCatalog || []).map((p) => '<option value="' + p.id + '"' + (p.id === d.catalogId ? ' selected' : '') + '>' + esc(p.name) + ' (' + esc(p.type || '') + ')</option>').join('');
  return '<div class="card fz-dia-block"><div class="fz-block-head"><strong>تشخیص</strong><button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del">' + icon('trash') + '</button></div>' +
    '<div class="form-grid">' +
    '<label class="fld"><span>از بانک آفات و بیماری‌ها</span><select class="inp fz-d-cat">' + catOpts + '</select></label>' +
    '<label class="fld"><span>نام آفت/بیماری *</span><input class="inp fz-d-name" value="' + esc(d.name || '') + '" placeholder="یا تشخیص جدید را بنویسید"></label>' +
    '<label class="fld"><span>نوع مشکل</span><select class="inp fz-d-type">' + fzOpts(FARM_DIAG_TYPES, d.type || 'آفت') + '</select></label>' +
    '<label class="fld"><span>میزان اطمینان (٪)</span><input class="inp fz-d-confidence" type="number" min="0" max="100" value="' + esc(d.confidence || '') + '"></label>' +
    '<label class="fld"><span>شدت مشکل</span><select class="inp fz-d-severity">' + fzOpts(FARM_SEVERITIES, d.severity || '', 'انتخاب…') + '</select></label>' +
    '</div><label class="fld"><span>علائم مشاهده‌شده</span><textarea class="inp fz-d-symptoms" rows="2">' + esc(d.symptoms || '') + '</textarea></label>' +
    '<label class="fld"><span>توضیحات تخصصی</span><textarea class="inp fz-d-notes" rows="2">' + esc(d.notes || '') + '</textarea></label>' +
    '<label class="check-row"><input type="checkbox" class="fz-d-confirmed"' + (d.confirmedByExpert ? ' checked' : '') + '> تشخیص قطعی است (تأیید کارشناس مسئول)</label></div>';
}
function fzRecBlockHTML(r) {
  r = r || {};
  return '<div class="card fz-rec-block"><div class="fz-block-head"><strong>توصیه</strong><button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del">' + icon('trash') + '</button></div>' +
    '<div class="form-grid">' +
    '<label class="fld"><span>نوع توصیه</span><select class="inp fz-r-type">' + fzOpts(FARM_REC_TYPES, r.type || 'کوددهی') + '</select></label>' +
    '<label class="fld"><span>عنوان توصیه</span><input class="inp fz-r-title" value="' + esc(r.title || '') + '" placeholder="مثلاً: محلول‌پاشی کلسیم"></label>' +
    '</div><label class="fld"><span>شرح توصیه کارشناسی</span><textarea class="inp fz-r-text" rows="2">' + esc(r.text || r.description || '') + '</textarea></label></div>';
}
function viewVisitWizard(visitId, query) {
  const v = visitId ? findVisit(visitId) : null;
  const isNew = !v;
  const preFarm = (!v && query && query.farm) ? query.farm : '';
  const selFarmId = v ? (v.farmId || '') : preFarm;
  const selFarm = selFarmId ? findFarm(selFarmId) : null;
  const selCustId = v ? (v.customerId || (selFarm && selFarm.customerId) || '') : (selFarm ? selFarm.customerId : '');
  const c = (v && v.condition) || {};
  const obs = v ? visitObservationsOf(v.id) : [];
  const dias = v ? visitDiagnosesOf(v.id) : [];
  const recs = v ? visitFindingsOf(v.id) : [];
  const fu = v ? (visitFollowupsOf(v.id)[0] || {}) : {};
  const steps = [['۱', 'اطلاعات مراجعه'], ['۲', 'وضعیت باغ'], ['۳', 'مشاهدات و تصاویر'], ['۴', 'تشخیص'], ['۵', 'توصیه کارشناسی'], ['۶', 'پیگیری']];
  let h = backLink('#/visits', 'بازگشت به بازدیدها');
  h += pageHead(isNew ? 'ثبت بازدید کارشناسی' : 'تکمیل/ویرایش بازدید ' + (v.visitNo || ''), 'فرم شش‌مرحله‌ای — در هر زمان می‌توانید پیش‌نویس ذخیره کنید و بعداً ادامه دهید');
  h += '<form id="fzVisitForm" class="fz-wizard" novalidate>';
  h += '<div class="fz-steps">' + steps.map((s, i) => '<button type="button" class="fz-step' + (i === 0 ? ' active' : '') + '" data-farm-action="farm-wiz-step" data-step="' + i + '"><span>' + esc(s[0]) + '</span>' + esc(s[1]) + '</button>').join('') + '</div>';
  // مرحله ۱
  h += '<section class="card fz-wiz-panel" data-step-panel="0"><h3>مرحله ۱: اطلاعات مراجعه</h3><div class="form-grid">' +
    '<label class="fld"><span>شماره بازدید</span><input class="inp" readonly value="' + esc(v ? (v.visitNo || '') : 'پس از ثبت تخصیص می‌یابد') + '"></label>' +
    '<label class="fld"><span>تاریخ بازدید *</span><input type="date" id="fz-date" class="inp" required value="' + esc(v ? (v.date || todayISO()) : todayISO()) + '"></label>' +
    '<label class="fld"><span>ساعت</span><input type="time" id="fz-time" class="inp" value="' + esc(v ? (v.time || '') : '') + '"></label>' +
    '<label class="fld"><span>کارشناس مسئول</span><input id="fz-expert" class="inp" value="' + esc(v ? (v.expert || '') : farmCurrentUserName()) + '"></label>' +
    '<label class="fld"><span>کشاورز *</span><select id="fz-customer" class="inp" required><option value="">انتخاب کشاورز…</option>' + (state.customers || []).map((x) => '<option value="' + x.id + '"' + (x.id === selCustId ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>باغ *</span><select id="fz-farm" class="inp" required><option value="">ابتدا کشاورز را انتخاب کنید</option>' + (selFarm ? '<option value="' + selFarm.id + '" selected>' + esc(selFarm.name) + '</option>' : '') + '</select></label>' +
    '<label class="fld"><span>قطعه</span><select id="fz-plot" class="inp"><option value="">همه باغ / بدون قطعه مشخص</option>' + (v && v.plotId && findPlot(v.plotId) ? '<option value="' + v.plotId + '" selected>' + esc(findPlot(v.plotId).name || 'قطعه') + '</option>' : '') + '</select></label>' +
    '<label class="fld"><span>محصول مورد بررسی</span><input id="fz-crop" class="inp" list="fzCropList" value="' + esc(v ? (v.crop || '') : '') + '" placeholder="از محصولات قطعه یا آزاد"><datalist id="fzCropList">' + farmCropsNamesList().map((x) => '<option value="' + esc(x) + '">').join('') + '</datalist></label>' +
    '<label class="fld"><span>نوع مراجعه</span><select id="fz-type" class="inp">' + fzOpts(FARM_VISIT_TYPES, v ? (v.visitType || '') : 'بازدید اولیه') + '</select></label>' +
    '<label class="fld"><span>نحوه مراجعه</span><select id="fz-mode" class="inp">' + fzOpts(FARM_VISIT_MODES, v ? (v.visitMode || '') : 'حضوری در باغ') + '</select></label>' +
    '<label class="fld"><span>وضعیت بازدید</span><select id="fz-status" class="inp">' + fzOpts(FARM_VISIT_STATUSES.filter((x) => x !== 'پیش‌نویس'), v ? (v.visitStatus || 'انجام‌شده') : 'انجام‌شده') + '</select></label>' +
    '</div><p class="muted tiny">اگر کشاورز باغی ندارد، ابتدا از «پرونده باغ‌ها» باغ او را ثبت کنید.</p></section>';
  // مرحله ۲
  h += '<section class="card fz-wiz-panel" data-step-panel="1" hidden><h3>مرحله ۲: وضعیت باغ</h3><div class="form-grid">' +
    '<label class="fld"><span>مرحله رشد محصول</span><select id="fz-c-stage" class="inp">' + fzOpts(FARM_CROP_STAGES, c.growthStage || (v ? v.stage : '') || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>وضعیت عمومی باغ</span><select id="fz-c-general" class="inp">' + fzOpts(FARM_GENERAL_STATUSES, c.general || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>وضعیت آبیاری</span><select id="fz-c-irrigation" class="inp">' + fzOpts(FARM_GENERAL_STATUSES, c.irrigation || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>وضعیت تغذیه</span><select id="fz-c-nutrition" class="inp">' + fzOpts(FARM_GENERAL_STATUSES, c.nutrition || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>وضعیت رشد</span><select id="fz-c-growth" class="inp">' + fzOpts(FARM_GENERAL_STATUSES, c.growth || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>وضعیت خاک</span><select id="fz-c-soil" class="inp">' + fzOpts(FARM_GENERAL_STATUSES, c.soil || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>وضعیت درختان/بوته‌ها</span><select id="fz-c-trees" class="inp">' + fzOpts(FARM_GENERAL_STATUSES, c.trees || '', 'انتخاب…') + '</select></label>' +
    '<label class="fld"><span>شرایط آب‌وهوا (در صورت ثبت)</span><input id="fz-c-weather" class="inp" value="' + esc(c.weather || '') + '" placeholder="آفتابی، دمای ۳۰ درجه، باد ملایم…"></label>' +
    '<label class="fld"><span>میزان گل‌دهی/میوه‌دهی</span><input id="fz-c-flowering" class="inp" value="' + esc(c.flowering || '') + '" placeholder="مثلاً: گل‌دهی کامل، تشکیل میوه ۷۰٪"></label>' +
    '</div><label class="fld"><span>توضیحات کارشناسی وضعیت باغ</span><textarea id="fz-c-notes" class="inp" rows="3">' + esc(c.notes || '') + '</textarea></label></section>';
  // مرحله ۳
  h += '<section data-step-panel="2" hidden><h3 class="fz-sec-title">مرحله ۳: مشاهدات و تصاویر</h3><div id="fzObsWrap">' + (obs.length ? obs.map(fzObsBlockHTML).join('') : fzObsBlockHTML(null)) + '</div>' +
    '<button type="button" class="btn btn-ghost" data-farm-action="farm-add-obs">' + icon('plus') + ' افزودن مشاهده مستقل</button>' +
    '<div class="card"><h3>تصاویر این بازدید</h3>' + (v ? fzMediaThumbs(v.id, true) : '<p class="muted small">تصاویر پس از ذخیره بازدید بارگذاری می‌شوند.</p>') +
    '<label class="fld"><span>تصاویر جدید (چند انتخاب ممکن است)</span><input type="file" id="fzImages" class="inp" accept="image/*" multiple></label>' +
    '<p class="muted tiny">تصاویر فشرده و در IndexedDB دستگاه ذخیره می‌شوند؛ حجم داده اصلی برنامه افزایش نمی‌یابد.</p></div></section>';
  // مرحله ۴
  h += '<section data-step-panel="3" hidden><h3 class="fz-sec-title">مرحله ۴: تشخیص</h3><p class="muted small">از بانک آفات و بیماری‌ها انتخاب کنید یا تشخیص جدید بنویسید. تشخیص بدون تأیید کارشناس «قطعی» محسوب نمی‌شود.</p><div id="fzDiaWrap">' + (dias.length ? dias.map(fzDiaBlockHTML).join('') : fzDiaBlockHTML(null)) + '</div>' +
    '<button type="button" class="btn btn-ghost" data-farm-action="farm-add-dia">' + icon('plus') + ' افزودن تشخیص</button></section>';
  // مرحله ۵
  h += '<section data-step-panel="4" hidden><h3 class="fz-sec-title">مرحله ۵: توصیه‌های کارشناسی</h3><div id="fzRecWrap">' + (recs.length ? recs.map(fzRecBlockHTML).join('') : fzRecBlockHTML(null)) + '</div>' +
    '<button type="button" class="btn btn-ghost" data-farm-action="farm-add-rec">' + icon('plus') + ' افزودن توصیه</button>' +
    '<p class="muted tiny">پس از ثبت بازدید می‌توانید از همین بازدید «نسخه کارشناسی» با اقلام واقعی انبار صادر کنید.</p></section>';
  // مرحله ۶
  h += '<section class="card fz-wiz-panel" data-step-panel="5" hidden><h3>مرحله ۶: پیگیری</h3><div class="form-grid">' +
    '<label class="fld"><span>تاریخ مراجعه بعدی</span><input type="date" id="fz-fu-next" class="inp" value="' + esc(v ? (v.nextVisitDate || fu.nextDate || '') : '') + '"></label>' +
    '<label class="fld"><span>اقدام مورد انتظار</span><input id="fz-fu-action" class="inp" value="' + esc(fu.expectedAction || (v ? v.recommendation : '') || '') + '"></label>' +
    '<label class="fld"><span>مسئول پیگیری</span><input id="fz-fu-by" class="inp" value="' + esc(fu.followBy || (v ? v.expert : '') || farmCurrentUserName()) + '"></label>' +
    '<label class="fld"><span>اولویت</span><select id="fz-fu-priority" class="inp">' + fzOpts(FARM_PRIORITIES, fu.priority || 'عادی') + '</select></label>' +
    '<label class="fld"><span>وضعیت پیگیری</span><select id="fz-fu-status" class="inp">' + fzOpts(['باز', 'انجام‌شده'], fu.status || (v ? farmFollowupStatus(v) : 'باز')) + '</select></label>' +
    '</div><label class="fld"><span>توضیحات پیگیری</span><textarea id="fz-fu-notes" class="inp" rows="2">' + esc(fu.notes || '') + '</textarea></label></section>';
  h += '<div class="fz-wiz-nav"><button type="button" class="btn btn-ghost" data-farm-action="farm-wiz-prev">مرحله قبل</button>' +
    '<button type="button" class="btn btn-ghost" data-farm-action="farm-wiz-next">مرحله بعد</button></div>' +
    '<div class="form-actions"><button type="button" class="btn btn-ghost" id="fzSaveDraft">' + icon('doc') + ' ذخیره پیش‌نویس</button>' +
    '<button type="submit" class="btn btn-primary">' + icon('save') + (isNew ? ' ثبت نهایی بازدید' : ' ذخیره تغییرات بازدید') + '</button></div></form>';
  return h;
}
function fzWizardFillFarms() {
  const custSel = $('#fz-customer'), farmSel = $('#fz-farm'), plotSel = $('#fz-plot');
  if (!custSel || !farmSel) return;
  const farms = customerFarms(custSel.value);
  const cur = farmSel.value;
  farmSel.innerHTML = '<option value="">انتخاب باغ…</option>' + farms.map((f) => '<option value="' + f.id + '"' + (f.id === cur ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('');
  if (plotSel) fzWizardFillPlots();
}
function fzWizardFillPlots() {
  const farmSel = $('#fz-farm'), plotSel = $('#fz-plot');
  if (!farmSel || !plotSel) return;
  const cur = plotSel.value;
  plotSel.innerHTML = '<option value="">همه باغ / بدون قطعه مشخص</option>' + farmPlotsOf(farmSel.value).map((p) => '<option value="' + p.id + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(p.name || 'قطعه') + '</option>').join('');
  const dl = $('#fzCropList');
  if (dl && farmSel.value) {
    const names = farmCropsOfFarm(farmSel.value).map((c) => c.cropName).filter(Boolean);
    dl.innerHTML = Array.from(new Set(names)).map((x) => '<option value="' + esc(x) + '">').join('');
  }
}
function fzCollectVisit(isDraft) {
  const val = (id) => { const el = $(id); return el ? el.value : ''; };
  const farmId = val('#fz-farm');
  const farm = farmId ? findFarm(farmId) : null;
  const customerId = val('#fz-customer') || (farm && farm.customerId) || '';
  const condition = {
    growthStage: val('#fz-c-stage'), general: val('#fz-c-general'), irrigation: val('#fz-c-irrigation'),
    nutrition: val('#fz-c-nutrition'), growth: val('#fz-c-growth'), weather: val('#fz-c-weather'),
    soil: val('#fz-c-soil'), trees: val('#fz-c-trees'), flowering: val('#fz-c-flowering'), notes: val('#fz-c-notes'),
  };
  const observations = $$('#fzObsWrap .fz-obs-block').map((b) => ({
    type: $('.fz-o-type', b).value, title: $('.fz-o-title', b).value.trim(), description: $('.fz-o-description', b).value.trim(),
    part: $('.fz-o-part', b).value, severity: $('.fz-o-severity', b).value, spread: $('.fz-o-spread', b).value, result: $('.fz-o-result', b).value.trim(),
  })).filter((o) => o.title || o.description);
  const diagnoses = $$('#fzDiaWrap .fz-dia-block').map((b) => ({
    catalogId: $('.fz-d-cat', b).value, name: $('.fz-d-name', b).value.trim(), type: $('.fz-d-type', b).value,
    confidence: $('.fz-d-confidence', b).value, severity: $('.fz-d-severity', b).value,
    symptoms: $('.fz-d-symptoms', b).value.trim(), notes: $('.fz-d-notes', b).value.trim(),
    confirmedByExpert: $('.fz-d-confirmed', b).checked, confirmedBy: $('.fz-d-confirmed', b).checked ? farmCurrentUserName() : '',
  })).filter((d) => d.name);
  const recommendations = $$('#fzRecWrap .fz-rec-block').map((b) => ({
    type: $('.fz-r-type', b).value, title: $('.fz-r-title', b).value.trim(), text: $('.fz-r-text', b).value.trim(),
  })).filter((r) => r.title || r.text);
  const fuNext = val('#fz-fu-next');
  const data = {
    customerId, farmId, plotId: val('#fz-plot'), date: val('#fz-date') || todayISO(), time: val('#fz-time'),
    expert: val('#fz-expert').trim(), crop: val('#fz-crop').trim(), visitType: val('#fz-type'), visitMode: val('#fz-mode'),
    visitStatus: isDraft ? 'پیش‌نویس' : val('#fz-status'), condition,
    farmName: farm ? farm.name : '', location: farm ? farmLocationText(farm) : '',
    findings: condition.notes || observations.map((o) => o.title || o.description).join('؛ '),
    recommendation: recommendations.map((r) => r.text || r.title).filter(Boolean).join('؛ '),
    nextVisitDate: fuNext,
  };
  const extra = {
    observations, diagnoses, recommendations,
    followup: fuNext || val('#fz-fu-action') ? { nextDate: fuNext, expectedAction: val('#fz-fu-action').trim(), followBy: val('#fz-fu-by').trim(), priority: val('#fz-fu-priority'), status: val('#fz-fu-status'), notes: val('#fz-fu-notes').trim() } : null,
  };
  return { data, extra };
}
async function fzSaveVisit(visitId, isDraft) {
  const cust = $('#fz-customer');
  if (!cust || !cust.value) { toast('کشاورز را انتخاب کنید', 'error'); fzWizGo(0); return; }
  const farmSel = $('#fz-farm');
  if (!farmSel || !farmSel.value) { toast('باغ را انتخاب کنید', 'error'); fzWizGo(0); return; }
  const { data, extra } = fzCollectVisit(isDraft);
  const v = upsertVisit(data, extra, visitId || null);
  if (!v) return;
  const files = ($('#fzImages') && $('#fzImages').files) ? Array.from($('#fzImages').files) : [];
  for (const file of files) { await farmStoreVisitImage(v.id, file, ''); }
  toast(isDraft ? 'پیش‌نویس بازدید ذخیره شد' : 'بازدید ثبت شد');
  location.hash = '#/visits/' + v.id; render();
}
function fzWizGo(step) {
  ui.fzWizStep = Math.max(0, Math.min(5, step));
  $$('#fzVisitForm [data-step-panel]').forEach((p) => { p.hidden = +p.dataset.stepPanel !== ui.fzWizStep; });
  $$('#fzVisitForm .fz-step').forEach((b) => b.classList.toggle('active', +b.dataset.step === ui.fzWizStep));
}
function bindVisitWizard(visitId) {
  const form = $('#fzVisitForm'); if (!form) return;
  ui.fzWizStep = 0; fzWizGo(0);
  fzWizardFillFarms();
  const cust = $('#fz-customer');
  if (cust) cust.addEventListener('change', () => { const f = $('#fz-farm'); if (f) f.value = ''; fzWizardFillFarms(); });
  const farmSel = $('#fz-farm');
  if (farmSel) farmSel.addEventListener('change', fzWizardFillPlots);
  // پیشنهاد از بانک آفات
  $$('#fzDiaWrap').forEach(() => {});
  form.addEventListener('change', (e) => {
    if (e.target.classList && e.target.classList.contains('fz-d-cat')) {
      const p = findPest(e.target.value);
      const blk = e.target.closest('.fz-dia-block');
      if (p && blk) { $('.fz-d-name', blk).value = p.name; $('.fz-d-type', blk).value = FARM_DIAG_TYPES.includes(p.type) ? p.type : $('.fz-d-type', blk).value; if (p.symptoms && !$('.fz-d-symptoms', blk).value) $('.fz-d-symptoms', blk).value = p.symptoms; }
    }
  });
  const draftBtn = $('#fzSaveDraft');
  if (draftBtn) draftBtn.addEventListener('click', () => fzSaveVisit(visitId, true));
  form.addEventListener('submit', (e) => { e.preventDefault(); fzSaveVisit(visitId, false); });
  hydrateFarmMedia(form);
}

/* ================= بانک آفات و بیماری‌ها ================= */
function fzPestRowsFiltered() {
  const q = (ui.farmPestQ || '').trim().toLowerCase();
  const type = ui.farmPestType || 'همه';
  const host = (ui.farmPestHost || '').trim();
  return (state.pestCatalog || []).filter((p) => {
    if (type !== 'همه' && (p.type || '') !== type) return false;
    if (host && (p.hostCrop || '').indexOf(host) === -1) return false;
    if (q && [p.name, p.symptoms, p.part, p.hostCrop].join(' ').toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
}
function fzPestListHTML() {
  const rows = fzPestRowsFiltered();
  if (!rows.length) return '<p class="muted">موردی با این فیلترها نیست.</p>';
  return '<div class="fz-grid2">' + rows.map((p) =>
    '<article class="card fz-pest-card"><div class="fz-block-head"><strong>' + esc(p.name) + '</strong><span>' + badge(p.type || 'سایر', 'b-amber') + '</span></div>' +
    '<dl class="fz-dl"><dt>محصول میزبان</dt><dd>' + esc(p.hostCrop || '—') + '</dd>' +
    '<dt>علائم ظاهری</dt><dd>' + esc(p.symptoms || '—') + '</dd>' +
    '<dt>قسمت آسیب‌دیده</dt><dd>' + esc(p.part || '—') + '</dd>' +
    '<dt>شرایط مساعد گسترش</dt><dd>' + esc(p.spreadConditions || '—') + '</dd>' +
    '<dt>پیشگیری</dt><dd>' + esc(p.prevention || '—') + '</dd>' +
    '<dt>کنترل</dt><dd>' + esc(p.control || '—') + '</dd>' +
    '<dt>محصولات مرتبط</dt><dd>' + esc(p.relatedProductsNote || '—') + '</dd>' +
    (p.notes ? '<dt>توضیحات</dt><dd>' + esc(p.notes) + '</dd>' : '') +
    (p.sources ? '<dt>منابع</dt><dd>' + esc(p.sources) + '</dd>' : '') + '</dl>' +
    (p.refImage ? '<img class="fz-pest-img" src="' + esc(p.refImage) + '" alt="' + esc(p.name) + '" loading="lazy">' : '') +
    (farmPerms().canCatalog ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-pest-edit" data-id="' + p.id + '">' + icon('pencil') + ' ویرایش</button>' : '') +
    '</article>').join('') + '</div>';
}
function viewPestCatalog() {
  let h = pageHead('بانک آفات و بیماری‌ها', 'مرجع مستقل و قابل توسعه تشخیص آفات و بیماری‌ها — مصرف سموم فقط طبق برچسب رسمی محصول',
    farmPerms().canCatalog ? '<button type="button" class="btn btn-primary" data-farm-action="farm-pest-new">' + icon('plus') + ' ثبت مورد جدید</button>' : '');
  h += fzFarmSubMenu();
  h += '<div class="card fz-filter-card"><div class="form-grid">' +
    '<label class="fld grow"><span>جست‌وجو</span><input id="fzPestQ" class="inp" type="search" value="' + esc(ui.farmPestQ || '') + '" placeholder="نام آفت، علامت، قسمت آسیب…"></label>' +
    '<label class="fld"><span>نوع مشکل</span><select id="fzPestType" class="inp">' + fzOpts(['همه'].concat(FARM_DIAG_TYPES), ui.farmPestType || 'همه') + '</select></label>' +
    '<label class="fld"><span>محصول میزبان</span><input id="fzPestHost" class="inp" value="' + esc(ui.farmPestHost || '') + '" placeholder="سیب، پسته…"></label>' +
    '</div></div><div id="fzPestList">' + fzPestListHTML() + '</div>';
  h += '<div id="fzPestFormHost"></div>';
  return h;
}
function fzPestFormHTML(p) {
  p = p || {};
  const fld = (label, id, val, area) => '<label class="fld"><span>' + label + '</span>' + (area ? '<textarea id="' + id + '" class="inp" rows="2">' + esc(val || '') + '</textarea>' : '<input id="' + id + '" class="inp" value="' + esc(val || '') + '">') + '</label>';
  return '<form id="fzPestForm" class="card form-card"><input type="hidden" id="fp-id" value="' + esc(p.id || '') + '"><h3>' + (p.id ? 'ویرایش رکورد بانک' : 'ثبت مورد جدید در بانک') + '</h3><div class="form-grid">' +
    fld('نام آفت یا بیماری *', 'fp-name', p.name) +
    '<label class="fld"><span>نوع مشکل</span><select id="fp-type" class="inp">' + fzOpts(FARM_DIAG_TYPES, p.type || 'آفت') + '</select></label>' +
    fld('محصول میزبان', 'fp-host', p.hostCrop) +
    fld('قسمت آسیب‌دیده', 'fp-part', p.part) +
    fld('پیوند تصویر مرجع (اختیاری)', 'fp-img', p.refImage) +
    fld('منابع علمی', 'fp-sources', p.sources) +
    '</div>' +
    fld('علائم ظاهری', 'fp-symptoms', p.symptoms, 1) +
    fld('شرایط مساعد گسترش', 'fp-spread', p.spreadConditions, 1) +
    fld('روش‌های پیشگیری', 'fp-prevention', p.prevention, 1) +
    fld('راهکارهای کنترل', 'fp-control', p.control, 1) +
    fld('محصولات مجاز و مرتبط (با تأکید بر برچسب رسمی)', 'fp-related', p.relatedProductsNote, 1) +
    fld('توضیحات تخصصی', 'fp-notes', p.notes, 1) +
    '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره در بانک</button><button type="button" class="btn btn-ghost" data-farm-action="farm-pest-cancel">انصراف</button></div></form>';
}
function bindPestCatalog() {
  const refresh = () => { const el = $('#fzPestList'); if (el) el.innerHTML = fzPestListHTML(); };
  const q = $('#fzPestQ'); if (q) q.addEventListener('input', () => { ui.farmPestQ = q.value; refresh(); });
  const t = $('#fzPestType'); if (t) t.addEventListener('change', () => { ui.farmPestType = t.value; refresh(); });
  const host = $('#fzPestHost'); if (host) host.addEventListener('input', () => { ui.farmPestHost = host.value; refresh(); });
  const form = $('#fzPestForm');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = $('#fp-id').value || null;
    const data = {
      name: $('#fp-name').value.trim(), type: $('#fp-type').value, hostCrop: $('#fp-host').value.trim(), part: $('#fp-part').value.trim(),
      refImage: $('#fp-img').value.trim(), sources: $('#fp-sources').value.trim(), symptoms: $('#fp-symptoms').value.trim(),
      spreadConditions: $('#fp-spread').value.trim(), prevention: $('#fp-prevention').value.trim(), control: $('#fp-control').value.trim(),
      relatedProductsNote: $('#fp-related').value.trim(), notes: $('#fp-notes').value.trim(),
    };
    if (!data.name) { toast('نام آفت/بیماری را بنویسید', 'error'); return; }
    upsertPest(data, id);
    toast('بانک به‌روزرسانی شد'); render();
  });
}

/* ================= نسخه‌های کارشناسی ================= */
function viewPrescriptions() {
  const filter = ui.farmRxFilter || 'همه';
  let list = (state.prescriptions || []).slice().sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''));
  if (filter !== 'همه') list = list.filter((r) => rxEffectiveStatus(r) === filter);
  let h = pageHead('نسخه‌های کارشناسی', 'نسخه‌های صادره از بازدیدها با گردش وضعیت، اتصال به انبار و فروش',
    farmPerms().canPrescribe ? '<a class="btn btn-primary" href="#/prescriptions/new">' + icon('plus') + ' صدور نسخه جدید</a>' : '');
  h += fzFarmSubMenu();
  h += '<div class="fz-filter-row">' + ['همه'].concat(FARM_RX_STATUSES).map((s) => '<button type="button" class="chip' + (filter === s ? ' active' : '') + '" data-farm-action="farm-rx-chip" data-value="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>';
  if (!list.length) h += emptyState('doc', 'نسخه‌ای در این وضعیت نیست', farmPerms().canPrescribe ? 'از یک بازدید انجام‌شده نسخه کارشناسی صادر کنید.' : 'نسخه‌ای برای نمایش وجود ندارد.');
  else h += '<div class="list-stack">' + list.map((r) => {
    const farm = r.farmId ? findFarm(r.farmId) : null;
    const items = prescriptionItemsOf(r.id);
    const conv = prescriptionConversion(r);
    return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-blue">' + icon('doc') + '</span><div><strong>' + esc(r.number) + ' — ' + esc(farm ? farm.name : (r.cropName || 'باغ')) + '</strong>' +
      '<small>' + esc(r.customerName || '') + ' · ' + esc(r.cropName || '') + ' · ' + faNum(items.length) + ' قلم توصیه</small>' +
      '<p class="visit-findings">' + esc(r.goal || '') + '</p></div></div><div class="visit-side">' + fzRxBadge(r) +
      '<small>صدور: ' + fmtDate(r.issueDate) + (r.validUntil ? ' · اعتبار تا: ' + fmtDate(r.validUntil) : '') + '</small>' +
      (conv.recommendedValue ? '<small>تبدیل به فروش: ' + faNum(conv.rate) + '٪</small>' : '') +
      '<a class="btn btn-primary btn-sm" href="#/prescriptions/' + r.id + '">مشاهده نسخه</a></div></article>';
  }).join('') + '</div>';
  return h;
}
function fzRxItemBlockHTML(it) {
  it = it || {};
  const prodOpts = '<option value="">بدون کالای تجاری (توصیه متنی)</option>' + (state.products || []).map((p) => {
    const st = productStock(p);
    return '<option value="' + p.id + '"' + (p.id === it.productId ? ' selected' : '') + ' data-unit="' + esc(p.unit || '') + '" data-price="' + (p.salePrice || 0) + '" data-stock="' + st + '">' + esc(p.name) + ' — موجودی: ' + faNum(st) + ' ' + esc(p.unit || '') + ' · قیمت فروش: ' + money(p.salePrice || 0) + '</option>';
  }).join('');
  return '<div class="card fz-rx-item"><div class="fz-block-head"><strong>قلم نسخه</strong><button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del">' + icon('trash') + '</button></div>' +
    '<input type="hidden" class="fz-x-id" value="' + esc(it.id || '') + '">' +
    '<div class="form-grid">' +
    '<label class="fld grow"><span>کالا از بانک کالاهای سارن</span><select class="inp fz-x-product">' + prodOpts + '</select><small class="fz-x-hint muted tiny"></small></label>' +
    '<label class="fld"><span>مقدار پیشنهادی</span><input class="inp fz-x-qty" type="number" min="0" step="any" value="' + esc(it.qtyRecommended || '') + '"></label>' +
    '<label class="fld"><span>واحد</span><input class="inp fz-x-unit" value="' + esc(it.unit || '') + '"></label>' +
    '<label class="fld"><span>نوع نهاده</span><input class="inp fz-x-kind" value="' + esc(it.kind || '') + '" placeholder="کود/سم/بذر…"></label>' +
    '</div><div class="form-grid">' +
    '<label class="fld"><span>روش مصرف</span><input class="inp fz-x-method" value="' + esc(it.method || '') + '"></label>' +
    '<label class="fld"><span>زمان مصرف</span><input class="inp fz-x-timing" value="' + esc(it.timing || '') + '"></label>' +
    '<label class="fld"><span>دفعات مصرف</span><input class="inp fz-x-frequency" value="' + esc(it.frequency || '') + '"></label>' +
    '</div><label class="fld"><span>هشدارهای ایمنی</span><input class="inp fz-x-safety" value="' + esc(it.safetyWarnings || '') + '" placeholder="رعایت فاصله تا برداشت بر اساس برچسب محصول…"></label>' +
    '<label class="fld"><span>توضیحات تخصصی قلم</span><textarea class="inp fz-x-notes" rows="2">' + esc(it.notes || '') + '</textarea></label></div>';
}
function viewPrescriptionForm(rxId, visitId) {
  const rx = rxId ? findPrescription(rxId) : null;
  const locked = rx && ['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(rx));
  const visit = visitId ? findVisit(visitId) : (rx && rx.visitId ? findVisit(rx.visitId) : null);
  const farm = rx ? (rx.farmId ? findFarm(rx.farmId) : null) : (visit ? farmOfVisit(visit) : null);
  const cust = farm && farm.customerId ? findCustomer(farm.customerId) : (visit ? farmCustomerOfVisit(visit) : null);
  const items = rx ? prescriptionItemsOf(rx.id) : [];
  let h = backLink('#/prescriptions', 'بازگشت به نسخه‌ها');
  h += pageHead(rx ? 'ویرایش نسخه ' + rx.number : 'صدور نسخه کارشناسی جدید', locked ? 'این نسخه تأییدشده است و قابل ویرایش نیست؛ برای تغییر، نسخه جدید بسازید.' : 'متصل به بازدید مشخص؛ اقلام از بانک کالای واقعی سارن انتخاب می‌شوند');
  if (locked) return h + '<div class="card"><p>وضعیت فعلی: ' + fzRxBadge(rx) + '</p><a class="btn btn-primary" href="#/prescriptions/' + rx.id + '">مشاهده نسخه</a></div>';
  h += '<form id="fzRxForm" class="card form-card"><div class="form-grid">' +
    '<label class="fld"><span>بازدید مرتبط *</span><select id="rx-visit" class="inp" required><option value="">انتخاب بازدید…</option>' +
      (state.visits || []).filter((v) => v.visitStatus !== 'لغوشده').sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((v) => {
        const fm = farmOfVisit(v);
        return '<option value="' + v.id + '"' + ((visit && v.id === visit.id) ? ' selected' : '') + '>' + esc(v.visitNo || '') + ' — ' + esc(fm ? fm.name : (v.farmName || '')) + ' · ' + fmtDate(v.date) + '</option>';
      }).join('') + '</select></label>' +
    '<label class="fld"><span>تاریخ صدور</span><input type="date" id="rx-issue" class="inp" value="' + esc(rx ? (rx.issueDate || todayISO()) : todayISO()) + '"></label>' +
    '<label class="fld"><span>کارشناس صادرکننده</span><input id="rx-by" class="inp" value="' + esc(rx ? (rx.issuedBy || '') : farmCurrentUserName()) + '"></label>' +
    '<label class="fld"><span>هدف توصیه</span><input id="rx-goal" class="inp" value="' + esc(rx ? (rx.goal || '') : '') + '" placeholder="کنترل سفیدک پودری، تقویت باردهی…"></label>' +
    '<label class="fld"><span>تاریخ اعتبار (اختیاری)</span><input type="date" id="rx-valid" class="inp" value="' + esc(rx ? (rx.validUntil || '') : '') + '"></label>' +
    '</div>' +
    (farm || cust ? '<p class="small fz-rx-context">باغ: <strong>' + esc(farm ? farm.name : '—') + '</strong> · کشاورز: <strong>' + esc(cust ? cust.name : '—') + '</strong> · محصول: <strong>' + esc(rx ? (rx.cropName || '') : (visit ? (visit.crop || '') : '')) + '</strong></p>' : '') +
    '<h3>اقلام نسخه</h3><div id="fzRxItems">' + (items.length ? items.map(fzRxItemBlockHTML).join('') : fzRxItemBlockHTML(null)) + '</div>' +
    '<button type="button" class="btn btn-ghost" data-farm-action="farm-add-rxitem">' + icon('plus') + ' افزودن قلم نسخه</button>' +
    '<label class="fld"><span>توضیحات و هشدارهای عمومی نسخه</span><textarea id="rx-notes" class="inp" rows="3">' + esc(rx ? (rx.notes || '') : '') + '</textarea></label>' +
    '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + (rx ? ' ذخیره نسخه' : ' ثبت نسخه (پیش‌نویس)') + '</button>' +
    '<a class="btn btn-ghost" href="#/farm/pests">بانک آفات و بیماری‌ها</a></div>' +
    '<p class="muted tiny">ثبت نسخه موجودی انبار را کم نمی‌کند؛ فقط فروش تأییدشده از مسیر فروش اصلی سارن روی انبار و حسابداری اثر می‌گذارد.</p></form>';
  return h;
}
function bindPrescriptionForm(rxId) {
  const form = $('#fzRxForm'); if (!form) return;
  form.addEventListener('change', (e) => {
    if (e.target.classList && e.target.classList.contains('fz-x-product')) {
      const blk = e.target.closest('.fz-rx-item');
      const opt = e.target.selectedOptions[0];
      const hint = $('.fz-x-hint', blk);
      if (opt && opt.value) {
        $('.fz-x-unit', blk).value = opt.dataset.unit || $('.fz-x-unit', blk).value;
        const p = findProduct(opt.value);
        const nb = p ? nearestBatch(p) : null;
        hint.textContent = 'موجودی واقعی: ' + faNum(opt.dataset.stock) + ' ' + (opt.dataset.unit || '') + ' · قیمت فروش: ' + money(opt.dataset.price || 0) + (nb && nb.expiryDate ? ' · نزدیک‌ترین بچ: ' + esc(nb.batchNo || '') + ' انقضاء ' + fmtDate(nb.expiryDate) : '');
      } else if (hint) hint.textContent = '';
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const visitId = $('#rx-visit').value;
    if (!visitId) { toast('بازدید مرتبط را انتخاب کنید', 'error'); return; }
    const visit = findVisit(visitId);
    const farm = visit ? farmOfVisit(visit) : null;
    const cust = visit ? farmCustomerOfVisit(visit) : null;
    const items = $$('#fzRxItems .fz-rx-item').map((blk) => {
      const pid = $('.fz-x-product', blk).value || '';
      const p = pid ? findProduct(pid) : null;
      return {
        id: $('.fz-x-id', blk).value || '', productId: pid,
        productName: p ? p.name : '', kind: $('.fz-x-kind', blk).value.trim() || (p ? (p.category || '') : ''),
        qtyRecommended: $('.fz-x-qty', blk).value, unit: $('.fz-x-unit', blk).value.trim() || (p ? (p.unit || '') : ''),
        method: $('.fz-x-method', blk).value.trim(), timing: $('.fz-x-timing', blk).value.trim(),
        frequency: $('.fz-x-frequency', blk).value.trim(), safetyWarnings: $('.fz-x-safety', blk).value.trim(),
        notes: $('.fz-x-notes', blk).value.trim(),
      };
    }).filter((i) => i.productId || i.notes || i.kind || i.method);
    const valid = $('#rx-valid').value;
    const data = {
      visitId, farmId: farm ? farm.id : '', customerId: cust ? cust.id : '',
      customerName: cust ? cust.name : '', cropName: visit ? (visit.crop || '') : '',
      plotId: visit && visit.plotId ? visit.plotId : '',
      issueDate: $('#rx-issue').value || todayISO(), issuedBy: $('#rx-by').value.trim() || farmCurrentUserName(),
      goal: $('#rx-goal').value.trim(), validUntil: valid, notes: $('#rx-notes').value.trim(),
    };
    if (rxId && !data.validUntil) { const old = findPrescription(rxId); if (old) data.validUntil = old.validUntil || ''; }
    if (!items.length) { toast('حداقل یک قلم نسخه ثبت کنید (کالا یا توصیه متنی)', 'error'); return; }
    const rx = upsertPrescription(data, items, rxId || null);
    if (!rx) return;
    toast(rxId ? 'نسخه به‌روزرسانی شد' : 'نسخه در وضعیت پیش‌نویس ثبت شد');
    location.hash = '#/prescriptions/' + rx.id; render();
  });
}
function viewPrescriptionDetail(id) {
  const rx = findPrescription(id);
  if (!rx) return emptyState('doc', 'نسخه یافت نشد', 'ممکن است نسخه حذف شده باشد.');
  const st = rxEffectiveStatus(rx);
  const farm = rx.farmId ? findFarm(rx.farmId) : null;
  const visit = rx.visitId ? findVisit(rx.visitId) : null;
  const cust = rx.customerId ? findCustomer(rx.customerId) : null;
  const items = prescriptionItemsOf(rx.id);
  const conv = prescriptionConversion(rx);
  const perm = farmPerms();
  let h = backLink('#/prescriptions', 'بازگشت به نسخه‌ها');
  h += pageHead('نسخه کارشناسی ' + rx.number, esc(rx.goal || 'بدون هدف ثبت‌شده'),
    '<button type="button" class="btn btn-primary" data-farm-action="farm-print-rx" data-id="' + rx.id + '">' + icon('printer') + ' چاپ نسخه</button>');
  h += '<div class="fz-detail-badges">' + fzRxBadge(rx) + (rx.validUntil ? badge('اعتبار تا: ' + fmtDate(rx.validUntil), 'b-gray') : '') +
    (conv.recommendedValue ? badge('تبدیل به فروش: ' + faNum(conv.rate) + '٪', conv.rate >= 50 ? 'b-green' : 'b-amber') : '') + '</div>';
  h += '<section class="fz-grid2"><div class="card"><h3>مشخصات نسخه</h3><dl class="fz-dl">' +
    '<dt>بازدید مرتبط</dt><dd>' + (visit ? '<a href="#/visits/' + visit.id + '">' + esc(visit.visitNo || '') + '</a> — ' + fmtDate(visit.date) : '—') + '</dd>' +
    '<dt>باغ و محصول</dt><dd>' + (farm ? '<a href="#/farms/' + farm.id + '">' + esc(farm.name) + '</a>' : '—') + ' · ' + esc(rx.cropName || '') + '</dd>' +
    '<dt>کشاورز</dt><dd>' + esc(rx.customerName || (cust ? cust.name : '—')) + '</dd>' +
    '<dt>کارشناس صادرکننده</dt><dd>' + esc(rx.issuedBy || '—') + '</dd>' +
    '<dt>تاریخ صدور</dt><dd>' + fmtDate(rx.issueDate) + '</dd>' +
    '<dt>تأییدکننده</dt><dd>' + (rx.approvedBy ? esc(rx.approvedBy) + ' — ' + fmtDate((rx.approvedAt || '').slice(0, 10)) : '—') + '</dd>' +
    (rx.notes ? '<dt>توضیحات</dt><dd>' + esc(rx.notes) + '</dd>' : '') +
    (rx.cancelReason ? '<dt>علت لغو</dt><dd>' + esc(rx.cancelReason) + '</dd>' : '') +
    (rx.prevPrescriptionId ? '<dt>نسخه قبلی</dt><dd>' + esc(((findPrescription(rx.prevPrescriptionId) || {}).number) || '') + '</dd>' : '') +
    '</dl></div><div class="card"><h3>گردش وضعیت نسخه</h3><p class="small">وضعیت فعلی: ' + fzRxBadge(rx) + '</p><div class="head-actions fz-rx-actions">' +
    (st === 'پیش‌نویس' ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-rx-status" data-id="' + rx.id + '" data-status="در انتظار تأیید">ارسال برای تأیید</button><a class="btn btn-ghost btn-sm" href="#/prescriptions/' + rx.id + '/edit">ویرایش</a>' : '') +
    (st === 'در انتظار تأیید' ? '<button type="button" class="btn btn-primary btn-sm" data-farm-action="farm-rx-status" data-id="' + rx.id + '" data-status="تأییدشده">تأیید نسخه</button><button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-rx-status" data-id="' + rx.id + '" data-status="پیش‌نویس">برگرداندن به پیش‌نویس</button>' : '') +
    (st === 'تأییدشده' ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-rx-status" data-id="' + rx.id + '" data-status="ابلاغ‌شده">ابلاغ به کشاورز/بازاریاب</button>' : '') +
    (['تأییدشده', 'ابلاغ‌شده', 'منقضی‌شده'].includes(st) ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-rx-clone" data-id="' + rx.id + '">ساخت نسخه جدید از این نسخه</button>' : '') +
    (!['لغوشده'].includes(st) ? '<button type="button" class="btn btn-ghost btn-sm text-danger" data-farm-action="farm-rx-status" data-id="' + rx.id + '" data-status="لغوشده">لغو نسخه</button>' : '') +
    '</div><p class="muted tiny">نسخه تأییدشده بدون ثبت تاریخچه تغییر نمی‌کند؛ سابقه همه تغییرات در حسابرسی ماژول ثبت می‌شود.</p>' +
    '<h4>فروش‌های مرتبط</h4>' + (conv.linkedSales.length ? '<ul class="fz-mini-list">' + conv.linkedSales.map((s) => '<li><a href="#/sales/' + s.id + '">فاکتور ' + esc(s.number) + '</a> — ' + badge(s.status, s.status === 'تأییدشده' ? 'b-green' : 'b-amber') + ' · ' + money(saleCalc(s).total) + '</li>').join('') + '</ul>' : '<p class="muted small">هنوز فروش یا پیش‌فاکتوری از این نسخه ایجاد نشده است.</p>') +
    '</div></section>';
  h += '<div class="card"><h3>اقلام نسخه و اتصال به انبار و فروش</h3>';
  if (!items.length) h += '<p class="muted small">قلمی در نسخه نیست.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>کالا/توصیه</th><th>مقدار پیشنهادی</th><th>موجودی و قیمت فروش</th><th>روش و زمان مصرف</th><th>نتیجه خرید</th></tr></thead><tbody>';
    h += items.map((i) => {
      const p = i.productId ? findProduct(i.productId) : null;
      const nb = p ? nearestBatch(p) : null;
      const canPick = p && ['تأییدشده', 'ابلاغ‌شده'].includes(st) && perm.canSellFromRx;
      return '<tr><td><strong>' + esc(p ? p.name : (i.productName || 'توصیه بدون کالای تجاری')) + '</strong><small class="cell-sub">' + esc(i.kind || '') + ' · ' + esc(i.notes || '') + '</small></td>' +
        '<td>' + faNum(i.qtyRecommended || 0) + ' ' + esc(i.unit || (p ? p.unit : '')) + '</td>' +
        '<td>' + (p ? 'موجودی: ' + faNum(productStock(p)) + ' ' + esc(p.unit || '') + '<small class="cell-sub">قیمت فروش: ' + money(p.salePrice || 0) + (nb && nb.expiryDate ? ' · نزدیک‌ترین بچ ' + esc(nb.batchNo || '') + ' انقضاء ' + fmtDate(nb.expiryDate) : '') + '</small>' : '—') + '</td>' +
        '<td>' + esc([i.method, i.timing, i.frequency].filter(Boolean).join(' · ')) + (i.safetyWarnings ? '<small class="cell-sub">هشدار: ' + esc(i.safetyWarnings) + '</small>' : '') + '</td>' +
        '<td>' + (i.outcome === 'خریداری نشد' ? badge('خریداری نشد: ' + (i.notBoughtReason || ''), 'b-red') : (i.outcome ? badge(i.outcome, 'b-green') : '—')) + '</td></tr>' +
        '<tr class="fz-rx-sell-row"><td colspan="3">' + (canPick ? '<label class="check-row"><input type="checkbox" class="fz-rx-sel" data-item="' + i.id + '" checked> انتخاب برای فروش</label> <label class="fz-inline-fld"><span>تعداد فروش</span><input type="number" class="inp fz-rx-qty" data-item="' + i.id + '" value="' + esc(i.qtyRecommended || 1) + '" min="1"></label>' : '<span class="muted tiny">' + (p ? 'برای فعال‌شدن فروش، نسخه باید تأیید شده باشد.' : 'این قلم کالای تجاری ندارد.') + '</span>') + '</td>' +
        '<td colspan="2">' + (p && i.outcome !== 'خریداری نشد' ? '<select class="inp fz-rx-reason" data-item="' + i.id + '">' + fzOpts(FARM_NOT_BOUGHT_REASONS, '', 'علت عدم خرید…') + '</select> <button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-rx-notbought" data-item="' + i.id + '">ثبت عدم خرید</button>' : '') + '</td></tr>';
    }).join('');
    h += '</tbody></table></div>';
    if (['تأییدشده', 'ابلاغ‌شده'].includes(st) && perm.canSellFromRx) {
      h += '<div class="form-actions"><button type="button" class="btn btn-primary" data-farm-action="farm-rx-proforma" data-id="' + rx.id + '">' + icon('doc') + ' ایجاد پیش‌فاکتور از اقلام انتخاب‌شده</button>' +
        '<button type="button" class="btn btn-ghost" data-farm-action="farm-rx-to-saleform" data-id="' + rx.id + '">' + icon('cart') + ' انتقال به فرم فروش سارن</button></div>' +
        '<p class="muted tiny">پیش‌فاکتور موجودی را کم نمی‌کند؛ انتقال به فرم فروش، اقلام را در فاکتور اصلی می‌نشاند و پس از تأیید، خروجی انبار و حسابداری از مسیر اصلی سارن ثبت می‌شود.</p>';
    }
  }
  h += '</div>';
  h += '<div class="card"><h3>خلاصه تبدیل نسخه به فروش</h3><dl class="fz-dl">' +
    '<dt>ارزش توصیه‌شده (با قیمت فروش فعلی)</dt><dd>' + money(conv.recommendedValue) + '</dd>' +
    '<dt>ارزش فروش تأییدشده</dt><dd>' + money(conv.boughtValue) + '</dd>' +
    '<dt>ارزش پیش‌فاکتورها</dt><dd>' + money(conv.proformaValue) + '</dd>' +
    '<dt>نرخ تبدیل</dt><dd>' + faNum(conv.rate) + '٪</dd>' +
    '<dt>اقلام خریداری‌نشده</dt><dd>' + faNum(conv.notBought.length) + ' مورد' + (conv.notBought.length ? ' — ' + conv.notBought.map((i) => esc(i.notBoughtReason || 'بدون علت')).join('، ') : '') + '</dd></dl></div>';
  return h;
}
function bindPrescriptionDetail() {}

/* ================= تقویم و عملیات (فاز ۷) ================= */
function fzCalEvents(from, to) {
  const evs = [];
  const toneOfTask = (type) => {
    if (/سم/.test(type)) return ['spray', 'flask'];
    if (/کود|تغذیه/.test(type)) return ['feed', 'leaf'];
    if (/آبیاری/.test(type)) return ['water', 'droplet'];
    if (/هرس/.test(type)) return ['prune', 'sprout'];
    if (/برداشت/.test(type)) return ['harvest', 'cart'];
    return ['task', 'checkCircle'];
  };
  const push = (date, kind, title, sub, link, overdue, iconName, tone, time) => { if (date && date >= from && date <= to) evs.push({ date, kind, title, sub, link, overdue: !!overdue, iconName: iconName || 'calendar', tone: tone || 'visit', time: time || '' }); };
  (state.visits || []).forEach((v) => {
    const fm = farmOfVisit(v);
    if (v.visitStatus !== 'پیش‌نویس') push(v.date, 'بازدید', 'بازدید ' + (fm ? fm.name : (v.farmName || '')), v.expert || '', '#/visits/' + v.id, false, 'sprout', 'visit', v.time || '');
    if (v.nextVisitDate && v.visitStatus !== 'لغوشده') push(v.nextVisitDate, 'پیگیری', 'پیگیری ' + (fm ? fm.name : ''), 'وضعیت پیگیری: ' + farmFollowupStatus(v), '#/visits/' + v.id, farmIsOverdue(v), 'phone', 'follow', v.time || '');
  });
  (state.farmTasks || []).filter((t) => !t.deletedAt).forEach((t) => {
    const fm = t.farmId ? findFarm(t.farmId) : null;
    const tt = toneOfTask(t.type || '');
    push(t.dueDate, 'عملیات', t.type + (fm ? ' — ' + fm.name : ''), (t.assignee || '') + ' · ' + t.status, '#/farm/tasks', farmTaskOverdue(t), tt[1], tt[0], '');
  });
  (state.prescriptions || []).forEach((r) => { if (r.validUntil) push(r.validUntil, 'نسخه', 'انقضای نسخه ' + r.number, rxEffectiveStatus(r), '#/prescriptions/' + r.id, rxEffectiveStatus(r) === 'منقضی‌شده', 'doc', 'rx', ''); });
  return evs.sort((a, b) => a.date.localeCompare(b.date));
}
function fzCalFilteredEvents(from, to) {
  const f = ui.farmCal || {};
  return fzCalEvents(from, to).filter((e) => {
    if (f.status === 'عقب‌افتاده' && !e.overdue) return false;
    if (f.status === 'بازدیدهای انجام‌شده' && e.kind !== 'بازدید') return false;
    if (f.status === 'برنامه‌ریزی‌شده' && !(e.kind === 'عملیات' && /برنامه‌ریزی/.test(e.sub))) return false;
    if (f.status === 'پیگیری' && e.kind !== 'پیگیری') return false;
    if (f.farm) {
      const visitId = (e.link || '').split('/')[2];
      const v = visitId ? findVisit(visitId) : null;
      const taskFarm = (state.farmTasks || []).find((t) => e.title.indexOf(t.type) === 0 && t.farmId === f.farm);
      if (!((v && v.farmId === f.farm) || taskFarm)) { if (e.kind !== 'نسخه') return false; const rx = findPrescription((e.link || '').split('/')[2]); if (!rx || rx.farmId !== f.farm) return false; }
    }
    if (f.customer) {
      const visitId = (e.link || '').split('/')[2];
      const v = visitId ? findVisit(visitId) : null;
      const custId = v ? ((farmOfVisit(v) || {}).customerId || v.customerId) : '';
      if (custId !== f.customer && e.kind !== 'عملیات') return false;
    }
    if (f.expert) {
      if (e.sub && e.sub.indexOf(f.expert) === -1 && e.kind === 'بازدید') return false;
      if (e.kind === 'عملیات' && e.sub.indexOf(f.expert) === -1) return false;
    }
    return true;
  });
}
function fzJalaliTitle(iso) {
  const p = jalaliParts(iso || todayISO());
  return MONTH_NAMES_J[p.jm - 1] + ' ' + faYear(p.jy);
}
function fzJalaliFull(iso) {
  const p = jalaliParts(iso || todayISO());
  const dow = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'][new Date((iso || todayISO()) + 'T12:00:00').getDay()];
  return dow + '، ' + faNum(p.jd) + ' ' + MONTH_NAMES_J[p.jm - 1] + ' ' + faYear(p.jy);
}
function viewFarmCalendar() {
  const f = ui.farmCal || (ui.farmCal = { mode: 'ماه', anchor: todayISO(), expert: '', customer: '', farm: '', status: 'همه' });
  const anchor = f.anchor || todayISO();
  const selDay = ui.farmCalDay && ui.farmCalDay >= addDaysISO(-60, anchor) && ui.farmCalDay <= addDaysISO(60, anchor) ? ui.farmCalDay : anchor;
  const t = todayISO();
  let h = pageHead('تقویم بازدید و عملیات باغ', 'برنامه‌ریزی دقیق، مدیریت بهتر — بازدیدها، پیگیری‌ها، عملیات و انقضای نسخه‌ها در تقویم شمسی',
    '<a class="btn btn-ghost" href="#/farm/tasks?date=' + selDay + '">' + icon('plus') + ' ثبت برنامه جدید</a> <a class="btn btn-primary" href="#/visits/new">' + icon('sprout') + ' بازدید جدید</a>');
  h += fzFarmSubMenu();
  // هدر تصویری مزرعه
  h += '<section class="fzcal-hero"><div class="fzcal-hero-tx"><h2>تقویم بازدید و عملیات باغ</h2><p>برنامه‌ریزی دقیق، مدیریت بهتر</p></div><span class="fzcal-hero-ic">' + icon('calendar') + '</span></section>';
  // پوسته شیشه‌ای تقویم
  h += '<section class="fzcal-shell">';
  // نوار ابزار
  h += '<div class="fzcal-toolbar">' +
    '<button type="button" class="btn btn-primary btn-sm fzcal-newplan" data-farm-action="farm-cal-newplan">' + icon('plus') + ' ثبت برنامه جدید</button>' +
    '<div class="fzcal-monthnav"><button type="button" class="icon-btn fzcal-arrow" data-farm-action="farm-cal-nav" data-dir="-1" title="ماه قبل">' + icon('chevR') + '</button>' +
    '<span class="fzcal-month-pill">' + icon('calendar') + ' ' + esc(fzJalaliTitle(anchor)) + '</span>' +
    '<button type="button" class="icon-btn fzcal-arrow" data-farm-action="farm-cal-nav" data-dir="1" title="ماه بعد">' + icon('chevL') + '</button></div>' +
    '<div class="fzcal-seg">' + [['روز', 'روزانه'], ['هفته', 'هفتگی'], ['ماه', 'ماهانه']].map((m) =>
      '<button type="button" class="fzcal-seg-btn' + (f.mode === m[0] ? ' active' : '') + '" data-farm-action="farm-cal-mode" data-mode="' + m[0] + '">' + icon('calendar') + ' ' + m[1] + '</button>').join('') + '</div></div>';
  h += '<div class="fzcal-layout">';
  // ستون راست: اطلاعات روز انتخاب‌شده
  const dayEvs = fzCalFilteredEvents(selDay, selDay);
  h += '<aside class="fzcal-side"><div class="fzcal-daycard"><div class="fzcal-dayhead">' + icon('calendar') + ' ' + esc(fzJalaliFull(selDay)) + (selDay === t ? ' · امروز' : '') + '</div>';
  h += dayEvs.length ? '<div class="fzcal-daylist">' + dayEvs.map((e) =>
    '<a class="fzcal-dayitem" href="' + e.link + '"><span class="fzcal-dayic tone-' + e.tone + (e.overdue ? ' over' : '') + '">' + icon(e.iconName) + '</span><span class="fzcal-daytx"><strong>' + esc(e.title) + '</strong><small>' + (e.time ? 'ساعت ' + esc(e.time) : esc(e.sub || e.kind)) + '</small></span>' + icon('chevL') + '</a>').join('') + '</div>'
    : '<p class="muted small fzcal-pad">برای این روز برنامه‌ای ثبت نشده است.</p>';
  const dayVisits = dayEvs.filter((e) => e.kind === 'بازدید').length;
  h += '<div class="fzcal-daystats"><h4>' + icon('chart') + ' اطلاعات روز</h4>' +
    '<div class="fzcal-statrow"><span>تعداد برنامه‌ها:</span><strong>' + faNum(dayEvs.length) + '</strong></div>' +
    '<div class="fzcal-statrow"><span>تعداد بازدیدها:</span><strong>' + faNum(dayVisits) + '</strong></div>' +
    '<div class="fzcal-statrow"><span>عملیات و پیگیری:</span><strong>' + faNum(dayEvs.length - dayVisits) + '</strong></div></div>' +
    '<button type="button" class="btn btn-primary fzcal-fullbtn" data-farm-action="farm-cal-dayview">' + icon('calendar') + ' مشاهده جزئیات</button></div></aside>';
  // ستون وسط: گرید ماه / فهرست روز و هفته
  h += '<div class="fzcal-main">';
  if (f.mode === 'ماه') {
    const p = jalaliParts(anchor);
    let first = anchor;
    for (let i = 0; i < 40 && jalaliParts(first).jd > 1; i++) first = addDaysISO(-1, first);
    const offset = (new Date(first + 'T12:00:00').getDay() + 1) % 7;
    const gridStart = addDaysISO(-offset, first);
    const evs = fzCalFilteredEvents(gridStart, addDaysISO(41, gridStart));
    const byDate = {};
    evs.forEach((e) => { (byDate[e.date] = byDate[e.date] || []).push(e); });
    h += '<div class="fz-cal-grid">' + ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'].map((d) => '<div class="fz-cal-dow">' + d + '</div>').join('');
    for (let i = 0; i < 42; i++) {
      const iso = addDaysISO(i, gridStart);
      const jp = jalaliParts(iso);
      const inMonth = jp.jm === p.jm && jp.jy === p.jy;
      const cellEvs = byDate[iso] || [];
      h += '<div class="fz-cal-cell' + (inMonth ? '' : ' muted-cell') + (iso === t ? ' today' : '') + (iso === selDay ? ' selected' : '') + '" data-farm-action="farm-cal-day" data-date="' + iso + '" role="button" title="' + esc(fzJalaliFull(iso)) + '">' +
        '<span class="fz-cal-day">' + faNum(jp.jd) + (iso === t ? '<small class="fzcal-todaydot">امروز</small>' : '') + '</span>' +
        cellEvs.slice(0, 2).map((e) => '<span class="fzcal-chip tone-' + e.tone + (e.overdue ? ' over' : '') + '" title="' + esc(e.title + ' ' + e.sub) + '">' + icon(e.iconName) + ' ' + esc(e.title) + '</span>').join('') +
        (cellEvs.length > 2 ? '<small class="tiny fzcal-more">+' + faNum(cellEvs.length - 2) + ' مورد دیگر</small>' : '') + '</div>';
    }
    h += '</div><p class="muted tiny fzcal-pad">برای دیدن برنامه‌های هر روز، روی آن کلیک کنید؛ رویدادها به پرونده مربوطه لینک می‌شوند.</p>';
  } else if (f.mode === 'هفته') {
    const offset = (new Date(anchor + 'T12:00:00').getDay() + 1) % 7;
    const start = addDaysISO(-offset, anchor);
    const evs = fzCalFilteredEvents(start, addDaysISO(6, start));
    h += '<h3 class="fzcal-pad">هفته ' + esc(fzJalaliFull(start)) + ' تا ' + esc(fzJalaliFull(addDaysISO(6, start))) + '</h3><div class="list-stack fzcal-pad">' +
      (evs.length ? evs.map((e) => '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-blue">' + icon(e.iconName) + '</span><div><strong>' + esc(e.title) + '</strong><small>' + fmtDate(e.date) + (e.time ? ' · ساعت ' + esc(e.time) : '') + ' · ' + esc(e.sub || '') + '</small></div></div><div class="visit-side">' + badge(e.kind, e.overdue ? 'b-red' : 'b-blue') + (e.overdue ? badge('عقب‌افتاده', 'b-red') : '') + '<a class="btn btn-ghost btn-sm" href="' + e.link + '">مشاهده</a></div></article>').join('') : '<p class="muted">در این هفته رویدادی نیست.</p>') + '</div>';
  } else {
    const evs = fzCalFilteredEvents(anchor, anchor);
    h += '<h3 class="fzcal-pad">نمای روزانه — ' + esc(fzJalaliFull(anchor)) + '</h3><div class="list-stack fzcal-pad">' +
      (evs.length ? evs.map((e) => '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-blue">' + icon(e.iconName) + '</span><div><strong>' + esc(e.title) + '</strong><small>' + (e.time ? 'ساعت ' + esc(e.time) + ' · ' : '') + esc(e.sub || '') + '</small></div></div><div class="visit-side">' + badge(e.kind, e.overdue ? 'b-red' : 'b-blue') + (e.overdue ? badge('عقب‌افتاده', 'b-red') : '') + '<a class="btn btn-ghost btn-sm" href="' + e.link + '">مشاهده</a></div></article>').join('') : '<p class="muted">برای این روز برنامه‌ای ثبت نشده است.</p>') +
      '</div><div class="form-actions fzcal-pad"><a class="btn btn-ghost btn-sm" href="#/farm/tasks?date=' + anchor + '">ثبت عملیات در این روز</a><a class="btn btn-ghost btn-sm" href="#/visits/new">ثبت بازدید در این روز</a></div>';
  }
  h += '</div>';
  // ستون چپ: فیلترها و راهنما
  h += '<aside class="fzcal-side"><div class="fzcal-filters"><div class="fzcal-filters-head">' + icon('sliders') + ' فیلترها</div>' +
    '<label class="fld"><span>' + icon('user') + ' کارشناس</span><select id="fzcal-expert" class="inp fzcal-filt">' + fzOpts(farmExpertsList(), f.expert, 'همه کارشناسان') + '</select></label>' +
    '<label class="fld"><span>' + icon('tree') + ' باغ</span><select id="fzcal-farm" class="inp fzcal-filt"><option value="">همه باغ‌ها</option>' + (state.farms || []).filter((x) => !x.deletedAt).map((x) => '<option value="' + x.id + '"' + (x.id === f.farm ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>' + icon('checkCircle') + ' وضعیت</span><select id="fzcal-status" class="inp fzcal-filt">' + fzOpts(['همه', 'بازدیدهای انجام‌شده', 'برنامه‌ریزی‌شده', 'عقب‌افتاده', 'پیگیری'], f.status) + '</select></label>' +
    '<label class="fld"><span>' + icon('users') + ' کشاورز</span><select id="fzcal-customer" class="inp fzcal-filt"><option value="">همه</option>' + (state.customers || []).map((c) => '<option value="' + c.id + '"' + (c.id === f.customer ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>' + icon('calendar') + ' تاریخ مرجع</span><input type="date" id="fzcal-anchor" class="inp fzcal-filt" value="' + esc(anchor) + '"></label>' +
    '<div class="head-actions"><button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-cal-today">امروز</button></div></div>' +
    '<div class="fzcal-legend"><h4>راهنمای رنگ‌ها</h4>' +
    [['#3b82f6', 'برنامه‌ریزی‌شده'], ['#f59e0b', 'در انتظار انجام'], ['#22c55e', 'انجام‌شده'], ['#ef4444', 'عقب‌افتاده'], ['#9ca3af', 'لغوشده']].map((l) =>
      '<div class="fzcal-legend-row"><span class="fzcal-dot" style="background:' + l[0] + '"></span>' + l[1] + '</div>').join('') +
    '<div class="fzcal-legend-row"><span class="fzcal-dot" style="background:#8b5cf6"></span>کوددهی</div>' +
    '<div class="fzcal-legend-row"><span class="fzcal-dot" style="background:#0ea5e9"></span>آبیاری و بازدید</div></div></aside>';
  h += '</div></section>';
  return h;
}
function bindFarmCalendar() {
  ui.farmCal = ui.farmCal || { mode: 'ماه', anchor: todayISO() };
  const collect = () => {
    const get = (id) => { const el = $(id); return el ? el.value : ''; };
    const f = ui.farmCal;
    f.anchor = get('#fzcal-anchor') || f.anchor || todayISO();
    f.expert = get('#fzcal-expert'); f.customer = get('#fzcal-customer');
    f.farm = get('#fzcal-farm'); f.status = get('#fzcal-status');
    ui.farmCalDay = f.anchor;
    render();
  };
  $$('.fzcal-filt').forEach((el) => el.addEventListener('change', collect));
}
function viewFarmTasks(query) {
  const presetDate = (query && query.date) || ui.farmTaskPresetDate || '';
  ui.farmTaskPresetDate = '';
  const filter = ui.farmTaskFilter || 'همه';
  let list = (state.farmTasks || []).filter((t) => !t.deletedAt).slice().sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  if (filter === 'عقب‌افتاده') list = list.filter(farmTaskOverdue);
  else if (filter !== 'همه') list = list.filter((t) => t.status === filter);
  let h = pageHead('برنامه عملیات کشاورزی', 'عملیات مستقل باغ: کوددهی، سم‌پاشی، آبیاری، هرس، برداشت و پیگیری',
    '<a class="btn btn-ghost" href="#/farm/calendar">' + icon('calendar') + ' تقویم</a>');
  h += fzFarmSubMenu();
  h += '<div class="fz-filter-row">' + ['همه', 'عقب‌افتاده'].concat(FARM_TASK_STATUSES).map((s) => '<button type="button" class="chip' + (filter === s ? ' active' : '') + '" data-farm-action="farm-task-chip" data-value="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>';
  if (!list.length) h += emptyState('checkCircle', 'عملیاتی نیست', 'با فرم زیر عملیات باغ را برنامه‌ریزی کنید.');
  else h += '<div class="table-wrap card"><table class="tbl"><thead><tr><th>عملیات</th><th>باغ/قطعه</th><th>مهلت</th><th>مسئول</th><th>وضعیت</th><th>اقدام</th></tr></thead><tbody>' +
    list.map((t) => {
      const fm = t.farmId ? findFarm(t.farmId) : null;
      const pl = t.plotId ? findPlot(t.plotId) : null;
      return '<tr><td><strong>' + esc(t.type) + '</strong>' + (t.notes ? '<small class="cell-sub">' + esc(t.notes) + '</small>' : '') + '</td>' +
        '<td>' + esc(fm ? fm.name : '—') + '<small class="cell-sub">' + esc(pl ? (pl.name || '') : '') + '</small></td>' +
        '<td class="' + (farmTaskOverdue(t) ? 'text-danger' : '') + '">' + fmtDate(t.dueDate) + '</td><td>' + esc(t.assignee || '—') + '</td>' +
        '<td>' + badge(t.status, farmTaskOverdue(t) ? 'b-red' : (t.status === 'انجام‌شده' ? 'b-green' : 'b-blue')) + '</td>' +
        '<td><div class="fz-row-actions">' +
        (t.status !== 'انجام‌شده' ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-task-status" data-id="' + t.id + '" data-status="انجام‌شده">انجام شد</button>' : '') +
        (t.status === 'برنامه‌ریزی‌شده' ? '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-task-status" data-id="' + t.id + '" data-status="در حال انجام">شروع</button>' : '') +
        (t.status !== 'لغوشده' ? '<button type="button" class="btn btn-ghost btn-sm text-danger" data-farm-action="farm-task-status" data-id="' + t.id + '" data-status="لغوشده">لغو</button>' : '') +
        '</div></td></tr>';
    }).join('') + '</tbody></table></div>';
  h += '<form id="fzTaskForm" class="card form-card"><h3>ثبت عملیات جدید</h3><div class="form-grid">' +
    '<label class="fld"><span>نوع عملیات</span><select id="tk-type" class="inp">' + fzOpts(FARM_TASK_TYPES, 'کوددهی') + '</select></label>' +
    '<label class="fld"><span>باغ</span><select id="tk-farm" class="inp"><option value="">انتخاب باغ…</option>' + (state.farms || []).filter((x) => !x.deletedAt).map((x) => '<option value="' + x.id + '">' + esc(x.name) + ' — ' + esc(fzCustomerName(x.customerId)) + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>قطعه (اختیاری)</span><select id="tk-plot" class="inp"><option value="">بدون قطعه مشخص</option></select></label>' +
    '<label class="fld"><span>تاریخ انجام/مهلت *</span><input type="date" id="tk-due" class="inp" required value="' + esc(presetDate || todayISO()) + '"></label>' +
    '<label class="fld"><span>مسئول انجام</span><input id="tk-assignee" class="inp" value="' + esc(farmCurrentUserName()) + '"></label>' +
    '<label class="fld"><span>اولویت</span><select id="tk-priority" class="inp">' + fzOpts(FARM_PRIORITIES, 'عادی') + '</select></label>' +
    '</div><label class="fld"><span>توضیحات عملیات</span><textarea id="tk-notes" class="inp" rows="2"></textarea></label>' +
    '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('plus') + ' ثبت عملیات در برنامه</button></div></form>';
  return h;
}
function bindFarmTasks() {
  const farmSel = $('#tk-farm'), plotSel = $('#tk-plot');
  if (farmSel && plotSel) farmSel.addEventListener('change', () => {
    plotSel.innerHTML = '<option value="">بدون قطعه مشخص</option>' + farmPlotsOf(farmSel.value).map((p) => '<option value="' + p.id + '">' + esc(p.name || 'قطعه') + '</option>').join('');
  });
  const form = $('#fzTaskForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = upsertTask({
      type: $('#tk-type').value, farmId: $('#tk-farm').value, plotId: $('#tk-plot').value,
      dueDate: $('#tk-due').value, assignee: $('#tk-assignee').value.trim(), priority: $('#tk-priority').value,
      notes: $('#tk-notes').value.trim(), status: 'برنامه‌ریزی‌شده',
    });
    if (!t) return;
    toast('عملیات در برنامه ثبت شد'); render();
  });
}

/* ================= فروش حاصل از بازدید ================= */
function viewFarmSales() {
  const rxAll = state.prescriptions || [];
  const linked = (state.sales || []).filter((s) => s.farmPrescriptionId && s.kind === 'sale');
  let h = pageHead('فروش حاصل از بازدید', 'فاکتورها و پیش‌فاکتورهای متصل به نسخه‌های کارشناسی، نرخ تبدیل و اقلام خریداری‌نشده');
  h += fzFarmSubMenu();
  const totalSales = linked.filter((s) => s.status === 'تأییدشده').reduce((a, s) => { try { return a + saleCalc(s).total; } catch (e) { return a; } }, 0);
  let convSum = 0, convN = 0; const notBoughtRows = [];
  rxAll.forEach((rx) => {
    const c = prescriptionConversion(rx);
    if (c.recommendedValue) { convSum += c.rate; convN++; }
    c.notBought.forEach((i) => notBoughtRows.push({ rx, item: i }));
  });
  h += '<div class="fz-kpis">' +
    '<div class="stat-card tone-green"><span class="stat-ic">' + icon('wallet') + '</span><span class="stat-label">فروش تأییدشده از نسخه‌ها</span><strong class="stat-value">' + money(totalSales) + '</strong></div>' +
    '<div class="stat-card tone-blue"><span class="stat-ic">' + icon('doc') + '</span><span class="stat-label">فاکتور/پیش‌فاکتور متصل</span><strong class="stat-value">' + faNum(linked.length) + '</strong></div>' +
    '<div class="stat-card tone-amber"><span class="stat-ic">' + icon('trend') + '</span><span class="stat-label">میانگین نرخ تبدیل نسخه‌ها</span><strong class="stat-value">' + faNum(convN ? Math.round(convSum / convN) : 0) + '٪</strong></div>' +
    '<div class="stat-card tone-red"><span class="stat-ic">' + icon('x') + '</span><span class="stat-label">اقلام خریداری‌نشده</span><strong class="stat-value">' + faNum(notBoughtRows.length) + '</strong></div></div>';
  h += '<div class="card"><h3>فاکتورهای حاصل از نسخه کارشناسی</h3>';
  h += linked.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>شماره</th><th>نوع/وضعیت</th><th>مشتری</th><th>نسخه مبدأ</th><th>بازدید مبدأ</th><th>مبلغ</th><th>عملیات</th></tr></thead><tbody>' +
    linked.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((s) => {
      const rx = findPrescription(s.farmPrescriptionId);
      const v = s.farmVisitId ? findVisit(s.farmVisitId) : null;
      const cust = findCustomer(s.customerId);
      let tot = 0; try { tot = saleCalc(s).total; } catch (e) {}
      return '<tr><td>' + esc(s.number) + '</td><td>' + (s.status === 'پیش‌فاکتور' ? badge('پیش‌فاکتور', 'b-amber') : badge('تأییدشده', 'b-green')) + '</td><td>' + esc(cust ? cust.name : '') + '</td>' +
        '<td>' + (rx ? '<a href="#/prescriptions/' + rx.id + '">' + esc(rx.number) + '</a>' : '—') + '</td>' +
        '<td>' + (v ? '<a href="#/visits/' + v.id + '">' + esc(v.visitNo || '') + '</a>' : '—') + '</td>' +
        '<td>' + money(tot) + '</td><td><a class="btn btn-ghost btn-sm" href="#/sales/' + s.id + '">مشاهده فاکتور</a></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted small">هنوز فاکتوری از نسخه کارشناسی ایجاد نشده است. از پرونده هر نسخه تأییدشده می‌توانید پیش‌فاکتور بسازید یا اقلام را به فرم فروش منتقل کنید.</p>';
  h += '</div>';
  h += '<div class="card"><h3>اقلام توصیه‌شده‌ای که مشتری خریداری نکرده است</h3>';
  h += notBoughtRows.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>قلم</th><th>نسخه</th><th>علت عدم خرید</th><th>ثبت‌کننده</th><th>تاریخ</th></tr></thead><tbody>' +
    notBoughtRows.map((r) => '<tr><td>' + esc(r.item.productName || ((findProduct(r.item.productId) || {}).name) || 'توصیه متنی') + '</td><td><a href="#/prescriptions/' + r.rx.id + '">' + esc(r.rx.number) + '</a></td><td>' + esc(r.item.notBoughtReason || '—') + '</td><td>' + esc(r.item.notBoughtBy || '—') + '</td><td>' + fmtDate((r.item.notBoughtAt || '').slice(0, 10)) + '</td></tr>').join('') +
    '</tbody></table></div>' : '<p class="muted small">موردی ثبت نشده است.</p>';
  h += '</div>';
  h += '<div class="card"><h3>تبدیل هر نسخه به فروش</h3>';
  h += rxAll.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>نسخه</th><th>وضعیت</th><th>ارزش توصیه‌شده</th><th>فروش تأییدشده</th><th>نرخ تبدیل</th></tr></thead><tbody>' +
    rxAll.map((rx) => { const c = prescriptionConversion(rx); return '<tr><td><a href="#/prescriptions/' + rx.id + '">' + esc(rx.number) + '</a></td><td>' + fzRxBadge(rx) + '</td><td>' + money(c.recommendedValue) + '</td><td>' + money(c.boughtValue) + '</td><td>' + faNum(c.rate) + '٪</td></tr>'; }).join('') +
    '</tbody></table></div>' : '<p class="muted small">نسخه‌ای صادر نشده است.</p>';
  h += '</div>';
  return h;
}

/* ================= نقشه باغ‌ها و GPS (اختیاری) ================= */
function viewFarmMap() {
  const farms = (state.farms || []).filter((f) => !f.deletedAt);
  const withCoord = farms.filter((f) => { const a = parseFloat(f.lat), b = parseFloat(f.lng); return isFinite(a) && isFinite(b) && (a || b); });
  let h = pageHead('نقشه باغ‌ها', 'مختصات اختیاری است؛ نسخه آفلاین بدون نقشه آنلاین هم کامل کار می‌کند. نمایش نقشه و لینک خارجی فقط در صورت ثبت مختصات فعال است.');
  h += fzFarmSubMenu();
  h += '<div class="card"><h3>باغ‌های دارای موقعیت ثبت‌شده (' + faNum(withCoord.length) + ' از ' + faNum(farms.length) + ' باغ)</h3>';
  if (!withCoord.length) h += '<p class="muted small">هنوز باغی مختصات ندارد. در ویرایش هر باغ می‌توانید مختصات را دستی وارد کنید یا با دکمه «دریافت موقعیت دستگاه» از GPS گوشی بگیرید.</p>';
  else h += '<div class="fz-map-grid">' + withCoord.map((f) => {
    const lat = parseFloat(f.lat), lng = parseFloat(f.lng);
    return '<div class="fz-map-card"><strong>' + esc(f.name) + '</strong><small>' + esc(farmLocationText(f)) + ' · ' + esc(fzCustomerName(f.customerId)) + '</small>' +
      '<div class="fz-map-frame"><iframe title="نقشه باغ ' + esc(f.name) + '" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=' + (lng - 0.02) + '%2C' + (lat - 0.02) + '%2C' + (lng + 0.02) + '%2C' + (lat + 0.02) + '&layer=mapnik&marker=' + lat + '%2C' + lng + '"></iframe></div>' +
      '<div class="head-actions"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=15/' + lat + '/' + lng + '">باز کردن در نقشه خارجی</a><a class="btn btn-ghost btn-sm" href="#/farms/' + f.id + '">پرونده باغ</a></div></div>';
  }).join('') + '</div>';
  h += '</div><div class="card"><h3>همه باغ‌ها و آدرس جایگزین</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>باغ</th><th>کشاورز</th><th>آدرس/منطقه</th><th>مختصات</th><th>عملیات</th></tr></thead><tbody>' +
    farms.map((f) => {
      const a = parseFloat(f.lat), b = parseFloat(f.lng);
      const has = isFinite(a) && isFinite(b) && (a || b);
      return '<tr><td><strong>' + esc(f.name) + '</strong></td><td>' + esc(fzCustomerName(f.customerId)) + '</td><td>' + esc(f.address || farmLocationText(f) || '—') + '</td><td dir="ltr">' + (has ? esc(f.lat) + ', ' + esc(f.lng) : '—') + '</td><td><a class="btn btn-ghost btn-sm" href="#/farms/' + f.id + '/edit">ثبت/ویرایش موقعیت</a></td></tr>';
    }).join('') + '</tbody></table></div></div>';
  return h;
}

/* ================= گزارش‌های تخصصی ================= */
function viewFarmReports() {
  const f = ui.farmDash || { from: '', to: '', expert: '', crop: '' };
  const s = farmDashboardStats(f);
  let h = pageHead('گزارش‌های تخصصی باغ و بازدید', 'گزارش رسمی بازدید، نسخه کارشناسی، تاریخچه باغ و عملکرد کارشناسان و فروش — همه از داده واقعی');
  h += fzFarmSubMenu();
  h += '<form id="fzDashFilter" class="card fz-filter-card"><div class="form-grid">' +
    '<label class="fld"><span>از تاریخ</span><input type="date" class="inp" id="fzr-from" value="' + esc(f.from || '') + '"></label>' +
    '<label class="fld"><span>تا تاریخ</span><input type="date" class="inp" id="fzr-to" value="' + esc(f.to || '') + '"></label>' +
    '<label class="fld"><span>کارشناس</span><select class="inp" id="fzr-expert">' + fzOpts(farmExpertsList(), f.expert, 'همه کارشناسان') + '</select></label>' +
    '<label class="fld"><span>محصول</span><select class="inp" id="fzr-crop">' + fzOpts(farmCropsNamesList(), f.crop, 'همه محصولات') + '</select></label>' +
    '</div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">اعمال فیلتر</button></div></form>';
  h += '<section class="fz-grid2">' +
    '<div class="card"><h3>خروجی‌های چاپی رسمی (A4)</h3><div class="list-stack">' +
    '<div class="fz-record"><strong>گزارش رسمی بازدید باغ</strong><p class="muted small">از پرونده هر بازدید، دکمه «گزارش رسمی بازدید» را بزنید؛ همراه تصاویر مستندات و امضا.</p><a class="btn btn-ghost btn-sm" href="#/visits">انتخاب بازدید</a></div>' +
    '<div class="fz-record"><strong>نسخه کارشناسی</strong><p class="muted small">از پرونده هر نسخه دکمه «چاپ نسخه» در دسترس است.</p><a class="btn btn-ghost btn-sm" href="#/prescriptions">انتخاب نسخه</a></div>' +
    '<div class="fz-record"><strong>تاریخچه کامل باغ</strong><p class="muted small">تمام بازدیدها، عملیات و نسخه‌های یک باغ در یک سند A4.</p><a class="btn btn-ghost btn-sm" href="#/farms">انتخاب باغ</a></div>' +
    '<div class="fz-record"><strong>گزارش عملکرد کارشناسان و فروش</strong><p class="muted small">همین صفحه؛ با بازه زمانی و فیلتر کارشناس/محصول.</p><button type="button" class="btn btn-primary btn-sm" data-farm-action="farm-print-performance">' + icon('printer') + ' چاپ گزارش عملکرد</button> <button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-excel">' + icon('download') + ' خروجی Excel</button></div>' +
    '</div></div>' +
    '<div class="card"><h3>خلاصه بازه انتخاب‌شده</h3><dl class="fz-dl">' +
    '<dt>بازدیدها در بازه</dt><dd>' + faNum(s.visitsInFilter) + '</dd>' +
    '<dt>فروش حاصل از بازدید (کل)</dt><dd>' + money(s.visitSalesValue) + ' در ' + faNum(s.visitSalesCount) + ' فاکتور</dd>' +
    '<dt>نرخ تبدیل نسخه به فروش</dt><dd>' + faNum(s.conversionRate) + '٪</dd>' +
    '<dt>پیگیری‌های عقب‌افتاده</dt><dd>' + faNum(s.overdueFollowups) + '</dd></dl></div></section>';
  const perf = {};
  (state.visits || []).filter((v) => v.visitStatus !== 'پیش‌نویس').forEach((v) => {
    const k = v.expert || 'نامشخص';
    perf[k] = perf[k] || { visits: 0, followed: 0, rx: 0, salesValue: 0 };
    perf[k].visits++;
    if (farmFollowupStatus(v) === 'انجام‌شده') perf[k].followed++;
  });
  (state.prescriptions || []).forEach((r) => {
    const k = r.issuedBy || 'نامشخص';
    perf[k] = perf[k] || { visits: 0, followed: 0, rx: 0, salesValue: 0 };
    perf[k].rx++;
    const c = prescriptionConversion(r);
    perf[k].salesValue += c.boughtValue;
  });
  h += '<div class="card"><h3>عملکرد کارشناسان</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>کارشناس</th><th>بازدیدها</th><th>پیگیری موفق</th><th>نرخ موفقیت پیگیری</th><th>نسخه‌های صادرشده</th><th>فروش حاصل از نسخه‌ها</th></tr></thead><tbody>' +
    Object.keys(perf).map((k) => { const p = perf[k]; const rate = p.visits ? Math.round(p.followed / p.visits * 100) : 0; return '<tr><td><strong>' + esc(k) + '</strong></td><td>' + faNum(p.visits) + '</td><td>' + faNum(p.followed) + '</td><td>' + faNum(rate) + '٪</td><td>' + faNum(p.rx) + '</td><td>' + money(p.salesValue) + '</td></tr>'; }).join('') +
    '</tbody></table></div></div>';
  h += '<section class="fz-grid2"><div class="card"><h3>روند ماهانه بازدیدها</h3>' + fzBars(s.monthly.map((m) => ({ label: m.label, value: m.count })), 'بازدید') + '</div>' +
    '<div class="card"><h3>فراوانی آفات و بیماری‌ها</h3>' + fzBars(Object.keys(s.byPest).map((k) => ({ label: k, value: s.byPest[k] })), 'تشخیص') + '</div></section>';
  return h;
}
function bindFarmReports() {
  const f = $('#fzDashFilter'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    ui.farmDash = { from: $('#fzr-from').value, to: $('#fzr-to').value, expert: $('#fzr-expert').value, crop: $('#fzr-crop').value };
    render();
  });
}

/* ================= تنظیمات کشاورزی ================= */
function viewFarmSettings() {
  const s = state.farmSettings || {};
  const perm = farmPerms();
  let h = backLink('#/farm', 'بازگشت به داشبورد بازدید');
  h += pageHead('تنظیمات کشاورزی', 'قواعد نسخه کارشناسی، تأیید و هشدارهای ماژول باغ');
  if (!perm.canSettings) return h + emptyState('shield', 'دسترسی ندارید', 'تنظیمات کشاورزی فقط برای مدیر است.');
  h += '<form id="fzSettingsForm" class="card form-card"><div class="form-grid">' +
    '<label class="check-row"><input type="checkbox" id="fs-require" ' + (s.requireApproval !== false ? 'checked' : '') + '> نسخه نیازمند تأیید مدیر باشد</label>' +
    '<label class="check-row"><input type="checkbox" id="fs-selfapprove" ' + (s.allowExpertSelfApprove ? 'checked' : '') + '> کارشناس بتواند نسخه خودش را تأیید کند</label>' +
    '<label class="check-row"><input type="checkbox" id="fs-notify" ' + (s.notifyOverdue !== false ? 'checked' : '') + '> هشدار پیگیری و عملیات عقب‌افتاده در مرکز اعلان‌ها</label>' +
    '<label class="fld"><span>اعتبار پیش‌فرض نسخه پس از تأیید (روز)</span><input type="number" id="fs-validdays" class="inp" min="0" value="' + esc(s.defaultRxValidityDays || 30) + '"></label>' +
    '</div><div class="card" style="margin:12px 0"><h3>نقش‌های دسترسی ماژول باغ</h3><ul class="fz-mini-list">' +
    '<li><strong>مدیر:</strong> دسترسی کامل؛ تأیید نسخه و تنظیمات.</li>' +
    '<li><strong>کارشناس:</strong> ثبت و مدیریت باغ، بازدید، تشخیص، نسخه و پیگیری؛ تأیید فقط در صورت فعال‌بودن گزینه بالا.</li>' +
    '<li><strong>بازاریاب:</strong> مشاهده باغ‌ها و نسخه‌های تأییدشده، ایجاد فروش از نسخه و ثبت علت عدم خرید؛ بدون امکان صدور نسخه یا تشخیص.</li>' +
    '</ul><p class="muted tiny">نقش هر کاربر از بخش کاربران و تنظیمات سارن تعیین می‌شود؛ کاربر فعلی: ' + esc(perm.role) + '.</p></div>' +
    '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' ذخیره تنظیمات کشاورزی</button></div></form>';
  h += '<div class="card"><h3>همگام‌سازی چند دستگاه (بسته تبادل داده)</h3>' +
    '<p class="small">نسخه فعلی کاملاً آفلاین است. برای انتقال یا ادغام داده‌های باغ بین دستگاه‌ها، از این دستگاه یک «بسته همگام‌سازی» بگیرید و فایل آن را روی دستگاه دیگر (از همین بخش) وارد کنید. ادغام امن است: رکوردهای جدیدتر جایگزین می‌شوند، نسخه تأییدشده هرگز بازنویسی نمی‌شود و هیچ داده‌ای خودکار حذف نمی‌گردد. تصاویر بازدید (فشرده) داخل بسته قرار می‌گیرند.</p>' +
    '<div class="head-actions"><button type="button" class="btn btn-primary btn-sm" data-farm-action="farm-sync-export">' + icon('download') + ' دریافت بسته همگام‌سازی از این دستگاه</button></div>' +
    '<label class="fld" style="margin-top:12px"><span>واردکردن بسته همگام‌سازی دستگاه دیگر</span><input type="file" id="fzSyncFile" class="inp" accept=".json,application/json"></label>' +
    '<div id="fzSyncPreview" class="fz-sync-preview"></div></div>';
  return h;
}
function fzSyncPreviewHTML(prev) {
    const colNames = { farms: 'باغ‌ها', farmPlots: 'قطعات', farmCrops: 'محصولات قطعات', visits: 'بازدیدها', visitObservations: 'مشاهدات', visitMedia: 'فراداده تصاویر', visitDiagnoses: 'تشخیص‌ها', visitFindings: 'توصیه‌ها', prescriptions: 'نسخه‌ها', prescriptionItems: 'اقلام نسخه', farmTasks: 'عملیات‌ها', visitFollowups: 'پیگیری‌ها', farmLocations: 'موقعیت‌ها', pestCatalog: 'بانک آفات' };
    const rows = Object.keys(prev.cols).filter((c) => prev.cols[c].added + prev.cols[c].updated + prev.cols[c].conflicts > 0).map((c) => {
      const x = prev.cols[c];
      return '<tr><td>' + esc(colNames[c] || c) + '</td><td>' + faNum(x.added) + '</td><td>' + faNum(x.updated) + '</td><td>' + faNum(x.skipped) + '</td><td>' + (x.conflicts ? faNum(x.conflicts) : '۰') + '</td></tr>';
    }).join('');
    return '<div class="fz-record"><strong>پیش‌نمایش ادغام بسته همگام‌سازی</strong>' +
      '<p class="small">صادرکننده: ' + esc(prev.exportedBy || '—') + ' · تاریخ صدور: ' + (prev.exportedAt ? fmtDate(prev.exportedAt.slice(0, 10)) : '—') + ' · تصویر همراه: ' + faNum(prev.mediaCount) + '</p>' +
      (rows ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>مجموعه</th><th>افزوده</th><th>به‌روزرسانی</th><th>بدون تغییر/ردشده</th><th>تعارض</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted small">این بسته رکورد جدید یا به‌روزرسانی مهمی روی داده فعلی ندارد.</p>') +
      '<p class="muted tiny">تعارض یعنی نسخه تأییدشده روی این دستگاه با وضعیت متفاوتی در بسته آمده است؛ نسخه فعلی حفظ می‌شود. پس از ادغام، خلاصه عملیات در حسابرسی ماژول ثبت می‌شود.</p>' +
      '<div class="form-actions"><button type="button" class="btn btn-primary btn-sm" data-farm-action="farm-sync-apply">تأیید و ادغام در داده‌های این دستگاه</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-farm-action="farm-sync-cancel">انصراف</button></div></div>';
  }
function bindFarmSettings() {
  const syncInput = $('#fzSyncFile');
  if (syncInput) syncInput.addEventListener('change', async () => {
    const file = syncInput.files && syncInput.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const pkg = JSON.parse(text);
      const prev = farmSyncPreview(pkg);
      ui._farmSyncPkg = pkg;
      const host = $('#fzSyncPreview');
      if (host) host.innerHTML = fzSyncPreviewHTML(prev);
    } catch (err) {
      toast('خواندن بسته همگام‌سازی ناموفق بود: ' + (err && err.message ? err.message : err), 'error');
    }
  });
  const form = $('#fzSettingsForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.farmSettings = {
      requireApproval: $('#fs-require').checked, allowExpertSelfApprove: $('#fs-selfapprove').checked,
      notifyOverdue: $('#fs-notify').checked, defaultRxValidityDays: Math.max(0, parseInt($('#fs-validdays').value, 10) || 0),
    };
    saveState(); toast('تنظیمات کشاورزی ذخیره شد'); render();
  });
}

/* ================= عملیات سراسری ماژول (دکمه‌های data-farm-action) ================= */
let _farmGlobalBound = false;
function bindFarmGlobalActions() {
  if (_farmGlobalBound) return;
  _farmGlobalBound = true;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-farm-action]');
    if (!el) return;
    const act = el.dataset.farmAction, id = el.dataset.id || '';
    if (act === 'farm-wiz-step') { fzWizGo(+el.dataset.step || 0); return; }
    if (act === 'farm-wiz-next') { fzWizGo((ui.fzWizStep || 0) + 1); return; }
    if (act === 'farm-wiz-prev') { fzWizGo((ui.fzWizStep || 0) - 1); return; }
    if (act === 'farm-block-del') { const b = el.closest('.fz-plot-block,.fz-crop-row,.fz-obs-block,.fz-dia-block,.fz-rec-block,.fz-rx-item'); if (b) b.remove(); return; }
    if (act === 'farm-add-obs') { $('#fzObsWrap').insertAdjacentHTML('beforeend', fzObsBlockHTML(null)); return; }
    if (act === 'farm-add-dia') { $('#fzDiaWrap').insertAdjacentHTML('beforeend', fzDiaBlockHTML(null)); return; }
    if (act === 'farm-add-rec') { $('#fzRecWrap').insertAdjacentHTML('beforeend', fzRecBlockHTML(null)); return; }
    if (act === 'farm-add-rxitem') { $('#fzRxItems').insertAdjacentHTML('beforeend', fzRxItemBlockHTML(null)); return; }
    if (act === 'farm-plot-add') { $('#fzPlotsWrap').insertAdjacentHTML('beforeend', fzPlotBlockHTML(null, [])); return; }
    if (act === 'farm-crop-add') { const blk = el.closest('.fz-plot-block'); const wrap = blk && $('.fz-crops', blk); if (wrap) wrap.insertAdjacentHTML('beforeend', fzRxItemCropRowHTML()); return; }
    if (act === 'farm-geolocate') {
      if (!navigator.geolocation) { toast('دریافت موقعیت در این مرورگر پشتیبانی نمی‌شود', 'error'); return; }
      el.disabled = true;
      navigator.geolocation.getCurrentPosition((pos) => {
        $('#frm-lat').value = pos.coords.latitude.toFixed(6);
        $('#frm-lng').value = pos.coords.longitude.toFixed(6);
        el.disabled = false; toast('موقعیت دستگاه ثبت شد');
      }, () => { el.disabled = false; toast('دسترسی به موقعیت داده نشد؛ مختصات را دستی وارد کنید', 'error'); }, { timeout: 12000 });
      return;
    }
    if (act === 'farm-archive') {
      const ok = await confirmDialog('بایگانی باغ', 'باغ بایگانی می‌شود اما بازدیدها و فروش آن حفظ خواهند شد. ادامه دهیم؟', 'بایگانی');
      if (ok && archiveFarm(id)) { toast('باغ بایگانی شد'); render(); }
      return;
    }
    if (act === 'farm-follow-done') { setVisitFollowed(id); toast('پیگیری انجام‌شده ثبت شد'); render(); return; }
    if (act === 'farm-media-del') {
      const ok = await confirmDialog('حذف تصویر', 'این تصویر از بازدید حذف شود؟', 'حذف');
      if (ok) { farmDeleteMedia(id); toast('تصویر حذف شد'); render(); }
      return;
    }
    if (act === 'farm-detail-upload') {
      const inp = $('#fzDetailImages');
      const files = inp && inp.files ? Array.from(inp.files) : [];
      if (!files.length) { toast('ابتدا تصویر انتخاب کنید', 'error'); return; }
      for (const f of files) await farmStoreVisitImage(id, f, '');
      toast('تصاویر ذخیره شد'); render();
      return;
    }
    if (act === 'farm-passport-filter') { ui.farmPassportFilter = el.dataset.filter; render(); return; }
    if (act === 'farm-visit-chip') { ui.farmVisitFilter = el.dataset.value; render(); return; }
    if (act === 'farm-rx-chip') { ui.farmRxFilter = el.dataset.value; render(); return; }
    if (act === 'farm-task-chip') { ui.farmTaskFilter = el.dataset.value; render(); return; }
    if (act === 'farm-dash-reset') { ui.farmDash = { from: '', to: '', expert: '', crop: '' }; render(); return; }
    if (act === 'farm-pest-new') { const host = $('#fzPestFormHost'); if (host) { host.innerHTML = fzPestFormHTML(null); host.scrollIntoView({ behavior: 'smooth' }); } return; }
    if (act === 'farm-pest-edit') { const p = findPest(id); const host = $('#fzPestFormHost'); if (p && host) { host.innerHTML = fzPestFormHTML(p); host.scrollIntoView({ behavior: 'smooth' }); } return; }
    if (act === 'farm-pest-cancel') { const host = $('#fzPestFormHost'); if (host) host.innerHTML = ''; return; }
    if (act === 'farm-rx-status') {
      const next = el.dataset.status;
      let reason = '';
      if (next === 'لغوشده') { const r = await promptDialog('لغو نسخه کارشناسی', 'علت لغو (در تاریخچه ثبت می‌شود)', ''); if (r === null || r === undefined) return; reason = r; }
      const rx = setPrescriptionStatus(id, next, { reason });
      if (rx) { toast('وضعیت نسخه به «' + next + '» تغییر کرد'); render(); }
      return;
    }
    if (act === 'farm-rx-clone') {
      const rx = clonePrescriptionAsDraft(id);
      if (rx) { toast('نسخه جدید از روی نسخه قبلی ساخته شد'); location.hash = '#/prescriptions/' + rx.id; render(); }
      return;
    }
    if (act === 'farm-rx-proforma') {
      const selections = $$('.fz-rx-sel').filter((c) => c.checked).map((c) => {
        const q = $('.fz-rx-qty[data-item="' + c.dataset.item + '"]');
        return { itemId: c.dataset.item, qty: q ? q.value : 1 };
      });
      if (!selections.length) { toast('حداقل یک قلم انتخاب کنید', 'error'); return; }
      const sale = createProformaFromPrescription(id, selections);
      if (sale) { toast('پیش‌فاکتور ' + sale.number + ' صادر شد'); location.hash = '#/sales/' + sale.id; render(); }
      return;
    }
    if (act === 'farm-rx-to-saleform') {
      const rx = findPrescription(id); if (!rx) return;
      const selections = $$('.fz-rx-sel').filter((c) => c.checked).map((c) => {
        const q = $('.fz-rx-qty[data-item="' + c.dataset.item + '"]');
        return { itemId: c.dataset.item, qty: q ? +q.value || 1 : 1 };
      });
      if (!selections.length) { toast('حداقل یک قلم انتخاب کنید', 'error'); return; }
      const items = [];
      selections.forEach((sel) => {
        const it = (state.prescriptionItems || []).find((x) => x.id === sel.itemId);
        const p = it && it.productId ? findProduct(it.productId) : null;
        if (p) items.push({ productId: p.id, qty: sel.qty, unitPrice: p.salePrice || 0 });
      });
      if (!items.length) { toast('قلم انتخاب‌شده کالای واقعی ندارد', 'error'); return; }
      ui.farmSalePrefill = { customerId: rx.customerId || '', prescriptionId: rx.id, visitId: rx.visitId || '', items, note: 'فروش از نسخه کارشناسی ' + rx.number };
      ui.preselectCustomer = rx.customerId || '';
      location.hash = '#/sales/new'; // فقط هش را عوض می‌کنیم تا فرم یک‌بار رندر شود و پیش‌پرکردن از بین نرود
      return;
    }
    if (act === 'farm-rx-notbought') {
      const itemId = el.dataset.item;
      const sel = $('.fz-rx-reason[data-item="' + itemId + '"]');
      if (!sel || !sel.value) { toast('علت عدم خرید را انتخاب کنید', 'error'); return; }
      if (markItemNotBought(itemId, sel.value)) { toast('عدم خرید قلم ثبت شد'); render(); }
      return;
    }
    if (act === 'farm-task-status') {
      const t = setTaskStatus(id, el.dataset.status);
      if (t) { toast('وضعیت عملیات به‌روز شد'); render(); }
      return;
    }
    if (act === 'farm-cal-nav') {
      const dir = +el.dataset.dir || 1;
      const f = ui.farmCal || (ui.farmCal = { mode: 'ماه', anchor: todayISO() });
      const anchorEl = $('#fzcal-anchor');
      const cur = (anchorEl && anchorEl.value) || f.anchor || todayISO();
      f.anchor = f.mode === 'روز' ? addDaysISO(dir, cur) : f.mode === 'هفته' ? addDaysISO(dir * 7, cur) : addDaysISO(dir * 30, cur);
      ui.farmCalDay = f.anchor;
      render(); return;
    }
    if (act === 'farm-cal-today') { const f = ui.farmCal || (ui.farmCal = {}); f.anchor = todayISO(); ui.farmCalDay = f.anchor; render(); return; }
    if (act === 'farm-cal-mode') { const f = ui.farmCal || (ui.farmCal = { anchor: todayISO() }); f.mode = el.dataset.mode; render(); return; }
    if (act === 'farm-cal-day') { ui.farmCalDay = el.dataset.date; render(); return; }
    if (act === 'farm-cal-dayview') { const f = ui.farmCal || (ui.farmCal = { anchor: todayISO() }); f.mode = 'روز'; f.anchor = ui.farmCalDay || f.anchor; render(); return; }
    if (act === 'farm-cal-newplan') { location.hash = '#/farm/tasks?date=' + (ui.farmCalDay || (ui.farmCal && ui.farmCal.anchor) || todayISO()); return; }
    if (act === 'farm-print-visit') { if (typeof printFarmVisitReport === 'function') printFarmVisitReport(id); return; }
    if (act === 'farm-print-rx') { if (typeof printFarmPrescription === 'function') printFarmPrescription(id); return; }
    if (act === 'farm-print-checklist') { if (typeof printFarmChecklist === 'function') printFarmChecklist(id || ''); return; }
    if (act === 'farm-print-history') { if (typeof printFarmHistory === 'function') printFarmHistory(id); return; }
    if (act === 'farm-print-performance') { if (typeof printFarmPerformance === 'function') printFarmPerformance(); return; }
    if (act === 'farm-excel') { if (typeof farmExportExcel === 'function') farmExportExcel(); return; }
    if (act === 'farm-sync-export') {
      toast('در حال آماده‌سازی بسته همگام‌سازی…');
      const pkg = await farmSyncBuildPackage();
      const blob = new Blob([JSON.stringify(pkg)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'saren-farm-sync-' + todayISO() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      toast('بسته همگام‌سازی دانلود شد');
      return;
    }
    if (act === 'farm-sync-apply') {
      const pkg = ui._farmSyncPkg;
      if (!pkg) { toast('ابتدا فایل بسته همگام‌سازی را انتخاب کنید', 'error'); return; }
      const okc = await confirmDialog('ادغام بسته همگام‌سازی', 'رکوردهای جدیدتر بسته جایگزین و رکوردهای تازه اضافه می‌شوند. ادامه دهیم؟', 'ادغام');
      if (!okc) return;
      try {
        const sum = await farmSyncApply(pkg);
        ui._farmSyncPkg = null;
        toast('ادغام انجام شد — افزوده: ' + faNum(sum.added) + '، به‌روزشده: ' + faNum(sum.updated) + '، تصویر: ' + faNum(sum.media));
        render();
      } catch (err) { toast('ادغام ناموفق بود: ' + (err && err.message ? err.message : err), 'error'); }
      return;
    }
    if (act === 'farm-sync-cancel') { ui._farmSyncPkg = null; const host = $('#fzSyncPreview'); if (host) host.innerHTML = ''; return; }
  });
}
function fzRxItemCropRowHTML() {
  // ردیف محصول جدید (همان ساختار فرم باغ)
  return '<div class="fz-crop-row" data-crop-id="">' +
    '<label class="fld"><span>نوع محصول *</span><input class="inp fz-c-cropName" placeholder="سیب، پسته…"></label>' +
    '<label class="fld"><span>رقم</span><input class="inp fz-c-variety"></label>' +
    '<label class="fld"><span>تعداد درخت/بوته</span><input class="inp fz-c-treeCount" type="number" min="0"></label>' +
    '<label class="fld"><span>سن درختان (سال)</span><input class="inp fz-c-treeAge" type="number" min="0"></label>' +
    '<label class="fld"><span>سال کاشت</span><input class="inp fz-c-plantYear" placeholder="۱۴۰۱"></label>' +
    '<button type="button" class="icon-btn danger-ghost" data-farm-action="farm-block-del" title="حذف محصول">' + icon('trash') + '</button></div>';
}
bindFarmGlobalActions();
