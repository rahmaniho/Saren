/* Saren — نماها: داشبورد، فروش، کالاها، مشتریان، خرید */
'use strict';

/* وضعیت موقت رابط کاربری */
const ui = {
  salesFilter: 'همه', salesQuery: '',
  productCat: 'همه', productQuery: '',
  customerType: 'همه', customerQuery: '',
  reportPreset: 'thisMonth', reportTab: 'overview', financeReport: 'trial',
  customFrom: '', customTo: '', drillAccount: '',
  importKind: 'کالاها', importRows: null, importFileName: '',
  preselectCustomer: '', preselectProduct: '', preselectSupplier: '',
  preselectInst: null, preselectPurchaseItems: null,
  dashPreset: 'thisMonth', dashMoreOpen: false,
};

/* ---------- کامپوننت‌های مشترک ---------- */
function pageHead(title, sub, actions) {
  return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (actions ? '<div class="head-actions">' + actions + '</div>' : '') + '</div>';
}
function emptyState(iconName, title, desc, action) {
  return '<div class="empty"><span class="empty-ic">' + icon(iconName) + '</span><h3>' + esc(title) + '</h3><p>' + esc(desc) + '</p>' + (action || '') + '</div>';
}
function badge(text, cls) { return '<span class="badge ' + (cls || 'b-gray') + '">' + esc(text) + '</span>'; }
function backLink(href, label) { return '<a class="back-link" href="' + href + '">' + icon('back') + esc(label) + '</a>'; }
function toneBadgeForStatus(s) {
  if (s.kind === 'return') return badge('برگشت از فروش', 'b-red');
  if (s.status === 'پیش‌فاکتور') return badge('پیش‌فاکتور', 'b-amber');
  const rem = saleRemaining(s);
  if (rem <= 0) return badge('تسویه‌شده', 'b-green');
  if (salePaid(s.id) > 0) return badge('پرداخت جزئی', 'b-blue');
  return badge('نسیه', 'b-amber');
}
function chipsHTML(items, active, group) {
  return '<div class="chips">' + items.map((it) => '<button type="button" class="chip' + (it === active ? ' active' : '') + '" data-action="chip" data-group="' + group + '" data-value="' + esc(it) + '">' + esc(it) + '</button>').join('') + '</div>';
}
function statCard(ic, label, value, tone, sub) {
  return '<div class="stat-card tone-' + tone + '"><span class="stat-ic">' + icon(ic) + '</span><span class="stat-label">' + esc(label) + '</span><strong class="stat-value">' + value + '</strong>' + (sub ? '<span class="stat-sub">' + sub + '</span>' : '') + '</div>';
}
function categoryIcon(cat) { return cat === 'سم' ? 'flask' : cat === 'بذر' ? 'wheat' : cat === 'کود' ? 'leaf' : 'box'; }
function categoryTone(cat) { return cat === 'سم' ? 'amber' : cat === 'بذر' ? 'yellow' : cat === 'کود' ? 'green' : 'gray'; }
function customerTypeIcon(t) { return t === 'فروشگاه' ? 'store' : t === 'تعاونی' ? 'users' : t === 'تأمین‌کننده' ? 'truck' : 'user'; }

/* آمار یک بازه از روی فاکتورهای تأییدشده */
function periodStats(preset, custom) {
  const salesIn = state.sales.filter((s) => s.status === 'تأییدشده' && inRange(s.date, preset, custom));
  const normals = salesIn.filter((s) => s.kind === 'sale');
  const returns = salesIn.filter((s) => s.kind === 'return');
  const sumRev = (arr) => arr.reduce((a, s) => a + saleCalc(s).revenue, 0);
  const grossRev = sumRev(normals), retRev = sumRev(returns);
  const cogs = normals.reduce((a, s) => a + saleCogs(s), 0) - returns.reduce((a, s) => a + saleCogs(s), 0);
  const netRev = grossRev - retRev;
  const grossProfit = netRev - cogs;
  const purchasesIn = state.purchases.filter((p) => inRange(p.date, preset, custom));
  const purchasesTotal = purchasesIn.reduce((a, p) => a + purchaseCalc(p).total, 0);
  const expensesIn = state.expenses.filter((e) => inRange(e.date, preset, custom));
  const expensesTotal = expensesIn.reduce((a, e) => a + e.amount, 0);
  return {
    normals, returns, grossRev, retRev, netRev, cogs, grossProfit,
    margin: netRev > 0 ? (grossProfit / netRev) * 100 : 0,
    count: normals.length, returnCount: returns.length,
    returnRate: grossRev > 0 ? (retRev / grossRev) * 100 : 0,
    avgInvoice: normals.length ? netRev / normals.length : 0,
    vatSales: normals.reduce((a, s) => a + saleCalc(s).vat, 0) - returns.reduce((a, s) => a + saleCalc(s).vat, 0),
    purchasesIn, purchasesTotal, purchasesCount: purchasesIn.length,
    vatBuy: purchasesIn.reduce((a, p) => a + purchaseCalc(p).vat, 0),
    expensesIn, expensesTotal,
  };
}

/* ================= داشبورد ================= */
function jalaliMonthRanges6() {
  const months = [];
  const cur = jalaliParts(todayISO());
  for (let k = 5; k >= 0; k--) {
    let jy = cur.jy, jm = cur.jm - k;
    while (jm <= 0) { jm += 12; jy -= 1; }
    let d = todayISO();
    for (let i = 0; i < 220; i++) {
      const pp = jalaliParts(d);
      if (pp.jy === jy && pp.jm === jm && pp.jd === 1) break;
      const diff = (pp.jy - jy) * 12 + (pp.jm - jm);
      if (diff > 0) d = addDaysISO(-1, d);
      else if (diff < 0) d = addDaysISO(1, d);
      else if (pp.jd > 1) d = addDaysISO(-1, d);
      else break;
    }
    let last = d;
    for (let i = 0; i < 32; i++) { const nx = addDaysISO(1, last); const pp = jalaliParts(nx); if (pp.jm !== jm || pp.jy !== jy) break; last = nx; }
    months.push({ jy, jm, label: MONTH_NAMES_J[jm - 1], from: d, to: last });
  }
  return months;
}
function dashPresetDefs() {
  return [['today', 'امروز'], ['7d', '۷ روز اخیر'], ['30d', '۳۰ روز اخیر'], ['thisMonth', 'این ماه']];
}
function dashRange(preset) {
  const rd = rangeDates(preset, {});
  const len = Math.max(0, Math.round((Date.parse(rd.to) - Date.parse(rd.from)) / 86400000));
  const prevTo = addDaysISO(-1, rd.from);
  const prevFrom = addDaysISO(-len, prevTo);
  return { from: rd.from, to: rd.to, prevFrom, prevTo };
}
function faDecStr(n) {
  return String(n).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]).replace('.', '٫');
}
function dashDelta(cur, prev, goodWhenUp) {
  if (!prev) return '<span class="kpi-delta neutral">—</span>';
  const pct = Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
  const up = pct >= 0;
  const cls = pct === 0 ? 'neutral' : (up === !!goodWhenUp ? 'up' : 'down');
  return '<span class="kpi-delta ' + cls + '">' + (up ? '▲' : '▼') + ' ' + faDecStr(Math.abs(pct)) + '٪</span>';
}
function dashSparklineHTML(vals) {
  const clean = (vals || []).filter((v) => typeof v === 'number' && !isNaN(v));
  if (clean.length < 2) return '';
  const max = Math.max.apply(null, clean), min = Math.min.apply(null, clean);
  const range = (max - min) || 1;
  const W = 100, H = 28, pad = 3;
  const pts = clean.map((v, i) => {
    const x = pad + i * (W - 2 * pad) / (clean.length - 1);
    const y = H - pad - ((v - min) / range) * (H - 2 * pad);
    return x.toFixed(1) + ',' + y.toFixed(1);
  }).join(' ');
  return '<svg class="bento-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function dashBentoKpisHTML() {
  const preset = ui.dashPreset || 'thisMonth';
  const R = dashRange(preset);
  const cur = periodStats('custom', { from: R.from, to: R.to });
  const prev = periodStats('custom', { from: R.prevFrom, to: R.prevTo });
  const t = todayISO(), yest = addDaysISO(-1);
  const salesToday = periodStats('custom', { from: t, to: t });
  const salesYest = periodStats('custom', { from: yest, to: yest });
  const months6 = jalaliMonthRanges6();
  const monthNow = periodStats('custom', { from: months6[5].from, to: months6[5].to });
  const monthPrev = periodStats('custom', { from: months6[4].from, to: months6[4].to });
  const buysBetween = (from, to) => state.purchases.filter((p) => p.date >= from && p.date <= to);
  const buysToday = buysBetween(t, t), buysYest = buysBetween(yest, yest);
  const buySum = (arr) => arr.reduce((a, p) => a + purchaseCalc(p).total, 0);
  const balMap = accountBalances();
  const cash = balanceOf('1101', balMap) + balanceOf('1102', balMap);
  const stockVal = state.products.reduce((a, p2) => a + batchCostValue(p2), 0);
  const debtors = state.customers.filter((c) => customerBalance(c.id) > 0).length;
  const curLabel = (dashPresetDefs().find((p) => p[0] === preset) || [])[1] || '';
  const mSeries = dashMonthlySeries();
  const daily14 = [], buys14 = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDaysISO(-i);
    daily14.push(state.sales.filter((s) => s.status === 'تأییدشده' && s.date === d).reduce((a, s) => a + (s.kind === 'return' ? -saleCalc(s).revenue : saleCalc(s).revenue), 0));
    buys14.push(buySum(buysBetween(d, d)));
  }
  const sparkSalesDay = dashSparklineHTML(daily14);
  const sparkSalesMonth = dashSparklineHTML(mSeries.map((x) => x.sales));
  const sparkBuysDay = dashSparklineHTML(buys14);
  const sparkGross = dashSparklineHTML(mSeries.map((x) => x.gross));
  const card = (ic, tone, label, value, deltaHtml, sub, href, spark) =>
    '<a class="bento-kpi tone-' + tone + '" href="' + href + '"><span class="bento-ic tone-' + tone + '">' + icon(ic) + '</span><span class="bento-main"><span class="bento-label">' + label + '</span><strong class="bento-value" title="' + money(value) + '">' + money(value) + '</strong><span class="bento-sub">' + (deltaHtml || '') + '<small>' + sub + '</small></span>' + (spark || '') + '</span></a>';
  return '<div class="bento-grid">' +
    card('trend', 'green', 'فروش امروز', salesToday.netRev, dashDelta(salesToday.netRev, salesYest.netRev, true), faNum(salesToday.count) + ' فاکتور · دلتا از دیروز', '#/sales', sparkSalesDay) +
    card('chart', 'blue', 'فروش این ماه', monthNow.netRev, dashDelta(monthNow.netRev, monthPrev.netRev, true), faNum(monthNow.count) + ' فاکتور · دلتا از ماه قبل', '#/sales', sparkSalesMonth) +
    card('truck', 'amber', 'خرید امروز', buySum(buysToday), dashDelta(buySum(buysToday), buySum(buysYest), false), faNum(buysToday.length) + ' سفارش · دلتا از دیروز', '#/purchases', sparkBuysDay) +
    card('wallet', 'purple', 'سود ناخالص ' + curLabel, cur.grossProfit, dashDelta(cur.grossProfit, prev.grossProfit, true), 'حاشیه سود ' + faNum(Math.round(cur.margin)) + '٪', '#/reports', sparkGross) +
    card('users', 'red', 'مطالبات مشتریان', totalCustomerDebt(), '', faNum(debtors) + ' مشتری بدهکار', '#/customers') +
    card('truck', 'amber', 'بدهی تأمین‌کنندگان', totalSupplierDebt(), '', faNum(state.suppliers.length) + ' تأمین‌کننده', '#/suppliers') +
    card('box', 'purple', 'ارزش موجودی انبار', stockVal, '', faNum(state.products.length) + ' قلم کالا', '#/products') +
    card('wallet', 'green', 'نقد و بانک', cash, '', 'صندوق ' + money(balanceOf('1101', balMap)) + ' + بانک ' + money(balanceOf('1102', balMap)), '#/cash') +
    '</div>';
}
function dashDailyChartHTML(preset) {
  const R = dashRange(preset);
  let days = [];
  let d = R.from, guard = 0;
  while (d <= R.to && guard++ < 40) { days.push(d); d = addDaysISO(1, d); }
  if (days.length < 2) { days = []; for (let i = 6; i >= 0; i--) days.push(addDaysISO(-i)); }
  const vals = days.map((iso) => state.sales.filter((s) => s.status === 'تأییدشده' && s.date === iso)
    .reduce((a, s) => a + (s.kind === 'return' ? -saleCalc(s).revenue : saleCalc(s).revenue), 0));
  const max = Math.max.apply(null, [1].concat(vals.map((v) => Math.abs(v))));
  const total = vals.reduce((a, b) => a + b, 0);
  return '<section class="card"><div class="card-head"><h3>' + icon('chart') + ' نمودار فروش روزانه</h3><a class="link-arrow" href="#/reports">گزارش کامل ' + icon('chevL') + '</a></div>' +
    '<div class="legend-row"><span><i class="dot deep"></i>فروش خالص بازه نمودار: <strong>' + money(total) + '</strong></span></div>' +
    '<div class="bars bars-daily">' + days.map((iso, i) => {
      const v = vals[i];
      const lab = fmtDate(iso).split('/').slice(1).join('/');
      return '<div class="bar-col" title="' + fmtDate(iso) + ' — ' + money(v) + '"><span class="bar-val">' + (v ? (Math.abs(v) >= 1000000 ? faNum(Math.round(v / 1000000)) + ' م' : faNum(Math.round(v / 1000)) + ' هـ') : '') + '</span><div class="bar' + (v < 0 ? ' neg' : '') + '" style="height:' + Math.max(3, Math.round(Math.abs(v) / max * 100)) + '%"></div><span class="bar-lab">' + esc(lab) + '</span></div>';
    }).join('') + '</div>' +
    '<p class="muted tiny">فروش خالص روزانه بدون مالیات ارزش افزوده؛ میله قرمز یعنی برگشت آن روز بیشتر بوده است.</p></section>';
}
function dashMonthlySeries() {
  return jalaliMonthRanges6().map((mo) => {
    const st = periodStats('custom', { from: mo.from, to: mo.to });
    return { label: mo.label, sales: st.netRev, buys: st.purchasesTotal, gross: st.grossProfit };
  });
}
function dashBuySellHTML(series) {
  const max = Math.max.apply(null, [1].concat(series.reduce((a, x) => a.concat([Math.abs(x.sales), Math.abs(x.buys)]), [])));
  const totS = series.reduce((a, x) => a + x.sales, 0);
  const totB = series.reduce((a, x) => a + x.buys, 0);
  return '<section class="card"><div class="card-head"><h3>' + icon('trend') + ' مقایسه خرید و فروش ماهانه</h3><a class="link-arrow" href="#/reports">گزارش کامل ' + icon('chevL') + '</a></div>' +
    '<div class="legend-row"><span><i class="dot deep"></i>فروش خالص <strong>' + money(totS) + '</strong></span><span><i class="dot accent"></i>خرید <strong>' + money(totB) + '</strong></span></div>' +
    '<div class="gb-bars">' + series.map((x) => '<div class="gb-col" title="' + esc(x.label) + ' — فروش ' + money(x.sales) + ' · خرید ' + money(x.buys) + '"><div class="gb-pair"><span class="gb-bar sell" style="height:' + Math.max(3, Math.round(Math.abs(x.sales) / max * 100)) + '%"></span><span class="gb-bar buy" style="height:' + Math.max(3, Math.round(Math.abs(x.buys) / max * 100)) + '%"></span></div><span class="bar-lab">' + esc(x.label) + '</span></div>').join('') + '</div>' +
    '<p class="muted tiny">۶ ماه اخیر شمسی — میله سبز فروش خالص، میله طلایی خریدها.</p></section>';
}
function dashGrossMonthlyHTML(series) {
  const max = Math.max.apply(null, [1].concat(series.map((x) => Math.abs(x.gross))));
  const total = series.reduce((a, x) => a + x.gross, 0);
  return '<section class="card"><div class="card-head"><h3>' + icon('chart') + ' سود ناخالص ماهانه</h3><a class="link-arrow" href="#/accounting/reports" data-action="goto-finance" data-value="profit">سود و زیان ' + icon('chevL') + '</a></div>' +
    '<div class="legend-row"><span>جمع ۶ ماه: <strong class="' + (total < 0 ? 'text-danger' : 'text-green') + '">' + money(total) + '</strong></span></div>' +
    '<div class="bars">' + series.map((x) => '<div class="bar-col" title="' + esc(x.label) + ' — سود ناخالص ' + money(x.gross) + '"><span class="bar-val">' + (x.gross ? faNum(Math.round(x.gross / 1000000)) + ' م' : '') + '</span><div class="bar' + (x.gross < 0 ? ' neg' : '') + '" style="height:' + Math.max(3, Math.round(Math.abs(x.gross) / max * 100)) + '%"></div><span class="bar-lab">' + esc(x.label) + '</span></div>').join('') + '</div>' +
    '<p class="muted tiny">سود ناخالص هر ماه = درآمد خالص منهای بهای تمام‌شده همان ماه.</p></section>';
}
function dashCategoryMixHTML(preset) {
  const R = dashRange(preset);
  const order = ['کود', 'سم', 'بذر'];
  const cats = {};
  state.sales.filter((s) => s.status === 'تأییدشده' && s.date >= R.from && s.date <= R.to).forEach((s) => {
    const sign = s.kind === 'return' ? -1 : 1;
    (s.items || []).forEach((i) => {
      const p = findProduct(i.productId);
      const c = (p && p.category) || i.category || 'سایر';
      cats[c] = (cats[c] || 0) + sign * i.qty * i.unitPrice;
    });
  });
  const keys = order.concat(Object.keys(cats).filter((c) => order.indexOf(c) < 0));
  const total = keys.reduce((a, c) => a + Math.max(cats[c] || 0, 0), 0);
  const colors = { 'کود': 'var(--cat-fertilizer)', 'سم': 'var(--cat-pesticide)', 'بذر': 'var(--cat-seed)' };
  const r = 54, C = 2 * Math.PI * r;
  let off = 0, segs = '';
  if (total > 0) {
    keys.forEach((c) => {
      const v = Math.max(cats[c] || 0, 0);
      if (!v) return;
      const len = (v / total) * C;
      segs += '<circle cx="70" cy="70" r="' + r + '" fill="none" style="stroke:' + (colors[c] || 'var(--accent)') + ';stroke-width:21;stroke-dasharray:' + len.toFixed(1) + ' ' + (C - len).toFixed(1) + ';stroke-dashoffset:' + (-off).toFixed(1) + '" transform="rotate(-90 70 70)"/>';
      off += len;
    });
  } else {
    segs = '<circle cx="70" cy="70" r="' + r + '" fill="none" style="stroke:var(--border);stroke-width:21"/>';
  }
  const legend = keys.map((c) => {
    const v = Math.max(cats[c] || 0, 0);
    const pct = total > 0 ? Math.round(v / total * 100) : 0;
    return '<div class="donut-leg"><span class="dot" style="background:' + (colors[c] || 'var(--accent)') + '"></span><span>' + esc(c) + '</span><span class="dl-pct">' + faNum(pct) + '٪</span><strong>' + money(v) + '</strong></div>';
  }).join('');
  const presetLabel = (dashPresetDefs().find((p) => p[0] === preset) || [])[1] || '';
  return '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' ترکیب فروش کود، سم و بذر</h3><span class="muted tiny">' + esc(presetLabel) + '</span></div>' +
    '<div class="donut-wrap"><svg class="donut-svg" viewBox="0 0 140 140">' + segs +
    '<text x="70" y="66" text-anchor="middle" font-size="10.5" style="fill:var(--muted)">' + esc(presetLabel) + '</text>' +
    '<text x="70" y="84" text-anchor="middle" font-size="13" style="fill:var(--text);font-weight:800">' + faNum(Math.round(total / 1000000)) + ' م.ت</text></svg>' +
    '<div class="donut-legend">' + legend + '</div></div>' +
    '<p class="muted tiny">بر مبنای مبلغ اقلام فاکتورهای تأییدشده بازه انتخابی (پیش از تخفیف و مالیات).</p></section>';
}
function dashTodaySalesHTML() {
  const t = todayISO();
  const todays = state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده' && s.date === t);
  const totalToday = todays.reduce((a, s) => a + saleCalc(s).total, 0);
  const paidToday = state.receipts.filter((r) => r.type === 'customer' && r.date === t && r.method !== 'چک').reduce((a, r) => a + r.amount, 0);
  const creditToday = todays.reduce((a, s) => a + Math.max(saleRemaining(s), 0), 0);
  const wk = state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده' && s.date >= addDaysISO(-6)).reduce((a, s) => a + saleCalc(s).revenue, 0);
  let h = '<section class="card"><div class="card-head"><h3>' + icon('trend') + ' فروش امروز</h3><a class="link-arrow" href="#/sales">فاکتورها ' + icon('chevL') + '</a></div>';
  h += '<div class="dual-stats">';
  h += '<div><span>فاکتور امروز</span><strong>' + faNum(todays.length) + '</strong><small>مبلغ فروش امروز: ' + money(totalToday) + '</small></div>';
  h += '<div><span>میانگین فاکتور</span><strong>' + money(todays.length ? Math.round(totalToday / todays.length) : 0) + '</strong><small>وصول‌شده امروز: <span class="text-green">' + money(paidToday) + '</span></small></div>';
  h += '<div><span>نسیه امروز</span><strong>' + money(creditToday) + '</strong><small>۷ روز اخیر: ' + money(wk) + '</small></div>';
  h += '</div></section>';
  // آخرین تغییرات انبار
  const evs = (state.stockEvents || []).slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 5);
  h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' آخرین تغییرات انبار</h3><a class="link-arrow" href="#/warehouse-ai">هوش انبار ' + icon('chevL') + '</a></div>';
  if (!evs.length) h += '<p class="muted pad">تغییرات انبار (فروش، خرید، برگشت و تنظیم دستی) اینجا به ترتیب زمان می‌آید.</p>';
  else h += '<ul class="mini-list">' + evs.map((e) => {
    const down = e.delta < 0;
    return '<li><a href="#/products/' + e.productId + '"><span class="mini-ic ' + (down ? 'tone-red' : 'tone-green') + '">' + icon(down ? 'trendDown' : 'trend') + '</span><span><strong>' + esc(e.name) + '</strong> ' + badge(e.kind, 'b-gray') + '<small>توسط ' + esc(e.by || '') + ' ← ' + faNum(e.delta) + ' · موجودی: ' + faNum(e.after) + ' · ' + fmtDate(e.date) + (e.time ? ' - ' + esc(e.time) : '') + '</small></span><strong class="' + (down ? 'text-danger' : 'text-green') + '">' + (down ? faNum(e.delta) : '+' + faNum(e.delta)) + '</strong></a></li>';
  }).join('') + '</ul>';
  return h + '</section>';
}
function viewDashboard() {
  const preset = ui.dashPreset || 'thisMonth';
  const alerts = alertsList();
  const suggestions = reorderCalculations().filter((r) => r.suggested > 0).slice(0, 4);
  const prefs = state.dashboardPrefs;
  const custNew = state.customers.filter((c) => inRange(c.createdDate || addDaysISO(-10), 'thisMonth')).length;
  const series = dashMonthlySeries();

  let h = '<section class="dash-hero-banner"><div class="dash-hero-overlay"><div class="dash-hero-brand">' + logoHTML('lg') + '<div><h2>' + esc(state.shop.name) + '</h2><p>سامانه مدیریت پخش نهاده‌های کشاورزی</p></div></div><p class="dash-hero-slogan">رشد کشاورزی، آینده‌ای سبزتر…</p></div></section>';

  h += '<div class="dash-preset-row"><span class="muted small"><strong>بازه داشبورد:</strong></span><div class="chips scroll-chips">' +
    dashPresetDefs().map((p) => '<button type="button" class="chip' + (preset === p[0] ? ' active' : '') + '" data-action="dash-preset" data-value="' + p[0] + '">' + esc(p[1]) + '</button>').join('') + '</div></div>';

  if (alerts.length) {
    h += '<a class="alert-banner" href="#/alerts">' + icon('bell') + '<span><strong>' + faNum(alerts.length) + ' هشدار فعال</strong> — موجودی کم، انقضای نزدیک، چک و مطالبات سررسیدگذشته را بررسی کنید.</span>' + icon('chevL') + '</a>';
  }

  if (prefs.salesKpi) h += dashBentoKpisHTML();

  if (prefs.profitChart) {
    h += '<div class="grid-2 dash-charts">' + dashDailyChartHTML(preset) + dashCategoryMixHTML(preset) + '</div>';
    h += '<div class="grid-2 dash-charts">' + dashBuySellHTML(series) + dashGrossMonthlyHTML(series) + '</div>';
  }

  h += '<div class="grid-2">';
  if (prefs.customers) {
    h += '<section class="card sum-card"><div class="card-head"><h3>' + icon('users') + ' مشتریان</h3></div>';
    h += sumRow('کل مشتریان:', faNum(state.customers.length) + ' نفر', '', 'user', 'green');
    h += sumRow('مشتریان جدید (این ماه):', faNum(custNew) + ' نفر', '', 'plus', 'blue');
    h += sumRow('طلب از مشتریان:', money(totalCustomerDebt()), 'text-danger', 'wallet', 'red');
    h += '<a class="btn btn-ghost btn-sm" href="#/customers">مشاهده مشتریان</a></section>';
  }
  if (prefs.purchases) {
    h += '<section class="card sum-card"><div class="card-head"><h3>' + icon('wallet') + ' خرید و مالی</h3></div>';
    h += sumRow('مجموع خرید (همه):', money(periodStats('all').purchasesTotal), '', 'truck', 'amber');
    h += sumRow('تعداد سفارش خرید:', faNum(state.purchases.length), '', 'doc', 'blue');
    h += sumRow('بدهی به تأمین‌کنندگان:', money(totalSupplierDebt()), 'text-danger', 'wallet', 'red');
    h += '<a class="btn btn-ghost btn-sm" href="#/purchases">مشاهده خریدها</a></section>';
  }
  h += '</div>';

  {
    if (prefs.farmWidget !== false && typeof farmDashboardStats === 'function' && ((state.farms || []).length || (state.visits || []).length)) {
      const fsx = farmDashboardStats({});
      const odList = (state.visits || []).filter((v) => farmIsOverdue(v)).slice(0, 5);
      const pendRx = (state.prescriptions || []).filter((r) => rxEffectiveStatus(r) === 'در انتظار تأیید');
      h += '<div class="grid-2">';
      h += '<section class="card sum-card"><div class="card-head"><h3>' + icon('tree') + ' باغ و بازدیدها</h3><a class="link-arrow" href="#/farm">داشبورد باغ ' + icon('chevL') + '</a></div>';
      h += sumRow('باغ‌های فعال:', faNum(fsx.farmsCount) + ' باغ', '', 'tree', 'green');
      h += sumRow('بازدید امروز / این ماه:', faNum(fsx.todayVisits) + ' / ' + faNum(fsx.monthVisits), '', 'sprout', 'blue');
      h += sumRow('پیگیری‌های عقب‌افتاده:', faNum(fsx.overdueFollowups), fsx.overdueFollowups ? 'text-danger' : '', 'alert', 'red');
      h += sumRow('فروش حاصل از بازدید:', money(fsx.visitSalesValue), '', 'wallet', 'amber');
      h += '<a class="btn btn-ghost btn-sm" href="#/visits">بازدیدهای میدانی</a></section>';
      h += '<section class="card"><div class="card-head"><h3>' + icon('bell') + ' پیگیری‌های باغ</h3><a class="link-arrow" href="#/farm/calendar">تقویم ' + icon('chevL') + '</a></div>';
      if (odList.length) {
        h += '<ul class="mini-list">' + odList.map((v) => { const fm = farmOfVisit(v); return '<li><a href="#/visits/' + v.id + '"><span class="mini-ic tone-red">' + icon('alert') + '</span><span><strong>' + esc(fm ? fm.name : (v.farmName || 'باغ')) + '</strong><small>مراجعه بعدی: ' + fmtDate(v.nextVisitDate) + (v.expert ? ' · ' + esc(v.expert) : '') + '</small></span>' + badge('عقب‌افتاده', 'b-red') + '</a></li>'; }).join('') + '</ul>';
      } else h += '<p class="muted pad">پیگیری عقب‌افتاده‌ای در باغ‌ها نیست.</p>';
      if (typeof farmCurrentRole === 'function' && farmCurrentRole() === 'مدیر' && pendRx.length) {
        h += '<ul class="mini-list"><li><a href="#/prescriptions"><span class="mini-ic tone-amber">' + icon('doc') + '</span><span><strong>' + faNum(pendRx.length) + ' نسخه کارشناسی</strong><small>در انتظار تأیید شما</small></span>' + badge('بررسی', 'b-amber') + '</a></li></ul>';
      }
      h += '</section></div>';
    }
    const outList = state.products.filter((p2) => productStock(p2) <= 0);
    if (outList.length) {
      h += '<section class="card danger-soft"><div class="card-head"><h3>' + icon('box') + ' نیازمند سفارش فوری</h3>' + badge(faNum(outList.length) + ' کالا', 'b-red') + '</div><ul class="mini-list">';
      outList.slice(0, 5).forEach((p2) => {
        h += '<li><a href="#/products/' + p2.id + '"><span class="mini-ic tone-red">' + icon('box') + '</span><span><strong>' + esc(p2.name) + '</strong><small>موجودی صفر؛ نیاز به سفارش فوری</small></span>' + badge('ناموجود', 'b-red') + '</a></li>';
      });
      h += '</ul>' + (outList.length > 5 ? '<a class="more-link" href="#/products">+ ' + faNum(outList.length - 5) + ' مورد دیگر</a>' : '') + '</section>';
    }
    const supDebts = state.suppliers.map((s2) => ({ s: s2, bal: supplierBalance(s2.id) })).filter((x) => x.bal > 0).sort((a, b) => b.bal - a.bal).slice(0, 3);
    if (supDebts.length) {
      h += '<section class="card warn-soft"><div class="card-head"><h3>' + icon('wallet') + ' بدهی به تأمین‌کنندگان</h3><a class="link-arrow" href="#/suppliers">مشاهده همه ' + icon('chevL') + '</a></div><ul class="mini-list">';
      supDebts.forEach((x) => {
        h += '<li><a href="#/suppliers/' + x.s.id + '"><span class="mini-ic tone-amber">' + icon('truck') + '</span><span><strong>' + esc(x.s.name) + '</strong><small>بدهی پرداخت‌نشده</small></span><strong>' + money(x.bal) + '</strong></a></li>';
      });
      h += '</ul></section>';
    }
  }

  {
    const lastSales = state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده').slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const lastBuys = state.purchases.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    h += '<div class="grid-2">';
    h += '<section class="card"><div class="card-head"><h3>' + icon('doc') + ' آخرین فاکتورهای فروش</h3><a class="link-arrow" href="#/sales">همه ' + icon('chevL') + '</a></div>';
    if (!lastSales.length) h += '<p class="muted pad">فاکتور تأییدشده‌ای ثبت نشده است.</p>';
    else h += '<ul class="mini-list">' + lastSales.map((s) => { const cst = findCustomer(s.customerId); const tot = saleCalc(s).total; const paid = state.receipts.filter((r) => r.saleId === s.id && r.type === 'customer').reduce((a2, r) => a2 + (r.amount || 0), 0); const payBadge = tot > 0 && paid >= tot ? badge('تسویه‌شده', 'b-green') : paid > 0 ? badge('پرداخت ناقص', 'b-amber') : badge('باز', 'b-red'); return '<li><a href="#/sales/' + s.id + '"><span class="mini-ic tone-green">' + icon('doc') + '</span><span><strong>فاکتور ' + esc(s.number) + ' — ' + esc(cst ? cst.name : '') + '</strong><small>' + fmtDate(s.date) + ' · ' + faNum(s.items.length) + ' قلم</small></span><span class="mini-amt"><strong>' + money(tot) + '</strong>' + payBadge + '</span></a></li>'; }).join('') + '</ul>';
    h += '</section>';
    h += '<section class="card"><div class="card-head"><h3>' + icon('truck') + ' آخرین خریدها</h3><a class="link-arrow" href="#/purchases">همه ' + icon('chevL') + '</a></div>';
    if (!lastBuys.length) h += '<p class="muted pad">خریدی ثبت نشده است.</p>';
    else h += '<ul class="mini-list">' + lastBuys.map((p) => { const sup = findSupplier(p.supplierId); return '<li><a href="#/purchases/' + p.id + '"><span class="mini-ic tone-amber">' + icon('truck') + '</span><span><strong>خرید ' + esc(p.number || '') + ' — ' + esc(sup ? sup.name : '') + '</strong><small>' + fmtDate(p.date) + ' · ' + faNum(p.items.length) + ' قلم</small></span><strong>' + money(purchaseCalc(p).total) + '</strong></a></li>'; }).join('') + '</ul>';
    h += '</section></div>';
  }

  {
    const debtors = state.customers.map((c) => ({ c, bal: customerBalance(c.id) })).filter((x) => x.bal > 0).sort((a, b) => b.bal - a.bal).slice(0, 5);
    let side = '';
    if (debtors.length) {
      side += '<section class="card"><div class="card-head"><h3>' + icon('users') + ' بزرگترین بدهکاران</h3><a class="link-arrow" href="#/customers">مشتریان ' + icon('chevL') + '</a></div><ul class="mini-list">';
      debtors.forEach((x) => { side += '<li><a href="#/customers/' + x.c.id + '"><span class="mini-ic tone-red">' + icon('user') + '</span><span><strong>' + esc(x.c.name) + '</strong><small>مانده بدهی به شرکت</small></span><strong class="text-danger">' + money(x.bal) + '</strong></a></li>'; });
      side += '</ul></section>';
    }
    if (prefs.alerts && alerts.length) {
      side += '<section class="card"><div class="card-head"><h3>' + icon('alert') + ' هشدارهای مهم</h3><a class="link-arrow" href="#/alerts">همه ' + icon('chevL') + '</a></div><ul class="mini-list">';
      alerts.slice(0, 5).forEach((a) => { side += '<li><a href="' + a.link + '"><span class="mini-ic ' + (a.type === 'expiry' ? 'tone-amber' : a.type === 'cheque' ? 'tone-purple' : 'tone-red') + '">' + icon(a.type === 'expiry' ? 'clock' : a.type === 'cheque' ? 'doc' : a.type === 'overdue' ? 'alert' : 'box') + '</span><span><strong>' + esc(a.title) + '</strong><small>' + esc(a.desc) + '</small></span>' + icon('chevL') + '</a></li>'; });
      side += '</ul></section>';
    }
    if (side) h += '<div class="grid-2">' + side + '</div>';
  }

  if (suggestions.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('cart') + ' پیشنهاد خرید خودکار</h3><a class="link-arrow" href="#/reorder">جزئیات ' + icon('chevL') + '</a></div><ul class="mini-list">';
    suggestions.forEach((r) => { h += '<li><a href="#/reorder"><span class="mini-ic tone-green">' + icon('box') + '</span><span><strong>' + esc(r.product.name) + '</strong><small>موجودی ' + faNum(r.stock) + ' — پیشنهاد خرید ' + faNum(r.suggested) + ' ' + esc(r.product.unit) + '</small></span>' + icon('chevL') + '</a></li>'; });
    h += '</ul></section>';
  }

  {
    const rd = rangeDates('thisMonth', {});
    let cashIn = 0, cashOut = 0;
    state.journal.forEach((j) => {
      if (j.date < rd.from || j.date > rd.to) return;
      j.lines.forEach((l) => { if (l.code === '1101' || l.code === '1102') { cashIn += l.debit || 0; cashOut += l.credit || 0; } });
    });
    h += '<section class="card"><div class="card-head"><h3>' + icon('droplet') + ' جریان نقدینگی این ماه</h3><a class="link-arrow" href="#/accounting/reports" data-action="goto-finance" data-value="cashflow">گردش نقد ' + icon('chevL') + '</a></div>';
    h += sumRow('ورودی نقد:', money(cashIn), 'text-green', 'checkCircle', 'green');
    h += sumRow('خروجی نقد:', money(cashOut), 'text-danger', 'wallet', 'red');
    h += sumRow('خالص جریان نقد:', money(cashIn - cashOut), cashIn - cashOut >= 0 ? 'text-green' : 'text-danger', 'calc', 'purple');
    h += '</section>';
  }
  {
    const agg = journalAgg('thisMonth', {});
    const exps = Object.values(agg).filter((a) => (ACCOUNTS[a.code] || (state.customAccounts || {})[a.code] || {}).type === 'expense' && a.netDebit > 0)
      .sort((a, b) => b.netDebit - a.netDebit).slice(0, 5);
    if (exps.length) {
      const max = exps[0].netDebit;
      h += '<section class="card"><div class="card-head"><h3>' + icon('trendDown') + ' بیشترین هزینه‌ها</h3><a class="link-arrow" href="#/accounting/ei">ثبت هزینه ' + icon('chevL') + '</a></div><div class="top-expenses">';
      exps.forEach((a, i) => {
        h += '<div class="top-exp-row"><span class="top-exp-rank tone-amber">' + faNum(i + 1) + '</span><div class="top-exp-main"><div class="top-exp-top"><strong>' + esc(a.name) + '</strong><span>' + money(a.netDebit) + '</span></div><span class="top-exp-bar"><span style="width:' + Math.round(a.netDebit / max * 100) + '%"></span></span></div></div>';
      });
      h += '</div></section>';
    }
  }
  {
    const acts = state.journal.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    if (acts.length) {
      h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' آخرین فعالیت‌ها</h3><a class="link-arrow" href="#/accounting/journal">همه اسناد ' + icon('chevL') + '</a></div><ul class="mini-list">';
      acts.forEach((j) => {
        const src = (typeof journalSourceInfo === 'function') ? journalSourceInfo(j) : { label: journalSourceLabel(j) };
        h += '<li><a href="#" data-action="journal-detail" data-id="' + j.id + '"><span class="mini-ic tone-green">' + icon('checkCircle') + '</span><span><strong>' + esc(j.desc) + '</strong><small>' + esc(j.number || '') + ' · ' + fmtDate(j.date) + ' · ' + esc(src.label) + '</small></span><strong>' + money(journalAmount(j)) + '</strong></a></li>';
      });
      h += '</ul></section>';
    }
  }

  h += '<button type="button" class="btn btn-ghost wide-btn dash-more-btn" data-action="dash-more-toggle">' + icon(ui.dashMoreOpen ? 'chevL' : 'chevR') + ' ' + (ui.dashMoreOpen ? 'بستن تحلیل‌های بیشتر' : 'نمایش تحلیل‌های بیشتر') + '</button>';
  if (ui.dashMoreOpen) h += dashTodaySalesHTML();

  if (prefs.quick) {
    h += '<section><h3 class="section-title">دسترسی سریع</h3><div class="quick-grid">';
    const qs = [
      ['doc', 'فاکتور فروش جدید', '#/sales/new', 'green'],
      ['box', 'کالای جدید', '#/products/new', 'blue'],
      ['truck', 'ثبت خرید', '#/purchases/new', 'amber'],
      ['wallet', 'ثبت دریافت', '#/cash', 'purple'],
      ['chart', 'گزارش‌ها', '#/reports', 'gray'],
      ['cart', 'پیشنهاد خرید', '#/reorder', 'red'],
    ];
    qs.forEach((q) => { h += '<a class="quick-item tone-' + q[3] + '" href="' + q[2] + '"><span class="quick-ic">' + icon(q[0]) + '</span>' + esc(q[1]) + '</a>'; });
    h += '</div></section>';
  }
  return h;
}

