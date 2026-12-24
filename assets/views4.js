/* Saren — ماژول حسابداری: هاب، مشتریان/تأمین‌کنندگان/شرکا، درخت حساب‌ها، اسناد، دفتر، دفتر تفصیلی، ثبت سند دستی، ثبت هزینه/درآمد، بانک‌ها، بستن صندوق، گزارش‌های حسابداری، برگشت از خرید */
'use strict';

Object.assign(ui, {
  accChartFilter: 'همه',
  journalQuery: '', journalFilter: 'همه اسناد',
  ledgerQuery: '', ledgerFrom: '', ledgerTo: '',
  subAccount: '1103',
  chartFilter: 'همه',
  eiKind: 'expense', eiMethod: 'نقد',
  accReportsInit: false, accPresetInit: false, accOverviewPreset: 'thisMonth',
  voucherRows: null,
});

/* ---------- کمکی‌های نمودار حساب‌ها ---------- */
function groupOfAccount(code) {
  const m = accMeta(code);
  return m && m.group ? m.group.charAt(0) : (code || '').charAt(0);
}
function groupNaturalTotal(g, balMap) {
  const codes = chartDetailCodes().filter((c2) => groupOfAccount(c2) === g);
  const sum = codes.reduce((a, c2) => a + (balMap[c2] ? balMap[c2].balance : 0), 0);
  return (g === '2' || g === '3' || g === '4') ? -sum : sum;
}
function groupCount(g) {
  return chartDetailCodes().filter((c2) => groupOfAccount(c2) === g).length;
}
function balanceOf(code, balMap) { return balMap[code] ? balMap[code].balance : 0; }
function accBalanceHTML(code, value) {
  if (!value) return '<span class="muted">۰</span>';
  const ab = isAbnormalBalance(code, value);
  const cls = ab ? 'text-danger' : (value > 0 ? 'text-green' : 'text-danger');
  return '<span class="' + cls + '">' + (value > 0 ? '↑ ' : '↓ ') + money(Math.abs(value)) + (ab ? ' ' + badge('ماهیت غیرعادی', 'b-amber') : '') + '</span>';
}
function journalSourceInfo(j) {
  const ref = j.ref || '';
  let m = /^فروش (\S+)/.exec(ref);
  if (m) { const s = state.sales.find((x) => x.number === m[1]); if (s) return { label: 'فاکتور فروش ' + s.number, href: '#/sales/' + s.id }; }
  m = /^برگشت خرید (\S+)/.exec(ref);
  if (m) { const x = (state.purchaseReturns || []).find((y) => y.number === m[1]); if (x) return { label: 'برگشت از خرید ' + x.number, href: '#/purchases/' + x.purchaseId }; return { label: 'برگشت از خرید' }; }
  m = /^برگشت (\S+)/.exec(ref);
  if (m) { const s = state.sales.find((x) => x.number === m[1]); if (s) return { label: 'برگشت از فروش ' + s.number, href: '#/sales/' + s.id }; }
  m = /^خرید (\S+)/.exec(ref);
  if (m) { const p = state.purchases.find((x) => x.number === m[1]); if (p) return { label: 'سفارش خرید ' + p.number, href: '#/purchases/' + p.id }; }
  return { label: journalSourceLabel(j) };
}
function openJournalDetail(jid) {
  const j = state.journal.find((x) => x.id === jid);
  if (!j) return;
  const src = journalSourceInfo(j);
  let td = 0, tc = 0;
  let rows = (j.lines || []).map((l) => {
    td += l.debit || 0; tc += l.credit || 0;
    return '<tr><td><span class="code-chip">' + esc(l.code) + '</span> ' + esc(l.name || accName(l.code)) + '</td><td class="num">' + (l.debit ? money(l.debit) : '—') + '</td><td class="num">' + (l.credit ? money(l.credit) : '—') + '</td></tr>';
  }).join('');
  let h = '<div class="modal-head"><h3>' + icon('doc') + ' سند ' + esc(j.number || '—') + '</h3><button class="icon-btn" data-modal-result="false" aria-label="بستن">' + icon('x') + '</button></div>';
  h += '<div class="je-meta"><span>' + icon('calendar') + ' ' + fmtDate(j.date) + '</span><span>منشأ: ' + (src.href ? '<a href="' + src.href + '" data-action="stop-link">' + esc(src.label) + '</a>' : '<span class="code-chip">' + esc(src.label) + '</span>') + '</span></div>';
  h += '<p class="je-desc">' + esc(j.desc || '—') + '</p>';
  h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>حساب</th><th>بدهکار</th><th>بستانکار</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  h += '<div class="tbl-total-line"><span>جمع سند</span><strong>' + money(td) + '</strong></div>';
  h += '<p class="muted small">جمع بدهکار و بستانکار: ' + money(td) + ' = ' + money(tc) + (Math.abs(td - tc) < 1 ? ' <span class="text-green">✓ متوازن</span>' : ' <span class="text-danger">✗ نامتوازن</span>') + '</p>';
  openModal(h);
}

/* ---------- هدر و تب‌های ماژول حسابداری ---------- */
function accTabsHTML(active) {
  const tabs = [
    ['overview', 'نمای کلی', 'accOverview', '#/accounting'],
    ['customers', 'مشتریان', 'users', '#/accounting/customers'],
    ['suppliers', 'تأمین‌کنندگان', 'truck', '#/accounting/suppliers'],
    ['partners', 'شرکا و سهام', 'piggy', '#/accounting/partners'],
    ['chart', 'درخت حساب‌ها', 'accTree', '#/accounting/chart'],
    ['journal', 'اسناد حسابداری', 'accDocs', '#/accounting/journal'],
    ['ledger', 'دفتر حساب‌ها', 'accLedger', '#/accounting/ledger'],
    ['assets', 'دارایی ثابت', 'accAssets', '#/accounting/assets'],
    ['opening', 'سند افتتاحیه', 'accOpening', '#/accounting/opening'],
  ];
  return '<div class="acc-tabs scroll-chips">' + tabs.map((t) =>
    '<a class="acc-tab' + (active === t[0] ? ' active' : '') + '" href="' + t[3] + '">' + icon(t[2]) + ' ' + t[1] + '</a>').join('') + '</div>';
}
function accHeadHTML(title, sub) {
  const actions = '<a class="btn btn-primary btn-sm" href="#/accounting/voucher">' + icon('plus') + ' ثبت سند</a>' +
    '<a class="btn btn-ghost btn-sm" href="#/accounting/ei">' + icon('receipt') + ' ثبت هزینه</a>';
  return pageHead(title, sub, actions);
}
function groupCardsHTML(balMap, clickable) {
  const mains = ACCOUNT_GROUPS.filter((g) => !g.parent);
  let h = '<div class="acc-group-grid">';
  mains.forEach((g) => {
    const total = groupNaturalTotal(g.code, balMap);
    const cnt = groupCount(g.code);
    const inner = '<span class="acc-group-ic tone-' + g.tone + '">' + icon(g.icon || 'layers') + '</span>' +
      '<span class="acc-group-tx"><strong>' + esc(g.name) + '</strong><small>' + money(total) + ' · ' + faNum(cnt) + ' حساب</small></span>' + icon('chevL');
    h += clickable
      ? '<a class="acc-group-card" href="#/accounting/chart" data-action="acc-group-filter" data-value="' + esc(g.name) + '">' + inner + '</a>'
      : '<div class="acc-group-card">' + inner + '</div>';
  });
  return h + '</div>';
}