function sumRow(label, value, cls, ic, tone) {
  const left = ic ? '<span class="sum-label"><span class="sum-ic tone-' + (tone || 'green') + '">' + icon(ic) + '</span>' + esc(label) + '</span>' : '<span>' + esc(label) + '</span>';
  return '<div class="sum-row">' + left + '<strong class="' + (cls || 'text-green') + '">' + value + '</strong></div>';
}

/* ================= فروش ================= */
function salesMatch(s, q, filter) {
  const cust = findCustomer(s.customerId);
  if (filter === 'پیش‌فاکتور' && s.status !== 'پیش‌فاکتور') return false;
  if (filter === 'تأییدشده' && !(s.status === 'تأییدشده' && s.kind === 'sale')) return false;
  if (filter === 'برگشتی‌ها' && s.kind !== 'return') return false;
  if (filter === 'تسویه‌شده' && !(s.kind === 'sale' && s.status === 'تأییدشده' && saleRemaining(s) <= 0)) return false;
  if (filter === 'طلب‌دار' && !(s.kind === 'sale' && s.status === 'تأییدشده' && saleRemaining(s) > 0)) return false;
  if (!q) return true;
  const hay = (s.number + ' ' + (cust ? cust.name : '') + ' ' + (cust ? cust.mobile : '') + ' ' + s.items.map((i) => i.name).join(' '));
  return toEnDigits(hay).includes(toEnDigits(q));
}
function saleCardHTML(s) {
  const cust = findCustomer(s.customerId);
  const c = saleCalc(s);
  const itemsTxt = s.items.slice(0, 2).map((i) => esc(i.name) + ' × ' + faNum(i.qty)).join('، ') + (s.items.length > 2 ? ' و +' + faNum(s.items.length - 2) + ' قلم دیگر' : '');
  const overdue = s.kind === 'sale' && s.status === 'تأییدشده' && saleRemaining(s) > 0 && s.dueDate && s.dueDate < todayISO();
  let h = '<a class="list-card" href="#/sales/' + s.id + '">';
  h += '<span class="list-ic tone-green">' + icon(s.kind === 'return' ? 'undo' : 'doc') + '</span>';
  h += '<span class="list-main"><span class="list-title">فاکتور ' + esc(s.number) + ' — ' + esc(cust ? cust.name : 'مشتری حذف‌شده') + ' ' + toneBadgeForStatus(s) + '</span>';
  h += '<span class="list-sub">' + itemsTxt + '</span>';
  h += '<span class="list-sub muted">' + fmtDate(s.date) + (s.dueDate && s.kind === 'sale' ? ' · سررسید ' + fmtDate(s.dueDate) : '') + '</span></span>';
  h += '<span class="list-side"><strong class="' + (s.kind === 'return' ? 'text-danger' : '') + '">' + (s.kind === 'return' ? '−' : '') + money(c.total) + '</strong>';
  if (overdue) h += '<span class="text-danger tiny">سررسید گذشته</span>';
  else if (s.kind === 'sale' && s.status === 'تأییدشده' && saleRemaining(s) > 0) h += '<span class="muted tiny">مانده ' + money(saleRemaining(s)) + '</span>';
  h += '</span>' + icon('chevL') + '</a>';
  return h;
}
function salesListHTML(q, filter) {
  const list = state.sales.slice().sort((a, b) => (b.date + b.number).localeCompare(a.date + a.number)).filter((s) => salesMatch(s, q, filter));
  if (!list.length) return emptyState('doc', 'فاکتوری یافت نشد', 'با تغییر فیلتر یا ثبت فاکتور جدید شروع کنید.', '<a class="btn btn-primary" href="#/sales/new">' + icon('plus') + ' فاکتور فروش جدید</a>');
  return list.map(saleCardHTML).join('');
}
function viewSales() {
  let h = pageHead('فروش', 'فاکتورهای فروش و پیش‌فاکتورها', '<a class="btn btn-primary" href="#/sales/new">' + icon('plus') + ' فاکتور جدید</a>');
  h += '<div class="search-box">' + icon('search') + '<input id="salesSearch" type="search" placeholder="جستجو بر اساس شماره فاکتور، مشتری، موبایل یا کالا…" value="' + esc(ui.salesQuery) + '"></div>';
  h += '<div id="salesFilterChips">' + chipsHTML(['همه', 'تأییدشده', 'پیش‌فاکتور', 'طلب‌دار', 'تسویه‌شده', 'برگشتی‌ها'], ui.salesFilter, 'salesFilter') + '</div>';
  h += '<div id="salesList" class="list-stack">' + salesListHTML(ui.salesQuery, ui.salesFilter) + '</div>';
  return h;
}
function bindSalesList() {
  const inp = $('#salesSearch');
  if (inp) inp.addEventListener('input', () => { ui.salesQuery = inp.value; const el = $('#salesList'); if (el) el.innerHTML = salesListHTML(ui.salesQuery, ui.salesFilter); });
}

function productOptionsHTML(selectedId, withStock) {
  return state.products.map((p) => {
    const st = productStock(p);
    const label = p.name + ' (' + p.code + ')' + (withStock ? ' — موجودی: ' + faNum(st) + ' ' + p.unit : '');
    return '<option value="' + p.id + '"' + (p.id === selectedId ? ' selected' : '') + ' data-price="' + p.salePrice + '" data-buy="' + p.purchasePrice + '" data-unit="' + esc(p.unit) + '" data-stock="' + st + '">' + esc(label) + '</option>';
  }).join('');
}
/* ---------- انتخاب‌گر کالا داخل فرم (جست‌وجو/اسکن بارکد و افزودن به فاکتور) ---------- */
function pickSearchProducts(q) {
  const raw = String(q || '').trim();
  const cands = [...new Set([raw, toEnDigits(raw), faNum(raw)].filter(Boolean))];
  let list = state.products.filter((p) => {
    if (!raw) return true;
    const codeEn = toEnDigits(p.code || '');
    return cands.some((c) => (p.name || '').includes(c) || (p.category || '').includes(c) || codeEn.toUpperCase().includes(c.toUpperCase()) || (p.code || '').includes(c));
  });
  const en = toEnDigits(raw).toUpperCase();
  list.sort((a, b) => {
    const ea = toEnDigits(a.code || '').toUpperCase() === en ? 0 : 1;
    const eb = toEnDigits(b.code || '').toUpperCase() === en ? 0 : 1;
    return ea - eb;
  });
  return list.slice(0, 12);
}
function pickResultRowHTML(p, kind) {
  const st = productStock(p);
  const price = kind === 'buy' ? p.purchasePrice : p.salePrice;
  return '<button type="button" class="pick-result" data-pick="' + p.id + '">' +
    '<span class="pick-name">' + esc(p.name) + '</span>' +
    '<span class="pick-meta"><span class="chip" dir="ltr">' + esc(p.code) + '</span>' +
    '<span class="muted tiny">' + esc(p.category || '') + '</span>' +
    '<span class="' + (st <= 0 ? 'text-danger' : 'muted') + ' tiny">موجودی: ' + faNum(st) + ' ' + esc(p.unit || '') + '</span></span>' +
    '<span class="pick-price">' + money(price || 0) + '</span></button>';
}
function itemPickerHTML(qid, rid, kind) {
  const hint = kind === 'buy'
    ? 'کالا را از اینجا انتخاب کنید (کلیک یا Enter/اسکن بارکد)، بعد در ردیف‌های پایین مقدار و قیمت خرید را وارد کنید. انتخاب دوبارهٔ همان کالا تعدادش را یک واحد زیاد می‌کند.'
    : 'کالا را از اینجا انتخاب کنید (کلیک یا Enter/اسکن بارکد)، بعد در ردیف‌های پایین مقدار و قیمت فروش را وارد کنید. انتخاب دوبارهٔ همان کالا تعدادش را یک واحد زیاد می‌کند.';
  return '<div class="item-picker">' +
    '<label class="fld"><span>افزودن کالا — جست‌وجو یا اسکن بارکد</span><input id="' + qid + '" class="inp" type="search" autocomplete="off" placeholder="نام یا کد کالا…"></label>' +
    '<div id="' + rid + '" class="pick-results"></div>' +
    '<p class="muted tiny" style="margin:8px 2px 0">' + hint + '</p></div>';
}
function bindItemPicker(inputEl, resultsEl, kind, onPick) {
  if (!inputEl || !resultsEl) return;
  const render = () => {
    const res = pickSearchProducts(inputEl.value);
    resultsEl.innerHTML = res.length
      ? res.map((p) => pickResultRowHTML(p, kind)).join('')
      : '<p class="muted small pick-empty">' + (state.products.length ? 'کالایی با این جست‌وجو یافت نشد.' : 'هنوز کالایی تعریف نشده است؛ ابتدا از بخش کالاها کالا ثبت کنید.') + '</p>';
  };
  const pickFirst = () => {
    const res = pickSearchProducts(inputEl.value);
    if (res.length) { const p = res[0]; inputEl.value = ''; render(); onPick(p, 'enter'); }
    inputEl.focus();
  };
  inputEl.addEventListener('input', render);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); pickFirst(); }
    else if (e.key === 'Escape') { inputEl.value = ''; render(); }
  });
  resultsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    const p = findProduct(b.dataset.pick);
    if (!p) return;
    inputEl.value = '';
    render();
    onPick(p, 'click');
  });
  render();
}
function saleItemRowHTML(idx, item) {
  item = item || {};
  return '<div class="item-row" data-row>' +
    '<button type="button" class="icon-btn danger-ghost" data-action="remove-row" title="حذف قلم">' + icon('trash') + '</button>' +
    '<label class="fld grow"><span>کالا *</span><select class="inp item-product" required>' + (item.productId ? productOptionsHTML(item.productId, true) : '<option value="">انتخاب کالا…</option>' + productOptionsHTML('', true)) + '</select></label>' +
    '<label class="fld"><span>تعداد</span><input class="inp item-qty" type="number" min="1" step="1" value="' + (item.qty || 1) + '"></label>' +
    '<label class="fld"><span>قیمت واحد (تومان)</span><input class="inp item-price" type="text" inputmode="numeric" value="' + (item.unitPrice ? faNum(item.unitPrice) : '') + '"></label>' +
    '<span class="row-hint item-hint muted tiny"></span>' +
    '</div>';
}
function viewSaleNew() {
  const preCust = ui.preselectCustomer || '';
  ui.preselectCustomer = '';
  const farmPre = ui.farmSalePrefill || null;
  ui.farmSalePrefill = null;
  ui._farmSaleLink = farmPre;
  let h = backLink('#/sales', 'بازگشت به فروش‌ها');
  h += pageHead('فاکتور فروش جدید', 'ثبت فروش کود، سم یا بذر — خروجی انبار با روش FEFO (نزدیک‌ترین انقضاء اول)');
  h += '<form id="saleForm" class="card form-card" novalidate>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>مشتری *</span><select id="sf-customer" class="inp" required><option value="">انتخاب مشتری…</option>' +
    state.customers.map((c) => '<option value="' + c.id + '"' + (c.id === preCust ? ' selected' : '') + '>' + esc(c.name) + ' — ' + esc(customerTypeIcon(c.type) ? c.type : '') + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>تاریخ فاکتور</span><input id="sf-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld"><span>مهلت تسویه (روز) — برای فروش نسیه</span><input id="sf-term" class="inp" type="number" min="0" value="30"></label>';
  h += '<label class="fld"><span>تعداد اقساط (۱ = پرداخت یک‌جا)</span><input id="sf-instcount" class="inp" type="number" min="1" max="24" value="1"></label>';
  h += '<label class="fld"><span>مبلغ مانده مشتری (اطلاع)</span><input id="sf-custbal" class="inp" type="text" readonly value="—"></label>';
  h += '</div>';
  h += '<div class="form-sec"><h3>اقلام فاکتور</h3>';
  h += itemPickerHTML('sf-pick-q', 'sf-pick-results', 'sale');
  h += '<div id="saleItems">' + (farmPre ? farmPre.items.map((it) => saleItemRowHTML(0, it)).join('') : '') + '</div>';
  h += '<p id="saleItemsEmpty" class="muted small">هنوز کالایی به فاکتور اضافه نشده است؛ از جست‌وجوی بالا کالا انتخاب کنید.</p>';
  h += '<button type="button" class="btn btn-ghost" id="addSaleItem">' + icon('plus') + ' افزودن قلم با انتخاب دستی</button></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>نوع تخفیف</span><select id="sf-discmode" class="inp"><option value="amount">مبلغی (تومان)</option><option value="percent">درصدی (٪)</option></select></label>';
  h += '<label class="fld"><span id="sf-disc-label">مبلغ تخفیف (تومان)</span><input id="sf-discount" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>امتیاز باشگاه برای تخفیف</span><input id="sf-clubpoints" class="inp" type="number" min="0" step="1" value="0"><small class="cell-sub" id="sf-clubhint"></small></label>';
  h += '<label class="fld"><span>هزینه حمل (تومان)</span><input id="sf-shipping" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>هزینه تخلیه (تومان)</span><input id="sf-unloading" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>نرخ ارزش افزوده (٪)</span><input id="sf-vatrate" class="inp" type="number" min="0" max="30" value="10"></label>';
  h += '<label class="check-row"><input id="sf-vat" type="checkbox" checked> مشمول مالیات ارزش افزوده</label>';
  h += '</div>';
  h += '<div class="totals-box" id="saleTotals"></div>';
  h += '<label class="fld"><span>توضیحات</span><input id="sf-note" class="inp" value="' + esc(farmPre ? (farmPre.note || '') : '') + '" placeholder="مثلاً: تحویل در انبار تعاونی"></label>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary" data-submitmode="confirmed">' + icon('check') + ' تأیید و ثبت فاکتور</button>';
  h += '<button type="button" class="btn btn-ghost" id="saveDraftSale">' + icon('doc') + ' ذخیره به‌عنوان پیش‌فاکتور</button></div>';
  h += '<p class="muted tiny">پیش‌فاکتور موجودی انبار و مالیات را تغییر نمی‌دهد؛ پس از تأیید، خروجی انبار و اسناد حسابداری ثبت می‌شود.</p>';
  h += '</form>';
  return h;
}
function readSaleFormItems() {
  const items = [];
  $$('#saleItems [data-row]').forEach((row) => {
    const sel = $('.item-product', row);
    const pid = sel.value;
    if (!pid) return;
    const p = findProduct(pid);
    items.push({ productId: pid, name: p.name, unit: p.unit, qty: Math.max(1, parseInt($('.item-qty', row).value, 10) || 1), unitPrice: parseNum($('.item-price', row).value) });
  });
  return items;
}
function updateSaleTotals() {
  const box = $('#saleTotals'); if (!box) return;
  const items = readSaleFormItems();
  const sub = items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
  const discMode = ($('#sf-discmode') || {}).value || 'amount';
  let disc = 0, discPct = 0;
  if (discMode === 'percent') {
    discPct = Math.max(0, Math.min(100, parseFloat(toEnDigits(String($('#sf-discount').value).replace(/[٪%,٬]/g, ''))) || 0));
    disc = Math.round(sub * discPct / 100);
  } else disc = parseNum($('#sf-discount').value);
  const custIdNow = $('#sf-customer') ? $('#sf-customer').value : '';
  const lvlNow = custIdNow ? clubLevelForCustomer(custIdNow) : null;
  const clubDisc = (!disc && lvlNow && lvlNow.discountPercent) ? Math.round(sub * lvlNow.discountPercent / 100) : 0;
  const baseDisc = disc || clubDisc;
  const discPctUsed = (disc && discMode === 'percent') ? discPct : 0;
  const cs = clubSettings();
  const clubReq = Math.max(0, Math.floor(parseInt(($('#sf-clubpoints') || {}).value, 10) || 0));
  const clubToman = Math.min(clubReq * cs.pointValueToman, Math.max(0, sub - baseDisc));
  const pointsBurned = clubToman > 0 ? Math.ceil(clubToman / cs.pointValueToman) : 0;
  const hint = $('#sf-clubhint');
  if (hint) hint.textContent = custIdNow ? ('قابل استفاده: ' + faNum(clubAvailablePoints(custIdNow)) + ' امتیاز — هر امتیاز ' + faNum(cs.pointValueToman) + ' تومان تخفیف') : '';
  const effDisc = baseDisc + clubToman;
  const ship = parseNum($('#sf-shipping').value);
  const unl = parseNum($('#sf-unloading').value);
  const vatRate = parseNum($('#sf-vatrate').value) || 10;
  const vat = $('#sf-vat').checked ? Math.round(Math.max(sub - effDisc, 0) * vatRate / 100) : 0;
  const total = sub - effDisc + vat + ship + unl;
  box.innerHTML = '<div class="t-row"><span>جمع اقلام</span><strong>' + money(sub) + '</strong></div>' +
    '<div class="t-row"><span>تخفیف' + (discPctUsed ? ' (' + faNum(discPctUsed) + '٪)' : clubDisc ? ' باشگاه (' + esc(lvlNow.name) + ' ' + faNum(lvlNow.discountPercent) + '٪)' : '') + '</span><strong class="text-danger">− ' + money(baseDisc) + '</strong></div>' +
    (pointsBurned ? '<div class="t-row"><span>امتیاز باشگاه (' + faNum(pointsBurned) + ' امتیاز)</span><strong class="text-danger">− ' + money(clubToman) + '</strong></div>' : '') +
    ($('#sf-vat').checked ? '<div class="t-row"><span>ارزش افزوده (' + faNum(vatRate) + '٪)</span><strong>' + money(vat) + '</strong></div>' : '') +
    '<div class="t-row"><span>حمل</span><strong>' + money(ship) + '</strong></div>' +
    '<div class="t-row"><span>تخلیه</span><strong>' + money(unl) + '</strong></div>' +
    '<div class="t-row total"><span>مبلغ قابل پرداخت</span><strong>' + money(total) + '</strong></div>' +
    '<div class="t-words">' + esc(amountWords(total)) + '</div>';
  return { items: items, sub: sub, disc: baseDisc, discPct: discPctUsed, clubPoints: pointsBurned, clubReq: clubReq, clubToman: clubToman, ship: ship, unl: unl, vat: vat, total: total };
}

function bindSaleForm() {
  const form = $('#saleForm'); if (!form) return;
  const updCust = () => {
    const cid = $('#sf-customer').value;
    const cust = findCustomer(cid);
    $('#sf-custbal').value = cust ? money(customerBalance(cid)) + ' (سقف اعتبار: ' + money(cust.creditLimit || 0) + ')' : '—';
    if (cust) $('#sf-term').value = cust.termDays || 30;
    updateSaleTotals();
  };
  $('#sf-customer').addEventListener('change', updCust); updCust();
  const discModeSel = $('#sf-discmode');
  if (discModeSel) discModeSel.addEventListener('change', () => {
    const pct = discModeSel.value === 'percent';
    $('#sf-disc-label').textContent = pct ? 'درصد تخفیف (٪)' : 'مبلغ تخفیف (تومان)';
    $('#sf-discount').value = '۰';
    updateSaleTotals();
  });
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('item-product')) {
      const opt = e.target.selectedOptions[0];
      const row = e.target.closest('[data-row]');
      if (opt && opt.dataset.price) $('.item-price', row).value = faNum(opt.dataset.price);
      const hint = $('.item-hint', row);
      if (opt && opt.dataset.stock !== undefined) {
        const p = findProduct(e.target.value);
        const nb = p ? nearestBatch(p) : null;
        hint.textContent = 'موجودی: ' + faNum(opt.dataset.stock) + ' ' + (opt.dataset.unit || '') + (nb && nb.expiryDate ? ' · نزدیک‌ترین انقضاء: ' + fmtDate(nb.expiryDate) + ' (بچ ' + nb.batchNo + ')' : '');
        hint.className = 'row-hint item-hint tiny ' + (parseInt(opt.dataset.stock, 10) <= 0 ? 'text-danger' : 'muted');
      }
    }
    updateSaleTotals();
  });
  const syncSaleEmpty = () => { const m = $('#saleItemsEmpty'); if (m) m.style.display = $$('#saleItems [data-row]').length ? 'none' : ''; };
  const addPickedSale = (p, source) => {
    const focusQty = (row) => {
      if (source !== 'click') return;
      const q = $('.item-qty', row);
      q.focus();
      if (q.select) q.select();
    };
    let found = null;
    $$('#saleItems [data-row]').forEach((r) => { if ($('.item-product', r).value === p.id) found = r; });
    if (found) {
      const q = $('.item-qty', found);
      q.value = (parseInt(q.value, 10) || 0) + 1;
      found.classList.remove('row-flash'); void found.offsetWidth; found.classList.add('row-flash');
      updateSaleTotals();
      focusQty(found);
      return;
    }
    $$('#saleItems [data-row]').forEach((r) => { if (!$('.item-product', r).value) r.remove(); });
    $('#saleItems').insertAdjacentHTML('beforeend', saleItemRowHTML(0, { productId: p.id, qty: 1, unitPrice: p.salePrice }));
    const rows = $$('#saleItems [data-row]');
    const row = rows[rows.length - 1];
    $('.item-product', row).dispatchEvent(new Event('input', { bubbles: true }));
    syncSaleEmpty();
    focusQty(row);
  };
  bindItemPicker($('#sf-pick-q'), $('#sf-pick-results'), 'sale', addPickedSale);
  $('#addSaleItem').addEventListener('click', () => { $('#saleItems').insertAdjacentHTML('beforeend', saleItemRowHTML(0)); syncSaleEmpty(); });
  $('#saleItems').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-row"]');
    if (btn) { btn.closest('[data-row]').remove(); syncSaleEmpty(); updateSaleTotals(); }
  });
  syncSaleEmpty();
  const submit = async (confirmed) => {
    const cid = $('#sf-customer').value;
    if (!cid) { toast('مشتری را انتخاب کنید', 'error'); return; }
    const t = updateSaleTotals();
    if (!t.items.length) { toast('حداقل یک کالا اضافه کنید', 'error'); return; }
    if (t.items.some((i) => i.unitPrice <= 0)) { toast('قیمت واحد همه اقلام را وارد کنید', 'error'); return; }
    const cust = findCustomer(cid);
    if (confirmed && cust && cust.creditLimit > 0) {
      const after = customerBalance(cid) + t.total;
      if (after > cust.creditLimit) {
        const ok = await confirmDialog('عبور از سقف اعتبار', cust.name + ' پس از این فاکتور ' + money(after - cust.creditLimit) + ' بالای سقف اعتبار (' + money(cust.creditLimit) + ') قرار می‌گیرد. باز هم ثبت شود؟', 'ثبت فاکتور');
        if (!ok) return;
      }
    }
    try {
      const s = createSale({
        customerId: cid, date: $('#sf-date').value || todayISO(),
        dueDate: addDaysISO(parseInt($('#sf-term').value, 10) || 0, $('#sf-date').value || todayISO()),
        installmentsCount: parseInt($('#sf-instcount').value, 10) || 1, termDays: parseInt($('#sf-term').value, 10) || 30,
        items: t.items, discountAmount: t.disc, discountPercent: t.discPct || 0, clubPoints: t.clubReq, shipping: t.ship, unloading: t.unl, vatRate: parseNum($('#sf-vatrate').value) || 10,
        vatApplies: $('#sf-vat').checked, note: $('#sf-note').value.trim(),
        ...(ui._farmSaleLink ? { farmPrescriptionId: ui._farmSaleLink.prescriptionId, farmVisitId: ui._farmSaleLink.visitId } : {}),
      }, confirmed);
      if (ui._farmSaleLink && typeof linkSaleToPrescription === 'function') { linkSaleToPrescription(s); ui._farmSaleLink = null; }
      toast(confirmed ? 'فاکتور ' + s.number + ' ثبت و موجودی کم شد' : 'پیش‌فاکتور ' + s.number + ' ذخیره شد');
      location.hash = '#/sales/' + s.id;
    } catch (err) { toast(err.message, 'error'); }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(true); });
  $('#saveDraftSale').addEventListener('click', () => submit(false));
  updateSaleTotals();
}