/* ================= نمای کلی حسابداری ================= */
function accOverviewAnalysisHTML(preset) {
  const agg = journalAgg(preset, { from: ui.customFrom, to: ui.customTo });
  let income = 0, cogs = 0, expTotal = 0;
  const byExp = [];
  chartDetailCodes().forEach((c2) => {
    const a = agg[c2]; if (!a) return;
    const t = accountType(c2);
    if (t === 'income' || t === 'contra-income') income += -(a.debit - a.credit);
    if (t === 'cogs' || t === 'contra-cogs') cogs += a.debit - a.credit;
    if (t === 'expense') { expTotal += a.netDebit; if (a.netDebit > 0) byExp.push({ name: a.name, code: c2, amount: a.netDebit }); }
  });
  const net = income - cogs - expTotal;
  byExp.sort((a, b) => b.amount - a.amount);
  let h = '<section class="card acc-analysis"><div class="card-head"><h3>' + icon('sparkles') + ' تحلیل مالی</h3><span class="muted small">بر پایه دفاتر شما</span></div>';
  if (net < 0) {
    h += '<div class="alert-note danger"><span class="alert-ic">' + icon('x') + '</span><div><strong>در این دوره زیان ثبت شده است؛ هزینه‌ها از درآمد بیشتر بوده.</strong><small>بیشترین اقلام هزینه را بررسی کنید.</small></div><a class="link-arrow" href="#/accounting/reports" data-action="goto-finance" data-value="profit">مشاهده ' + icon('chevL') + '</a></div>';
  } else if (net > 0) {
    h += '<div class="alert-note ok"><span class="alert-ic">' + icon('checkCircle') + '</span><div><strong>در این دوره سود ثبت شده است؛ درآمدها از هزینه‌ها بیشتر بوده.</strong><small>سود خالص دوره: ' + money(net) + '</small></div><a class="link-arrow" href="#/accounting/reports" data-action="goto-finance" data-value="profit">مشاهده ' + icon('chevL') + '</a></div>';
  } else {
    h += '<div class="alert-note info"><span class="alert-ic">' + icon('eye') + '</span><div><strong>در این بازه درآمد و هزینه‌ای ثبت نشده یا برابرند.</strong><small>با ثبت سند، این تحلیل زنده به‌روز می‌شود.</small></div></div>';
  }
  if (byExp.length && expTotal > 0) {
    const top = byExp[0];
    const pct = Math.round((top.amount / expTotal) * 100);
    h += '<div class="alert-note neutral"><span class="alert-ic">' + icon('eye') + '</span><div><strong>' + faNum(pct) + ' درصد کل هزینه‌ها مربوط به «' + esc(top.name) + '» است.</strong><small>بررسی این قلم بیشترین اثر را روی سود دارد.</small></div><a class="link-arrow" href="#/accounting/ledger/' + top.code + '">مشاهده ' + icon('chevL') + '</a></div>';
  }
  return h + '</section>';
}
function viewAccountingOverview() {
  const balMap = accountBalances();
  const journals = state.journal.slice().sort((a, b) => b.date.localeCompare(a.date));
  const preset = ui.accOverviewPreset || 'thisMonth';
  let h = '<nav class="crumbs"><a href="#/accounting">حسابداری</a> ' + icon('chevL') + ' <span>نمای کلی</span></nav>';
  h += pageHead('نمای کلی', 'وضعیت مالی فروشگاه در یک نگاه');
  h += '<div class="acc-quick-actions"><a class="btn btn-primary big" href="#/accounting/voucher">' + icon('plus') + ' ثبت سند</a><a class="btn btn-ghost big" href="#/accounting/ei">' + icon('receipt') + ' ثبت هزینه</a></div>';
  h += accTabsHTML('overview');
  h += '<div class="acc-range-row"><div class="seg-row wrap">' + [['today', 'امروز'], ['thisMonth', 'این ماه'], ['3m', 'سه ماه اخیر'], ['thisYear', 'امسال'], ['all', 'همه']].map((p) =>
    '<button type="button" class="seg-btn' + (preset === p[0] ? ' active' : '') + '" data-action="acc-overview-preset" data-value="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>' +
    '<button type="button" class="btn btn-ghost btn-sm refresh-btn" data-action="acc-refresh">' + icon('refresh') + ' به‌روزرسانی</button></div>';
  h += accOverviewAnalysisHTML(preset);
  h += groupCardsHTML(balMap, false);
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('doc', 'تعداد اسناد', faNum(state.journal.length) + ' سند', 'blue');
  h += statCard('wallet', 'موجودی صندوق (1101)', money(balanceOf('1101', balMap)), 'green');
  h += statCard('landmark', 'موجودی بانک (1102)', money(balanceOf('1102', balMap)), 'blue');
  h += statCard('users', 'طلب از مشتریان (1103)', money(balanceOf('1103', balMap)), 'amber', faNum(state.customers.length) + ' مشتری');
  h += statCard('truck', 'بدهی به تأمین‌کنندگان (2101)', money(-balanceOf('2101', balMap)), 'red', faNum(state.suppliers.length) + ' تأمین‌کننده');
  h += statCard('box', 'ارزش موجودی کالا (1105)', money(balanceOf('1105', balMap)), 'purple');
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('doc') + ' آخرین اسناد</h3><a class="link-arrow" href="#/accounting/journal">همه اسناد ' + icon('chevL') + '</a></div>';
  if (!journals.length) h += emptyStatePlain('سندی ثبت نشده است');
  else {
    h += '<ul class="mini-list">' + journals.slice(0, 6).map((j) => {
      const src = journalSourceInfo(j);
      return '<li><a href="#" data-action="journal-detail" data-id="' + j.id + '"><span class="mini-ic tone-green">' + icon('checkCircle') + '</span><span><strong>' + esc(j.desc) + '</strong><small>' + esc(j.number || '') + ' · ' + fmtDate(j.date) + ' · ' + esc(src.label) + '</small></span><strong>' + money(journalAmount(j)) + '</strong></a></li>';
    }).join('') + '</ul>';
  }
  h += '</section>';
  h += '<div class="quick-grid">';
  h += '<a class="quick-item tone-green" href="#/accounting/voucher"><span class="quick-ic">' + icon('docPlus') + '</span>ثبت سند دستی</a>';
  h += '<a class="quick-item tone-purple" href="#/accounting/ei"><span class="quick-ic">' + icon('receipt') + '</span>ثبت هزینه/درآمد</a>';
  h += '<a class="quick-item tone-blue" href="#/accounting/banks"><span class="quick-ic">' + icon('landmark') + '</span>بانک‌ها</a>';
  h += '<a class="quick-item tone-amber" href="#/accounting/cash-close"><span class="quick-ic">' + icon('wallet') + '</span>بستن صندوق</a>';
  h += '<a class="quick-item tone-gray" href="#/accounting/reports"><span class="quick-ic">' + icon('scale') + '</span>گزارش‌های حسابداری</a>';
  h += '<a class="quick-item tone-gray" href="#/accounting/subsidiary"><span class="quick-ic">' + icon('layers') + '</span>دفتر تفصیلی</a>';
  h += '</div>';
  return h;
}

/* ================= مشتریان (دفتر تفصیلی 1103) ================= */
function viewAccountingCustomers() {
  let h = accTabsHTML('customers');
  h += accHeadHTML('حسابداری — مشتریان', 'مانده هر مشتری در حساب دریافتنی 1103؛ ریز گردش در دفتر تفصیلی');
  const rows = state.customers.map((c) => ({ c, bal: customerBalance(c.id) })).sort((a, b) => b.bal - a.bal);
  const total = rows.reduce((a, r) => a + Math.max(r.bal, 0), 0);
  h += '<section class="card"><div class="card-head"><h3>' + icon('users') + ' مشتریان و مانده (1103)</h3>' + badge(money(total), 'b-amber') + '</div>';
  if (!rows.length) h += emptyStatePlain('مشتری‌ای ثبت نشده است');
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>مشتری</th><th>نوع</th><th>مانده بدهکار</th><th></th></tr></thead><tbody>';
    rows.forEach((r) => {
      h += '<tr><td><a href="#/customers/' + r.c.id + '"><strong>' + esc(r.c.name) + '</strong></a><small class="cell-sub">' + esc(r.c.mobile || '') + '</small></td><td>' + esc(r.c.type || '—') + '</td><td class="num ' + (r.bal > 0 ? 'text-danger' : 'text-green') + '">' + money(r.bal) + '</td><td><a class="btn btn-ghost btn-sm" href="#/accounting/subsidiary" data-action="sub-goto" data-value="1103">تفصیلی</a></td></tr>';
    });
    h += '</tbody></table></div><div class="tbl-total-line"><span>جمع طلب از مشتریان</span><strong>' + money(total) + '</strong></div></section>';
  }
  h += '<div class="note-box plain">' + icon('users') + '<span>مانده این جدول با گردش حساب 1103 در دفتر کل برابر است و از روی فاکتورها و دریافتی‌ها به تفکیک مشتری ساخته می‌شود.</span></div>';
  return h;
}

/* ================= تأمین‌کنندگان (دفتر تفصیلی 2101) ================= */
function viewAccountingSuppliers() {
  let h = accTabsHTML('suppliers');
  h += accHeadHTML('حسابداری — تأمین‌کنندگان', 'مانده هر تأمین‌کننده در حساب پرداختنی 2101');
  const rows = state.suppliers.map((s) => ({ s, bal: supplierBalance(s.id) })).sort((a, b) => b.bal - a.bal);
  const total = rows.reduce((a, r) => a + Math.max(r.bal, 0), 0);
  h += '<section class="card"><div class="card-head"><h3>' + icon('truck') + ' تأمین‌کنندگان و مانده (2101)</h3>' + badge(money(total), 'b-red') + '</div>';
  if (!rows.length) h += emptyStatePlain('تأمین‌کننده‌ای ثبت نشده است');
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>تأمین‌کننده</th><th>طرف تماس</th><th>مانده بدهی ما</th><th></th></tr></thead><tbody>';
    rows.forEach((r) => {
      h += '<tr><td><a href="#/suppliers/' + r.s.id + '"><strong>' + esc(r.s.name) + '</strong></a><small class="cell-sub">' + esc(r.s.mobile || '') + '</small></td><td>' + esc(r.s.contact || '—') + '</td><td class="num ' + (r.bal > 0 ? 'text-danger' : 'text-green') + '">' + money(r.bal) + '</td><td><a class="btn btn-ghost btn-sm" href="#/accounting/subsidiary" data-action="sub-goto" data-value="2101">تفصیلی</a></td></tr>';
    });
    h += '</tbody></table></div><div class="tbl-total-line"><span>جمع بدهی به تأمین‌کنندگان</span><strong>' + money(total) + '</strong></div></section>';
  }
  h += '<div class="note-box plain">' + icon('truck') + '<span>برگشت از خرید به تأمین‌کننده هم در مانده 2101 او کسر می‌شود؛ ریز خریدها و برگشت‌ها در پرونده تأمین‌کننده است.</span></div>';
  return h;
}

/* ================= شرکا و سهام ================= */
function viewAccountingPartners() {
  const balMap = accountBalances();
  const partners = state.partners || [];
  const totalShare = partners.reduce((a, p) => a + (p.sharePercent || 0), 0);
  const totalContrib = partners.reduce((a, p) => a + (p.contribution || 0), 0);
  let h = accTabsHTML('partners');
  h += accHeadHTML('شرکا و سهامداران', 'سرمایه اولیه 3101، سود انباشته 3102 و آورده هر شریک');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('piggy', 'سرمایه اولیه (3101)', money(-balanceOf('3101', balMap)), 'purple');
  h += statCard('trend', 'سود انباشته (3102)', money(-balanceOf('3102', balMap)), 'green');
  h += statCard('users', 'تعداد شرکا', faNum(partners.length), 'blue');
  h += statCard('percent', 'جمع سهام شرکا', faNum(totalShare) + '٪', 'amber', 'آورده کل: ' + money(totalContrib));
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('users') + ' شرکا</h3><a class="link-arrow" href="#/accounting/subsidiary" data-action="sub-goto" data-value="3101">دفتر تفصیلی سرمایه ' + icon('chevL') + '</a></div>';
  if (!partners.length) h += emptyStatePlain('شریکی ثبت نشده است');
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>شریک</th><th>نوع</th><th>درصد سهام</th><th>آورده</th></tr></thead><tbody>';
    partners.forEach((p) => {
      h += '<tr><td><strong>' + esc(p.name) + '</strong></td><td>' + esc(p.type || '—') + '</td><td>' + faNum(p.sharePercent || 0) + '٪</td><td class="num">' + money(p.contribution || 0) + '</td></tr>';
    });
    h += '</tbody></table></div></section>';
  }
  h += '<form id="partnerForm" class="card form-card"><h3>' + icon('userPlus') + ' افزودن شریک</h3><div class="form-grid">';
  h += '<label class="fld"><span>نام شریک *</span><input id="pt-name" class="inp" required placeholder="نام و نام خانوادگی / شرکت"></label>';
  h += '<label class="fld"><span>نوع شخصیت</span><select id="pt-type" class="inp"><option>حقیقی</option><option>حقوقی</option></select></label>';
  h += '<label class="fld"><span>درصد سهام (٪)</span><input id="pt-share" class="inp" type="text" inputmode="numeric" placeholder="۰ اگر نامشخص است"></label>';
  h += '<label class="fld"><span>مبلغ آورده (تومان)</span><input id="pt-contrib" class="inp" type="text" inputmode="numeric" placeholder="۰"></label>';
  h += '</div><p class="muted tiny">آورده نقدی به صورت سند (بدهکار صندوق 1101 / بستانکار سرمایه 3101) در دفتر ثبت می‌شود.</p>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('plus') + ' ثبت شریک</button></div></form>';
  return h;
}
function bindPartners() {
  const f = $('#partnerForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#pt-name').value.trim();
    if (!name) { toast('نام شریک را وارد کنید', 'error'); return; }
    addPartner({ name, type: $('#pt-type').value, sharePercent: parseNum($('#pt-share').value), contribution: parseNum($('#pt-contrib').value) });
    toast('شریک «' + name + '» ثبت شد');
    render();
  });
}