/* ---------- سیستم چاپ فاکتور (طرح مرجع؛ A4/A5 و صفحه‌بندی خودکار) ---------- */
function invTerms(tpl, defaults) {
  const t = (tpl && tpl.terms ? String(tpl.terms) : '').trim();
  if (t) return t.split('\n').map((x) => x.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  return defaults;
}
function shopRows(shop) {
  shop = shop || state.shop || {};
  return [['نام شرکت', shop.name], ['شناسه ملی', shop.nationalId], ['شماره اقتصادی', shop.econCode], ['نشانی', shop.address], ['تلفن', shop.phone]];
}
function invpRow(label, value) { return value ? '<div class="invp-pr"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>' : ''; }
function invoiceDocData(sale, tpl, shop) {
  tpl = tpl || state.invoiceTemplate;
  shop = shop || state.shop;
  if (!sale) return null;
  const c = saleCalc(sale);
  const cust = sale.customerId ? findCustomer(sale.customerId) : sale._customer;
  const isReturn = sale.kind === 'return';
  const orig = isReturn ? findSale(sale.refSaleId) : null;
  const paid = sale.id && state.sales.some((x) => x.id === sale.id) ? salePaid(sale.id) : (sale._paid || 0);
  const rows = (sale.items || []).map((i) => {
    const p = i.productId ? findProduct(i.productId) : null;
    const sup = p && p.supplierId ? findSupplier(p.supplierId) : null;
    const allocTxt = (i.allocations || []).map((al) => 'بچ ' + al.batchNo + ' × ' + faNum(al.qty)).join('، ');
    const sub = [allocTxt, p && p.registrationNo ? 'شماره ثبت: ' + p.registrationNo : ''].filter(Boolean).join(' | ');
    return { name: i.name || (p && p.name) || 'کالا', sub: sub, brand: sup ? sup.name : ((p && p.category) || ''), qty: i.qty, unit: i.unit || (p && p.unit) || '', price: i.unitPrice || 0 };
  });
  let refHTML = '';
  if (isReturn) {
    const extraNote = sale.note && !(orig && sale.note === 'برگشت از فروش فاکتور ' + orig.number) ? ' — ' + esc(sale.note) : '';
    refHTML = '<div class="invp-refbox">' + icon('undo') + '<span>این سند، <strong>برگشت از فاکتور فروش شماره ' + esc(orig ? orig.number : (sale.refSaleId || '—')) + '</strong>' + (orig ? ' مورخ ' + fmtDate(orig.date) : '') + ' است' + (sale.reason ? ' — علت برگشت: <strong>' + esc(sale.reason) + '</strong>' : '') + extraNote + '</span></div>';
  }
  const bank = (state.banks && state.banks[0]) || null;
  const sheba = bank ? (bank.sheba || bank.shaba || bank.iban || '') : '';
  const paymentRows = bank ? [['نام بانک', bank.bankName || bank.name], ['شماره حساب', bank.accountNo], sheba ? ['شماره شبا', sheba] : null, ['نام صاحب حساب', shop.name || '']].filter(Boolean) : [];
  return {
    kindTitle: isReturn ? 'برگشت از فروش' : (sale.status === 'پیش‌فاکتور' ? 'پیش‌فاکتور' : (tpl.type || 'فاکتور فروش')),
    sellerTitle: 'مشخصات فروشنده', buyerTitle: 'مشخصات خریدار',
    sellerRows: shopRows(shop),
    buyerRows: cust ? [['نام', cust.name], ['شناسه ملی', cust.nationalId], ['تلفن', cust.mobile], ['نشانی', [cust.city, cust.address].filter(Boolean).join('، ')]] : [],
    buyerName: cust ? cust.name : '',
    meta: [['شماره فاکتور', sale.number], ['تاریخ صدور', fmtDate(sale.date)], sale.dueDate && !isReturn ? ['تاریخ اعتبار / سررسید', fmtDate(sale.dueDate)] : null].filter(Boolean),
    rows: rows,
    calc: { sub: c.sub, discount: c.discount, discountPercent: sale.discountPercent || 0, clubDiscount: sale.clubDiscount || 0, vat: c.vat, vatRate: sale.vatRate == null ? 10 : sale.vatRate, vatApplies: sale.vatApplies !== false, shipping: c.shipping, unloading: c.unloading, total: c.total },
    paymentRows: paymentRows,
    paidRows: paid > 0 ? [['پرداخت‌شده', money(paid)]].concat(c.total - paid > 0 && !isReturn ? [['مانده قابل پرداخت', money(c.total - paid)]] : []) : [],
    status: sale.status || '',
    note: isReturn ? '' : (sale.note || ''),
    validityText: sale.dueDate && !isReturn ? 'این ' + (sale.status === 'پیش‌فاکتور' ? 'پیش‌فاکتور' : 'فاکتور') + ' تا تاریخ ' + fmtDate(sale.dueDate) + ' اعتبار دارد؛ پس از آن قیمت و موجودی ممکن است تغییر کند.' : '',
    barcodeNo: sale.number,
    termsTitle: 'توضیحات و شرایط فروش',
    terms: invTerms(tpl, ['قیمت‌های مندرج در فاکتور صرفاً برای این فاکتور و تاریخ صدور آن معتبر است.', 'تحویل کالا پس از تأیید پرداخت و هماهنگی با خریدار انجام می‌شود.', 'هرگونه مرجوعی کالا منوط به شرایط شرکت می‌باشد.']),
    signSeller: 'فروشنده', signBuyer: 'خریدار',
    refHTML: refHTML,
  };
}
function purchaseDocData(pur, tpl, shop) {
  tpl = tpl || state.invoiceTemplate;
  shop = shop || state.shop;
  if (!pur) return null;
  const c = purchaseCalc(pur);
  const sup = findSupplier(pur.supplierId);
  const rows = (pur.items || []).map((i) => {
    const p = i.productId ? findProduct(i.productId) : null;
    const sub = [i.batchNo ? 'بچ ' + i.batchNo : '', i.expiryDate ? 'انقضاء ' + fmtDate(i.expiryDate) : ''].filter(Boolean).join(' | ');
    return { name: i.name || (p && p.name) || '', sub: sub, brand: sup ? sup.name : ((p && p.category) || ''), qty: i.qty, unit: i.unit || (p && p.unit) || '', price: i.unitPrice || 0 };
  });
  return {
    kindTitle: 'رسید خرید',
    sellerTitle: 'مشخصات فروشنده (تأمین‌کننده)', buyerTitle: 'مشخصات خریدار',
    sellerRows: sup ? [['نام شرکت', sup.name], ['شناسه ملی', sup.nationalId], ['تلفن', sup.mobile], ['مسئول تماس', sup.contact], ['نشانی', sup.address]] : [],
    buyerRows: shopRows(shop),
    buyerName: sup ? sup.name : '',
    meta: [['شماره خرید', pur.number], ['شماره فاکتور تأمین‌کننده', pur.supplierInvoice], ['تاریخ خرید', fmtDate(pur.date)]].filter((r) => r[1]),
    rows: rows,
    calc: { sub: c.goods, discount: 0, clubDiscount: 0, vat: c.vat, vatRate: pur.vatRate == null ? 10 : pur.vatRate, vatApplies: pur.vatApplies !== false, shipping: c.shipping, unloading: c.unloading, total: c.total },
    paymentRows: [], paidRows: [],
    status: pur.status || '',
    note: pur.note || '',
    validityText: '',
    barcodeNo: pur.number,
    termsTitle: 'توضیحات و شرایط خرید',
    terms: invTerms(tpl, ['کالاها پس از کنترل کیفی و تطابق با حواله، تحویل انبار می‌شوند.', 'مغایرت در تعداد یا کیفیت کالا حداکثر ظرف ۴۸ ساعت از زمان تحویل اعلام شود.', 'هرگونه مرجوعی کالا منوط به شرایط شرکت می‌باشد.']),
    signSeller: 'فروشنده (تأمین‌کننده)', signBuyer: 'خریدار',
    refHTML: '',
  };
}
function invpDims(paperIn, orientIn) {
  const paper = paperIn === 'A5' ? 'A5' : 'A4';
  const land = orientIn === 'افقی';
  const wh = paper === 'A5' ? [148, 210] : [210, 297];
  const pw = land ? wh[1] : wh[0];
  const ph = land ? wh[0] : wh[1];
  const mar = paper === 'A5' ? 4 : 8;
  return { paper: paper, land: land, key: paper.toLowerCase() + (land ? 'l' : ''), mar: mar, wMm: pw - mar * 2 - 1, hMm: ph - mar * 2 - 2, sizeCss: paper + (land ? ' landscape' : ' portrait') };
}
function invpHeadHTML(o, tpl, shop, logo) {
  let h = '<header class="invp-head"><div class="invp-brand">';
  if (tpl.showLogo !== false) h += '<img class="invp-logo" src="' + esc(logo) + '" alt="">';
  h += '<div class="invp-brandtx"><div class="invp-brand-name">' + esc(shop.name || 'فروشگاه') + '</div>';
  const slogan = tpl.headerText && String(tpl.headerText).trim();
  if (slogan) h += '<div class="invp-meta">' + esc(slogan) + '</div>';
  if (shop.address) h += '<div class="invp-meta">' + esc(shop.address) + '</div>';
  if (shop.phone) h += '<div class="invp-meta" dir="ltr">' + esc(shop.phone) + '</div>';
  if (shop.nationalId) h += '<div class="invp-meta">شناسه ملی: <span dir="ltr">' + esc(shop.nationalId) + '</span></div>';
  if (shop.econCode) h += '<div class="invp-meta">کد اقتصادی: <span dir="ltr">' + esc(shop.econCode) + '</span></div>';
  h += '</div></div>';
  h += '<div class="invp-title-block"><div class="invp-title-pill">' + esc(o.kindTitle) + '</div>';
  (o.meta || []).forEach((r, i) => {
    if (i === 0) h += '<div class="invp-no">' + esc(r[0]) + ': <b dir="ltr">' + esc(r[1]) + '</b></div>';
    else h += '<div class="invp-meta">' + esc(r[0]) + ': ' + esc(r[1]) + '</div>';
  });
  if (o.status) h += '<div class="invp-meta">وضعیت: ' + esc(o.status) + '</div>';
  h += '</div></header>';
  return h;
}
function invpPartnersHTML(o) {
  const box = (title, rows) => '<div class="invp-party"><div class="invp-party-title">' + esc(title) + '</div><dl class="invp-party-rows">' + (rows || []).map((r) => invpRow(r[0], r[1])).join('') + '</dl></div>';
  return '<section class="invp-parties">' + box(o.sellerTitle, o.sellerRows) + box(o.buyerTitle, o.buyerRows) + '</section>';
}
function invpTableHTML(o, idxs) {
  let h = '<table class="invp-table"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"><col class="c6"><col class="c7"></colgroup>';
  h += '<thead><tr><th class="c">ردیف</th><th>شرح کالا</th><th>برند / شرکت تولیدکننده</th><th class="c">تعداد</th><th class="c">واحد</th><th class="num">قیمت واحد (تومان)</th><th class="num">مبلغ کل (تومان)</th></tr></thead><tbody>';
  if (!idxs.length) h += '<tr><td colspan="7" class="c invp-empty">قلم‌ی ثبت نشده است</td></tr>';
  idxs.forEach((ri) => {
    const r = o.rows[ri];
    h += '<tr><td class="c">' + faNum(ri + 1) + '</td><td><strong>' + esc(r.name) + '</strong>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</td><td>' + esc(r.brand || '—') + '</td><td class="c">' + faNum(r.qty) + '</td><td class="c">' + esc(r.unit || '') + '</td><td class="num">' + faNum(r.price) + '</td><td class="num">' + faNum(r.qty * r.price) + '</td></tr>';
  });
  h += '</tbody></table>';
  return h;
}
function invpBottomHTML(o, tpl, shop) {
  const c = o.calc;
  let words = '';
  if (tpl.amountInWords !== false) words += '<div class="invp-box--words invp-wordsbox"><b>مبلغ قابل پرداخت به حروف:</b> <span class="invp-words">' + esc(amountWords(c.total)) + '</span></div>';
  if (tpl.showBarcode) words += '<div class="invp-barcode">' + barcodeHTML(o.barcodeNo || '') + '<small dir="ltr">' + esc(o.barcodeNo || '') + '</small></div>';
  let totals = '<div class="invp-totals">';
  totals += '<div class="invp-t-row"><span>جمع کل اقلام</span><b>' + faNum(c.sub) + ' تومان</b></div>';
  if (c.discount > 0) totals += '<div class="invp-t-row invp-neg"><span>تخفیف' + (c.discountPercent > 0 ? ' (' + faNum(c.discountPercent) + '٪)' : '') + (c.clubDiscount > 0 ? ' (شامل امتیاز باشگاه)' : '') + '</span><b>− ' + faNum(c.discount) + ' تومان</b></div>';
  totals += '<div class="invp-t-row"><span>مبلغ خالص</span><b>' + faNum(Math.max(c.sub - c.discount, 0)) + ' تومان</b></div>';
  if (c.vatApplies !== false) totals += '<div class="invp-t-row"><span>ارزش افزوده (' + faNum(c.vatRate == null ? 10 : c.vatRate) + '٪) — افزوده به مبلغ</span><b>+' + faNum(c.vat) + ' تومان</b></div>';
  if (c.shipping > 0) totals += '<div class="invp-t-row"><span>هزینه حمل</span><b>' + faNum(c.shipping) + ' تومان</b></div>';
  if (c.unloading > 0) totals += '<div class="invp-t-row"><span>هزینه تخلیه</span><b>' + faNum(c.unloading) + ' تومان</b></div>';
  totals += '<div class="invp-t-row invp-grand"><span>مبلغ قابل پرداخت</span><b>' + faNum(c.total) + ' تومان</b></div>';
  totals += '</div>';
  let h = '<section class="invp-bottom"><div class="invp-bottomrow"><div class="invp-wordswrap">' + words + '</div>' + totals + '</div>';
  const payItems = [];
  (o.paymentRows || []).forEach((r) => { if (r[1]) payItems.push('<span>' + esc(r[0]) + ': <b>' + esc(r[1]) + '</b></span>'); });
  (o.paidRows || []).forEach((r) => { if (r[1]) payItems.push('<span' + (String(r[0]).indexOf('مانده') === 0 ? ' class="invp-neg"' : '') + '>' + esc(r[0]) + ': <b>' + esc(r[1]) + '</b></span>'); });
  if (payItems.length) h += '<div class="invp-paystrip"><b>اطلاعات پرداخت:</b>' + payItems.join('') + '</div>';
  const termsList = (o.validityText ? [o.validityText] : []).concat(o.terms || []);
  if (termsList.length) h += '<div class="invp-termsblock"><div class="invp-terms-title">' + esc(o.termsTitle || 'توضیحات و شرایط فروش') + '</div><ol class="invp-terms">' + termsList.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ol></div>';
  if (o.note) h += '<div class="invp-note">توضیحات: ' + esc(o.note) + '</div>';
  if (tpl.showSignature !== false || tpl.showStamp) {
    h += '<div class="invp-signs">';
    h += '<div class="invp-sign"><div class="invp-sign-line"></div><span>امضا و مهر ' + esc(o.signSeller) + '</span>' + (tpl.showStamp ? '<div class="invp-stamp">' + esc(shop.name || '') + '</div>' : '') + '</div>';
    h += '<div class="invp-sign"><div class="invp-sign-line"></div><span>امضا و مهر ' + esc(o.signBuyer) + '</span></div>';
    h += '</div>';
  }
  h += '</section>';
  return h;
}
function invpFootHTML(o, tpl, shop) {
  const ft = tpl.footerText ? String(tpl.footerText).trim() : '';
  const num = (o.meta && o.meta[0] && o.meta[0][1]) || '';
  const custom = ft && ft !== 'با تشکر از خرید شما' && ft !== 'با ما، کشاورزی را حرفه‌ای تجربه کنید…';
  const line = custom ? ft : ('این فاکتور مطابق صورتحساب معاملات تجاری صادر شده است — ' + (shop.name || '') + (num ? ' — شماره ' + num : ''));
  let h = '<footer class="invp-foot">' + esc(line);
  if (shop.email) h += ' — <span dir="ltr">' + esc(shop.email) + '</span>';
  h += '</footer>';
  return h;
}
function invpContHeadHTML(o, tpl, shop, logo, pageIdx, pageCount) {
  const num = (o.meta && o.meta[0] && o.meta[0][1]) || '';
  let h = '<div class="invp-conthead">';
  if (tpl.showLogo !== false) h += '<img class="invp-contlogo" src="' + esc(logo) + '" alt="">';
  h += '<div class="invp-conttx"><strong>' + esc(shop.name || '') + '</strong><small>ادامه ' + esc(o.kindTitle) + ' — شماره ' + esc(num) + (o.buyerName ? ' — خریدار: ' + esc(o.buyerName) : '') + '</small></div>';
  h += '<span class="invp-pagebadge">صفحه ' + faNum(pageIdx + 1) + ' از ' + faNum(pageCount) + '</span>';
  h += '</div>';
  return h;
}
function invpSheetOpen(tpl, dims) {
  return '<section class="invp-sheet invp--' + dims.key + '" style="--ip:' + esc(tpl.primary || '#153F32') + ';--is:' + esc(tpl.secondary || '#27845D') + '">';
}
function buildInvoiceSheets(mount, o, tpl, shop, override) {
  if (!mount || !o) return 0;
  tpl = tpl || state.invoiceTemplate || {};
  shop = shop || state.shop || {};
  const dims = invpDims(override && override.paper, override && override.orient);
  const logo = shop.logoData ? shop.logoData : 'assets/logo-saren.jpg';
  const MM = 96 / 25.4;
  const usableH = dims.hMm * MM;
  const allIdx = o.rows.map((r, i) => i);
  const probe = document.createElement('div');
  probe.className = 'invp-sheet invp--' + dims.key + ' invp-probe';
  probe.style.cssText = 'width:' + dims.wMm + 'mm;--ip:' + esc(tpl.primary || '#153F32') + ';--is:' + esc(tpl.secondary || '#27845D');
  document.body.appendChild(probe);
  const mb = (el) => {
    if (!el) return 0;
    const cs = getComputedStyle(el);
    return el.offsetHeight + parseFloat(cs.marginTop || 0) + parseFloat(cs.marginBottom || 0);
  };
  const setProbe = (html) => { probe.innerHTML = html; };
  const q = (sel) => probe.querySelector(sel);
  /* اندازه‌گیری بلوک‌های ثابت صفحه اول */
  setProbe('<div class="invp-pad">' + invpHeadHTML(o, tpl, shop, logo) + (o.refHTML || '') + invpPartnersHTML(o) + '</div>' + invpFootHTML(o, tpl, shop));
  const padCs = getComputedStyle(q('.invp-pad'));
  const padExtra = parseFloat(padCs.paddingTop || 0) + parseFloat(padCs.paddingBottom || 0);
  const firstFixed = mb(q('.invp-head')) + (mb(q('.invp-refbox')) + mb(q('.invp-partners'))) + padExtra;
  const footH = mb(q('.invp-foot'));
  /* اندازه‌گیری جدول و ارتفاع هر ردیف */
  setProbe('<div class="invp-pad">' + invpTableHTML(o, allIdx) + '</div>');
  const tableEl = q('.invp-table');
  const theadH = mb(q('.invp-table thead')) + (tableEl ? parseFloat(getComputedStyle(tableEl).marginTop || 0) : 0);
  const rowHs = [...probe.querySelectorAll('.invp-table tbody tr')].map((tr) => tr.offsetHeight);
  /* اندازه‌گیری سربرگ ادامه و یادداشت ادامه */
  setProbe('<div class="invp-pad">' + invpContHeadHTML(o, tpl, shop, logo, 1, 2) + '<div class="invp-contnote">ادامه اقلام در صفحه بعد …</div></div>');
  const contBoth = mb(q('.invp-conthead')) + mb(q('.invp-contnote'));
  const contHeadH = mb(q('.invp-conthead'));
  const noteH = Math.max(0, contBoth - contHeadH);
  /* اندازه‌گیری بلوک پایانی (جمع‌بندی و امضاها) */
  setProbe('<div class="invp-pad">' + invpBottomHTML(o, tpl, shop) + '</div>');
  const bottomH = mb(q('.invp-bottom'));
  probe.remove();
  const SAFETY = 6;
  const capFirst = Math.max(60, usableH - firstFixed - theadH - footH - SAFETY);
  const capCont = Math.max(60, usableH - contHeadH - theadH - footH - noteH - SAFETY);
  const rH = (ri) => rowHs[ri] || 30;
  /* صفحه‌بندی متوازن: صفحه‌ها به‌ترتیب پر می‌شوند؛ اگر همه ردیف‌ها در صفحه جاری جا شدند
     ولی بلوک پایانی جا نشد، ردیف‌های انتهایی به صفحه بعد برگردانده می‌شوند. */
  let pages = [];
  let idx = 0;
  let guard = 0;
  while (idx < allIdx.length) {
    if (++guard > 1000) { pages.push(allIdx.slice(idx)); idx = allIdx.length; break; }
    const pi = pages.length;
    const capFull = pi === 0 ? capFirst : capCont;
    let remH = 0;
    for (let k = idx; k < allIdx.length; k++) remH += rH(allIdx[k]);
    if (remH + bottomH <= capFull) { pages.push(allIdx.slice(idx)); idx = allIdx.length; break; }
    let take = [];
    let th = 0;
    while (idx < allIdx.length) {
      const ri = allIdx[idx];
      if (take.length && th + rH(ri) > capFull) break;
      take.push(ri);
      th += rH(ri);
      idx++;
    }
    // صفحه هرگز خالی نمی‌شود: حتی اگر یک ردیف + بلوک پایانی از ظرفیت بیشتر شود،
    // همان یک ردیف با بلوک پایانی روی صفحه می‌ماند (به‌جای حلقهٔ بی‌نهایت)
    while (take.length > 1 && idx >= allIdx.length && th + bottomH > capFull) {
      const m = take.pop();
      th -= rH(m);
      idx--;
    }
    pages.push(take);
  }
  if (!pages.length) pages = [[]];
  const total = pages.length;
  let html = '';
  pages.forEach((idxs, pi) => {
    const isLast = pi === total - 1;
    html += invpSheetOpen(tpl, dims);
    if (pi === 0) html += '<div class="invp-pad">' + invpHeadHTML(o, tpl, shop, logo) + (o.refHTML || '') + invpPartnersHTML(o);
    else html += '<div class="invp-pad">' + invpContHeadHTML(o, tpl, shop, logo, pi, total);
    html += invpTableHTML(o, idxs);
    if (isLast) html += invpBottomHTML(o, tpl, shop);
    else html += '<div class="invp-contnote">ادامه اقلام در صفحه بعد …</div>';
    html += '</div>' + invpFootHTML(o, tpl, shop) + '</section>';
  });
  mount.innerHTML = html;
  return total;
}
function invpPrintControlsHTML(tpl) {
  const paper = tpl && tpl.paper === 'A5' ? 'A5' : 'A4';
  const orient = tpl && tpl.orientation === 'افقی' ? 'افقی' : 'عمودی';
  let h = '<div class="card invp-controls no-print"><div class="invp-ctl-group"><span class="invp-ctl-lbl">اندازه کاغذ:</span>';
  h += ['A4', 'A5'].map((p) => '<button type="button" class="chip invp-paper-chip' + (paper === p ? ' active' : '') + '" data-invp-paper="' + p + '">' + p + '</button>').join('');
  h += '</div><div class="invp-ctl-group"><span class="invp-ctl-lbl">جهت:</span>';
  h += ['عمودی', 'افقی'].map((p) => '<button type="button" class="chip invp-orient-chip' + (orient === p ? ' active' : '') + '" data-invp-orient="' + p + '">' + p + '</button>').join('');
  h += '</div><span id="invpPageInfo" class="invp-pageinfo"></span>';
  h += '<button type="button" class="btn btn-primary" data-action="print-invoice">' + icon('printer') + ' چاپ / دانلود PDF</button></div>';
  return h;
}
function bindInvoicePrint(kind, id) {
  const mount = $('#invpMount'); if (!mount) return;
  const tpl = state.invoiceTemplate || {};
  const data = kind === 'sale' ? invoiceDocData(findSale(id), tpl, state.shop) : purchaseDocData(state.purchases.find((x) => x.id === id), tpl, state.shop);
  if (!data) return;
  let paper = tpl.paper === 'A5' ? 'A5' : 'A4';
  let orient = tpl.orientation === 'افقی' ? 'افقی' : 'عمودی';
  const render = () => {
    ui.invPaper = paper; ui.invOrient = orient;
    let n = 0;
    try { n = buildInvoiceSheets(mount, data, tpl, state.shop, { paper: paper, orient: orient }); } catch (e) { console.error(e); }
    const info = $('#invpPageInfo');
    if (info) info.textContent = n > 1 ? (faNum(n) + ' صفحه — چندصفحه‌ای') : 'تک‌صفحه‌ای';
    $$('.invp-paper-chip').forEach((c) => c.classList.toggle('active', c.dataset.invpPaper === paper));
    $$('.invp-orient-chip').forEach((c) => c.classList.toggle('active', c.dataset.invpOrient === orient));
  };
  const ctr = $('.invp-controls');
  if (ctr) ctr.addEventListener('click', (e) => {
    const p = e.target.closest('[data-invp-paper]');
    const orr = e.target.closest('[data-invp-orient]');
    if (p) { paper = p.dataset.invpPaper; render(); return; }
    if (orr) { orient = orr.dataset.invpOrient; render(); }
  });
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) document.fonts.ready.then(() => render());
  else render();
}
function viewPurchasePrint(id) {
  const p = state.purchases.find((x) => x.id === id);
  if (!p) return emptyState('doc', 'خرید یافت نشد', 'این خرید وجود ندارد.');
  const tpl = state.invoiceTemplate;
  let h = backLink('#/purchases/' + id, 'بازگشت به خرید');
  h += pageHead('پیش‌نمایش چاپ رسید خرید ' + p.number, 'اندازه کاغذ و جهت را انتخاب کنید؛ تعداد صفحات پیش از چاپ نمایش داده می‌شود.');
  h += invpPrintControlsHTML(tpl);
  h += '<div id="printArea" class="invp-scroll"><div id="invpMount" class="invp-mount"><p class="muted center">در حال آماده‌سازی پیش‌نمایش…</p></div></div>';
  return h;
}
function viewSalePrint(id) {
  const s = findSale(id);
  if (!s) return emptyState('doc', 'فاکتور یافت نشد', 'این فاکتور وجود ندارد.');
  const tpl = state.invoiceTemplate;
  let h = backLink('#/sales/' + id, 'بازگشت به فاکتور');
  h += pageHead('پیش‌نمایش چاپ فاکتور ' + s.number, 'اندازه کاغذ و جهت را انتخاب کنید؛ تعداد صفحات پیش از چاپ نمایش داده می‌شود.');
  h += invpPrintControlsHTML(tpl);
  h += '<div id="printArea" class="invp-scroll"><div id="invpMount" class="invp-mount"><p class="muted center">در حال آماده‌سازی پیش‌نمایش…</p></div></div>';
  return h;
}
function viewSaleDetail(id) {
  const s = findSale(id);
  if (!s) return emptyState('doc', 'فاکتور یافت نشد', 'این فاکتور وجود ندارد یا حذف شده است.', '<a class="btn btn-primary" href="#/sales">بازگشت به فروش‌ها</a>');
  const cust = findCustomer(s.customerId);
  const c = saleCalc(s);
  const paid = salePaid(s.id);
  const rem = saleRemaining(s);
  const receipts = state.receipts.filter((r) => r.saleId === s.id);
  let h = backLink('#/sales', 'بازگشت به فروش‌ها');
  h += pageHead((s.kind === 'return' ? 'برگشت از فروش ' : 'فاکتور فروش ') + s.number, 'تاریخ ' + fmtDate(s.date) + (s.dueDate ? ' · سررسید ' + fmtDate(s.dueDate) : ''), '<a class="btn btn-ghost" href="#/sales/' + s.id + '/print">' + icon('printer') + ' چاپ فاکتور</a>');
  h += '<div class="badges-row">' + toneBadgeForStatus(s) + (s.kind === 'return' ? badge('مرجع: فاکتور ' + ((findSale(s.refSaleId) || {}).number || s.refSaleId), 'b-gray') : '') + (s.vatApplies === false ? badge('معاف از ارزش افزوده', 'b-gray') : badge('ارزش افزوده ' + faNum(s.vatRate ?? 10) + '٪', 'b-blue')) + doveDateBadge(s) + '</div>';
  if (s.kind === 'return') {
    const origR = findSale(s.refSaleId);
    const extraNoteR = s.note && !(origR && s.note === 'برگشت از فروش فاکتور ' + origR.number) ? ' — ' + esc(s.note) : '';
    h += '<div class="info-card amber"><span class="info-ic tone-amber">' + icon('undo') + '</span><div><strong>برگشت از فاکتور فروش شماره ' + esc(origR ? origR.number : (s.refSaleId || '—')) + '</strong>' + (origR ? ' — مورخ ' + fmtDate(origR.date) : '') + (cust ? ' — مشتری: ' + esc(cust.name) : '') + '<p>علت برگشت: <strong>' + esc(s.reason || 'ثبت نشده') + '</strong>' + extraNoteR + (origR ? ' — <a href="#/sales/' + origR.id + '">مشاهده فاکتور اصلی</a>' : '') + '</p></div></div>';
  }
  if (cust) {
    h += '<section class="card info-card"><div class="card-head"><h3>' + icon('user') + ' ' + esc(cust.name) + '</h3><a class="link-arrow" href="#/customers/' + cust.id + '">پرونده مشتری ' + icon('chevL') + '</a></div>';
    h += '<div class="info-grid"><span>نوع: ' + esc(cust.type) + '</span><span>موبایل: <b dir="ltr">' + esc(cust.mobile) + '</b></span><span>شهر: ' + esc(cust.city || '—') + '</span><span>مانده حساب: <b>' + money(customerBalance(cust.id)) + '</b></span></div>';
    if (cust.address) h += '<p class="muted small">' + esc(cust.address) + '</p>';
    h += '</section>';
  }
  h += '<section class="card"><div class="card-head"><h3>' + icon('box') + ' اقلام</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>شرح کالا</th><th>بچ / انقضاء</th><th>تعداد</th><th>قیمت واحد</th><th>مبلغ</th></tr></thead><tbody>';
  s.items.forEach((i) => {
    const allocTxt = (i.allocations || []).map((al) => esc(al.batchNo) + ' ×' + faNum(al.qty) + (al.expiryDate ? ' (انقضاء ' + fmtDate(al.expiryDate) + ')' : '')).join('<br>') || '—';
    h += '<tr><td><strong>' + esc(i.name) + '</strong><small class="cell-sub">' + esc(i.unit) + '</small></td><td class="small">' + allocTxt + '</td><td>' + faNum(i.qty) + '</td><td>' + money(i.unitPrice) + '</td><td>' + money(i.qty * i.unitPrice) + '</td></tr>';
  });
  h += '</tbody></table></div>';
  h += '<div class="totals-box flat"><div class="t-row"><span>جمع اقلام</span><strong>' + money(c.sub) + '</strong></div>';
  if (c.discount) h += '<div class="t-row"><span>تخفیف' + (c.discountPercent ? ' (' + faNum(c.discountPercent) + '٪)' : '') + '</span><strong>− ' + money(c.discount) + '</strong></div>';
  if (s.vatApplies !== false) h += '<div class="t-row"><span>ارزش افزوده</span><strong>' + money(c.vat) + '</strong></div>';
  if (c.shipping) h += '<div class="t-row"><span>حمل</span><strong>' + money(c.shipping) + '</strong></div>';
  if (c.unloading) h += '<div class="t-row"><span>تخلیه</span><strong>' + money(c.unloading) + '</strong></div>';
  h += '<div class="t-row total"><span>مبلغ قابل پرداخت</span><strong>' + money(c.total) + '</strong></div>';
  h += '<div class="t-row"><span>پرداخت‌شده</span><strong class="text-green">' + money(paid) + '</strong></div>';
  if (s.kind === 'sale' && s.status === 'تأییدشده') h += '<div class="t-row"><span>مانده</span><strong class="' + (rem > 0 ? 'text-danger' : 'text-green') + '">' + money(rem) + '</strong></div>';
  h += '</div>';
  if (s.note) h += '<p class="muted small">یادداشت: ' + esc(s.note) + '</p>';
  h += '</section>';
  if (s.kind === 'sale') {
    const saleReturns = state.sales.filter((x) => x.kind === 'return' && x.refSaleId === s.id);
    if (saleReturns.length) {
      h += '<section class="card"><div class="card-head"><h3>' + icon('undo') + ' برگشت‌های این فاکتور</h3>' + badge(faNum(saleReturns.length) + ' برگشت', 'b-amber') + '</div><ul class="mini-list">';
      saleReturns.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach((x) => {
        h += '<li><a href="#/sales/' + x.id + '"><span class="mini-ic tone-amber">' + icon('undo') + '</span><span><strong>برگشت ' + esc(x.number) + ' — ' + money(saleCalc(x).total) + '</strong><small>' + fmtDate(x.date) + ' — علت: ' + esc(x.reason || 'ثبت نشده') + '</small></span>' + icon('chevL') + '</a></li>';
      });
      h += '</ul></section>';
    }
  }
  if (receipts.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('wallet') + ' پرداخت‌ها</h3></div><ul class="mini-list">';
    receipts.forEach((r) => { h += '<li><span class="mini-ic tone-green">' + icon('banknote') + '</span><span><strong>' + money(r.amount) + ' — ' + esc(r.method) + '</strong><small>' + fmtDate(r.date) + (r.chequeDue ? ' · سررسید چک ' + fmtDate(r.chequeDue) : '') + (r.chequeNumber ? ' · چک ' + esc(r.chequeNumber) : '') + (r.chequeOwner ? ' · صاحب چک: ' + esc(r.chequeOwner) : '') + (r.note ? ' · ' + esc(r.note) : '') + '</small></span></li>'; });
    h += '</ul></section>';
  }
  if (s.kind === 'sale' && s.installments && s.installments.length) {
    const insts = saleInstallments(s);
    h += '<section class="card"><div class="card-head"><h3>' + icon('calendar') + ' جدول اقساط</h3>' + badge(faNum(insts.filter((x) => x.remaining > 0).length) + ' قسط باز', 'b-amber') + '</div>';
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>قسط</th><th>سررسید</th><th>مبلغ قسط</th><th>پرداخت‌شده</th><th>مانده</th><th>وضعیت</th></tr></thead><tbody>';
    insts.forEach((x) => { h += '<tr><td>قسط ' + faNum(x.no) + '</td><td>' + fmtDate(x.dueDate) + '</td><td>' + money(x.amount) + '</td><td>' + money(x.paidAmount) + '</td><td class="num">' + money(x.remaining) + '</td><td>' + badge(x.status, x.status === 'تسویه‌شده' ? 'b-green' : x.status === 'نیمه‌پرداخت' ? 'b-amber' : 'b-gray') + '</td></tr>'; });
    h += '</tbody></table></div></section>';
  }
  h += '<div class="action-bar">';
  if (s.status === 'پیش‌فاکتور') {
    h += '<button class="btn btn-primary" data-action="confirm-sale" data-id="' + s.id + '">' + icon('check') + ' تأیید فاکتور و خروج از انبار</button>';
    h += '<button class="btn btn-danger" data-action="delete-sale" data-id="' + s.id + '">' + icon('trash') + ' حذف پیش‌فاکتور</button>';
  } else if (s.kind === 'sale') {
    if (rem > 0) h += '<a class="btn btn-primary" href="#/payment/sale/' + s.id + '">' + icon('wallet') + ' ثبت دریافت</a>';
    h += '<a class="btn btn-ghost" href="#/sales/' + s.id + '/return">' + icon('undo') + ' ثبت برگشت از فروش</a>';
  }
  h += '</div>';
  return h;
}
function doveDateBadge(s) {
  if (s.kind !== 'sale' || s.status !== 'تأییدشده') return '';
  const rem = saleRemaining(s);
  if (rem > 0 && s.dueDate && s.dueDate < todayISO()) return badge('سررسید گذشته — ' + faNum(daysDiff(s.dueDate, todayISO())) + ' روز', 'b-red');
  if (rem > 0 && s.dueDate) return badge('سررسید ' + fmtDate(s.dueDate), 'b-gray');
  return '';
}
function viewSaleReturn(id) {
  const s = findSale(id);
  if (!s || s.kind !== 'sale' || s.status !== 'تأییدشده') return emptyState('undo', 'برگشت ممکن نیست', 'فقط فاکتورهای تأییدشده را می‌توان برگشت زد.');
  let h = backLink('#/sales/' + id, 'بازگشت به فاکتور');
  h += pageHead('برگشت از فروش ' + s.number, 'کالای برگشتی به همان بچ و انقضای فاکتور اصلی به انبار برمی‌گردد.');
  h += '<form id="returnForm" class="card form-card">';
  s.items.forEach((i, idx) => {
    const returned = (i.allocations || []).reduce((a, al) => a + returnedQtyForBatch(s.id, al.batchId), 0);
    const remain = i.qty - returned;
    h += '<div class="return-row" data-pid="' + i.productId + '"><div><strong>' + esc(i.name) + '</strong><small class="cell-sub">فروش: ' + faNum(i.qty) + ' · برگشت قبلی: ' + faNum(returned) + ' · قابل برگشت: ' + faNum(remain) + ' ' + esc(i.unit) + '</small></div>';
    h += '<label class="fld"><span>تعداد برگشتی</span><input class="inp ret-qty" type="number" min="0" max="' + remain + '" value="0" data-price="' + i.unitPrice + '"></label></div>';
  });
  h += '<div class="totals-box" id="returnTotals"></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>مبلغ استرداد نقدی (تومان)</span><input id="ret-refund" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>روش استرداد</span><select id="ret-method" class="inp"><option>نقد</option><option>حواله بانکی</option><option>کارت</option></select></label>';
  h += '<label class="fld"><span>تاریخ برگشت</span><input id="ret-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld"><span>علت برگشت *</span><select id="ret-reason" class="inp">' + ['آسیب‌دیده', 'تاریخ‌گذشته', 'کالای اشتباه', 'کیفیت نامناسب', 'مازاد بر نیاز', 'سایر'].map((r) => '<option>' + r + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>توضیحات برگشت (اختیاری)</span><input id="ret-note" class="inp" placeholder="مثلاً: آسیب‌دیدگی بسته‌بندی هنگام تحویل"></label>';
  h += '</div>';
  h += '<p class="muted tiny">اگر استرداد نقدی صفر باشد، مبلغ به‌صورت بستانکاری در حساب مشتری می‌نشیند و از خرید بعدی کم می‌شود.</p>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('undo') + ' ثبت برگشت</button></div>';
  h += '</form>';
  return h;
}
function bindSaleReturn(origId) {
  const form = $('#returnForm'); if (!form) return;
  const upd = () => {
    let sub = 0;
    $$('.ret-qty', form).forEach((inp) => { sub += (parseInt(inp.value, 10) || 0) * (parseNum(inp.dataset.price) || 0); });
    const vat = Math.round(sub * 0.1);
    const el = $('#returnTotals');
    if (el) el.innerHTML = '<div class="t-row"><span>جمع برگشتی</span><strong>' + money(sub) + '</strong></div><div class="t-row"><span>ارزش افزوده برگشتی</span><strong>' + money(vat) + '</strong></div><div class="t-row total"><span>کسر از حساب مشتری</span><strong>' + money(sub + vat) + '</strong></div>';
    return sub + vat;
  };
  form.addEventListener('input', upd); upd();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const orig = findSale(origId);
    const items = [];
    $$('.ret-qty', form).forEach((inp) => { const q = parseInt(inp.value, 10) || 0; if (q > 0) items.push({ productId: inp.closest('[data-pid]').dataset.pid, qty: q }); });
    if (!items.length) { toast('تعداد برگشتی حداقل یک قلم را وارد کنید', 'error'); return; }
    try {
      const r = createReturn(orig, items, { date: $('#ret-date').value, reason: ($('#ret-reason') || {}).value || 'سایر', note: $('#ret-note').value.trim(), refund: parseNum($('#ret-refund').value), refundMethod: $('#ret-method').value });
      toast('برگشت ' + r.number + ' ثبت شد و کالا به انبار برگشت');
      location.hash = '#/sales/' + r.id;
    } catch (err) { toast(err.message, 'error'); }
  });
}

/* ================= کالاها ================= */
function productStatus(p) {
  const stock = productStock(p);
  if (stock <= 0) return badge('ناموجود', 'b-red');
  const nb = nearestBatch(p);
  if (nb && nb.expiryDate && daysDiff(todayISO(), nb.expiryDate) <= 30) return badge('انقضای نزدیک', 'b-amber');
  if (stock <= p.minStock) return badge('موجودی کم', 'b-amber');
  return badge('موجود', 'b-green');
}
function productCardHTML(p) {
  const stock = productStock(p);
  const nb = nearestBatch(p);
  let h = '<a class="list-card" href="#/products/' + p.id + '"><span class="list-ic tone-' + categoryTone(p.category) + '">' + icon(categoryIcon(p.category)) + '</span>';
  h += '<span class="list-main"><span class="list-title">' + esc(p.name) + ' ' + badge(p.category, 'b-' + (p.category === 'سم' ? 'amber' : p.category === 'بذر' ? 'yellow' : 'green')) + ' ' + productStatus(p) + '</span>';
  h += '<span class="list-sub muted">کد ' + esc(p.code) + ' · قیمت فروش ' + money(p.salePrice) + ' · خرید ' + money(p.purchasePrice) + '</span>';
  h += '<span class="list-sub muted">موجودی ' + faNum(stock) + ' ' + esc(p.unit) + (nb && nb.expiryDate ? ' · نزدیک‌ترین انقضاء: ' + fmtDate(nb.expiryDate) : '') + ' · نقطه سفارش ' + (p.reorderMode === 'دستی' ? 'دستی' : 'خودکار') + '</span></span>';
  h += icon('chevL') + '</a>';
  return h;
}
function productStatusOf(p) {
  const st = productStock(p);
  if (st <= 0) return 'ناموجود';
  if (st <= (p.minStock || 0)) return 'کم‌موجود';
  return 'موجود';
}
function productsListHTML(q, cat) {
  const stF = ui.productStatus || 'همه';
  const list = state.products.filter((p) => (cat === 'همه' || p.category === cat) && (stF === 'همه' || productStatusOf(p) === stF) && (!q || toEnDigits(p.name + p.code).includes(toEnDigits(q))));
  if (!list.length) return emptyState('box', 'کالایی یافت نشد', 'کالای کود، سم یا بذر جدید اضافه کنید یا از فایل وارد کنید.', '<a class="btn btn-primary" href="#/products/new">' + icon('plus') + ' کالای جدید</a>');
  return list.map(productCardHTML).join('');
}
function viewProducts() {
  let h = pageHead('کالاها', faNum(state.products.length) + ' کالا ثبت شده', '<a class="btn btn-primary" href="#/products/new">' + icon('plus') + ' کالای جدید</a>');
  h += '<div class="head-btn-row"><button type="button" class="btn btn-ghost" data-action="print-labels">' + icon('tag') + ' چاپ برچسب</button><a class="btn btn-ghost" href="#/settings/import">' + icon('upload') + ' ورود اکسل</a><a class="btn btn-ghost" href="#/reorder">' + icon('cart') + ' پیشنهاد خرید</a></div>';
  h += '<div class="search-box">' + icon('search') + '<input id="productSearch" type="search" placeholder="جستجو بر اساس نام یا کد..." value="' + esc(ui.productQuery) + '"></div>';
  h += '<div class="seg-row prod-status-seg">' + ['همه', 'موجود', 'کم‌موجود', 'ناموجود'].map((s2) => '<button type="button" class="seg-btn' + ((ui.productStatus || 'همه') === s2 ? ' active' : '') + '" data-action="chip" data-group="productStatus" data-value="' + s2 + '">' + s2 + '</button>').join('') + '</div>';
  h += chipsHTML(['همه', 'کود', 'سم', 'بذر'], ui.productCat, 'productCat');
  h += '<div id="productsList" class="list-stack">' + productsListHTML(ui.productQuery, ui.productCat) + '</div>';
  return h;
}
function bindProductsList() {
  const inp = $('#productSearch');
  if (inp) inp.addEventListener('input', () => { ui.productQuery = inp.value; const el = $('#productsList'); if (el) el.innerHTML = productsListHTML(ui.productQuery, ui.productCat); });
}
function printLabelsHTML() {
  const rows = state.products.map((p) => '<div class="label-item"><strong>' + esc(p.name) + '</strong><span dir="ltr">' + esc(p.code) + '</span><small>' + money(p.salePrice) + '</small></div>').join('');
  openModal('<div class="modal-head"><h3>' + icon('tag') + ' برچسب کالاها</h3><button class="icon-btn" data-modal-result="false">' + icon('x') + '</button></div><div class="labels-grid">' + rows + '</div><div class="modal-actions"><button class="btn btn-ghost" data-modal-result="false">بستن</button><button class="btn btn-primary" data-action="print-page">' + icon('printer') + ' چاپ برچسب‌ها</button></div>');
}
function viewProductForm(id) {
  const p = id ? findProduct(id) : null;
  const isNew = !p;
  let h = backLink(isNew ? '#/products' : '#/products/' + id, 'بازگشت');
  h += pageHead(isNew ? 'کالای جدید' : 'ویرایش کالا', p ? esc(p.code) + ' — ' + esc(p.category) : 'کود، سم یا بذر جدید به انبار اضافه کنید');
  h += '<form id="productForm" class="card form-card" data-id="' + (p ? p.id : '') + '">';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>نام کالا *</span><input id="pf-name" class="inp" required value="' + esc(p ? p.name : '') + '" placeholder="مثلاً کود اوره ۴۶٪"></label>';
  h += '<label class="fld"><span>کد کالا *</span><input id="pf-code" class="inp" required dir="ltr" value="' + esc(p ? p.code : '') + '" placeholder="KD-005"></label>';
  h += '<label class="fld"><span>دسته *</span><select id="pf-cat" class="inp">' + ['کود', 'سم', 'بذر', 'سایر نهاده'].map((c) => '<option' + (p && p.category === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>واحد سنجش *</span><select id="pf-unit" class="inp">' + ['کیسه', 'کیلوگرم', 'تن', 'لیتر', 'بسته', 'عدد', 'قوطی', 'پاکت'].map((u) => '<option' + (p && p.unit === u ? ' selected' : '') + '>' + u + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>قیمت خرید (تومان)</span><input id="pf-buy" class="inp" type="text" inputmode="numeric" value="' + (p ? faNum(p.purchasePrice) : '') + '"></label>';
  h += '<label class="fld"><span>قیمت فروش (تومان)</span><input id="pf-sale" class="inp" type="text" inputmode="numeric" value="' + (p ? faNum(p.salePrice) : '') + '"></label>';
  h += '<label class="fld"><span>حداقل موجودی (هشدار)</span><input id="pf-min" class="inp" type="number" min="0" value="' + (p ? p.minStock : 0) + '"></label>';
  h += '<label class="fld"><span>مکان قفسه / انبار</span><input id="pf-shelf" class="inp" value="' + esc(p ? (p.shelf || '') : '') + '" placeholder="مثلاً راهرو ۲، قفسه ۵"></label>';
  h += '<label class="fld"><span>وزن هر واحد (کیلوگرم)</span><input id="pf-weight" class="inp" type="number" min="0" step="0.01" value="' + (p && p.weight ? p.weight : '') + '" placeholder="0"></label>';
  h += '<label class="fld"><span>تأمین‌کننده پیش‌فرض</span><select id="pf-sup" class="inp"><option value="">— بدون تأمین‌کننده —</option>' + state.suppliers.map((s) => '<option value="' + s.id + '"' + (p && p.supplierId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>شماره ثبت سموم (فقط سم)</span><input id="pf-reg" class="inp" value="' + esc(p ? (p.registrationNo || '') : '') + '" placeholder="مثلاً 32145"></label>';
  h += '<label class="fld"><span>زمان تأمین (روز)</span><input id="pf-lead" class="inp" type="number" min="0" placeholder="پیش‌فرض تنظیمات انبار" value="' + (p && p.leadDays ? p.leadDays : '') + '"></label>';
  h += '</div>';
  h += '<fieldset class="fieldset"><legend>نقطه سفارش</legend><div class="radio-row">';
  h += '<label class="radio-card"><input type="radio" name="pf-reorder" value="خودکار"' + (!p || p.reorderMode !== 'دستی' ? ' checked' : '') + '><span><strong>خودکار</strong><small>مصرف روزانه × زمان تأمین + موجودی ایمنی (تنظیمات انبار)</small></span></label>';
  h += '<label class="radio-card"><input type="radio" name="pf-reorder" value="دستی"' + (p && p.reorderMode === 'دستی' ? ' checked' : '') + '><span><strong>دستی</strong><small>کالاهایی که در فرم کالا «دستی» شده‌اند از قاعدهٔ خودکار مستثنایند.</small></span></label>';
  h += '</div><div id="pf-manual" class="form-grid" style="display:none">';
  h += '<label class="fld"><span>نقطه سفارش دستی (عدد موجودی)</span><input id="pf-manual-point" class="inp" type="number" min="0" value="' + (p ? (p.manualReorder || 0) : 0) + '"></label>';
  h += '<label class="fld"><span>مقدار سفارش دستی</span><input id="pf-manual-qty" class="inp" type="number" min="0" value="' + (p ? (p.manualQty || 0) : 0) + '"></label>';
  h += '</div></fieldset>';
  if (isNew) {
    h += '<fieldset class="fieldset"><legend>بچ اولیه (اختیاری)</legend><div class="form-grid">';
    h += '<label class="fld"><span>شماره بچ / سری ساخت</span><input id="pf-batch" class="inp" placeholder="مثلاً UR-1405-30"></label>';
    h += '<label class="fld"><span>موجودی اولیه</span><input id="pf-qty" class="inp" type="number" min="0" value="0"></label>';
    h += '<label class="fld"><span>تاریخ تولید</span><input id="pf-prod" class="inp" type="date"></label>';
    h += '<label class="fld"><span>تاریخ انقضاء</span><input id="pf-exp" class="inp" type="date"></label>';
    h += '<label class="fld"><span>بخش انبار بچ اولیه</span><select id="pf-warehouse" class="inp">' + (typeof warehouseOptionsHTML === 'function' ? warehouseOptionsHTML(defaultWarehouseId()) : '') + '</select></label>';
    h += '</div></fieldset>';
  }
  h += '<label class="fld"><span>توضیحات / نحوه مصرف</span><textarea id="pf-desc" class="inp" rows="2">' + esc(p ? (p.desc || '') : '') + '</textarea></label>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + (isNew ? ' ثبت کالا' : ' ذخیره تغییرات') + '</button>';
  if (p) h += '<button type="button" class="btn btn-danger" data-action="delete-product" data-id="' + p.id + '">' + icon('trash') + ' حذف کالا</button>';
  h += '</div></form>';
  return h;
}
function bindProductForm() {
  const form = $('#productForm'); if (!form) return;
  const updManual = () => { const manual = document.querySelector('input[name="pf-reorder"]:checked').value === 'دستی'; $('#pf-manual').style.display = manual ? '' : 'none'; };
  $$('input[name="pf-reorder"]').forEach((r) => r.addEventListener('change', updManual)); updManual();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#pf-name').value.trim(), code = $('#pf-code').value.trim();
    if (!name || !code) { toast('نام و کد کالا الزامی است', 'error'); return; }
    const id = form.dataset.id;
    const dup = state.products.find((p) => p.code.toLowerCase() === code.toLowerCase() && p.id !== id);
    if (dup) { toast('کد کالا تکراری است', 'error'); return; }
    const mode = document.querySelector('input[name="pf-reorder"]:checked').value;
    const fields = {
      name, code, category: $('#pf-cat').value, unit: $('#pf-unit').value,
      purchasePrice: parseNum($('#pf-buy').value), salePrice: parseNum($('#pf-sale').value),
      minStock: parseInt($('#pf-min').value, 10) || 0, supplierId: $('#pf-sup').value,
      registrationNo: $('#pf-reg').value.trim(), shelf: $('#pf-shelf').value.trim(), weight: parseFloat($('#pf-weight').value) || 0, leadDays: parseInt($('#pf-lead').value, 10) || 0,
      reorderMode: mode, manualReorder: parseInt($('#pf-manual-point').value, 10) || 0, manualQty: parseInt($('#pf-manual-qty').value, 10) || 0,
      desc: $('#pf-desc').value.trim(),
    };
    if (id) {
      Object.assign(findProduct(id), fields);
      toast('کالا به‌روزرسانی شد');
      saveState(); location.hash = '#/products/' + id;
    } else {
      const p = Object.assign({ id: uid('k'), batches: [] }, fields);
      const q = parseInt($('#pf-qty').value, 10) || 0;
      if (q > 0) p.batches.push({ id: uid('B'), batchNo: $('#pf-batch').value.trim() || ('B-' + (state.counters.product++)), qty: q, cost: fields.purchasePrice || 0, productionDate: $('#pf-prod').value, expiryDate: $('#pf-exp').value, warehouseId: ($('#pf-warehouse') || {}).value || defaultWarehouseId() });
      state.products.push(p);
      toast('کالا ثبت شد');
      saveState(); location.hash = '#/products/' + p.id;
    }
  });
}
function viewProductDetail(id) {
  const p = findProduct(id);
  if (!p) return emptyState('box', 'کالا یافت نشد', 'این کالا وجود ندارد.');
  const stock = productStock(p);
  const nb = nearestBatch(p);
  let h = backLink('#/products', 'بازگشت به کالاها');
  h += pageHead(p.name, p.code + ' · ' + p.category + (p.registrationNo ? ' · شماره ثبت سموم: ' + p.registrationNo : ''), '<a class="btn btn-primary" href="#/products/' + p.id + '/edit">' + icon('pencil') + ' ویرایش کالا</a>');
  h += '<div class="badges-row">' + productStatus(p) + badge('نقطه سفارش ' + p.reorderMode, p.reorderMode === 'دستی' ? 'b-purple' : 'b-blue') + badge('موجودی ' + faNum(stock) + ' ' + p.unit, 'b-gray') + '</div>';
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('box', 'موجودی کل', faNum(stock) + ' ' + esc(p.unit), 'green', 'حداقل هشدار: ' + faNum(p.minStock));
  h += statCard('wallet', 'ارزش موجودی (به قیمت خرید)', money(batchCostValue(p)), 'amber');
  h += statCard('tag', 'قیمت فروش', money(p.salePrice), 'blue', 'خرید: ' + money(p.purchasePrice));
  h += statCard('clock', 'نزدیک‌ترین انقضاء', nb && nb.expiryDate ? fmtDate(nb.expiryDate) : '—', 'red', nb ? ('بچ ' + nb.batchNo + ' — ' + faNum(nb.qty) + ' ' + p.unit) : '');
  h += '</section>';
  if (p.desc) h += '<p class="card pad muted">' + esc(p.desc) + '</p>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' بچ‌ها و انقضاء</h3></div>';
  if (!(p.batches || []).length) h += '<p class="muted pad">بچی ثبت نشده است. از بخش خرید، بچ جدید وارد کنید.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>شماره بچ</th><th>انبار</th><th>تولید</th><th>انقضاء</th><th>موجودی بچ</th><th>قیمت خرید بچ</th><th>ارزش</th><th></th></tr></thead><tbody>';
    (p.batches || []).slice().sort((a, b2) => (a.expiryDate || '9999').localeCompare(b2.expiryDate || '9999')).forEach((b) => {
      const d = b.expiryDate ? daysDiff(todayISO(), b.expiryDate) : null;
      const expCls = d !== null && d < 0 ? 'text-danger' : d !== null && d <= 30 ? 'text-warn' : '';
      h += '<tr><td><strong dir="ltr">' + esc(b.batchNo) + '</strong></td><td>' + esc(warehouseName(batchWarehouseId(b))) + '</td><td>' + (b.productionDate ? fmtDate(b.productionDate) : '—') + '</td><td class="' + expCls + '">' + (b.expiryDate ? fmtDate(b.expiryDate) + (d !== null ? ' <small>(' + (d < 0 ? 'منقضی' : faNum(d) + ' روز مانده') + ')</small>' : '') : '—') + '</td><td>' + faNum(b.qty) + ' ' + esc(p.unit) + '</td><td>' + money(b.cost) + '</td><td>' + money(b.qty * b.cost) + '</td><td><button type="button" class="btn btn-ghost btn-sm" data-action="adjust-batch" data-pid="' + p.id + '" data-bid="' + b.id + '">اصلاح موجودی</button></td></tr>';
    });
    h += '</tbody></table></div>';
  }
  h += '<form id="batchAdjustForm" class="inner-form" data-pid="' + p.id + '"><h4>اصلاح موجودی بچ (انبارگردانی)</h4><div class="form-grid">';
  h += '<label class="fld"><span>بچ</span><select id="ba-batch" class="inp">' + (p.batches || []).map((b) => '<option value="' + b.id + '">' + esc(b.batchNo) + ' — موجودی ' + faNum(b.qty) + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>تغییر تعداد (+ افزایش / − کاهش)</span><input id="ba-delta" class="inp" type="number" step="1" required placeholder="مثلاً -2"></label>';
  h += '<label class="fld"><span>علت</span><input id="ba-reason" class="inp" placeholder="اختلاف انبارگردانی"></label>';
  h += '</div><button class="btn btn-primary" type="submit">' + icon('save') + ' ثبت اصلاح موجودی</button><p class="muted tiny">کاهش موجودی خودکار سند «اختلافات موجودی 5903» می‌زند؛ افزایش، برگشت همان حساب است.</p></form>';
  h += '<form id="batchTransferForm" class="inner-form" data-pid="' + p.id + '"><h4>انتقال بین بخش‌های انبار</h4><div class="form-grid">';
  h += '<label class="fld"><span>بچ مبدأ</span><select id="bt-batch" class="inp">' + (p.batches || []).map((b) => '<option value="' + b.id + '">' + esc(b.batchNo) + ' — ' + esc(warehouseName(batchWarehouseId(b))) + ' — موجودی ' + faNum(b.qty) + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>مقدار انتقال</span><input id="bt-qty" class="inp" type="number" min="1" required></label>';
  h += '<label class="fld"><span>بخش مقصد</span><select id="bt-wh" class="inp">' + (typeof warehouseOptionsHTML === 'function' ? warehouseOptionsHTML('') : '') + '</select></label>';
  h += '</div><button class="btn btn-primary" type="submit">' + icon('save') + ' ثبت انتقال</button><p class="muted tiny">موجودی کل کالا ثابت می‌ماند؛ فقط بچ بین بخش‌ها (فروشگاه/انبار/انبار امانی کالا و…) جابه‌جا می‌شود.</p></form>';
  h += '</section>';
  const related = state.sales.filter((s) => s.items.some((i) => i.productId === p.id)).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  if (related.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('doc') + ' آخرین فروش‌ها</h3></div><ul class="mini-list">';
    related.forEach((s) => { const i = s.items.find((x) => x.productId === p.id); h += '<li><a href="#/sales/' + s.id + '"><span class="mini-ic tone-green">' + icon('doc') + '</span><span><strong>' + (s.kind === 'return' ? 'برگشت ' : 'فاکتور ') + esc(s.number) + ' — ' + esc((findCustomer(s.customerId) || {}).name || '') + '</strong><small>' + fmtDate(s.date) + ' · ' + (s.kind === 'return' ? '−' : '') + faNum(i.qty) + ' ' + esc(p.unit) + '</small></span>' + icon('chevL') + '</a></li>'; });
    h += '</ul></section>';
  }
  h += '<div class="action-bar"><a class="btn btn-primary" href="#/purchases/new" data-action="prefill-product" data-pid="' + p.id + '">' + icon('truck') + ' خرید جدید این کالا</a><a class="btn btn-ghost" href="#/sales/new" data-action="prefill-product-sale" data-pid="' + p.id + '">' + icon('doc') + ' فروش این کالا</a><a class="btn btn-ghost" href="#/products/' + p.id + '/ledger">' + icon('book') + ' کاردکس کالا</a></div>';
  return h;
}
function bindProductDetail() {
  const form = $('#batchAdjustForm');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = findProduct(form.dataset.pid);
    const b = (p.batches || []).find((x) => x.id === $('#ba-batch').value);
    const delta = parseInt($('#ba-delta').value, 10) || 0;
    if (!b || !delta) { toast('مقدار تغییر را وارد کنید', 'error'); return; }
    if (b.qty + delta < 0) { toast('موجودی بچ منفی نمی‌شود', 'error'); return; }
    const reason = $('#ba-reason').value.trim() || 'اصلاح موجودی';
    b.qty += delta;
    const amt = Math.abs(delta) * (b.cost || 0);
    if (amt > 0) {
      if (delta < 0) postJournal(todayISO(), reason + ' — ' + p.name + ' (بچ ' + b.batchNo + ')', [{ code: '5903', debit: amt }, { code: '1105', credit: amt }], reason);
      else postJournal(todayISO(), reason + ' — ' + p.name + ' (بچ ' + b.batchNo + ')', [{ code: '1105', debit: amt }, { code: '5903', credit: amt }], reason);
      state.expenses.push({ id: uid('E'), date: todayISO(), title: reason + ' — ' + p.name, accountCode: '5903', amount: amt, method: 'نقد', adjustment: true });
    }
    saveState();
    toast('موجودی بچ اصلاح شد');
    render();
  });
  const tform = $('#batchTransferForm');
  if (tform) tform.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      transferBatch(tform.dataset.pid, $('#bt-batch').value, parseInt($('#bt-qty').value, 10) || 0, $('#bt-wh').value);
      toast('انتقال بین انبارها ثبت شد');
      render();
    } catch (err) { toast(err.message, 'error'); }
  });
}