/* ================= درخت حساب‌ها ================= */
function accFormHTML() {
  const f = ui.accForm || {};
  const editing = f.mode === 'edit' && f.code;
  const meta = editing ? accMeta(f.code) : null;
  const preset = editing && !!ACCOUNTS[f.code];
  const types = [['asset', 'دارایی'], ['contra-asset', 'استهلاک انباشته / کاهش دارایی'], ['liability', 'بدهی'], ['equity', 'سرمایه'], ['contra-equity', 'برداشت صاحب سرمایه'], ['income', 'درآمد'], ['contra-income', 'برگشت/تخفیف درآمد'], ['cogs', 'بهای تمام‌شده'], ['expense', 'هزینه']];
  const curType = meta ? meta.type : 'expense';
  const curGroup = meta ? meta.group : '52';
  const groups = ACCOUNT_GROUPS.filter((g) => g.parent);
  return '<form id="accForm" class="card form-card" data-mode="' + f.mode + '" data-old-code="' + (editing ? f.code : '') + '">' +
    '<h3>' + (editing ? 'ویرایش حساب ' + f.code : 'حساب جدید') + '</h3><div class="form-grid">' +
    '<label class="fld"><span>شماره حساب</span><input id="acc-code" class="inp" dir="ltr" inputmode="numeric" value="' + (editing ? f.code : '') + '"' + (preset ? ' disabled' : ' required') + '>' + (preset ? '<small class="hint">شماره حساب‌های سیستمی ثابت‌اند؛ فقط نامشان قابل ویرایش است.</small>' : '') + '</label>' +
    '<label class="fld grow"><span>نام حساب</span><input id="acc-name" class="inp" value="' + (meta ? esc(meta.name) : '') + '" required></label>' +
    '<label class="fld"><span>ماهیت</span><select id="acc-type" class="inp"' + (preset ? ' disabled' : '') + '>' + types.map((t) => '<option value="' + t[0] + '"' + (t[0] === curType ? ' selected' : '') + '>' + t[1] + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>گروه</span><select id="acc-group" class="inp"' + (preset ? ' disabled' : '') + '>' + groups.map((g) => '<option value="' + g.code + '"' + (g.code === curGroup ? ' selected' : '') + '>' + esc(g.name) + ' (' + g.code + ')</option>').join('') + '</select></label>' +
    '</div><div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره</button>' +
    '<button type="button" class="btn btn-ghost" data-action="acc-cancel">انصراف</button>' +
    (editing && !preset ? '<button type="button" class="btn btn-danger" data-action="acc-del" data-id="' + f.code + '">' + icon('trash') + ' حذف حساب</button>' : '') +
    '</div></form>';
}
function bindChart() {
  const f = $('#accForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = f.dataset.mode; const oldCode = f.dataset.oldCode || '';
    const code = (mode === 'edit' && ACCOUNTS[oldCode]) ? oldCode : ($('#acc-code').value || '').trim();
    try {
      upsertAccount({ oldCode: mode === 'edit' ? oldCode : '', code, name: $('#acc-name').value, type: ($('#acc-type') || {}).value || '', group: ($('#acc-group') || {}).value || '' });
      toast('حساب ذخیره شد');
      ui.accForm = null; render();
    } catch (err) { toast(err.message, 'error'); }
  });
}
function chartTreeHTML(balMap, selectedCode) {
  const filter = ui.chartFilter || 'همه';
  const toneOf = { '1': 'green', '2': 'red', '3': 'purple', '4': 'blue', '5': 'amber' };
  let h = '<section class="card chart-card-box"><div class="chart-tree">';
  ACCOUNT_GROUPS.filter((g) => !g.parent).forEach((mg) => {
    if (filter !== 'همه' && mg.name !== filter) return;
    h += '<div class="tree-main tone-' + (toneOf[mg.code] || 'gray') + '">' + icon(mg.icon || 'layers') + '<strong>' + esc(mg.name) + '</strong><span class="tree-amt">' + money(groupNaturalTotal(mg.code, balMap)) + '</span></div>';
    ACCOUNT_GROUPS.filter((g) => g.parent === mg.code).forEach((sg) => {
      h += '<div class="tree-sub">' + esc(sg.name) + '</div>';
      chartDetailCodes().filter((c2) => { const m = accMeta(c2); return m && m.group === sg.code; }).forEach((code) => {
        const m = accMeta(code);
        h += '<a class="tree-leaf' + (selectedCode === code ? ' selected' : '') + '" href="#/accounting/ledger/' + code + '"><span class="code-chip">' + code + '</span><span class="tree-name">' + esc(m.name) + '</span><span class="tree-bal">' + accBalanceHTML(code, balanceOf(code, balMap)) + '</span>' + '<span class="icon-btn acc-edit-btn" data-action="acc-edit" data-id="' + code + '" title="ویرایش حساب">' + icon('pencil') + '</span>' + icon('chevL') + '</a>';
      });
    });
  });
  return h + '</div></section>';
}
function viewChart() {
  const balMap = accountBalances();
  let h = accTabsHTML('chart');
  h += accHeadHTML('درخت حساب‌ها', 'ساختار سلسله‌مراتبی حساب‌ها با مانده');
  h += groupCardsHTML(balMap, true);
  const filters = ['همه', 'دارایی‌ها', 'بدهی‌ها', 'سرمایه', 'درآمدها', 'هزینه‌ها'];
  h += '<div class="chips scroll-chips acc-chart-filters">' + filters.map((f) =>
    '<button type="button" class="chip' + ((ui.chartFilter || 'همه') === f ? ' active' : '') + '" data-action="chart-filter" data-value="' + esc(f) + '">' + f + '</button>').join('') + '</div>';
  h += '<div class="acc-head-actions"><button type="button" class="btn btn-primary btn-sm" data-action="acc-new">' + icon('plus') + ' حساب جدید</button></div>';
  if (ui.accForm) h += accFormHTML();
  h += chartTreeHTML(balMap, '');
  return h;
}

/* ================= اسناد حسابداری ================= */
function journalRowHTML(j) {
  const src = journalSourceInfo(j);
  const balanced = Math.abs((j.lines || []).reduce((a, l) => a + (l.debit || 0), 0) - (j.lines || []).reduce((a, l) => a + (l.credit || 0), 0)) < 1;
  return '<tr class="clickable" data-action="journal-detail" data-id="' + j.id + '">' +
    '<td><span class="jv-num" dir="ltr">' + esc(j.number || '—') + '</span></td>' +
    '<td>' + fmtDate(j.date) + '</td>' +
    '<td>' + esc(j.desc || '—') + '</td>' +
    '<td>' + (src.href ? '<a href="' + src.href + '" data-action="stop-link">' + esc(src.label) + ' ' + icon('external') + '</a>' : '<span class="code-chip">' + esc(src.label) + '</span>') + '</td>' +
    '<td class="num">' + money(journalAmount(j)) + '</td>' +
    '<td>' + (balanced ? badge('ثبت‌شده ✓', 'b-green') : badge('نامتوازن', 'b-red')) + '</td>' +
    '<td class="chev-cell">' + icon('chevL') + '</td></tr>';
}
function filteredJournals() {
  const q = (ui.journalQuery || '').trim();
  const f = ui.journalFilter || 'همه اسناد';
  return state.journal.filter((j) => {
    const srcLbl = journalSourceLabel(j);
    let okF = f === 'همه اسناد';
    if (!okF) okF = srcLbl === f;
    if (!okF) return false;
    if (!q) return true;
    return (j.desc || '').includes(q) || (j.number || '').includes(q) || (j.ref || '').includes(q) || srcLbl.includes(q) ||
      (j.lines || []).some((l) => l.code.includes(q) || (l.name || '').includes(q) || accName(l.code).includes(q));
  }).sort((a, b) => b.date.localeCompare(a.date) || (b.number || '').localeCompare(a.number || ''));
}
function viewJournalList() {
  const list = filteredJournals();
  let h = accTabsHTML('journal');
  h += accHeadHTML('اسناد حسابداری', 'دفتر روزنامه؛ روی هر سند کلیک کنید تا ریز ردیف‌ها را ببینید');
  h += '<div class="jv-tools"><div class="search-box">' + icon('search') + '<input id="journalSearch" type="search" placeholder="جست‌وجوی شرح یا شماره سند..." value="' + esc(ui.journalQuery || '') + '"></div>';
  const filters = ['همه اسناد', 'فاکتور فروش', 'سفارش خرید', 'برگشت از خرید', 'برگشت از فروش', 'ثبت دستی', 'ثبت هزینه/درآمد', 'بستن صندوق', 'بانک‌ها', 'افتتاحیه'];
  h += '<select id="journalFilterSel" class="inp jv-filter">' + filters.map((f) => '<option' + ((ui.journalFilter || 'همه اسناد') === f ? ' selected' : '') + '>' + f + '</option>').join('') + '</select></div>';
  h += '<div id="journalListWrap">' + journalListInnerHTML(list) + '</div>';
  return h;
}
function journalListInnerHTML(list) {
  let h = '<p class="muted small jv-count">' + faNum(list.length) + ' سند</p>';
  h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>شماره</th><th>تاریخ</th><th>شرح</th><th>منشأ</th><th>مبلغ</th><th>وضعیت</th><th></th></tr></thead><tbody>';
  if (!list.length) h += '<tr><td colspan="7">' + emptyStatePlain('سندی با این فیلتر یافت نشد') + '</td></tr>';
  else h += list.map(journalRowHTML).join('');
  return h + '</tbody></table></div></section>';
}
function bindJournalList() {
  const inp = $('#journalSearch');
  if (inp) inp.addEventListener('input', () => { ui.journalQuery = inp.value; const w = $('#journalListWrap'); if (w) w.innerHTML = journalListInnerHTML(filteredJournals()); });
  const sel = $('#journalFilterSel');
  if (sel) sel.addEventListener('change', () => { ui.journalFilter = sel.value; render(); });
}