/* ================= مشتریان ================= */
function customerCardHTML(c) {
  const bal = customerBalance(c.id);
  const used = c.creditLimit > 0 ? Math.min(100, Math.max(0, (Math.max(bal, 0) / c.creditLimit) * 100)) : 0;
  let h = '<a class="list-card" href="#/customers/' + c.id + '"><span class="list-ic tone-blue">' + icon(customerTypeIcon(c.type)) + '</span>';
  h += '<span class="list-main"><span class="list-title">' + esc(c.name) + ' ' + badge(c.type, 'b-blue') + '</span>';
  h += '<span class="list-sub muted">' + esc(c.mobile) + (c.city ? ' · ' + esc(c.city) : '') + ' · سقف اعتبار ' + money(c.creditLimit || 0) + '</span>';
  h += '<span class="credit-bar"><span style="width:' + used + '%"></span></span></span>';
  h += '<span class="list-side"><strong class="' + (bal > 0 ? 'text-danger' : bal < 0 ? 'text-green' : 'muted') + '">' + (bal === 0 ? 'تسویه' : money(Math.abs(bal))) + '</strong><small class="muted tiny">' + (bal > 0 ? 'بدهکار' : bal < 0 ? 'بستانکار' : '') + '</small></span>' + icon('chevL') + '</a>';
  return h;
}
function customersListHTML(q, type) {
  const list = state.customers.filter((c) => (type === 'همه' || c.type === type) && (!q || toEnDigits(c.name + c.mobile).includes(toEnDigits(q))));
  if (!list.length) return emptyState('users', 'مشتری یافت نشد', 'کشاورز یا فروشگاه سم‌فروشی جدید اضافه کنید.', '<a class="btn btn-primary" href="#/customers/new">' + icon('plus') + ' مشتری جدید</a>');
  return list.map(customerCardHTML).join('');
}
function viewCustomers() {
  let h = pageHead('مشتریان', 'کشاورزان، فروشگاه‌های سم‌فروشی و تعاونی‌ها', '<a class="btn btn-primary" href="#/customers/new">' + icon('userPlus') + ' مشتری جدید</a>');
  h += '<div class="search-box">' + icon('search') + '<input id="customerSearch" type="search" placeholder="جستجو نام یا موبایل…" value="' + esc(ui.customerQuery) + '"></div>';
  h += chipsHTML(['همه', 'کشاورز', 'فروشگاه', 'تعاونی', 'تأمین‌کننده'], ui.customerType, 'customerType');
  h += '<div id="customersList" class="list-stack">' + customersListHTML(ui.customerQuery, ui.customerType) + '</div>';
  return h;
}
function bindCustomersList() {
  const inp = $('#customerSearch');
  if (inp) inp.addEventListener('input', () => { ui.customerQuery = inp.value; const el = $('#customersList'); if (el) el.innerHTML = customersListHTML(ui.customerQuery, ui.customerType); });
}
function viewCustomerForm(id) {
  const c = id ? findCustomer(id) : null;
  let h = backLink(id ? '#/customers/' + id : '#/customers', 'بازگشت');
  h += pageHead(c ? 'ویرایش مشتری' : 'مشتری جدید', 'اطلاعات کشاورز، فروشگاه سم‌فروشی یا تعاونی');
  h += '<form id="customerForm" class="card form-card" data-id="' + (c ? c.id : '') + '"><div class="form-grid">';
  h += '<label class="fld"><span>نام و نام خانوادگی / نام فروشگاه *</span><input id="cf-name" class="inp" required value="' + esc(c ? c.name : '') + '"></label>';
  h += '<label class="fld"><span>نوع مشتری</span><select id="cf-type" class="inp">' + ['کشاورز', 'فروشگاه', 'تعاونی'].map((t) => '<option' + (c && c.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>شماره موبایل *</span><input id="cf-mobile" class="inp" required dir="ltr" inputmode="tel" value="' + esc(c ? c.mobile : '') + '" placeholder="09xxxxxxxxx"></label>';
  h += '<label class="fld"><span>کد ملی / شناسه ملی</span><input id="cf-nid" class="inp" dir="ltr" value="' + esc(c ? (c.nationalId || '') : '') + '"></label>';
  h += '<label class="fld"><span>شهر / روستا</span><input id="cf-city" class="inp" value="' + esc(c ? (c.city || '') : '') + '" placeholder="مثلاً ورامین — روستای علی‌آباد"></label>';
  h += '<label class="fld"><span>معرف (مشتری‌ای که این مشتری را معرفی کرده)</span><select id="cf-referredby" class="inp"><option value="">ندارد</option>' + state.customers.filter((x) => !c || x.id !== c.id).map((x) => '<option value="' + x.id + '"' + (c && c.referredBy === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>سقف اعتبار فروش نسیه (تومان)</span><input id="cf-credit" class="inp" type="text" inputmode="numeric" value="' + (c ? faNum(c.creditLimit || 0) : '۰') + '"></label>';
  h += '<label class="fld"><span>مهلت تسویه پیش‌فرض (روز)</span><input id="cf-term" class="inp" type="number" min="0" value="' + (c ? (c.termDays || 30) : 30) + '"></label>';
  h += '</div>';
  h += '<label class="fld"><span>آدرس مزرعه / فروشگاه</span><textarea id="cf-address" class="inp" rows="2">' + esc(c ? (c.address || '') : '') + '</textarea></label>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + (c ? ' ذخیره تغییرات' : ' ثبت مشتری') + '</button></div></form>';
  return h;
}
function bindCustomerForm() {
  const form = $('#customerForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#cf-name').value.trim();
    const mobile = toEnDigits($('#cf-mobile').value.trim());
    if (!name) { toast('نام مشتری الزامی است', 'error'); return; }
    if (!/^09\d{9}$/.test(mobile)) { toast('شماره موبایل معتبر وارد کنید (۰۹...)', 'error'); return; }
    const fields = { name, type: $('#cf-type').value, mobile, nationalId: $('#cf-nid').value.trim(), city: $('#cf-city').value.trim(), referredBy: ($('#cf-referredby') || {}).value || '', creditLimit: parseNum($('#cf-credit').value), termDays: parseInt($('#cf-term').value, 10) || 30, address: $('#cf-address').value.trim() };
    const id = form.dataset.id;
    if (id) { Object.assign(findCustomer(id), fields); toast('مشتری به‌روزرسانی شد'); saveState(); location.hash = '#/customers/' + id; }
    else {
      const c = Object.assign({ id: uid('c'), createdDate: todayISO(), clubBonus: 0, clubRedeemed: 0 }, fields);
      state.customers.push(c);
      let bonusMsg = '';
      if (c.referredBy && c.referredBy !== c.id) {
        const ref = findCustomer(c.referredBy);
        if (ref) { const b = clubSettings().referralBonusPoints; ref.clubBonus = (ref.clubBonus || 0) + b; bonusMsg = '؛ ' + faNum(b) + ' امتیاز معرفی به معرف (' + ref.name + ') هدیه داده شد'; }
      }
      toast('مشتری ثبت شد' + bonusMsg);
      saveState(); location.hash = '#/customers/' + c.id;
    }
  });
}
function ledgerRowsForCustomer(cid) {
  const rows = [];
  state.sales.filter((s) => s.customerId === cid && s.status === 'تأییدشده').forEach((s) => {
    rows.push({ date: s.date, title: (s.kind === 'return' ? 'برگشت از فروش ' : 'فاکتور فروش ') + s.number, debit: s.kind === 'return' ? 0 : saleCalc(s).total, credit: s.kind === 'return' ? saleCalc(s).total : 0, link: '#/sales/' + s.id });
  });
  state.receipts.filter((r) => r.type === 'customer' && r.partyId === cid).forEach((r) => {
    const sale = findSale(r.saleId);
    rows.push({ date: r.date, title: 'دریافت — ' + r.method + (r.note ? ' (' + r.note + ')' : ''), debit: sale && sale.kind === 'return' ? r.amount : 0, credit: sale && sale.kind === 'return' ? 0 : r.amount, link: r.saleId ? '#/sales/' + r.saleId : '' });
  });
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
function viewCustomerDetail(id) {
  const c = findCustomer(id);
  if (!c) return emptyState('users', 'مشتری یافت نشد', 'این مشتری وجود ندارد.');
  const bal = customerBalance(c.id);
  const used = c.creditLimit > 0 ? Math.max(bal, 0) / c.creditLimit : 0;
  let h = backLink('#/customers', 'بازگشت به مشتریان');
  h += pageHead(c.name, c.type + (c.city ? ' · ' + c.city : ''), '<a class="btn btn-ghost" href="#/customers/' + c.id + '/edit">' + icon('pencil') + ' ویرایش</a>');
  h += '<section class="card info-card"><div class="info-grid">';
  h += '<span>موبایل: <b dir="ltr">' + esc(c.mobile) + '</b></span>';
  if (c.nationalId) h += '<span>شناسه: <b dir="ltr">' + esc(c.nationalId) + '</b></span>';
  h += '<span>مهلت تسویه: ' + faNum(c.termDays || 30) + ' روز</span>';
  h += '<span>سقف اعتبار: <b>' + money(c.creditLimit || 0) + '</b></span>';
  if (typeof clubAvailablePoints === 'function') {
    const lv = clubLevelForCustomer(c.id);
    const refBy = c.referredBy ? findCustomer(c.referredBy) : null;
    const referred = state.customers.filter((x) => x.referredBy === c.id);
    h += '<span>امتیاز قابل استفاده باشگاه: <b>' + faNum(clubAvailablePoints(c.id)) + ' امتیاز</b>' + (lv ? ' — ' + badge(lv.name, 'b-purple') : '') + ' <small class="muted">(کسب‌شده: ' + faNum(clubEarnedPoints(c.id)) + (c.clubRedeemed ? '، مصرف‌شده: ' + faNum(c.clubRedeemed) : '') + ')</small></span>';
    if (refBy) h += '<span>معرف: <b>' + esc(refBy.name) + '</b></span>';
    if (referred.length) h += '<span>مشتریان معرفی‌شده: <b>' + faNum(referred.length) + ' نفر</b> (' + referred.map((x) => esc(x.name)).join('، ') + ')</span>';
  }
  h += '</div>';
  if (c.address) h += '<p class="muted small">' + icon('pin') + ' ' + esc(c.address) + '</p>';
  h += '<div class="balance-line"><span>مانده حساب</span><strong class="' + (bal > 0 ? 'text-danger' : bal < 0 ? 'text-green' : '') + '">' + (bal === 0 ? 'تسویه کامل' : (bal > 0 ? 'بدهکار: ' : 'بستانکار: ') + money(Math.abs(bal))) + '</strong></div>';
  h += '<div class="credit-bar big"><span style="width:' + Math.min(100, used * 100) + '%"></span></div><p class="muted tiny">مصرف سقف اعتبار: ' + faNum(Math.round(used * 100)) + '٪</p>';
  h += '</section>';
  {
    const cSales = state.sales.filter((x) => x.customerId === c.id && x.kind === 'sale' && x.status === 'تأییدشده');
    const cTotal = cSales.reduce((a, x) => a + saleCalc(x).total, 0);
    const cAvg = cSales.length ? Math.round(cTotal / cSales.length) : 0;
    const lastSale = cSales.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
    const buckets = [];
    for (let bi = 5; bi >= 0; bi--) {
      const fromB = addDaysISO(-30 * (bi + 1) + 1), toB = addDaysISO(-30 * bi);
      buckets.push(cSales.filter((x) => x.date >= fromB && x.date <= toB).reduce((a, x) => a + saleCalc(x).total, 0));
    }
    const bMax = Math.max.apply(null, buckets.concat([1]));
    h += '<section class="card"><div class="card-head"><h3>' + icon('trend') + ' تحلیل خرید مشتری</h3></div><section class="grid-kpi small-kpis">';
    h += statCard('cart', 'مجموع خرید (تأییدشده)', money(cTotal), 'green', faNum(cSales.length) + ' فاکتور');
    h += statCard('doc', 'میانگین هر فاکتور', money(cAvg), 'blue');
    h += statCard('clock', 'آخرین خرید', lastSale ? fmtDate(lastSale.date) : '—', 'amber', lastSale ? faNum(daysDiff(lastSale.date, todayISO())) + ' روز پیش' : '');
    h += statCard('star', 'امتیاز قابل استفاده باشگاه', faNum(clubAvailablePoints(c.id)), 'purple', (clubLevelForCustomer(c.id) || {}).name || '');
    h += '</section><div class="pad"><strong class="small">روند خرید ۶ ماه اخیر (ماهانه)</strong><div class="trend-bars">' + buckets.map((v, i2) => '<div class="tb-col"><div class="tb-bar" style="height:' + Math.max(4, Math.round(v / bMax * 100)) + '%" title="' + money(v) + '"></div><span class="tb-lab">' + (i2 === 5 ? 'این ماه' : faNum(6 - i2) + ' ماه پیش') + '</span></div>').join('') + '</div></div></section>';
  }
  h += '<div class="action-bar"><a class="btn btn-primary" href="#/payment/customer/' + c.id + '">' + icon('wallet') + ' ثبت دریافت</a><button class="btn btn-ghost" data-action="new-sale-for" data-id="' + c.id + '">' + icon('doc') + ' فاکتور جدید برای مشتری</button></div>';
  const rows = ledgerRowsForCustomer(c.id);
  h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' گردش حساب و فاکتورها</h3></div>';
  if (!rows.length) h += '<p class="muted pad">هنوز تراکنشی ثبت نشده است.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>تاریخ</th><th>شرح</th><th>بدهکار</th><th>بستانکار</th></tr></thead><tbody>';
    let run = 0;
    rows.forEach((r) => { run += r.debit - r.credit; h += '<tr>' + (r.link ? '<td><a href="' + r.link + '">' + fmtDate(r.date) + '</a></td>' : '<td>' + fmtDate(r.date) + '</td>') + '<td>' + esc(r.title) + '</td><td>' + (r.debit ? money(r.debit) : '—') + '</td><td>' + (r.credit ? money(r.credit) : '—') + '</td></tr>'; });
    h += '<tr class="tbl-total"><td>مانده نهایی</td><td></td><td colspan="2">' + money(run) + '</td></tr></tbody></table></div>';
  }
  h += '</section>';
  return h;
}

/* ================= تأمین‌کنندگان ================= */
function supplierCardHTML(s) {
  const bal = supplierBalance(s.id);
  return '<a class="list-card" href="#/suppliers/' + s.id + '"><span class="list-ic tone-amber">' + icon('truck') + '</span><span class="list-main"><span class="list-title">' + esc(s.name) + '</span><span class="list-sub muted">' + esc(s.mobile || '') + (s.contact ? ' · ' + esc(s.contact) : '') + (s.nationalId ? ' · شناسه: ' + esc(s.nationalId) : '') + '</span></span><span class="list-side"><strong class="' + (bal > 0 ? 'text-danger' : 'text-green') + '">' + (bal === 0 ? 'تسویه' : money(Math.abs(bal))) + '</strong><small class="muted tiny">' + (bal > 0 ? 'بدهی ما' : '') + '</small></span>' + icon('chevL') + '</a>';
}
function viewSuppliers() {
  let h = pageHead('تأمین‌کنندگان', 'شرکت‌های کود، سموم و بذر', '<a class="btn btn-primary" href="#/suppliers/new">' + icon('plus') + ' تأمین‌کننده جدید</a>');
  h += '<div class="list-stack">' + (state.suppliers.length ? state.suppliers.map(supplierCardHTML).join('') : emptyState('truck', 'تأمین‌کننده‌ای نیست', 'اولین تأمین‌کننده را ثبت کنید.')) + '</div>';
  return h;
}
function viewSupplierForm(id) {
  const s = id && id !== 'new' ? findSupplier(id) : null;
  let h = backLink(s ? '#/suppliers/' + s.id : '#/suppliers', 'بازگشت');
  h += pageHead(s ? 'ویرایش تأمین‌کننده' : 'تأمین‌کننده جدید', 'اطلاعات تماس و شرایط پرداخت');
  h += '<form id="supplierForm" class="card form-card" data-id="' + (s ? s.id : '') + '"><div class="form-grid">';
  h += '<label class="fld"><span>نام شرکت / شخص *</span><input id="sup-name" class="inp" required value="' + esc(s ? s.name : '') + '"></label>';
  h += '<label class="fld"><span>موبایل / تلفن</span><input id="sup-mobile" class="inp" dir="ltr" value="' + esc(s ? (s.mobile || '') : '') + '"></label>';
  h += '<label class="fld"><span>کد ملی / شناسه ملی</span><input id="sup-national" class="inp" dir="ltr" inputmode="numeric" value="' + esc(s ? (s.nationalId || '') : '') + '"></label>';
  h += '<label class="fld"><span>شخص تماس</span><input id="sup-contact" class="inp" value="' + esc(s ? (s.contact || '') : '') + '"></label>';
  h += '<label class="fld"><span>مهلت پرداخت (روز)</span><input id="sup-term" class="inp" type="number" min="0" value="' + (s ? (s.termDays || 30) : 30) + '"></label>';
  h += '</div><label class="fld"><span>آدرس</span><input id="sup-address" class="inp" value="' + esc(s ? (s.address || '') : '') + '"></label>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' ذخیره تأمین‌کننده</button></div></form>';
  return h;
}
function bindSupplierForm() {
  const form = $('#supplierForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = { name: $('#sup-name').value.trim(), mobile: toEnDigits($('#sup-mobile').value.trim()), nationalId: toEnDigits($('#sup-national').value.trim()), contact: $('#sup-contact').value.trim(), termDays: parseInt($('#sup-term').value, 10) || 30, address: $('#sup-address').value.trim() };
    if (!fields.name) { toast('نام تأمین‌کننده الزامی است', 'error'); return; }
    if (form.dataset.id) { Object.assign(findSupplier(form.dataset.id), fields); saveState(); toast('تأمین‌کننده به‌روز شد'); location.hash = '#/suppliers/' + form.dataset.id; }
    else { const s = Object.assign({ id: uid('s') }, fields); state.suppliers.push(s); saveState(); toast('تأمین‌کننده ثبت شد'); location.hash = '#/suppliers/' + s.id; }
  });
}
function viewSupplierDetail(id) {
  const s = findSupplier(id);
  if (!s) return emptyState('truck', 'تأمین‌کننده یافت نشد', 'این تأمین‌کننده وجود ندارد.');
  const bal = supplierBalance(s.id);
  const buys = state.purchases.filter((p) => p.supplierId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  let h = backLink('#/suppliers', 'بازگشت به تأمین‌کنندگان');
  h += pageHead(s.name, esc(s.mobile || '') + (s.contact ? ' · ' + esc(s.contact) : ''), '<a class="btn btn-ghost" href="#/suppliers/' + s.id + '/edit">' + icon('pencil') + ' ویرایش</a>');
  h += '<section class="card info-card"><div class="balance-line"><span>بدهی ما به تأمین‌کننده</span><strong class="' + (bal > 0 ? 'text-danger' : 'text-green') + '">' + (bal === 0 ? 'تسویه کامل' : money(bal)) + '</strong></div>';
  if (s.nationalId) h += '<p class="muted small">' + icon('card') + ' کد ملی / شناسه ملی: <b dir="ltr">' + esc(s.nationalId) + '</b></p>';
  if (s.address) h += '<p class="muted small">' + icon('pin') + ' ' + esc(s.address) + '</p>';
  h += '</section>';
  h += '<div class="action-bar"><a class="btn btn-primary" href="#/payment/supplier/' + s.id + '">' + icon('wallet') + ' ثبت پرداخت</a><button class="btn btn-ghost" data-action="issue-cheque-for" data-id="' + s.id + '">' + icon('doc') + ' صدور چک پرداختی</button><button class="btn btn-ghost" data-action="new-purchase-for" data-id="' + s.id + '">' + icon('truck') + ' خرید جدید</button></div>';
  {
    const totalBuy = buys.reduce((a, p) => a + purchaseCalc(p).total, 0);
    const avgBuy = buys.length ? Math.round(totalBuy / buys.length) : 0;
    const lastBuy = buys[0];
    const itemMap = {};
    buys.forEach((p) => p.items.forEach((i) => { const kk = i.productId || i.name; if (!itemMap[kk]) itemMap[kk] = { name: i.name, qty: 0, val: 0 }; itemMap[kk].qty += i.qty; itemMap[kk].val += i.qty * i.unitPrice; }));
    const topItems = Object.values(itemMap).sort((a, b) => b.val - a.val).slice(0, 3);
    h += '<section class="grid-kpi small-kpis">';
    h += statCard('truck', 'مجموع خریدها', money(totalBuy), 'blue', faNum(buys.length) + ' سفارش');
    h += statCard('doc', 'میانگین هر سفارش', money(avgBuy), 'amber');
    h += statCard('clock', 'آخرین خرید', lastBuy ? fmtDate(lastBuy.date) : '—', 'purple', lastBuy ? faNum(daysDiff(lastBuy.date, todayISO())) + ' روز پیش' : '');
    h += statCard('wallet', 'بدهی باز', money(Math.max(bal, 0)), bal > 0 ? 'red' : 'green', bal > 0 ? 'تسویه نشده' : 'تسویه کامل');
    h += '</section>';
    if (topItems.length) {
      h += '<section class="card"><div class="card-head"><h3>' + icon('box') + ' پرتکرارترین اقلام خرید</h3></div><ul class="mini-list">' +
        topItems.map((t) => '<li><span class="mini-ic tone-blue">' + icon('box') + '</span><span><strong>' + esc(t.name) + '</strong><small>' + faNum(t.qty) + ' واحد در مجموع خریدها</small></span><strong>' + money(t.val) + '</strong></li>').join('') + '</ul></section>';
    }
  }
  h += '<section class="card"><div class="card-head"><h3>' + icon('doc') + ' خریدها از این تأمین‌کننده</h3></div>';
  if (!buys.length) h += '<p class="muted pad">هنوز خریدی ثبت نشده است.</p>';
  else {
    h += '<ul class="mini-list">';
    buys.forEach((p) => { const c = purchaseCalc(p); h += '<li><a href="#/purchases/' + p.id + '"><span class="mini-ic tone-amber">' + icon('truck') + '</span><span><strong>فاکتور خرید ' + esc(p.number) + ' — ' + money(c.total) + '</strong><small>' + fmtDate(p.date) + ' · پرداخت‌شده ' + money(purchasePaid(p.id)) + '</small></span>' + icon('chevL') + '</a></li>'; });
    h += '</ul>';
  }
  h += '</section>';
  {
    const supCheques = (typeof allChequesUnified === 'function' ? allChequesUnified() : (state.cheques || []).map((c2) => Object.assign({}, c2, { _src: 'cheque' }))).filter((c2) => c2.partyType === 'supplier' && (c2.partyId === s.id || (c2.refId && ((state.purchases.find((x) => x.id === c2.refId) || {}).supplierId) === s.id)));
    h += '<section class="card"><div class="card-head"><h3>' + icon('doc') + ' چک‌های این تأمین‌کننده</h3></div>';
    if (!supCheques.length) h += '<p class="muted pad">هنوز چکی برای این تأمین‌کننده صادر نشده است.</p>';
    else {
      h += '<ul class="mini-list">';
      supCheques.forEach((c2) => {
        if (c2._src === 'receipt') {
          const purchR = c2.refId ? state.purchases.find((x) => x.id === c2.refId) : null;
          h += '<li><a href="' + (purchR ? '#/purchases/' + purchR.id : '#/cheques') + '"><span class="mini-ic tone-amber">' + icon('doc') + '</span><span><strong>چک' + (c2.number && c2.number !== '—' ? ' ' + esc(c2.number) : '') + ' — ' + money(c2.amount) + '</strong><small>سررسید: ' + (c2.dueDate ? fmtDate(c2.dueDate) : '—') + (purchR ? ' · بابت فاکتور خرید: ' + esc(purchR.number) : '') + '</small></span>' + chequeStatusBadge(c2.status) + '</a></li>';
        } else {
          const purchB = c2.refId ? state.purchases.find((x) => x.id === c2.refId) : null;
          h += '<li><a href="#/cheques/' + c2.id + '"><span class="mini-ic tone-amber">' + icon('doc') + '</span><span><strong>چک ' + esc(c2.number || '—') + (c2.bank ? ' · ' + esc(c2.bank) : '') + ' — ' + money(c2.amount) + '</strong><small>سررسید: ' + (c2.dueDate ? fmtDate(c2.dueDate) : '—') + (purchB ? ' · بابت فاکتور خرید: ' + esc(purchB.number) : '') + (c2.sayadId ? ' · صیاد: <span dir="ltr">' + esc(c2.sayadId) + '</span>' : '') + '</small></span>' + chequeStatusBadge(c2.status) + '</a></li>';
        }
      });
      h += '</ul>';
    }
    h += '</section>';
  }
  return h;
}

/* ================= خریدها ================= */
function purchaseCardHTML(p) {
  const sup = findSupplier(p.supplierId);
  const c = purchaseCalc(p);
  const paid = purchasePaid(p.id);
  const rem = c.total - paid;
  return '<a class="list-card" href="#/purchases/' + p.id + '"><span class="list-ic tone-amber">' + icon('truck') + '</span><span class="list-main"><span class="list-title"><span dir="ltr">PO-' + String(p.number).padStart(5, '0') + '</span> — ' + esc(sup ? sup.name : 'تأمین‌کننده حذف‌شده') + ' ' + (rem <= 0 ? badge('تسویه', 'b-green') : badge('بدهی', 'b-amber')) + '</span><span class="list-sub muted">' + (p.supplierInvoice ? 'فاکتور: ' + esc(p.supplierInvoice) + ' · ' : '') + faNum(p.items.length) + ' قلم</span><span class="list-sub">' + esc(p.items.map((i) => i.name).slice(0, 2).join('، ')) + (p.items.length > 2 ? ' و +' + faNum(p.items.length - 2) : '') + '</span><span class="list-sub muted">' + fmtDate(p.date) + '</span></span><span class="list-side"><strong>' + money(c.total) + '</strong>' + (rem > 0 ? '<small class="text-danger tiny">مانده ' + money(rem) + '</small>' : '') + '</span>' + icon('chevL') + '</a>';
}
function viewPurchases() {
  const all = periodStats('all');
  let h = backLink('#/more', 'بازگشت');
  h += pageHead('سفارش‌های خرید', faNum(state.purchases.length) + ' سفارش ثبت شده', '<a class="btn btn-primary" href="#/purchases/new">' + icon('plus') + ' سفارش خرید جدید</a><a class="btn btn-ghost" href="#/purchase-returns">' + icon('undo') + ' برگشت از خرید</a>');
  h += '<section class="grid-kpi">';
  h += statCard('truck', 'مجموع خرید (همه دوره)', money(all.purchasesTotal), 'amber', faNum(state.purchases.length) + ' سفارش خرید');
  h += statCard('wallet', 'بدهی به تأمین‌کنندگان', money(totalSupplierDebt()), 'red');
  h += statCard('box', 'ارزش موجودی انبار', money(state.products.reduce((a, p) => a + batchCostValue(p), 0)), 'green');
  h += statCard('cart', 'پیشنهاد خرید باز', faNum(reorderCalculations().filter((r) => r.suggested > 0).length) + ' قلم', 'blue');
  h += '</section>';
  let list = state.purchases.slice().sort((a, b) => b.date.localeCompare(a.date));
  if (ui.purchaseFrom) list = list.filter((x) => x.date >= ui.purchaseFrom);
  if (ui.purchaseTo) list = list.filter((x) => x.date <= ui.purchaseTo);
  h += '<form id="purchaseDateFilter" class="card inline-form">';
  h += '<label class="fld"><span>از تاریخ خرید</span><input id="pd-from" class="inp" type="date" value="' + esc(ui.purchaseFrom || '') + '"></label>';
  h += '<label class="fld"><span>تا تاریخ خرید</span><input id="pd-to" class="inp" type="date" value="' + esc(ui.purchaseTo || '') + '"></label>';
  h += '<button class="btn btn-primary" type="submit">اعمال</button>';
  if (ui.purchaseFrom || ui.purchaseTo) h += '<button class="btn btn-ghost" type="button" data-action="purchase-clear-filter">حذف فیلتر</button>';
  h += '</form>';
  h += '<div class="list-stack">' + (list.length ? list.map(purchaseCardHTML).join('') : emptyState('truck', 'سفارشی یافت نشد', 'با تغییر بازه یا ثبت سفارش خرید جدید شروع کنید.', '<a class="btn btn-primary" href="#/purchases/new">' + icon('plus') + ' سفارش خرید جدید</a>')) + '</div>';
  h += '<p class="muted small"><a href="#/suppliers">مشاهده تأمین‌کنندگان ' + icon('chevL') + '</a></p>';
  return h;
}
function bindPurchases() {
  const f = $('#purchaseDateFilter');
  if (f) f.addEventListener('submit', (e) => { e.preventDefault(); ui.purchaseFrom = $('#pd-from').value; ui.purchaseTo = $('#pd-to').value; render(); });
}
function purchaseItemRowHTML(preId, preQty, oldIndex) {
  const preP = preId ? findProduct(preId) : null;
  return '<div class="item-row purchase-row" data-row' + (oldIndex != null ? ' data-old-index="' + oldIndex + '"' : '') + '>' +
    '<button type="button" class="icon-btn danger-ghost" data-action="remove-row" title="حذف قلم">' + icon('trash') + '</button>' +
    '<label class="fld grow"><span>کالا *</span><select class="inp item-product"><option value="">انتخاب کالا…</option>' +
    state.products.map((p) => '<option value="' + p.id + '"' + (p.id === preId ? ' selected' : '') + ' data-price="' + p.purchasePrice + '" data-unit="' + esc(p.unit) + '">' + esc(p.name) + ' (' + esc(p.code) + ')</option>').join('') +
    '</select></label>' +
    '<label class="fld"><span>تعداد</span><input class="inp item-qty" type="number" min="1" value="' + (preQty || 1) + '"></label>' +
    '<label class="fld"><span>قیمت خرید واحد</span><input class="inp item-price" type="text" inputmode="numeric" value="' + (preP ? faNum(preP.purchasePrice) : '') + '"></label>' +
    '<label class="fld"><span>شماره بچ</span><input class="inp item-batch" dir="ltr" placeholder="خودکار"></label>' +
    '<label class="fld"><span>تاریخ تولید</span><input class="inp item-prod" type="date"></label>' +
    '<label class="fld"><span>تاریخ انقضاء</span><input class="inp item-exp" type="date"></label>' +
    '<label class="fld"><span>انبار مقصد</span><select class="inp item-warehouse">' + (typeof warehouseOptionsHTML === 'function' ? warehouseOptionsHTML(defaultWarehouseId()) : '') + '</select></label>' +
    '</div>';
}
function viewPurchaseNew() {
  const preSup = ui.preselectSupplier || ''; ui.preselectSupplier = '';
  const preProd = ui.preselectProduct || ''; ui.preselectProduct = '';
  const preItems = ui.preselectPurchaseItems || []; ui.preselectPurchaseItems = null;
  let h = backLink('#/purchases', 'بازگشت به خریدها');
  h += pageHead('ثبت خرید از تأمین‌کننده', 'ورود کالا همراه بچ، تاریخ تولید و انقضاء به انبار');
  h += '<form id="purchaseForm" class="card form-card" data-preproduct="' + esc(preProd) + '">';
  h += '<div class="form-grid">';
  h += '<div class="fld"><span>تأمین‌کننده *</span><select id="pf2-supplier" class="inp" required><option value="">انتخاب تأمین‌کننده…</option>' + state.suppliers.map((s) => '<option value="' + s.id + '"' + (s.id === preSup ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>';
  h += '<button type="button" class="btn btn-ghost btn-sm quick-add-sup-btn" id="quickAddSupBtn">' + icon('plus') + ' افزودن تأمین‌کننده جدید</button>';
  h += '<div class="quick-add-sup" id="quickAddSupBox" hidden>';
  h += '<label class="fld"><span>نام شرکت / شخص *</span><input id="qa-name" class="inp"></label>';
  h += '<label class="fld"><span>موبایل / تلفن</span><input id="qa-mobile" class="inp" dir="ltr" inputmode="tel"></label>';
  h += '<label class="fld"><span>کد ملی / شناسه ملی</span><input id="qa-national" class="inp" dir="ltr" inputmode="numeric"></label>';
  h += '<label class="fld"><span>شخص تماس</span><input id="qa-contact" class="inp"></label>';
  h += '<label class="fld"><span>مهلت پرداخت (روز)</span><input id="qa-term" class="inp" type="number" min="0" value="30"></label>';
  h += '<label class="fld"><span>آدرس</span><input id="qa-address" class="inp"></label>';
  h += '<div class="quick-add-sup-actions"><button type="button" class="btn btn-primary btn-sm" id="qa-save">' + icon('check') + ' ثبت و انتخاب تأمین‌کننده</button><button type="button" class="btn btn-ghost btn-sm" id="qa-cancel">انصراف</button></div>';
  h += '</div></div>';
  h += '<label class="fld"><span>شماره فاکتور تأمین‌کننده</span><input id="pf2-supinv" class="inp" placeholder="مثلاً INV-1405-2214"></label>';
  h += '<label class="fld"><span>تاریخ رسید کالا</span><input id="pf2-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld"><span>هزینه حمل خرید (تومان)</span><input id="pf2-shipping" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>هزینه تخلیه خرید (تومان)</span><input id="pf2-unloading" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>نرخ مالیات خرید (٪)</span><input id="pf2-vatrate" class="inp" type="number" min="0" max="30" value="10"></label>';
  h += '<label class="check-row"><input id="pf2-vat" type="checkbox" checked> مشمول مالیات ارزش افزوده</label>';
  h += '</div>';
  h += '<div class="form-sec"><h3>اقلام خرید</h3>';
  h += itemPickerHTML('pf2-pick-q', 'pf2-pick-results', 'buy');
  h += '<div id="purchaseItems">' + (preItems.length ? preItems.map((it) => purchaseItemRowHTML(it.productId, it.qty)).join('') : '') + '</div>';
  h += '<p id="purchaseItemsEmpty" class="muted small"' + (preItems.length ? ' style="display:none"' : '') + '>هنوز کالایی به خرید اضافه نشده است؛ از جست‌وجوی بالا کالا انتخاب کنید.</p>';
  if (preProd) h += '<script>/* preselect از طریق bind */</script>';
  h += '<button type="button" class="btn btn-ghost" id="addPurchaseItem">' + icon('plus') + ' افزودن قلم</button></div>';
  h += '<div class="totals-box" id="purchaseTotals"></div>';
  h += '<fieldset class="fieldset"><legend>پرداخت هم‌زمان (اختیاری)</legend><div class="form-grid">';
  h += '<label class="fld"><span>مبلغ پرداختی الان (تومان)</span><input id="pf2-paid" class="inp" type="text" inputmode="numeric" value="۰"></label>';
  h += '<label class="fld"><span>روش پرداخت</span><select id="pf2-method" class="inp"><option>حواله بانکی</option><option>نقد</option><option>کارت</option><option>چک</option></select></label>';
  h += '</div></fieldset>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('check') + ' ثبت خرید و ورود به انبار</button></div>';
  h += '</form>';
  if (preProd) h += '<script>setTimeout(function(){var s=document.querySelector("#purchaseItems .item-product");if(s){s.value=' + JSON.stringify(preProd) + ';s.dispatchEvent(new Event("change",{bubbles:true}));}},0);</script>';
  return h;
}
function bindQuickAddSupplier() {
  // افزودن سریع تأمین‌کننده داخل فرم خرید: ثبت، درج در فهرست انتخاب و انتخاب خودکار — بدون ترک فرم و از دست رفتن اقلام
  const qaBtn = $('#quickAddSupBtn'), qaBox = $('#quickAddSupBox');
  if (qaBtn && qaBox) {
    const closeQa = () => { qaBox.hidden = true; qaBtn.style.display = ''; };
    qaBtn.addEventListener('click', () => { qaBox.hidden = false; qaBtn.style.display = 'none'; const n = $('#qa-name'); if (n) n.focus(); });
    $('#qa-cancel').addEventListener('click', closeQa);
    qaBox.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#qa-save').click(); } });
    $('#qa-save').addEventListener('click', () => {
      const name = $('#qa-name').value.trim();
      if (!name) { toast('نام تأمین‌کننده الزامی است', 'error'); $('#qa-name').focus(); return; }
      const s = { id: uid('s'), name, mobile: toEnDigits($('#qa-mobile').value.trim()), nationalId: toEnDigits($('#qa-national').value.trim()), contact: $('#qa-contact').value.trim(), termDays: parseInt($('#qa-term').value, 10) || 30, address: $('#qa-address').value.trim() };
      state.suppliers.push(s); saveState();
      const sel = $('#pf2-supplier');
      const opt = document.createElement('option'); opt.value = s.id; opt.textContent = s.name; sel.appendChild(opt); sel.value = s.id;
      $('#qa-name').value = ''; $('#qa-mobile').value = ''; $('#qa-national').value = ''; $('#qa-contact').value = ''; $('#qa-term').value = '30'; $('#qa-address').value = '';
      closeQa();
      toast('تأمین‌کننده «' + s.name + '» ثبت و انتخاب شد');
    });
  }
}
function bindPurchaseForm() {
  const form = $('#purchaseForm'); if (!form) return;
  bindQuickAddSupplier();
  const upd = () => {
    const box = $('#purchaseTotals'); if (!box) return;
    let goods = 0;
    $$('#purchaseItems [data-row]').forEach((row) => { goods += (parseInt($('.item-qty', row).value, 10) || 0) * parseNum($('.item-price', row).value); });
    const ship = parseNum($('#pf2-shipping').value);
    const unl = parseNum($('#pf2-unloading').value);
    const vatRate = parseNum($('#pf2-vatrate').value) || 10;
    const vat = $('#pf2-vat').checked ? Math.round(goods * vatRate / 100) : 0;
    box.innerHTML = '<div class="t-row"><span>جمع خرید</span><strong>' + money(goods) + '</strong></div>' + ($('#pf2-vat').checked ? '<div class="t-row"><span>مالیات خرید (' + faNum(vatRate) + '٪) — کد 1107</span><strong>' + money(vat) + '</strong></div>' : '') + '<div class="t-row"><span>حمل</span><strong>' + money(ship) + '</strong></div><div class="t-row"><span>تخلیه</span><strong>' + money(unl) + '</strong></div><div class="t-row total"><span>قابل پرداخت به تأمین‌کننده</span><strong>' + money(goods + vat + ship + unl) + '</strong></div>';
  };
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('item-product')) {
      const opt = e.target.selectedOptions[0];
      if (opt && opt.dataset.price) $('.item-price', e.target.closest('[data-row]')).value = faNum(opt.dataset.price);
    }
    upd();
  });
  const syncPurchaseEmpty = () => { const m = $('#purchaseItemsEmpty'); if (m) m.style.display = $$('#purchaseItems [data-row]').length ? 'none' : ''; };
  const addPickedPurchase = (p, source) => {
    const focusQty = (row) => {
      if (source !== 'click') return;
      const q = $('.item-qty', row);
      q.focus();
      if (q.select) q.select();
    };
    let found = null;
    $$('#purchaseItems [data-row]').forEach((r) => { if ($('.item-product', r).value === p.id) found = r; });
    if (found) {
      const q = $('.item-qty', found);
      q.value = (parseInt(q.value, 10) || 0) + 1;
      found.classList.remove('row-flash'); void found.offsetWidth; found.classList.add('row-flash');
      upd();
      focusQty(found);
      return;
    }
    $$('#purchaseItems [data-row]').forEach((r) => { if (!$('.item-product', r).value) r.remove(); });
    $('#purchaseItems').insertAdjacentHTML('beforeend', purchaseItemRowHTML(p.id, 1));
    const rows = $$('#purchaseItems [data-row]');
    const row = rows[rows.length - 1];
    $('.item-product', row).dispatchEvent(new Event('input', { bubbles: true }));
    syncPurchaseEmpty();
    focusQty(row);
  };
  bindItemPicker($('#pf2-pick-q'), $('#pf2-pick-results'), 'buy', addPickedPurchase);
  $('#addPurchaseItem').addEventListener('click', () => { $('#purchaseItems').insertAdjacentHTML('beforeend', purchaseItemRowHTML()); syncPurchaseEmpty(); });
  $('#purchaseItems').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-row"]');
    if (btn) { btn.closest('[data-row]').remove(); syncPurchaseEmpty(); upd(); }
  });
  syncPurchaseEmpty();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const supId = $('#pf2-supplier').value;
    if (!supId) { toast('تأمین‌کننده را انتخاب کنید', 'error'); return; }
    const items = [];
    let ok = true;
    $$('#purchaseItems [data-row]').forEach((row) => {
      const pid = $('.item-product', row).value;
      if (!pid) { ok = false; return; }
      const p = findProduct(pid);
      items.push({ productId: pid, name: p.name, unit: p.unit, qty: Math.max(1, parseInt($('.item-qty', row).value, 10) || 1), unitPrice: parseNum($('.item-price', row).value), batchNo: $('.item-batch', row).value.trim(), productionDate: $('.item-prod', row).value, expiryDate: $('.item-exp', row).value, warehouseId: ($('.item-warehouse', row) || {}).value || '' });
    });
    if (!ok || !items.length || items.some((i) => i.unitPrice <= 0)) { toast('کالا و قیمت خرید همه اقلام را وارد کنید', 'error'); return; }
    const paidAmt = parseNum($('#pf2-paid').value);
    const p = receivePurchase({ supplierId: supId, supplierInvoice: ($('#pf2-supinv') || {}).value || '', date: $('#pf2-date').value || todayISO(), shipping: parseNum($('#pf2-shipping').value), unloading: parseNum($('#pf2-unloading').value), vatApplies: $('#pf2-vat').checked, vatRate: parseNum($('#pf2-vatrate').value) || 10, items }, paidAmt > 0 ? { amount: paidAmt, method: $('#pf2-method').value } : null);
    toast('خرید ' + p.number + ' ثبت شد و بچ‌ها وارد انبار شدند');
    location.hash = '#/purchases/' + p.id;
  });
  $$('#purchaseItems .item-product').forEach((s) => { if (s.value) s.dispatchEvent(new Event('change', { bubbles: true })); });
  upd();
}
function viewPurchaseEdit(id) {
  const p = state.purchases.find((x) => x.id === id);
  if (!p) return emptyState('truck', 'خرید یافت نشد', 'این خرید وجود ندارد.');
  let h = backLink('#/purchases/' + p.id, 'بازگشت به خرید');
  h += pageHead('ویرایش فاکتور خرید ' + p.number, 'تغییر اقلام، قیمت‌ها و مشخصات خرید — موجودی انبار و سند اصلاحی خودکار به‌روز می‌شوند');
  if ((state.purchaseReturns || []).some((x) => x.purchaseId === p.id)) {
    h += '<section class="card"><p class="muted">این خرید دارای برگشت ثبت‌شده است و قابل ویرایش نیست.</p></section>';
    return h;
  }
  h += '<form id="purchaseEditForm" class="card form-card">';
  h += '<div class="form-grid">';
  h += '<div class="fld"><span>تأمین‌کننده *</span><select id="pf2-supplier" class="inp" required><option value="">انتخاب تأمین‌کننده…</option>' + state.suppliers.map((s) => '<option value="' + s.id + '"' + (s.id === p.supplierId ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>';
  h += '<button type="button" class="btn btn-ghost btn-sm quick-add-sup-btn" id="quickAddSupBtn">' + icon('plus') + ' افزودن تأمین‌کننده جدید</button>';
  h += '<div class="quick-add-sup" id="quickAddSupBox" hidden>';
  h += '<label class="fld"><span>نام شرکت / شخص *</span><input id="qa-name" class="inp"></label>';
  h += '<label class="fld"><span>موبایل / تلفن</span><input id="qa-mobile" class="inp" dir="ltr" inputmode="tel"></label>';
  h += '<label class="fld"><span>کد ملی / شناسه ملی</span><input id="qa-national" class="inp" dir="ltr" inputmode="numeric"></label>';
  h += '<label class="fld"><span>شخص تماس</span><input id="qa-contact" class="inp"></label>';
  h += '<label class="fld"><span>مهلت پرداخت (روز)</span><input id="qa-term" class="inp" type="number" min="0" value="30"></label>';
  h += '<label class="fld"><span>آدرس</span><input id="qa-address" class="inp"></label>';
  h += '<div class="quick-add-sup-actions"><button type="button" class="btn btn-primary btn-sm" id="qa-save">' + icon('check') + ' ثبت و انتخاب تأمین‌کننده</button><button type="button" class="btn btn-ghost btn-sm" id="qa-cancel">انصراف</button></div>';
  h += '</div></div>';
  h += '<label class="fld"><span>شماره فاکتور تأمین‌کننده</span><input id="pf2-supinv" class="inp" dir="ltr" value="' + esc(p.supplierInvoice || '') + '"></label>';
  h += '<label class="fld"><span>تاریخ رسید کالا</span><input id="pf2-date" class="inp" type="date" value="' + esc(p.date || todayISO()) + '"></label>';
  h += '<label class="fld"><span>هزینه حمل خرید (تومان)</span><input id="pf2-shipping" class="inp" type="text" inputmode="numeric" value="' + faNum(p.shipping || 0) + '"></label>';
  h += '<label class="fld"><span>هزینه تخلیه خرید (تومان)</span><input id="pf2-unloading" class="inp" type="text" inputmode="numeric" value="' + faNum(p.unloading || 0) + '"></label>';
  h += '<label class="fld"><span>نرخ مالیات خرید (٪)</span><input id="pf2-vatrate" class="inp" type="number" min="0" max="30" value="' + (p.vatRate == null ? 10 : p.vatRate) + '"></label>';
  h += '<label class="check-row"><input id="pf2-vat" type="checkbox"' + (p.vatApplies === false ? '' : ' checked') + '> مشمول مالیات ارزش افزوده</label>';
  h += '</div>';
  h += '<div class="form-sec"><h3>اقلام خرید</h3><div id="purchaseItems">' + (p.items || []).map((it, i) => purchaseItemRowHTML(it.productId, it.qty, i)).join('') + '</div>';
  h += '<button type="button" class="btn btn-ghost" id="addPurchaseItem">' + icon('plus') + ' افزودن قلم</button></div>';
  h += '<div class="totals-box" id="purchaseTotals"></div>';
  h += '<p class="muted small">پرداخت‌های ثبت‌شدهٔ این خرید دست‌نخورده می‌مانند و ماندهٔ بدهی از جمع جدید فاکتور محاسبه می‌شود. سند اصلاحی اختلاف مبالغ به‌صورت خودکار ثبت می‌شود.</p>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('check') + ' ذخیره ویرایش خرید</button></div>';
  h += '</form>';
  return h;
}
function bindPurchaseEdit(id) {
  const form = $('#purchaseEditForm'); if (!form) return;
  const p = state.purchases.find((x) => x.id === id); if (!p) return;
  bindQuickAddSupplier();
  const upd = () => {
    const box = $('#purchaseTotals'); if (!box) return;
    let goods = 0;
    $$('#purchaseItems [data-row]').forEach((row) => { goods += (parseInt($('.item-qty', row).value, 10) || 0) * parseNum($('.item-price', row).value); });
    const ship = parseNum($('#pf2-shipping').value);
    const unl = parseNum($('#pf2-unloading').value);
    const vatRate = parseNum($('#pf2-vatrate').value) || 10;
    const vat = $('#pf2-vat').checked ? Math.round(goods * vatRate / 100) : 0;
    box.innerHTML = '<div class="t-row"><span>جمع خرید</span><strong>' + money(goods) + '</strong></div>' + ($('#pf2-vat').checked ? '<div class="t-row"><span>مالیات خرید (' + faNum(vatRate) + '٪) — کد 1107</span><strong>' + money(vat) + '</strong></div>' : '') + '<div class="t-row"><span>حمل</span><strong>' + money(ship) + '</strong></div><div class="t-row"><span>تخلیه</span><strong>' + money(unl) + '</strong></div><div class="t-row total"><span>قابل پرداخت به تأمین‌کننده</span><strong>' + money(goods + vat + ship + unl) + '</strong></div>';
  };
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('item-product')) {
      const opt = e.target.selectedOptions[0];
      if (opt && opt.dataset.price) $('.item-price', e.target.closest('[data-row]')).value = faNum(opt.dataset.price);
    }
    upd();
  });
  $('#addPurchaseItem').addEventListener('click', () => $('#purchaseItems').insertAdjacentHTML('beforeend', purchaseItemRowHTML()));
  $('#purchaseItems').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-row"]');
    if (btn) { const rows = $$('#purchaseItems [data-row]'); if (rows.length > 1) btn.closest('[data-row]').remove(); else toast('حداقل یک قلم لازم است', 'error'); upd(); }
  });
  // قیمت، بچ و تاریخ هر قلم از دادهٔ ثبت‌شدهٔ خرید پر می‌شود (قیمت جاری کالا ملاک نیست)
  $$('#purchaseItems [data-row]').forEach((row) => {
    const oi = row.dataset.oldIndex != null ? (p.items || [])[+row.dataset.oldIndex] : null;
    if (!oi) return;
    $('.item-price', row).value = faNum(oi.unitPrice);
    $('.item-batch', row).value = oi.batchNo || '';
    $('.item-prod', row).value = oi.productionDate || '';
    $('.item-exp', row).value = oi.expiryDate || '';
    const wsSel = $('.item-warehouse', row); if (wsSel) wsSel.value = oi.warehouseId || defaultWarehouseId();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const supId = $('#pf2-supplier').value;
    if (!supId) { toast('تأمین‌کننده را انتخاب کنید', 'error'); return; }
    const items = [];
    let ok = true;
    $$('#purchaseItems [data-row]').forEach((row) => {
      const pid = $('.item-product', row).value;
      if (!pid) { ok = false; return; }
      items.push({ productId: pid, oldIndex: row.dataset.oldIndex != null ? +row.dataset.oldIndex : null, qty: Math.max(1, parseInt($('.item-qty', row).value, 10) || 1), unitPrice: parseNum($('.item-price', row).value), batchNo: $('.item-batch', row).value.trim(), productionDate: $('.item-prod', row).value, expiryDate: $('.item-exp', row).value, warehouseId: ($('.item-warehouse', row) || {}).value || '' });
    });
    if (!ok || !items.length || items.some((i) => i.unitPrice <= 0)) { toast('کالا و قیمت خرید همه اقلام را وارد کنید', 'error'); return; }
    const vr = $('#pf2-vatrate').value;
    try {
      editPurchase(p, { supplierId: supId, supplierInvoice: ($('#pf2-supinv') || {}).value || '', date: $('#pf2-date').value || p.date, shipping: parseNum($('#pf2-shipping').value), unloading: parseNum($('#pf2-unloading').value), vatApplies: $('#pf2-vat').checked, vatRate: vr === '' ? 10 : parseNum(vr), items });
    } catch (err) { toast(err.message, 'error'); return; }
    toast('ویرایش خرید ' + p.number + ' ثبت شد');
    location.hash = '#/purchases/' + p.id;
  });
  upd();
}
function viewPurchaseDetail(id) {
  const p = state.purchases.find((x) => x.id === id);
  if (!p) return emptyState('truck', 'خرید یافت نشد', 'این خرید وجود ندارد.');
  const sup = findSupplier(p.supplierId);
  const c = purchaseCalc(p);
  const paid = purchasePaid(p.id);
  const recs = state.receipts.filter((r) => r.purchaseId === p.id);
  let h = backLink('#/purchases', 'بازگشت به خریدها');
  h += pageHead('سفارش خرید ' + p.number + ' (PO-' + String(p.number).padStart(5, '0') + ')', fmtDate(p.date) + (sup ? ' — ' + esc(sup.name) : '') + (p.supplierInvoice ? ' · فاکتور تأمین‌کننده: ' + esc(p.supplierInvoice) : ''), '<a class="btn btn-ghost" href="#/purchases/' + p.id + '/edit">' + icon('pencil') + ' ویرایش فاکتور</a> <a class="btn btn-ghost" href="#/purchases/' + p.id + '/print">' + icon('printer') + ' چاپ رسید خرید</a>' + (sup ? ' <a class="btn btn-ghost" href="#/suppliers/' + sup.id + '">پرونده تأمین‌کننده</a>' : ''));
  h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>بچ / انقضاء</th><th>تعداد</th><th>قیمت خرید</th><th>مبلغ</th></tr></thead><tbody>';
  p.items.forEach((i) => { h += '<tr><td><strong>' + esc(i.name) + '</strong><small class="cell-sub">' + esc(i.unit || '') + '</small></td><td class="small" dir="ltr">' + esc(i.batchNo || '—') + (i.expiryDate ? '<br>انقضاء: ' + fmtDate(i.expiryDate) : '') + '<br>' + esc(warehouseName(batchWarehouseId(i))) + '</td><td>' + faNum(i.qty) + '</td><td>' + money(i.unitPrice) + '</td><td>' + money(i.qty * i.unitPrice) + '</td></tr>'; });
  h += '</tbody></table></div>';
  h += '<div class="totals-box flat"><div class="t-row"><span>جمع خرید</span><strong>' + money(c.goods) + '</strong></div>' + (p.vatApplies === false ? '' : '<div class="t-row"><span>مالیات خرید (1107)</span><strong>' + money(c.vat) + '</strong></div>') + '<div class="t-row"><span>حمل</span><strong>' + money(c.shipping) + '</strong></div>' + (c.unloading ? '<div class="t-row"><span>تخلیه</span><strong>' + money(c.unloading) + '</strong></div>' : '') + '<div class="t-row total"><span>قابل پرداخت</span><strong>' + money(c.total) + '</strong></div><div class="t-row"><span>پرداخت‌شده</span><strong class="text-green">' + money(paid) + '</strong></div><div class="t-row"><span>مانده بدهی</span><strong class="' + (c.total - paid > 0 ? 'text-danger' : 'text-green') + '">' + money(c.total - paid) + '</strong></div></div>';
  h += '</section>';
  if (recs.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('wallet') + ' پرداخت‌ها</h3></div><ul class="mini-list">';
    recs.forEach((r) => { h += '<li><span class="mini-ic tone-amber">' + icon('banknote') + '</span><span><strong>' + money(r.amount) + ' — ' + esc(r.method) + '</strong><small>' + fmtDate(r.date) + (r.chequeDue ? ' · سررسید چک ' + fmtDate(r.chequeDue) : '') + (r.chequeNumber ? ' · چک ' + esc(r.chequeNumber) : '') + (r.chequeOwner ? ' · صاحب چک: ' + esc(r.chequeOwner) : '') + '</small></span></li>'; });
    h += '</ul></section>';
  }
  const prevRets = (state.purchaseReturns || []).filter((x) => x.purchaseId === p.id);
  if (prevRets.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('undo') + ' برگشت‌های این خرید</h3></div><ul class="mini-list">' +
      prevRets.slice().sort((a, b) => b.date.localeCompare(a.date)).map((x) =>
        '<li><span class="mini-ic tone-amber">' + icon('undo') + '</span><span><strong>' + esc(x.number) + ' — ' + money(x.total) + '</strong><small>' + fmtDate(x.date) + (x.note ? ' · ' + esc(x.note) : '') + '</small></span></li>').join('') + '</ul></section>';
  }
  h += '<div class="action-bar"><a class="btn btn-ghost" href="#/purchases/' + p.id + '/return">' + icon('undo') + ' ثبت برگشت از خرید</a>';
  if (c.total - paid > 0) h += '<a class="btn btn-primary" href="#/payment/purchase/' + p.id + '">' + icon('wallet') + ' ثبت پرداخت به تأمین‌کننده</a>';
  h += '</div>';
  return h;
}