/* ================= دفتر حساب‌ها ================= */
function ledgerListHTML(balMap, selectedCode) {
  const q = (ui.ledgerQuery || '').trim();
  let h = '<div class="chart-tree">';
  ACCOUNT_GROUPS.filter((g) => !g.parent).forEach((mg) => {
    let inner = '';
    ACCOUNT_GROUPS.filter((g) => g.parent === mg.code).forEach((sg) => {
      const codes = chartDetailCodes().filter((c2) => { const m = accMeta(c2); return m && m.group === sg.code; });
      let sub = '';
      codes.forEach((code) => {
        const m = accMeta(code);
        if (q && !(m.name.includes(q) || code.includes(q))) return;
        sub += '<a class="tree-leaf' + (selectedCode === code ? ' selected' : '') + '" href="#/accounting/ledger/' + code + '"><span class="code-chip">' + code + '</span><span class="tree-name">' + esc(m.name) + '</span><span class="tree-bal">' + accBalanceHTML(code, balanceOf(code, balMap)) + '</span>' + icon('chevL') + '</a>';
      });
      if (sub) inner += '<div class="tree-sub">' + esc(sg.name) + '</div>' + sub;
    });
    if (!q || inner) {
      if (inner || !q) h += (inner ? '<div class="tree-main">' + icon(mg.icon || 'layers') + '<strong>' + esc(mg.name) + '</strong><span class="tree-amt">' + money(groupNaturalTotal(mg.code, balMap)) + '</span></div>' + inner : '');
    }
  });
  return h + '</div>';
}
function ledgerDetailData(code, from, to) {
  const rows = [];
  let opening = 0, totD = 0, totC = 0;
  state.journal.forEach((j) => {
    (j.lines || []).forEach((l) => {
      if (l.code !== code) return;
      if (from && j.date < from) { opening += (l.debit || 0) - (l.credit || 0); return; }
      if (to && j.date > to) return;
      rows.push({ date: j.date, number: j.number || '', jid: j.id, desc: j.desc || '', ref: j.ref || '', debit: l.debit || 0, credit: l.credit || 0 });
      totD += l.debit || 0; totC += l.credit || 0;
    });
  });
  rows.sort((a, b) => a.date.localeCompare(b.date));
  return { opening, totD, totC, closing: opening + totD - totC, rows };
}
function ledgerDetailHTML(code) {
  const m = accMeta(code);
  const from = ui.ledgerFrom || '', to = ui.ledgerTo || '';
  const d = ledgerDetailData(code, from, to);
  const typeLabel = { asset: 'دارایی', 'contra-asset': 'کاهنده دارایی', liability: 'بدهی', equity: 'حقوق صاحبان سرمایه', 'contra-equity': 'کاهنده سرمایه', income: 'درآمد', 'contra-income': 'کاهنده درآمد', cogs: 'بهای تمام‌شده', 'contra-cogs': 'کاهنده بهای تمام‌شده', expense: 'هزینه' }[accountType(code)] || 'حساب';
  let h = '<div class="ledger-head"><div><h2>' + esc(m ? m.name : code) + ' <span class="code-chip big">' + esc(code) + '</span></h2><p class="muted small">' + esc(typeLabel) + ' · دفتر حساب (' + esc(code) + ')</p></div>' +
    '<a class="btn btn-ghost btn-sm" href="#/accounting/subsidiary" data-action="sub-goto" data-value="' + esc(code) + '">' + icon('layers') + ' دفتر تفصیلی</a></div>';
  h += '<form id="ledgerRangeForm" class="card inline-form ledger-range">';
  h += '<label class="fld"><span>از تاریخ</span><input id="lg-from" class="inp" type="date" value="' + esc(from) + '"></label>';
  h += '<label class="fld"><span>تا تاریخ</span><input id="lg-to" class="inp" type="date" value="' + esc(to) + '"></label>';
  h += '<button class="btn btn-primary" type="submit">نمایش گردش</button>';
  h += '<button class="btn btn-ghost" type="button" data-action="ledger-clear-range">همه دوره</button></form>';
  h += '<section class="grid-kpi small-kpis ledger-cards">';
  h += statCard('history', 'مانده اول دوره', money(d.opening), 'blue');
  h += statCard('trend', 'گردش بدهکار', money(d.totD), 'green');
  h += statCard('trendDown', 'گردش بستانکار', money(d.totC), 'red');
  h += statCard('scale', 'مانده پایانی', money(d.closing), d.closing >= 0 ? 'purple' : 'red');
  h += '</section>';
  h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>تاریخ</th><th>سند</th><th>شرح</th><th>بدهکار</th><th>بستانکار</th></tr></thead><tbody>';
  if (!d.rows.length) h += '<tr><td colspan="5">' + emptyStatePlain('گردشی در این بازه برای این حساب ثبت نشده است') + '</td></tr>';
  let run = d.opening;
  d.rows.forEach((r) => {
    run += r.debit - r.credit;
    h += '<tr><td>' + fmtDate(r.date) + '</td><td>' + (r.jid ? '<a href="#" data-action="journal-detail" data-id="' + r.jid + '" dir="ltr">' + esc(r.number || '—') + '</a>' : esc(r.number || '—')) + '</td><td>' + esc(r.desc) + '</td><td class="num">' + (r.debit ? money(r.debit) : '—') + '</td><td class="num">' + (r.credit ? money(r.credit) : '—') + '</td></tr>';
  });
  h += '</tbody></table></div><div class="tbl-total-line"><span>مانده پایانی (' + esc(code) + ')</span><strong>' + money(d.closing) + '</strong></div></section>';
  return h;
}
function viewLedger(code) {
  const balMap = accountBalances();
  let h = accTabsHTML('ledger');
  h += accHeadHTML('دفتر حساب‌ها', 'گردش هر حساب معین؛ روی یک حساب کلیک کنید');
  h += '<div class="search-box">' + icon('search') + '<input id="ledgerSearch" type="search" placeholder="نام یا کد حساب..." value="' + esc(ui.ledgerQuery || '') + '"></div>';
  h += '<section class="card chart-card-box"><div id="ledgerListWrap">' + ledgerListHTML(balMap, code || '') + '</div></section>';
  if (code && accMeta(code)) {
    h += ledgerDetailHTML(code);
  } else if (!code) {
    h += '<div class="note-box">' + icon('book') + '<span>حسابی را از فهرست بالا انتخاب کنید تا گردش بدهکار و بستانکار آن در بازه دلخواه نمایش داده شود.</span></div>';
  }
  return h;
}
function bindLedger() {
  const inp = $('#ledgerSearch');
  if (inp) inp.addEventListener('input', () => { ui.ledgerQuery = inp.value; const w = $('#ledgerListWrap'); if (w) w.innerHTML = ledgerListHTML(accountBalances(), ''); });
  const f = $('#ledgerRangeForm');
  if (f) f.addEventListener('submit', (e) => { e.preventDefault(); ui.ledgerFrom = $('#lg-from').value; ui.ledgerTo = $('#lg-to').value; render(); });
}

/* ================= دفتر تفصیلی ================= */
function subsidiaryParties(code) {
  const out = [];
  if (code === '1103') {
    state.customers.forEach((c) => out.push({ id: c.id, name: c.name, sub: c.type || '', balance: customerBalance(c.id), debit: null, credit: null, href: '#/customers/' + c.id }));
  } else if (code === '2101') {
    state.suppliers.forEach((s) => out.push({ id: s.id, name: s.name, sub: s.contact || '', balance: -supplierBalance(s.id), debit: null, credit: null, href: '#/suppliers/' + s.id }));
  } else if (code === '3101') {
    (state.partners || []).forEach((p) => out.push({ id: p.id, name: p.name, sub: (p.type || '') + ' · سهام ' + faNum(p.sharePercent || 0) + '٪', balance: -(p.contribution || 0), debit: null, credit: null, href: '#/accounting/partners' }));
  } else if (code === '1104') {
    const byParty = {};
    state.receipts.filter((r) => r.type === 'customer' && r.method === 'چک' && !r.cleared).forEach((r) => {
      const c = findCustomer(r.partyId);
      byParty[r.partyId] = byParty[r.partyId] || { id: r.partyId, name: c ? c.name : 'مشتری', sub: 'چک در جریان', balance: 0, debit: 0, credit: 0, href: '#/customers/' + r.partyId };
      byParty[r.partyId].balance += r.amount; byParty[r.partyId].debit += r.amount;
    });
    Object.values(byParty).forEach((x) => out.push(x));
  } else if (code === '2102') {
    const byParty = {};
    state.receipts.filter((r) => r.type === 'supplier' && r.method === 'چک' && !r.cleared).forEach((r) => {
      const s = findSupplier(r.partyId);
      byParty[r.partyId] = byParty[r.partyId] || { id: r.partyId, name: s ? s.name : 'تأمین‌کننده', sub: 'چک پرداختی در جریان', balance: 0, debit: 0, credit: 0, href: '#/suppliers/' + r.partyId };
      byParty[r.partyId].balance += r.amount; byParty[r.partyId].credit += r.amount;
    });
    Object.values(byParty).forEach((x) => out.push(x));
  }
  return out;
}
function viewSubsidiary() {
  const code = ui.subAccount || '1103';
  const m = accMeta(code);
  let h = accTabsHTML('ledger');
  h += accHeadHTML('دفتر تفصیلی', 'مانده هر حساب معین به تفکیک طرف‌حساب؛ سطح چهارم');
  h += '<form id="subForm" class="card inline-form">';
  const opts = ['1103', '2101', '3101', '1104', '2102', '1101', '1102'].map((c2) => '<option value="' + c2 + '"' + (c2 === code ? ' selected' : '') + '>' + esc(accName(c2)) + ' (' + c2 + ')</option>').join('');
  h += '<label class="fld grow"><span>حساب معین</span><select id="sub-account" class="inp">' + opts + '</select></label>';
  h += '<button class="btn btn-ghost" type="button" data-action="sub-sync">' + icon('refresh') + ' همگام‌سازی تاریخچه</button>';
  h += '</form>';
  const parties = subsidiaryParties(code);
  const supported = ['1103', '2101', '3101', '1104', '2102'].includes(code);
  h += '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' تفصیلی ' + esc(m ? m.name : code) + ' <span class="code-chip">' + esc(code) + '</span></h3><a class="link-arrow" href="#/accounting/ledger/' + esc(code) + '">دفتر کل ' + icon('chevL') + '</a></div>';
  if (!supported || !parties.length) {
    h += '<div class="empty"><span class="empty-ic">' + icon('layers') + '</span><h3>هنوز تفصیلی‌ای روی این حساب ثبت نشده</h3><p>با اولین فاکتور نسیه یا خرید، طرف‌حساب خودکار اینجا ظاهر می‌شود.</p></div>';
  } else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>طرف‌حساب</th><th>جزئیات</th><th>مانده</th></tr></thead><tbody>';
    parties.forEach((p) => {
      h += '<tr><td><a href="' + p.href + '"><strong>' + esc(p.name) + '</strong></a></td><td class="muted small">' + esc(p.sub || '') + '</td><td class="num ' + (p.balance > 0 ? '' : p.balance < 0 ? 'text-danger' : '') + '">' + money(p.balance) + '</td></tr>';
    });
    h += '</tbody></table></div>';
  }
  h += '</section>';
  return h;
}
function bindSubsidiary() {
  const sel = $('#sub-account');
  if (sel) sel.addEventListener('change', () => { ui.subAccount = sel.value; render(); });
  const f = $('#subForm');
  if (f) f.addEventListener('submit', (e) => e.preventDefault());
}

/* ================= ثبت سند دستی ================= */
function voucherAccountOptions(sel) {
  let h = '<option value="">انتخاب حساب…</option>';
  chartDetailCodes().forEach((c2) => { h += '<option value="' + c2 + '"' + (sel === c2 ? ' selected' : '') + '>' + esc(accName(c2)) + ' (' + c2 + ')</option>'; });
  return h;
}
function voucherRowsHTML(rows) {
  return rows.map((r, i) =>
    '<div class="voucher-row" data-row="' + i + '">' +
    '<label class="fld"><span>حساب</span><select class="inp v-acc">' + voucherAccountOptions(r.code) + '</select></label>' +
    '<label class="fld"><span>بدهکار (تومان)</span><input class="inp v-debit" type="text" inputmode="numeric" value="' + esc(r.debit || '') + '" placeholder="۰"></label>' +
    '<label class="fld"><span>بستانکار (تومان)</span><input class="inp v-credit" type="text" inputmode="numeric" value="' + esc(r.credit || '') + '" placeholder="۰"></label>' +
    '<label class="fld"><span>شرح (اختیاری)</span><input class="inp v-desc" type="text" value="' + esc(r.desc || '') + '" placeholder="شرح ردیف"></label>' +
    '<button type="button" class="icon-btn danger-ghost v-del" data-action="voucher-del-row" data-index="' + i + '" aria-label="حذف ردیف">' + icon('trash') + '</button>' +
    '</div>').join('');
}
function viewVoucherForm() {
  if (!ui.voucherRows || !ui.voucherRows.length) ui.voucherRows = [{ code: '', debit: '', credit: '', desc: '' }, { code: '', debit: '', credit: '', desc: '' }];
  let h = backLink('#/accounting', 'بازگشت به حسابداری');
  h += pageHead('ثبت سند حسابداری', 'سند دستی چندردیفه؛ بدهکار و بستانکار باید برابر باشند', '<a class="btn btn-ghost btn-sm" href="#/accounting/ei">' + icon('receipt') + ' ثبت هزینه</a>');
  h += '<div class="info-card blue"><span class="info-ic">' + icon('sparkles') + '</span><div><strong>سند حسابداری چیست و کی لازم است؟</strong><p>هر تغییر مالی که از مسیرهای خودکار (فاکتور، خرید، دریافت و پرداخت) ثبت نشده — مثل انتقال بین صندوق و بانک، ثبت وام یا اصلاح مانده — با سند دستی وارد دفتر می‌شود.</p><a href="#" data-action="voucher-info">توضیح بده</a></div></div>';
  h += '<form id="voucherForm" class="card form-card"><div class="form-grid">';
  h += '<label class="fld"><span>تاریخ سند *</span><input id="v-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld grow"><span>شرح سند *</span><input id="v-desc" class="inp" required placeholder="مثلاً: بابت تسویه بدهی مشتری"></label>';
  h += '</div>';
  h += '<div id="voucherRows">' + voucherRowsHTML(ui.voucherRows) + '</div>';
  h += '<button type="button" class="btn btn-ghost btn-sm" data-action="voucher-add-row">' + icon('plus') + ' افزودن ردیف</button>';
  h += '<div class="voucher-totals"><div><span>جمع بدهکار</span><strong id="v-tot-d">۰</strong></div><div><span>جمع بستانکار</span><strong id="v-tot-c">۰</strong></div></div>';
  h += '<p id="voucherBalanceMsg" class="muted small"></p>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' ثبت سند</button></div></form>';
  return h;
}
function collectVoucherRows() {
  const rows = [];
  $$('#voucherRows .voucher-row').forEach((el) => {
    rows.push({
      code: ($('.v-acc', el) || {}).value || '',
      debit: ($('.v-debit', el) || {}).value || '',
      credit: ($('.v-credit', el) || {}).value || '',
      desc: ($('.v-desc', el) || {}).value || '',
    });
  });
  return rows;
}
function voucherTotalsUpdate() {
  let td = 0, tc = 0;
  $$('#voucherRows .voucher-row').forEach((el) => {
    td += parseNum(($('.v-debit', el) || {}).value || 0);
    tc += parseNum(($('.v-credit', el) || {}).value || 0);
  });
  const dEl = $('#v-tot-d'), cEl = $('#v-tot-c'), msg = $('#voucherBalanceMsg');
  if (dEl) dEl.textContent = money(td);
  if (cEl) cEl.textContent = money(tc);
  if (msg) {
    if (td === tc && td > 0) { msg.className = 'small text-green'; msg.textContent = '✓ بدهکار و بستانکار برابرند — سند قابل ثبت است'; }
    else if (td === 0 && tc === 0) { msg.className = 'muted small'; msg.textContent = 'مبالغ بدهکار و بستانکار را در ردیف‌ها وارد کنید'; }
    else { msg.className = 'small text-danger'; msg.textContent = '✗ اختلاف ' + money(Math.abs(td - tc)) + ' — جمع دو طرف باید برابر باشد'; }
  }
}
function bindVoucherForm() {
  const f = $('#voucherForm'); if (!f) return;
  const wrap = $('#voucherRows');
  if (wrap) wrap.addEventListener('input', () => { ui.voucherRows = collectVoucherRows(); voucherTotalsUpdate(); });
  voucherTotalsUpdate();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = $('#v-desc').value.trim();
    if (!desc) { toast('شرح سند را وارد کنید', 'error'); return; }
    const rows = collectVoucherRows();
    const chk = validateJournalLines(rows);
    if (!chk.ok) { toast(chk.error, 'error'); return; }
    const lines = rows.filter((r) => parseNum(r.debit) || parseNum(r.credit)).map((r) => ({ code: r.code, debit: parseNum(r.debit), credit: parseNum(r.credit) }));
    postJournal($('#v-date').value || todayISO(), desc, lines, desc, 'ثبت دستی');
    ui.voucherRows = null;
    toast('سند «' + desc + '» ثبت شد');
    location.hash = '#/accounting/journal';
    render();
  });
}

/* ================= ثبت هزینه / درآمد ================= */
function eiSourceDefaults(method) { return method === 'چک' ? '2102' : method === 'نقد' ? '1101' : '1102'; }
function eiSourceOptionsHTML(selected) {
  return chartDetailCodes().filter((c2) => { const m = accMeta(c2); return m && (m.type === 'asset' || m.type === 'contra-asset' || c2 === '2102'); })
    .map((c2) => '<option value="' + c2 + '"' + (c2 === selected ? ' selected' : '') + '>' + esc(accName(c2)) + ' (' + c2 + ')</option>').join('');
}
function stashEiDraft() {
  if (!$('#eiForm')) return;
  ui.eiDraft = {
    amount: ($('#ei-amount') || {}).value || '', title: ($('#ei-title') || {}).value || '',
    date: ($('#ei-date') || {}).value || '', cat: ($('#ei-cat') || {}).value || '',
    source: ($('#ei-source') || {}).value || '', chequeno: ($('#ei-chequeno') || {}).value || '', owner: ($('#ei-owner') || {}).value || '',
  };
}
function viewExpenseIncome(editId) {
  const editE = editId ? (state.expenses || []).find((x) => x.id === editId) : null;
  const kind = editE ? (ui.eiKindEdited ? (ui.eiKind || 'expense') : (editE.kind === 'income' ? 'income' : 'expense')) : (ui.eiKind || 'expense');
  const isExp = kind === 'expense';
  const method = editE ? (ui.eiMethodEdited ? (ui.eiMethod || 'نقد') : (editE.method || 'نقد')) : (ui.eiMethod || 'نقد');
  const draft = editE ? null : (ui.eiDraft || {});
  const cats = getExpenseCategories(kind);
  const methods = ['نقد', 'کارت', 'حواله', 'چک'];
  const selCat = editE ? editE.accountCode : (draft.cat || '');
  const srcVal = editE ? (editE.sourceAccount || eiSourceDefaults(method)) : (draft.source || eiSourceDefaults(method));
  const isAdjCat = isExp && (selCat === '5902' || selCat === '5903');
  let h = backLink('#/accounting', 'بازگشت به حسابداری');
  h += pageHead(editE ? 'ویرایش سند هزینه/درآمد' : 'ثبت هزینه و درآمد', editE ? 'تغییرات با سند اصلاحی در دفتر ثبت می‌شود' : 'سند خودکار در دفتر ثبت می‌شود', '<a class="btn btn-primary btn-sm" href="#/accounting/voucher">' + icon('plus') + ' ثبت سند</a>');
  h += '<form id="eiForm" class="card form-card" data-edit-id="' + (editE ? editE.id : '') + '" data-kind="' + kind + '">';
  h += '<div class="ei-kind-toggle"><button type="button" class="ei-kind-btn' + (isExp ? ' active exp' : '') + '" data-action="ei-kind" data-value="expense">' + icon('receipt') + ' هزینه</button>' +
    '<button type="button" class="ei-kind-btn' + (!isExp ? ' active inc' : '') + '" data-action="ei-kind" data-value="income">' + icon('trend') + ' درآمد جانبی</button></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>' + (isExp ? 'دسته‌بندی هزینه' : 'دسته‌بندی درآمد') + ' <a href="#" data-action="add-category" class="link-inline">افزودن دسته‌بندی</a></span>' +
    '<select id="ei-cat" class="inp">' + cats.map((c2, i2) => '<option value="' + esc(c2.code) + '" data-name="' + esc(c2.name) + '"' + ((selCat ? c2.code === selCat : i2 === 0) ? ' selected' : '') + '>' + esc(c2.name) + ' (' + esc(c2.code) + ')</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>تاریخ</span><input id="ei-date" class="inp" type="date" value="' + (editE ? editE.date : (draft.date || todayISO())) + '"></label>';
  h += '</div>';
  h += '<div class="fld"><span>روش پرداخت</span><div class="method-chips">' + methods.map((m2) =>
    '<button type="button" class="mchip' + (method === m2 ? ' active' : '') + '" data-action="ei-method" data-value="' + m2 + '">' + m2 + '</button>').join('') + '</div></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>' + (isExp ? 'حساب مبدأ پرداخت' : 'حساب مقصد دریافت') + '</span><select id="ei-source" class="inp">' + eiSourceOptionsHTML(srcVal) + '</select></label>';
  h += '<label class="fld grow"><span>مبلغ * (' + esc((state.appearance || {}).currency || 'تومان') + ')</span><input id="ei-amount" class="inp" type="text" inputmode="numeric" required value="' + (editE ? faNum(editE.amount) : (draft.amount || '')) + '"></label>';
  h += '</div>';
  h += '<p class="muted tiny" id="ei-src-hint"' + (isAdjCat ? '' : ' style="display:none"') + '>این دسته «تعدیل انبار» است؛ مبلغ از موجودی کالا (۱۱۰۵) کسر می‌شود و حساب مبدأ بی‌اثر است.</p>';
  h += '<div id="ei-cheque-row" style="display:' + (method === 'چک' ? '' : 'none') + '"><div class="form-grid">';
  h += '<label class="fld"><span>شماره چک</span><input id="ei-chequeno" class="inp" dir="ltr" value="' + esc(editE ? (editE.chequeNumber || '') : (draft.chequeno || '')) + '" placeholder="شماره روی برگ چک"></label>';
  h += '<label class="fld grow"><span>صاحب چک پرداختی</span><input id="ei-owner" class="inp" value="' + esc(editE ? (editE.chequeOwner || '') : (draft.owner || '')) + '" placeholder="نام صاحب حساب/صادرکننده چک"></label>';
  h += '</div></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld grow"><span>شرح / توضیحات</span><input id="ei-title" class="inp" value="' + esc(editE ? (editE.title || '') : (draft.title || '')) + '" placeholder="' + (isExp ? 'مثلاً کرایه حمل کود به انبار' : 'مثلاً فروش ضایعات انبار') + '"></label>';
  h += '</div>';
  h += '<p class="muted tiny">در هزینه، مبلغ از «حساب مبدأ پرداخت» کسر و در درآمد، به «حساب مقصد» اضافه می‌شود؛ با روش چک، شماره و صاحب چک هم ثبت می‌شود. سند به صورت خودکار در دفتر روزنامه ثبت خواهد شد.</p>';
  h += '<div class="form-actions"><button class="btn ' + (isExp ? 'btn-primary' : 'btn-green') + '" type="submit">' + icon('save') + ' ' + (editE ? 'ذخیره تغییرات' : ('ثبت ' + (isExp ? 'هزینه' : 'درآمد'))) + '</button>';
  if (editE) h += '<button type="button" class="btn btn-danger" data-action="ei-del" data-id="' + editE.id + '">' + icon('trash') + ' حذف سند</button>';
  h += '</div>';
  h += '</form>';
  return h;
}
function bindExpenseIncome() {
  const f = $('#eiForm'); if (!f) return;
  const catSel = $('#ei-cat');
  const updHint = () => { const hint = $('#ei-src-hint'); if (!hint || !catSel) return; hint.style.display = (catSel.value === '5902' || catSel.value === '5903') ? '' : 'none'; };
  if (catSel) catSel.addEventListener('change', updHint);
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const amt = parseNum($('#ei-amount').value);
    if (amt <= 0) { toast('مبلغ را وارد کنید', 'error'); return; }
    const kind = f.dataset.kind || 'expense';
    const sel = $('#ei-cat');
    const code = sel.value;
    const opt = sel.options[sel.selectedIndex];
    const catName = opt ? (opt.dataset.name || opt.textContent.replace(/\s*\(\d+\)\s*$/, '').trim()) : '';
    const title = $('#ei-title').value.trim() || catName;
    const actChip = document.querySelector('#eiForm .mchip.active');
    const method = actChip ? actChip.dataset.value : (ui.eiMethod || 'نقد');
    const isCheque = method === 'چک';
    const data = {
      title, accountCode: code, amount: amt, method, kind,
      date: $('#ei-date').value || todayISO(),
      sourceAccount: ($('#ei-source') || {}).value || '',
      chequeNumber: isCheque ? ($('#ei-chequeno') || {}).value.trim() : '',
      chequeOwner: isCheque ? ($('#ei-owner') || {}).value.trim() : '',
    };
    const editId = f.dataset.editId;
    if (editId) {
      const ex = (state.expenses || []).find((x) => x.id === editId);
      if (!ex) return;
      data.adjustment = kind === 'expense' && code === '5903';
      updateExpenseIncome(ex, data);
      toast('سند به‌روز شد');
    } else if (kind === 'income') {
      recordIncome(data);
      toast('درآمد ثبت و سند آن در دفتر درج شد');
    } else {
      recordExpense(Object.assign({}, data, { adjustment: code === '5903' }));
      toast('هزینه ثبت و سند آن در دفتر درج شد');
    }
    ui.eiDraft = null; ui.eiKindEdited = false; ui.eiMethodEdited = false;
    location.hash = kind === 'expense' ? '#/cash' : '#/accounting';
    render();
  });
}
async function addCategoryPrompt() {
  const name = await promptDialog('افزودن دسته‌بندی', 'نام دسته‌بندی جدید', '');
  if (!name) return;
  const kind = ui.eiKind || 'expense';
  const isExp = kind === 'expense';
  const item = { name: name.trim(), code: isExp ? '5904' : '4201', kind };
  state.customCategories.push(item);
  saveState();
  toast('دسته‌بندی «' + item.name + '» افزوده شد');
  render();
}