/* ================= کاردکس کالا (گردش انبار یک کالا) ================= */
function viewProductLedger(id) {
  const p = findProduct(id);
  if (!p) return emptyState('box', 'کالا یافت نشد', 'این کالا وجود ندارد.');
  const evs = (state.stockEvents || []).filter((e) => e.productId === id).sort((a, b) => (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time));
  let h = backLink('#/products/' + id, 'بازگشت به کالا');
  h += pageHead('کاردکس ' + p.name, 'گردش موجودی کالا — هر رویداد با موجودی قبل و بعد از آن');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('box', 'موجودی فعلی', faNum(productStock(p)) + ' ' + esc(p.unit), 'green');
  h += statCard('wallet', 'ارزش موجودی', money(batchCostValue(p)), 'amber');
  h += statCard('history', 'تعداد رویدادها', faNum(evs.length), 'blue');
  h += statCard('clock', 'آخرین رویداد', evs.length ? fmtDate(evs[evs.length - 1].date) : '—', 'purple', evs.length ? esc(evs[evs.length - 1].kind) : '');
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' گردش انبار</h3></div>';
  if (!evs.length) h += '<p class="muted pad">برای این کالا هنوز رویداد انباری ثبت نشده است.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>تاریخ</th><th>نوع رویداد</th><th>تغییر</th><th>قبل ← بعد</th><th>مرجع / توسط</th></tr></thead><tbody>';
    evs.forEach((e) => {
      const down = e.delta < 0;
      h += '<tr><td>' + fmtDate(e.date) + (e.time ? ' <small class="muted">' + esc(e.time) + '</small>' : '') + '</td><td>' + badge(e.kind, down ? 'b-red' : 'b-green') + '</td><td class="' + (down ? 'text-danger' : 'text-green') + '"><strong>' + (down ? faNum(e.delta) : '+' + faNum(e.delta)) + '</strong></td><td>' + faNum(e.before) + ' ← ' + faNum(e.after) + ' ' + esc(p.unit) + '</td><td class="small muted">' + esc(e.ref || '') + (e.by ? ' · ' + esc(e.by) : '') + '</td></tr>';
    });
    h += '</tbody></table></div>';
  }
  h += '</section>';
  return h;
}