/* ================= بانک‌ها ================= */
function viewBanks() {
  const balMap = accountBalances();
  const banks = state.banks || [];
  const total = banks.reduce((a, b) => a + balanceOf(b.code, balMap), 0);
  let h = backLink('#/accounting', 'بازگشت به حسابداری');
  h += pageHead('بانک‌ها و حساب‌های بانکی', 'هر بانک یک حساب معین در درخت دارد', '<button type="button" class="btn btn-primary btn-sm" data-action="bank-new-toggle">' + icon('plus') + ' حساب بانکی جدید</button>');
  h += '<section class="card bank-total"><div class="bank-total-tx"><span>مجموع موجودی بانک‌ها</span><strong>' + money(total) + '</strong></div></section>';
  if (!banks.length) {
    h += '<div class="empty"><span class="empty-ic">' + icon('landmark') + '</span><h3>حساب بانکی ثبت نشده</h3><p>با ثبت حساب بانکی، یک حساب معین در درخت حساب‌ها ساخته می‌شود و گردش آن قابل پیگیری خواهد بود.</p></div>';
  } else {
    h += '<div class="list-stack">' + banks.map((b) => {
      const bal = balanceOf(b.code, balMap);
      const lk = bankLogoKey(b);
      const cNo = b.cardNo ? fmtCardNo(b.cardNo) : '';
      const cExp = cardExpiryInfo(b.cardExpiry || '');

      return '<article class="card bank-card"><div class="bank-card-main">' + (lk ? '<img class="bank-card-logo" src="assets/banks/' + lk + '.jpg" alt="" loading="lazy" onerror="this.remove()">' : '<span class="mini-ic tone-blue">' + icon('landmark') + '</span>') + '<div><strong>' + esc(b.name || ('بانک ' + (b.bankName || ''))) + '</strong><small>' + esc(b.bankName || '') + (b.accountNo ? ' · شماره حساب ' + esc(b.accountNo) : '') + (cNo ? '<br>کارت <span dir="ltr" class="bank-card-no">' + esc(cNo) + '</span>' : '') + (cExp ? ' · انقضا ' + esc(cExp.text.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])) + (cExp.expired ? ' <span class="bank-exp-badge danger">منقضی شده</span>' : cExp.expiringSoon ? ' <span class="bank-exp-badge warn">رو به انقضا</span>' : '') : '') + ' · حساب معین <span class="code-chip">' + esc(b.code) + '</span></small></div></div><div class="bank-card-bal"><span>موجودی</span><strong class="' + (bal >= 0 ? 'text-green' : 'text-danger') + '">' + money(bal) + '</strong><button type="button" class="icon-btn" data-action="bank-edit" data-id="' + b.id + '" aria-label="ویرایش حساب بانکی" title="ویرایش">' + icon('pencil') + '</button><button type="button" class="icon-btn danger-ghost" data-action="bank-del" data-id="' + b.id + '" aria-label="حذف حساب بانکی" title="حذف">' + icon('trash') + '</button><a class="btn btn-ghost btn-sm" href="#/accounting/ledger/' + esc(b.code) + '">گردش حساب</a></div></article>';
    }).join('') + '</div>';
  }
  const pickerItems = BANKS_CATALOG.map((c) => '<button type="button" class="bank-pick" data-key="' + c.key + '" data-name="' + esc(c.name) + '"><img src="assets/banks/' + c.key + '.jpg" alt="" loading="lazy" onerror="this.remove()"><span>' + esc(c.name.replace(/^بانک /, '')) + '</span></button>').join('');
  h += '<form id="bankForm" class="card form-card bank-form" style="display:none"><h3 id="bankFormTitle">' + icon('landmark') + ' حساب بانکی جدید</h3>';
  h += '<div class="bank-picker"><div class="bank-picker-head"><span>انتخاب بانک از فهرست (' + BANKS_CATALOG.length + ' بانک)</span><input id="bk-filter" class="inp" type="text" placeholder="جستجوی نام بانک…" autocomplete="off"></div><div class="bank-picker-grid" id="bankPickerGrid">' + pickerItems + '</div><p class="muted tiny">برای انتخاب سریع روی بانک کلیک کنید؛ یا نام بانک را در فیلد زیر دستی بنویسید.</p></div>';
  h += '<div class="form-grid">';

  h += '<label class="fld"><span>نام بانک *</span><input id="bk-name" class="inp" required placeholder="مثلاً بانک کشاورزی"></label>';
  h += '<label class="fld"><span>عنوان حساب</span><input id="bk-title" class="inp" placeholder="حساب جاری شعبه مرکزی"></label>';
  h += '<label class="fld"><span>شماره حساب</span><input id="bk-no" class="inp" dir="ltr" placeholder="0100…"></label>';
  h += '<label class="fld"><span>شماره کارت</span><input id="bk-card" class="inp" dir="ltr" inputmode="numeric" autocomplete="off" placeholder="6037 9911 1234 5678"></label>';
  h += '<label class="fld"><span>تاریخ انقضای کارت</span><input id="bk-exp" class="inp" dir="ltr" inputmode="numeric" autocomplete="off" placeholder="1408/05"></label>';

  h += '<label class="fld" id="bk-opening-fld"><span>مانده اول دوره (تومان)</span><input id="bk-opening" class="inp" type="text" inputmode="numeric" placeholder="۰"></label>';
  h += '<label class="fld" id="bk-date-fld"><span>تاریخ افتتاح / مانده</span><input id="bk-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '</div><p class="muted tiny" id="bk-opening-note">با ثبت بانک، یک حساب معین جدید (1102x) در درخت حساب‌ها ساخته می‌شود و مانده اول دوره آن از حساب «مانده افتتاحیه» (3104) تأمین می‌گردد.</p>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' <span id="bankFormSubmitTx">ساخت حساب بانکی</span></button><button type="button" class="btn btn-ghost" id="bankEditCancel" data-action="bank-edit-cancel" style="display:none">انصراف از ویرایش</button></div></form>';
  return h;
}
function bankPickerSync(key, name) {
  const grid = $('#bankPickerGrid'); if (!grid) return;
  let k = key || '';
  if (!k && name) k = (bankCatalogMatch(name) || {}).key || '';
  grid.querySelectorAll('.bank-pick').forEach((b) => b.classList.toggle('sel', b.dataset.key === k));
}
function bankPickerClear() {
  const grid = $('#bankPickerGrid'); if (!grid) return;
  grid.querySelectorAll('.bank-pick').forEach((b) => { b.classList.remove('sel'); b.style.display = ''; });
  const flt = $('#bk-filter'); if (flt) flt.value = '';
}
function bankFormSetEdit(id) {

  const bank = (state.banks || []).find((b) => b.id === id);
  const f = $('#bankForm');
  if (!bank || !f) return;
  f.dataset.editId = bank.id;
  $('#bk-name').value = bank.bankName || '';
  $('#bk-title').value = bank.name || '';
  $('#bk-no').value = bank.accountNo || '';
  $('#bk-card').value = bank.cardNo ? fmtCardNo(bank.cardNo) : '';
  $('#bk-exp').value = bank.cardExpiry || '';

  const t = $('#bankFormTitle'); if (t) t.innerHTML = icon('landmark') + ' ویرایش حساب بانکی';
  const st = $('#bankFormSubmitTx'); if (st) st.textContent = 'ذخیره تغییرات';
  const of = $('#bk-opening-fld'); if (of) of.style.display = 'none';
  const df = $('#bk-date-fld'); if (df) df.style.display = 'none';
  const note = $('#bk-opening-note'); if (note) note.style.display = 'none';
  const cancel = $('#bankEditCancel'); if (cancel) cancel.style.display = '';
  f.style.display = '';
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  f.dataset.logoKey = bank.logoKey || ((bankCatalogMatch(bank.bankName || '') || {}).key || '');
  bankPickerSync(f.dataset.logoKey, bank.bankName || '');
  const ni = $('#bk-name'); if (ni) ni.focus();

}
function bankFormReset() {
  const f = $('#bankForm');
  if (!f) return;
  f.reset();
  f.dataset.editId = '';
  f.dataset.logoKey = '';
  bankPickerClear();

  const d = $('#bk-date'); if (d) d.value = todayISO();
  const t = $('#bankFormTitle'); if (t) t.innerHTML = icon('landmark') + ' حساب بانکی جدید';
  const st = $('#bankFormSubmitTx'); if (st) st.textContent = 'ساخت حساب بانکی';
  const of = $('#bk-opening-fld'); if (of) of.style.display = '';
  const df = $('#bk-date-fld'); if (df) df.style.display = '';
  const note = $('#bk-opening-note'); if (note) note.style.display = '';
  const cancel = $('#bankEditCancel'); if (cancel) cancel.style.display = 'none';
}
function bindBanks() {
  const f = $('#bankForm'); if (!f) return;
  const grid = $('#bankPickerGrid');
  if (grid) grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.bank-pick');
    if (!btn) return;
    $('#bk-name').value = btn.dataset.name;
    f.dataset.logoKey = btn.dataset.key;
    bankPickerSync(btn.dataset.key, btn.dataset.name);
    const ti = $('#bk-title');
    if (ti && !ti.value.trim()) ti.value = 'حساب ' + btn.dataset.name.replace(/^بانک /, '');
  });
  const flt = $('#bk-filter');
  if (flt) flt.addEventListener('input', () => {
    const q = normalizeBankName(flt.value);
    grid.querySelectorAll('.bank-pick').forEach((b) => { b.style.display = (!q || normalizeBankName(b.dataset.name).includes(q)) ? '' : 'none'; });
  });
  const nm = $('#bk-name');
  if (nm) nm.addEventListener('input', () => {
    const m = bankCatalogMatch(nm.value);
    f.dataset.logoKey = m ? m.key : '';
    bankPickerSync(f.dataset.logoKey, nm.value);
  });
  const cardInp = $('#bk-card');
  if (cardInp) cardInp.addEventListener('input', () => { cardInp.value = fmtCardNo(cardInp.value); });
  const expInp = $('#bk-exp');
  if (expInp) expInp.addEventListener('input', () => {
    const raw = expInp.value;
    const d = toEnDigits(raw).replace(/[^0-9]/g, '').slice(0, 6);
    if (raw.indexOf('/') === 2 && d.length <= 4) expInp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
    else expInp.value = d.length > 4 ? d.slice(0, 4) + '/' + d.slice(4) : d;
  });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const bankName = $('#bk-name').value.trim();
    if (!bankName) { toast('نام بانک را وارد کنید', 'error'); return; }
    if (f.dataset.editId) {
      updateBank(f.dataset.editId, {
        name: $('#bk-title').value.trim() || ('حساب ' + bankName),
        bankName, accountNo: toEnDigits($('#bk-no').value.trim()), logoKey: f.dataset.logoKey || '',
        cardNo: $('#bk-card').value, cardExpiry: $('#bk-exp').value,
      });


      toast('حساب بانکی «' + bankName + '» به‌روز شد');
      bankFormReset();
      render();
      return;
    }
    const b = createBank({
      name: $('#bk-title').value.trim() || ('حساب ' + bankName),
      bankName, accountNo: toEnDigits($('#bk-no').value.trim()), logoKey: f.dataset.logoKey || '',
      cardNo: $('#bk-card').value, cardExpiry: $('#bk-exp').value,
      opening: parseNum($('#bk-opening').value), date: $('#bk-date').value || todayISO(),


    });
    toast('حساب بانکی «' + bankName + '» با کد ' + b.code + ' ساخته شد');
    render();
  });
}

/* ================= بستن صندوق ================= */
function viewCashClosing() {
  const balMap = accountBalances();
  const book = balanceOf('1101', balMap);
  const closings = (state.cashClosings || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  let h = '<nav class="crumbs"><a href="#/accounting">حسابداری</a> ' + icon('chevL') + ' <span>بستن صندوق</span></nav>';
  h += pageHead('بستن صندوق', 'تطبیق موجودی شمارش‌شده با دفتر', '<a class="btn btn-ghost btn-sm" href="#/accounting/ledger/1101">' + icon('book') + ' دفتر صندوق</a>');
  h += '<form id="cashCloseForm" class="card form-card"><h3>' + icon('wallet') + ' بستن صندوق روزانه</h3>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>تاریخ</span><input id="cc-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld"><span>مبلغ شمارش‌شده (تومان) *</span><input id="cc-counted" class="inp" type="text" inputmode="numeric" required></label>';
  h += '<label class="fld"><span>مانده دفتری صندوق (1101)</span><input class="inp" type="text" disabled value="' + faNum(book) + '"></label>';
  h += '</div>';
  h += '<p class="muted tiny">اگر مبلغ شمارش‌شده با مانده دفتری فرق کند، کسری به «سایر هزینه‌ها» (5904) و اضافی به «سایر درآمدها» (4201) سند زده می‌شود تا دفتر با صندوق یکی شود.</p>';
  h += '<div class="form-actions"><button class="btn btn-green" type="submit">' + icon('checkSquare') + ' ثبت تطابق</button></div></form>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' سابقه تطابق صندوق</h3></div>';
  if (!closings.length) h += emptyStatePlain('هنوز تطابقی ثبت نشده است');
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>تاریخ</th><th>شمارش‌شده</th><th>دفتری</th><th>اختلاف</th></tr></thead><tbody>';
    closings.forEach((c2) => {
      h += '<tr><td>' + fmtDate(c2.date) + '</td><td>' + money(c2.counted) + '</td><td>' + money(c2.book) + '</td><td class="' + (c2.diff < 0 ? 'text-danger' : c2.diff > 0 ? 'text-green' : 'text-green') + '">' + (c2.diff === 0 ? '✓ بدون اختلاف' : (c2.diff < 0 ? 'کسری ' : 'اضافی ') + money(Math.abs(c2.diff))) + '</td></tr>';
    });
    h += '</tbody></table></div>';
  }
  h += '</section>';
  return h;
}
function bindCashClosing() {
  const f = $('#cashCloseForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const counted = parseNum($('#cc-counted').value);
    const rec = applyCashClose($('#cc-date').value || todayISO(), counted);
    if (rec.diff === 0) toast('صندوق با دفتر تطابق دارد ✓');
    else if (rec.diff < 0) toast('کسری صندوق ' + money(-rec.diff) + ' ثبت شد');
    else toast('اضافی صندوق ' + money(rec.diff) + ' ثبت شد');
    render();
  });
}

/* ================= گزارش‌های حسابداری ================= */
function viewAccReports() {
  if (!ui.accReportsInit) { ui.financeReport = 'trial'; ui.accReportsInit = true; }
  if (!ui.accPresetInit) { ui.reportPreset = 'thisMonth'; ui.accPresetInit = true; }
  const presets = [['today', 'امروز'], ['thisMonth', 'این ماه'], ['3m', 'سه ماه اخیر'], ['thisYear', 'امسال'], ['all', 'همه'], ['custom', 'بازه دلخواه']];
  let h = backLink('#/accounting', 'بازگشت به حسابداری');
  h += pageHead('گزارش‌های حسابداری', 'تراز، سود و زیان، نقدینگی، سنی مطالبات');
  h += '<div class="chips scroll-chips acc-subtabs">';
  h += '<a class="chip" href="#/accounting/subsidiary">' + icon('layers') + ' تفصیلی</a>';
  h += '<a class="chip" href="#/accounting/voucher">' + icon('docPlus') + ' ثبت سند</a>';
  h += '<a class="chip" href="#/accounting/ei">' + icon('receipt') + ' ثبت هزینه‌درآمد</a>';
  h += '<a class="chip" href="#/accounting/banks">' + icon('landmark') + ' بانک‌ها</a>';
  h += '<a class="chip" href="#/accounting/cash-close">' + icon('wallet') + ' بستن صندوق</a>';
  h += '<a class="chip" href="#/accounting/assets">' + icon('landmark') + ' دارایی ثابت</a>';
  h += '<a class="chip" href="#/accounting/opening">' + icon('docPlus') + ' سند افتتاحیه</a>';
  h += '<button type="button" class="btn btn-ghost btn-sm" data-action="close-fiscal">' + icon('lock') + ' بستن سال مالی</button>';
  h += '</div>';
  h += '<div class="finance-grid acc-fin-grid">';
  const fin = [
    ['trial', 'تراز آزمایشی', 'کنترل توازن دفاتر', 'scale'],
    ['balance', 'ترازنامه', 'دارایی = بدهی + سرمایه', 'landmark'],
    ['profit', 'سود و زیان', 'درآمد منهای هزینه', 'trendDown'],
    ['cashflow', 'گردش نقدینگی', 'ورودی و خروجی نقد', 'droplet'],
    ['aging', 'سنی مطالبات', 'قدمت طلب‌ها', 'clock'],
    ['vatsales', 'مالیات فروش', 'مالیات وصولی فاکتورها', 'percent'],
    ['vat', 'ارزش افزوده', 'خرید، فروش و تهاتر', 'receipt'],
    ['ratios', 'نسبت‌های مالی', 'نقدینگی و سودآوری', 'chart'],
  ];
  fin.forEach((f) => {
    const active = ui.financeReport === f[0];
    h += '<button type="button" class="finance-card' + (active ? ' active' : '') + '" data-action="finance-report" data-value="' + f[0] + '"><span class="finance-ic tone-' + (active ? 'green' : 'gray') + '">' + icon(f[3]) + '</span><span><strong>' + f[1] + '</strong><small>' + f[2] + '</small></span>' + (active ? icon('checkCircle') : '') + '</button>';
  });
  h += '</div>';
  h += '<section class="card acc-range-card"><h3 class="card-title">' + icon('calendar') + ' بازه گزارش: ' + esc(rangeLabel(ui.reportPreset)) + '</h3>';
  h += '<div class="chips scroll-chips">' + presets.map((p) => '<button type="button" class="chip' + (ui.reportPreset === p[0] ? ' active' : '') + '" data-action="preset" data-value="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
  if (ui.reportPreset === 'custom') {
    h += '<form id="customRangeForm2" class="inline-form"><label class="fld"><span>از تاریخ</span><input id="cr2-from" class="inp" type="date" value="' + esc(ui.customFrom) + '"></label><label class="fld"><span>تا تاریخ</span><input id="cr2-to" class="inp" type="date" value="' + esc(ui.customTo) + '"></label><button class="btn btn-primary" type="submit">اعمال بازه</button></form>';
  }
  h += '<div class="export-row no-print"><button class="btn btn-ghost" data-action="print-page">' + icon('printer') + ' چاپ</button><button class="btn btn-ghost" data-action="print-page">' + icon('doc') + ' PDF</button><button class="btn btn-ghost" data-action="export-report" data-kind="' + esc(ui.financeReport) + '">' + icon('download') + ' Excel</button></div>';
  h += '</section>';
  h += '<div id="financePanel">' + financePanelHTML() + '</div>';
  return h;
}
function bindAccReports() {
  const f = $('#customRangeForm2');
  if (f) f.addEventListener('submit', (e) => { e.preventDefault(); ui.customFrom = $('#cr2-from').value; ui.customTo = $('#cr2-to').value; render(); });
}

/* ================= برگشت از خرید ================= */
function purchaseReturnAlready(purchaseId) {
  const map = {};
  (state.purchaseReturns || []).filter((x) => x.purchaseId === purchaseId).forEach((x) => {
    x.items.forEach((i) => { const k = i.itemIndex !== undefined ? i.itemIndex : i.productId; map[k] = (map[k] || 0) + i.qty; });
  });
  return map;
}
function viewPurchaseReturnForm(purchaseId) {
  const p = state.purchases.find((x) => x.id === purchaseId);
  if (!p) return emptyState('truck', 'خرید یافت نشد', 'این خرید وجود ندارد.');
  const sup = (findSupplier(p.supplierId) || {}).name || '';
  const already = purchaseReturnAlready(p.id);
  let h = backLink('#/purchases/' + p.id, 'بازگشت به فاکتور خرید');
  h += pageHead('ثبت برگشت از خرید', esc(sup) + ' — فاکتور خرید ' + esc(p.number) + ' · ' + fmtDate(p.date));
  h += '<form id="purchaseReturnForm" class="card form-card" data-purchase="' + p.id + '">';
  h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>خریدشده</th><th>برگشتی قبلی</th><th>قیمت خرید</th><th>تعداد برگشت</th></tr></thead><tbody>';
  p.items.forEach((i, idx) => {
    const prev = already[idx] !== undefined ? already[idx] : (already[i.productId] || 0);
    const remain = Math.max(i.qty - prev, 0);
    h += '<tr><td><strong>' + esc(i.name) + '</strong><small class="cell-sub">' + esc(i.unit || '') + ' · بچ ' + esc(i.batchNo || '—') + '</small></td>' +
      '<td>' + faNum(i.qty) + '</td><td>' + faNum(prev) + '</td><td>' + money(i.unitPrice) + '</td>' +
      '<td><input class="inp ret-qty" type="text" inputmode="numeric" data-index="' + idx + '" data-max="' + remain + '" placeholder="۰" value=""></td></tr>';
  });
  h += '</tbody></table></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>مبلغ استرداد نقدی (تومان)</span><input id="pr-refund" class="inp" type="text" inputmode="numeric" placeholder="۰"></label>';
  h += '<label class="fld"><span>روش استرداد</span><select id="pr-method" class="inp"><option>نقد</option><option>کارت</option><option>حواله</option></select></label>';
  h += '<label class="fld"><span>تاریخ برگشت</span><input id="pr-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld"><span>دلیل مرجوعی</span><select id="pr-reason" class="inp"><option>آسیب‌دیده</option><option>تاریخ‌گذشته</option><option>کالای اشتباه</option><option>کیفیت نامناسب</option><option>مازاد بر نیاز</option><option>سایر</option></select></label>';
  h += '<label class="fld grow"><span>علت / توضیحات</span><input id="pr-note" class="inp" placeholder="مثلاً آسیب‌دیدگی هنگام حمل"></label>';
  h += '</div>';
  h += '<p class="muted tiny">برگشت از خرید موجودی بچ را کم، بدهی به تأمین‌کننده را کسر و اعتبار مالیاتی خرید را برمی‌گرداند؛ استرداد وجه (اگر وارد شود) جداگانه نقد/بانک می‌نشیند.</p>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('undo') + ' ثبت برگشت از خرید</button></div></form>';
  const prevs = (state.purchaseReturns || []).filter((x) => x.purchaseId === p.id);
  if (prevs.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('undo') + ' برگشت‌های قبلی این خرید</h3></div><ul class="mini-list">' +
      prevs.slice().sort((a, b) => b.date.localeCompare(a.date)).map((x) =>
        '<li><span class="mini-ic tone-amber">' + icon('undo') + '</span><span><strong>' + esc(x.number) + ' — ' + money(x.total) + '</strong><small>' + fmtDate(x.date) + (x.note ? ' · ' + esc(x.note) : '') + '</small></span></li>').join('') + '</ul></section>';
  }
  return h;
}
function bindPurchaseReturnForm() {
  const f = $('#purchaseReturnForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = state.purchases.find((x) => x.id === f.dataset.purchase);
    if (!p) return;
    const items = [];
    $$('.ret-qty').forEach((inp) => {
      const q = parseNum(inp.value);
      if (q > 0) items.push({ index: +inp.dataset.index, qty: q });
    });
    if (!items.length) { toast('برای حداقل یک قلم، تعداد برگشتی وارد کنید', 'error'); return; }
    try {
      const rec = createPurchaseReturn(p, items, {
        date: $('#pr-date').value || todayISO(),
        refund: parseNum($('#pr-refund').value),
        refundMethod: $('#pr-method').value,
        note: $('#pr-note').value.trim(), reason: ($('#pr-reason') || {}).value || 'سایر',
      });
      toast('برگشت از خرید ' + rec.number + ' به مبلغ ' + money(rec.total) + ' ثبت شد');
      location.hash = '#/purchases/' + p.id;
      render();
    } catch (err) { toast(err.message, 'error'); }
  });
}

/* ================= دارایی‌های ثابت و استهلاک (پیشرفته) ================= */
function viewFixedAssets() {
  const list = state.assets || [];
  const totalCost = list.reduce((a, x) => a + (x.cost || 0), 0);
  const totalAcc = list.reduce((a, x) => a + (x.accumulated || 0), 0);
  let h = backLink('#/accounting', 'حسابداری');
  h += accTabsHTML('assets');
  h += accHeadHTML('دارایی‌های ثابت و استهلاک', 'استهلاک خط مستقیم دوره‌ای؛ بدهکار ۵۹۰۱ هزینه استهلاک، بستانکار ۱۲۰۳ استهلاک انباشته');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('landmark', 'بهای تمام‌شده دارایی‌ها', money(totalCost), 'blue', faNum(list.length) + ' قلم دارایی');
  h += statCard('trendDown', 'استهلاک انباشته', money(totalAcc), 'red', 'حساب ۱۲۰۳');
  h += statCard('wallet', 'ارزش دفتری خالص', money(totalCost - totalAcc), 'green', 'بها منهای استهلاک انباشته');
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('landmark') + ' دفتر دارایی‌ها</h3><button type="button" class="btn btn-primary btn-sm" data-action="run-depreciation">' + icon('calendar') + ' ثبت استهلاک این دوره</button></div>';
  if (!list.length) h += '<p class="muted pad">دارایی ثابتی ثبت نشده است.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>دارایی</th><th>بهای تمام‌شده</th><th>عمر مفید (ماه)</th><th>استهلاک انباشته</th><th>ارزش دفتری</th><th>وضعیت</th></tr></thead><tbody>';
    list.forEach((a) => {
      const life = Math.max(1, a.lifeMonths || 60);
      const done = Math.min(a.monthsDone || 0, life);
      const pctDone = Math.round(done / life * 100);
      const book = (a.cost || 0) - (a.accumulated || 0);
      const meta = accMeta(a.code);
      h += '<tr><td><strong>' + esc(a.name) + '</strong><small class="cell-sub">حساب ' + esc(a.code) + ' — ' + esc(meta ? meta.name : '') + (a.startDate ? ' · از ' + fmtDate(a.startDate) : '') + '</small></td>' +
        '<td>' + money(a.cost) + '</td>' +
        '<td>' + faNum(done) + ' از ' + faNum(life) + '<div class="mini-progress" style="margin-top:4px"><span style="width:' + pctDone + '%"></span></div></td>' +
        '<td>' + money(a.accumulated || 0) + '</td><td class="num">' + money(book) + '</td>' +
        '<td>' + (done >= life ? badge('مستهلک کامل', 'b-gray') : badge('فعال', 'b-green')) + '</td></tr>';
    });
    h += '</tbody></table></div>';
  }
  h += '<p class="muted tiny pad">ماهانه به‌اندازه (بهای تمام‌شده ÷ عمر مفید) استهلاک ثبت می‌شود؛ دارایی مستهلک‌کامل خودکار رد می‌شود. آخرین استهلاک: ' + (list.some((a) => a.lastDep) ? fmtDate(list.map((a) => a.lastDep || '').sort().pop()) : '—') + '</p></section>';
  return h;
}

/* ================= سند افتتاحیه (پیشرفته) ================= */
function openingRowHTML() {
  const codes = Object.keys(ACCOUNTS).filter((c) => /^[123]/.test(c)).concat(Object.keys(state.customAccounts || {}));
  return '<div class="item-row" data-row>' +
    '<button type="button" class="icon-btn danger-ghost" data-action="remove-opening-row" title="حذف ردیف">' + icon('trash') + '</button>' +
    '<label class="fld grow"><span>حساب *</span><select class="inp op-code">' + codes.map((c) => '<option value="' + c + '">' + c + ' — ' + esc((accMeta(c) || {}).name || '') + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>مبلغ (تومان) *</span><input class="inp op-amount" type="text" inputmode="numeric" required></label>' +
    '<label class="fld"><span>ماهیت مانده</span><select class="inp op-side"><option value="debit">بدهکار</option><option value="credit">بستانکار</option></select></label></div>';
}
function viewOpening() {
  const bals = accountBalances();
  const b3104 = bals['3104'] ? bals['3104'].balance : 0;
  let h = backLink('#/accounting', 'حسابداری');
  h += accTabsHTML('opening');
  h += accHeadHTML('سند افتتاحیه', 'ثبت مانده‌های اول دوره؛ اختلاف دو طرف به‌صورت خودکار روی حساب ۳۱۰۴ (مانده افتتاحیه) می‌نشیند');
  h += '<div class="note-box">' + icon('doc') + '<span>مانده فعلی حساب ۳۱۰۴: <strong>' + money(Math.abs(b3104)) + '</strong> ' + (b3104 > 0 ? 'بدهکار' : b3104 < 0 ? 'بستانکار' : 'صفر') + '. برای شروع سال مالی، مانده هر حساب ترازنامه (گروه‌های ۱، ۲ و ۳) را با ماهیتش وارد کنید.</span></div>';
  h += '<form id="openingForm" class="card form-card">';
  h += '<div class="form-grid"><label class="fld"><span>تاریخ سند *</span><input id="op-date" class="inp" type="date" value="' + todayISO() + '" required></label></div>';
  h += '<div id="openingRows">' + openingRowHTML() + openingRowHTML() + openingRowHTML() + '</div>';
  h += '<button type="button" class="btn btn-ghost" id="addOpeningRow">' + icon('plus') + ' افزودن ردیف</button>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('check') + ' ثبت سند افتتاحیه</button></div></form>';
  return h;
}
function bindOpening() {
  const form = $('#openingForm'); if (!form) return;
  $('#addOpeningRow').addEventListener('click', () => $('#openingRows').insertAdjacentHTML('beforeend', openingRowHTML()));
  $('#openingRows').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-opening-row"]');
    if (btn) { const rows = $$('#openingRows [data-row]'); if (rows.length > 1) btn.closest('[data-row]').remove(); else toast('حداقل یک ردیف لازم است', 'error'); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const entries = [];
    $$('#openingRows [data-row]').forEach((row) => {
      const amt = parseNum($('.op-amount', row).value);
      if (amt > 0) entries.push({ code: $('.op-code', row).value, amount: amt, side: $('.op-side', row).value });
    });
    if (!entries.length) { toast('حداقل یک ردیف با مبلغ وارد کنید', 'error'); return; }
    const r = postOpeningVoucher($('#op-date').value || todayISO(), entries);
    toast('سند افتتاحیه با ' + faNum(r ? r.lines : 0) + ' ردیف ثبت شد');
    location.hash = '#/accounting/journal';
    render();
  });
}
