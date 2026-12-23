/* SAREN Report Studio — موتور داده و تعریف گزارش‌ها
   همهٔ گزارش‌ها فقط از دادهٔ واقعی state ساخته می‌شوند (فروش/خرید/موجودی/اسناد/دریافت‌ها/چک‌ها/هزینه‌ها/رویداد انبار). */
'use strict';

var rsState = { type: 'summary', preset: 'thisMonth', from: '', to: '', category: '', productId: '', supplierId: '', customerId: '', status: '', sortDesc: true, currentModel: null, currentType: '' };
try {
  const saved = JSON.parse(localStorage.getItem('saren_rs_filters') || 'null');
  if (saved) Object.keys(rsState).forEach((k) => { if (k in saved && k !== 'currentModel' && k !== 'currentType') rsState[k] = saved[k]; });
} catch (e) { /* ignore */ }
function rsSaveFilters() {
  try {
    const f = Object.assign({}, rsState); delete f.currentModel; delete f.currentType;
    localStorage.setItem('saren_rs_filters', JSON.stringify(f));
  } catch (e) { /* ignore */ }
}
function rsRange() {
  const custom = { from: rsState.from, to: rsState.to };
  const rd = rangeDates(rsState.preset, custom);
  return { preset: rsState.preset, custom, from: rd.from, to: rd.to, label: rangeLabel(rsState.preset) };
}
function rsFiltersText() {
  const t = [];
  if (rsState.preset === 'custom') t.push('بازه: ' + fmtDate(rsState.from) + ' تا ' + fmtDate(rsState.to));
  else t.push('بازه: ' + rangeLabel(rsState.preset));
  if (rsState.category) t.push('دسته: ' + rsState.category);
  if (rsState.productId) { const p = findProduct(rsState.productId); if (p) t.push('کالا: ' + p.name); }
  if (rsState.supplierId) { const s2 = findSupplier(rsState.supplierId); if (s2) t.push('تأمین‌کننده: ' + s2.name); }
  if (rsState.customerId) { const c = findCustomer(rsState.customerId); if (c) t.push('مشتری: ' + c.name); }
  if (rsState.status) t.push('وضعیت: ' + rsState.status);
  return t;
}
function rsFmtVal(v, kind) {
  if (v === null || v === undefined || v === '') return '—';
  if (kind === 'money') return moneyPlain(Math.round(Number(v) || 0));
  if (kind === 'num') { const n = Number(v); return Number.isInteger(n) ? faNum(n) : faDecStr(Math.round(n * 100) / 100); }
  if (kind === 'percent') { const n = Number(v) || 0; return faDecStr(Math.round(n * 10) / 10) + '٪'; }
  if (kind === 'date') return fmtDate(v);
  return String(v);
}
function rsCol(key, label, kind, w) { return { key, label, kind: kind || 'text', w: w || 1 }; }
function rsSec(heading, cols, rows, totals, opts) {
  return { heading, columns: cols, rows: rows || [], totals: totals || null, totalLabel: (opts && opts.totalLabel) || 'جمع', note: (opts && opts.note) || '', noSort: !!(opts && opts.noSort), totalsMode: (opts && opts.totalsMode) || 'formula' };
}
function rsSum(rows, keys) { const o = {}; keys.forEach((k) => { o[k] = rows.reduce((a, r) => a + (Number(r[k]) || 0), 0); }); return o; }
function rsTwoColSec(heading, pairs) {
  return rsSec(heading, [rsCol('label', 'شرح', 'text', 2), rsCol('value', 'مقدار', 'text', 1)], pairs.map((p) => ({ label: p[0], value: p[1] })), null, { noSort: true });
}
function rsShopName() {
  return (state.settings && state.settings.name) || (state.shop && state.shop.name) || (state.user && state.user.shopName) || 'سارن';
}
function rsBaseModel(def) {
  const rg = rsRange();
  return {
    id: def.id, title: def.title, group: def.group, subtitle: def.subtitle || '',
    shopName: rsShopName(),
    generatedAt: fmtDate(todayISO()) + ' — ساعت ' + nowTimeStr(),
    generatedAtISO: new Date().toISOString(),
    rangeLabel: rg.label, rangeText: rg.preset === 'custom' ? (fmtDate(rg.from) + ' تا ' + fmtDate(rg.to)) : rg.label,
    filtersText: rsFiltersText(),
    currency: (typeof _currency !== 'undefined' && _currency) || 'تومان',
    orientation: def.orientation || 'portrait',
    intro: [], kpis: [], sections: [], chart: null, notes: [],
  };
}
function rsInR(iso) { const rg = rsRange(); return inRange(iso, rg.preset, rg.custom); }
function rsDateDesc(a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }
function rsProdCat(pid) { const p = findProduct(pid); return p ? (p.category || 'بدون دسته') : 'بدون دسته'; }
function rsItemQty(saleOrPur, pid) { return (saleOrPur.items || []).filter((i) => i.productId === pid).reduce((a, i) => a + (+i.qty || 0), 0); }

/* ============ سازنده‌های گزارش ============ */
function rsBuildSummary(F, st) {
  const kpis = [
    { label: 'فروش خالص دوره', value: money(st.netRev) },
    { label: 'سود ناخالص', value: money(st.grossProfit) },
    { label: 'هزینه‌های دوره', value: money(st.expensesTotal) },
    { label: 'تعداد فاکتور فروش', value: faNum(st.count) },
  ];
  const pairs = [
    ['فروش ناخالص (بدون برگشت)', money(st.grossRev)],
    ['برگشت از فروش', money(st.retRev)],
    ['فروش خالص', money(st.netRev)],
    ['بهای تمام‌شده کالای فروش‌رفته', money(st.cogs)],
    ['سود ناخالص', money(st.grossProfit)],
    ['حاشیه سود ناخالص', faNum(Math.round(st.margin * 10) / 10) + '٪'],
    ['هزینه‌های دوره', money(st.expensesTotal)],
    ['خریدهای دوره', money(st.purchasesTotal) + ' (' + faNum(st.purchasesCount) + ' فاکتور)'],
    ['مالیات فروش خالص دوره', money(st.vatSales)],
    ['نرخ برگشت از فروش', faNum(Math.round(st.returnRate * 10) / 10) + '٪'],
    ['میانگین مبلغ هر فاکتور', money(st.avgInvoice)],
  ];
  const series = dashMonthlySeries();
  return {
    kpis,
    intro: ['این گزارش دید کلی عملکرد دوره را از روی فاکتورهای تأییدشده، خریدها و اسناد حسابداری نشان می‌دهد. همهٔ ارقام از داده‌های ثبت‌شده در برنامه محاسبه شده‌اند و مبالغ به ' + ((typeof _currency !== 'undefined' && _currency) || 'تومان') + ' است.'],
    sections: [rsTwoColSec('شاخص‌های کلیدی دوره', pairs)],
    chart: { title: 'روند فروش خالص — ۶ ماه اخیر شمسی', labels: series.map((x) => x.label), values: series.map((x) => Math.round(x.sales)), unit: 'money' },
    notes: ['نمودار، روند ۶ ماه اخیر شمسی را نشان می‌دهد و مستقل از بازهٔ گزارش تنظیم‌شده است.', 'فروش خالص = فروش فاکتورهای تأییدشده منهای برگشت از فروش در بازه.'],
  };
}
function rsBuildProfit(F, st) {
  const agg = journalAgg(F.preset, F.custom);
  const incomeCodes = ['4101', '4102', '4103', '4201', '4202'].filter((c) => agg[c]);
  const expenseCodes = Object.keys(agg).filter((c) => (ACCOUNTS[c] || {}).type === 'expense').sort();
  const incRows = incomeCodes.map((c) => ({ code: c, name: agg[c].name, amount: agg[c].credit - agg[c].debit }));
  const cogsRows = [];
  if (agg['5101']) cogsRows.push({ code: '5101', name: agg['5101'].name, amount: agg['5101'].netDebit });
  if (agg['5102']) cogsRows.push({ code: '5102', name: agg['5102'].name, amount: -agg['5102'].netDebit });
  const expRows = expenseCodes.map((c) => ({ code: c, name: agg[c].name, amount: agg[c].netDebit }));
  const incomeTotal = incRows.reduce((a, r) => a + r.amount, 0);
  const cogs = cogsRows.reduce((a, r) => a + r.amount, 0);
  const expTotal = expRows.reduce((a, r) => a + r.amount, 0);
  const gross = incomeTotal - cogs, net = gross - expTotal;
  const accCols = [rsCol('code', 'کد حساب', 'text', 0.7), rsCol('name', 'نام حساب', 'text', 2), rsCol('amount', 'مبلغ', 'money', 1.1)];
  return {
    intro: ['صورت سود و زیان بر اساس اسناد حسابداری بازهٔ گزارش تهیه شده است؛ درآمدها بستانکار منهای بدهکار و هزینه‌ها خالص بدهکار حساب‌ها هستند.'],
    sections: [
      rsSec('درآمدها', accCols, incRows, incRows.length ? rsSum(incRows, ['amount']) : null),
      rsSec('بهای تمام‌شده و برگشت آن', accCols, cogsRows, cogsRows.length ? rsSum(cogsRows, ['amount']) : null),
      rsSec('هزینه‌ها', accCols, expRows, expRows.length ? rsSum(expRows, ['amount']) : null),
      rsTwoColSec('خلاصه نتیجه دوره', [['جمع درآمدها', money(incomeTotal)], ['بهای تمام‌شده خالص', money(cogs)], ['سود ناخالص', money(gross)], ['جمع هزینه‌ها', money(expTotal)], ['سود (زیان) خالص دوره', money(net)]]),
    ],
    notes: ['اگر حسابی در بازه گردش نداشته باشد در جدول نمی‌آید.', 'ریز هر حساب در دفتر اسناد حسابداری (بخش اسناد) قابل مشاهده است.'],
  };
}
function rsBuildBalance(F) {
  const bal = accountBalances();
  const bOf = (code) => (bal[code] ? bal[code].balance : 0);
  const codesInGroup = (g) => chartDetailCodes().filter((c) => { const m = accMeta(c); return m && m.group && m.group.charAt(0) === g; });
  const mkRows = (codes, sign) => codes.map((c) => ({ code: c, name: accName(c) + (isAbnormalBalance(c, bOf(c)) && bOf(c) * sign !== 0 ? ' (ماهیت غیرعادی)' : ''), amount: bOf(c) * sign }));
  const assetRows = mkRows(codesInGroup('1'), 1);
  const liabRows = mkRows(codesInGroup('2'), -1);
  const capRows = mkRows(codesInGroup('3'), -1);
  let inc = 0, exp = 0;
  chartDetailCodes().forEach((c) => {
    const t = accountType(c);
    if (t === 'income' || t === 'contra-income') inc += -bOf(c);
    if (t === 'cogs' || t === 'contra-cogs' || t === 'expense') exp += bOf(c);
  });
  const retained = inc - exp;
  const assetsTotal = assetRows.reduce((a, r) => a + r.amount, 0);
  const liabsTotal = liabRows.reduce((a, r) => a + r.amount, 0);
  const capTotal = capRows.reduce((a, r) => a + r.amount, 0) + retained;
  const cols = [rsCol('code', 'کد حساب', 'text', 0.7), rsCol('name', 'نام حساب', 'text', 2), rsCol('amount', 'مانده', 'money', 1.1)];
  return {
    intro: ['ترازنامه ماندهٔ تجمیعی حساب‌ها تا امروز است و بازهٔ گزارش بر آن اثر ندارد. دارایی‌ها باید با بدهی‌ها به‌علاوهٔ سرمایه برابر باشند.'],
    sections: [
      rsSec('دارایی‌ها', cols, assetRows, rsSum(assetRows, ['amount'])),
      rsSec('بدهی‌ها', cols, liabRows, rsSum(liabRows, ['amount'])),
      rsSec('سرمایه', cols, capRows.concat([{ code: '—', name: 'سود (زیان) دورهٔ باز', amount: retained }]), { amount: capTotal }, { totalsMode: 'values' }),
      rsTwoColSec('تراز ترازنامه', [['جمع دارایی‌ها', money(assetsTotal)], ['جمع بدهی‌ها', money(liabsTotal)], ['جمع سرمایه (با سود دورهٔ باز)', money(capTotal)], ['جمع بدهی‌ها و سرمایه', money(liabsTotal + capTotal)], ['اختلاف تراز', money(Math.abs(assetsTotal - (liabsTotal + capTotal)))]]),
    ],
    notes: [Math.abs(assetsTotal - (liabsTotal + capTotal)) < 1 ? 'ترازنامه تراز است؛ دارایی‌ها برابر مجموع بدهی‌ها و سرمایه‌اند.' : 'هشدار: ترازنامه تراز نیست؛ دفتر حساب‌ها را بررسی کنید.'],
  };
}
function rsBuildTrial(F) {
  const agg = journalAgg(F.preset, F.custom);
  let td = 0, tc = 0;
  Object.values(agg).forEach((a) => { td += a.debit; tc += a.credit; });
  const rows = Object.values(agg).filter((a) => Math.abs(a.netDebit) > 0.5).sort((x, y) => x.code.localeCompare(y.code))
    .map((a) => ({ code: a.code, name: a.name, debit: Math.max(a.netDebit, 0), credit: Math.max(-a.netDebit, 0) }));
  return {
    intro: ['تراز آزمایشی ماندهٔ هر حساب در بازهٔ گزارش را نشان می‌دهد. جمع بدهکار و بستانکار باید برابر باشد؛ ' + (Math.abs(td - tc) < 0.5 ? 'دفاتر در این بازه متوازن است.' : 'هشدار: دفاتر در این بازه متوازن نیست!')],
    kpis: [{ label: 'جمع بدهکار', value: money(td) }, { label: 'جمع بستانکار', value: money(tc) }, { label: 'اختلاف', value: money(Math.abs(td - tc)) }],
    sections: [rsSec('مانده حساب‌ها', [rsCol('code', 'کد', 'text', 0.7), rsCol('name', 'نام حساب', 'text', 2), rsCol('debit', 'بدهکار', 'money', 1), rsCol('credit', 'بستانکار', 'money', 1)], rows, { debit: td, credit: tc }, { totalsMode: 'values' })],
    notes: ['حساب‌های با ماندهٔ صفر در بازه نمایش داده نمی‌شوند.'],
  };
}
function rsBuildCashflow(F) {
  const agg = journalAgg(F.preset, F.custom);
  const codes = ['1101', '1102'].filter((c) => agg[c]);
  const rows = codes.map((c) => ({ code: c, name: agg[c].name, debit: agg[c].debit, credit: agg[c].credit }));
  const inT = rows.reduce((a, r) => a + r.debit, 0), outT = rows.reduce((a, r) => a + r.credit, 0);
  const pending = state.receipts.filter((r) => r.type === 'customer' && r.method === 'چک' && !r.cleared)
    .reduce((a, r) => a + (Number(r.amount) || 0), 0);
  return {
    intro: ['گردش نقدینگی فقط حرکت واقعی پول در صندوق و بانک (حساب‌های ۱۱۰۱ و ۱۱۰۲) در بازهٔ گزارش است؛ چک‌های وصول‌نشده وارد آن نمی‌شوند.'],
    kpis: [{ label: 'کل ورودی نقد', value: money(inT) }, { label: 'کل خروجی نقد', value: money(outT) }, { label: 'خالص جریان نقد', value: money(inT - outT) }],
    sections: [
      rsSec('گردش صندوق و بانک', [rsCol('code', 'کد', 'text', 0.6), rsCol('name', 'حساب', 'text', 1.6), rsCol('debit', 'ورودی (بدهکار)', 'money', 1), rsCol('credit', 'خروجی (بستانکار)', 'money', 1)], rows, { debit: inT, credit: outT }),
      rsTwoColSec('چک‌های مشتریان در جریان', [['مبلغ چک‌های وصول‌نشده (حساب ۱۱۰۴)', money(pending)], ['توضیح', 'پس از وصول، مبلغ وارد صندوق/بانک می‌شود و در گردش نقدی می‌نشیند.']]),
    ],
    notes: [],
  };
}
function rsBuildVat(F, st) {
  const netPayable = Math.max(st.vatSales - st.vatBuy, 0);
  const creditCarry = Math.max(st.vatBuy - st.vatSales, 0);
  const rows = st.normals.slice().sort(rsDateDesc).map((s) => { const c = saleCalc(s); return { date: s.date, number: s.number, customer: (findCustomer(s.customerId) || {}).name || '—', revenue: c.revenue, vat: c.vat }; });
  return {
    intro: ['گزارش مالیات بر ارزش افزودهٔ دوره: مالیات فروش (از فاکتورهای تأییدشده، پس از کسر مالیات برگشت‌ها) و مالیات خریدهای دوره.'],
    kpis: [{ label: 'مالیات فروش', value: money(st.vatSales) }, { label: 'مالیات خرید', value: money(st.vatBuy) }, { label: 'خالص قابل پرداخت', value: money(netPayable) }, { label: 'اعتبار قابل انتقال', value: money(creditCarry) }],
    sections: [
      rsTwoColSec('خلاصه ارزش افزوده دوره', [['مالیات فروش (حساب ۲۱۰۳)', money(st.vatSales)], ['مالیات خرید (حساب ۱۱۰۷)', money(st.vatBuy)], ['خالص قابل پرداخت', money(netPayable)], ['اعتبار قابل انتقال به دوره بعد', money(creditCarry)]]),
      rsSec('ریز مالیات فروش فاکتورها', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('number', 'شماره فاکتور', 'text', 0.9), rsCol('customer', 'مشتری', 'text', 1.6), rsCol('revenue', 'مبلغ فروش', 'money', 1), rsCol('vat', 'مالیات', 'money', 1)], rows, rsSum(rows, ['revenue', 'vat'])),
    ],
    notes: ['مالیات برگشت از فروش (' + money(st.returns.reduce((a, s) => a + saleCalc(s).vat, 0)) + ') از مالیات فروش کسر شده است.', 'فاکتورهایی که گزینهٔ مالیات در آن‌ها خاموش بوده، مالیاتشان صفر است.'],
  };
}
function rsSaleRowMoney(s) {
  const c = saleCalc(s), sg = s.kind === 'return' ? -1 : 1;
  return { revenue: sg * c.revenue, vat: sg * c.vat, discount: c.discount, shipping: c.shipping, unloading: c.unloading, total: sg * c.total };
}
function rsBuildSalesDetail(F) {
  let list = state.sales.filter((s) => rsInR(s.date));
  if (F.customerId) list = list.filter((s) => s.customerId === F.customerId);
  if (F.status) list = list.filter((s) => s.status === F.status);
  if (F.productId) list = list.filter((s) => rsItemQty(s, F.productId) > 0);
  list = list.slice().sort(rsDateDesc);
  const rows = list.map((s) => {
    const m = rsSaleRowMoney(s);
    return { date: s.date, number: s.number, kind: s.kind === 'return' ? 'برگشت از فروش' : 'فروش', customer: (findCustomer(s.customerId) || {}).name || '—', status: s.status, revenue: m.revenue, vat: m.vat, discount: m.discount, total: m.total };
  });
  return {
    intro: rows.length ? 'ریز فاکتورهای فروش و برگشت در بازهٔ گزارش؛ مبالغ برگشت‌ها با علامت منفی نمایش داده شده‌اند.' : 'در بازه و فیلترهای انتخاب‌شده فاکتور فروشی ثبت نشده است.',
    sections: [rsSec('فاکتورهای فروش', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('number', 'شماره', 'text', 0.8), rsCol('kind', 'نوع', 'text', 1), rsCol('customer', 'مشتری', 'text', 1.5), rsCol('status', 'وضعیت', 'text', 0.9), rsCol('revenue', 'مبلغ فروش', 'money', 1), rsCol('vat', 'مالیات', 'money', 0.9), rsCol('discount', 'تخفیف', 'money', 0.9), rsCol('total', 'جمع فاکتور', 'money', 1.1)], rows, rsSum(rows, ['revenue', 'vat', 'discount', 'total']), { totalLabel: 'جمع' })],
    notes: ['فقط فاکتورهای موجود در بازه و منطبق با فیلترها آمده‌اند؛ جمع نهایی با علامت (فروش مثبت، برگشت منفی) محاسبه شده است.'],
  };
}
function rsBuildDailySales(F, st) {
  const byDay = {};
  const add = (s, sg) => { byDay[s.date] = byDay[s.date] || { date: s.date, count: 0, revenue: 0, total: 0 }; byDay[s.date].count += sg; byDay[s.date].revenue += sg * saleCalc(s).revenue; byDay[s.date].total += sg * saleCalc(s).total; };
  const nList = F.customerId ? st.normals.filter((s) => s.customerId === F.customerId) : st.normals;
  const rList = F.customerId ? st.returns.filter((s) => s.customerId === F.customerId) : st.returns;
  nList.forEach((s) => add(s, 1)); rList.forEach((s) => add(s, -1));
  const rows = Object.values(byDay).sort((a, b) => b.date.localeCompare(a.date));
  const asc = rows.slice().reverse();
  return {
    intro: 'فروش خالص هر روز (فروش تأییدشده منهای برگشت همان روز) در بازهٔ گزارش.',
    sections: [rsSec('فروش روزانه', [rsCol('date', 'تاریخ', 'date', 1.2), rsCol('count', 'تعداد فاکتور خالص', 'num', 1.2), rsCol('revenue', 'فروش خالص', 'money', 1.3), rsCol('total', 'جمع فاکتورها', 'money', 1.3)], rows, rsSum(rows, ['count', 'revenue', 'total']))],
    chart: rows.length ? { title: 'فروش خالص روزانه', labels: asc.map((r) => fmtDate(r.date)), values: asc.map((r) => Math.round(r.revenue)), unit: 'money' } : null,
    notes: [],
  };
}
function rsSalesByProductFiltered(F, st) {
  let rows = salesByProductRows(st);
  rows = rows.map((r) => {
    const pidRow = st.normals.concat(st.returns);
    let pid = '';
    pidRow.forEach((s) => (s.items || []).forEach((i) => { if (i.name === r.name) pid = i.productId; }));
    const p = pid ? findProduct(pid) : null;
    return Object.assign({}, r, { productId: pid, category: p ? (p.category || 'بدون دسته') : 'بدون دسته' });
  });
  if (F.category) rows = rows.filter((r) => r.category === F.category);
  if (F.productId) rows = rows.filter((r) => r.productId === F.productId);
  return rows;
}
function rsBuildSalesByProduct(F, st) {
  const src = rsSalesByProductFiltered(F, st);
  const totalRev = src.reduce((a, r) => a + r.rev, 0);
  const rows = src.map((r) => ({ name: r.name, category: r.category, qty: r.qty, rev: r.rev, profit: r.profit, margin: r.rev > 0 ? (r.profit / r.rev) * 100 : 0, share: totalRev > 0 ? (r.rev / totalRev) * 100 : 0 }));
  return {
    intro: 'عملکرد فروش هر کالا در بازهٔ گزارش بر اساس فاکتورهای تأییدشده؛ سود تقریبی از بهای تمام‌شدهٔ تخصیص‌یافتهٔ هر قلم به دست می‌آید.',
    sections: [rsSec('فروش به تفکیک کالا', [rsCol('name', 'کالا', 'text', 1.8), rsCol('category', 'دسته', 'text', 0.9), rsCol('qty', 'تعداد فروش', 'num', 0.9), rsCol('rev', 'فروش', 'money', 1.1), rsCol('profit', 'سود تقریبی', 'money', 1.1), rsCol('margin', 'حاشیه سود', 'percent', 0.9), rsCol('share', 'سهم از فروش', 'percent', 0.9)], rows, rsSum(rows, ['qty', 'rev', 'profit']))],
    chart: rows.length ? { title: 'فروش هر کالا (تومان)', labels: rows.slice(0, 10).map((r) => r.name), values: rows.slice(0, 10).map((r) => Math.round(r.rev)), unit: 'money' } : null,
    notes: ['کالاهایی که فقط برگشت داشته‌اند در این جدول نیستند؛ برگشت‌ها در سطح فاکتور (گزارش فروش تفصیلی) دیده می‌شوند.'],
  };
}
function rsBuildTopSelling(F, st) {
  const src = rsSalesByProductFiltered(F, st).slice().sort((a, b) => b.qty - a.qty).slice(0, 20);
  const totalQty = src.reduce((a, r) => a + r.qty, 0);
  const rows = src.map((r, i) => ({ rank: i + 1, name: r.name, category: r.category, qty: r.qty, rev: r.rev, share: totalQty > 0 ? (r.qty / totalQty) * 100 : 0 }));
  return {
    intro: 'پرفروش‌ترین کالاهای دوره بر اساس تعداد فروش در فاکتورهای تأییدشده (۲۰ کالای اول).',
    sections: [rsSec('پرفروش‌ترین کالاها', [rsCol('rank', 'رتبه', 'num', 0.6), rsCol('name', 'کالا', 'text', 1.8), rsCol('category', 'دسته', 'text', 0.9), rsCol('qty', 'تعداد فروش', 'num', 1), rsCol('rev', 'مبلغ فروش', 'money', 1.2), rsCol('share', 'سهم از تعداد کل این فهرست', 'percent', 1.2)], rows, rsSum(rows, ['rev']))],
    chart: rows.length ? { title: 'تعداد فروش کالاهای برتر', labels: rows.slice(0, 10).map((r) => r.name), values: rows.map((r) => Math.round(r.qty)).slice(0, 10), unit: 'num' } : null,
    notes: ['سهم هر کالا از مجموع تعداد فروش ۲۰ کالای برتر محاسبه شده است.'],
  };
}
function rsBuildSalesByCategory(F, st) {
  const byCat = {};
  const add = (s, sg) => (s.items || []).forEach((i) => {
    const cat = rsProdCat(i.productId);
    byCat[cat] = byCat[cat] || { category: cat, qty: 0, rev: 0, cogs: 0 };
    byCat[cat].qty += sg * (+i.qty || 0);
    byCat[cat].rev += sg * (+i.qty || 0) * (+i.unitPrice || 0);
    byCat[cat].cogs += sg * (i.allocations || []).reduce((a, al) => a + al.qty * al.unitCost, 0);
  });
  st.normals.forEach((s) => add(s, 1)); st.returns.forEach((s) => add(s, -1));
  let rows = Object.values(byCat).map((r) => ({ category: r.category, qty: r.qty, rev: r.rev, profit: r.rev - r.cogs, margin: r.rev > 0 ? ((r.rev - r.cogs) / r.rev) * 100 : 0 }));
  if (F.category) rows = rows.filter((r) => r.category === F.category);
  rows.sort((a, b) => b.rev - a.rev);
  return {
    intro: 'فروش و سود تقریبی هر دستهٔ کالا در بازهٔ گزارش (خالص از برگشت‌ها). دستهٔ کالا از اطلاعات کالا گرفته می‌شود.',
    sections: [rsSec('فروش به تفکیک دسته', [rsCol('category', 'دسته', 'text', 1.2), rsCol('qty', 'تعداد فروش', 'num', 1), rsCol('rev', 'فروش خالص', 'money', 1.2), rsCol('profit', 'سود تقریبی', 'money', 1.2), rsCol('margin', 'حاشیه سود', 'percent', 1)], rows, rsSum(rows, ['qty', 'rev', 'profit']))],
    chart: rows.length ? { title: 'فروش خالص به تفکیک دسته', labels: rows.map((r) => r.category), values: rows.map((r) => Math.round(r.rev)), unit: 'money' } : null,
    notes: [],
  };
}
function rsBuildCustomersSales(F, st) {
  let rows = salesByCustomerRows(st).map((r) => ({ name: r.name, count: r.count, gross: r.gross, ret: r.ret, net: r.net, balance: r.balance, last: r.last || '' }));
  if (F.customerId) { const kept = salesByCustomerRows(st).filter((r) => r.id === F.customerId).map((r) => ({ name: r.name, count: r.count, gross: r.gross, ret: r.ret, net: r.net, balance: r.balance, last: r.last || '' })); rows = kept; }
  return {
    intro: 'عملکرد هر مشتری در بازهٔ گزارش؛ ماندهٔ کل، ماندهٔ فعلی بدهی مشتری در کل دفاتر است.',
    sections: [rsSec('فروش به تفکیک مشتری', [rsCol('name', 'مشتری', 'text', 1.6), rsCol('count', 'تعداد فاکتور', 'num', 0.9), rsCol('gross', 'خرید ناخالص', 'money', 1.1), rsCol('ret', 'برگشت', 'money', 1), rsCol('net', 'خرید خالص دوره', 'money', 1.1), rsCol('balance', 'مانده کل بدهی', 'money', 1.1), rsCol('last', 'آخرین خرید دوره', 'date', 1)], rows, rsSum(rows, ['count', 'gross', 'ret', 'net']))],
    notes: [],
  };
}
function rsBuildPurchasesDetail(F) {
  let list = state.purchases.filter((p) => rsInR(p.date));
  if (F.supplierId) list = list.filter((p) => p.supplierId === F.supplierId);
  if (F.productId) list = list.filter((p) => rsItemQty(p, F.productId) > 0);
  list = list.slice().sort(rsDateDesc);
  const rows = list.map((p) => {
    const c = purchaseCalc(p);
    return { date: p.date, number: p.number, supplier: (findSupplier(p.supplierId) || {}).name || '—', goods: c.goods, vat: c.vat, shipping: c.shipping + c.unloading, total: c.total };
  });
  return {
    intro: 'ریز فاکتورهای خرید ثبت‌شده در بازهٔ گزارش؛ ستون «حمل و تخلیه» مجموع هزینهٔ حمل و تخلیهٔ هر فاکتور است.',
    sections: [rsSec('خریدهای تفصیلی', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('number', 'شماره خرید', 'text', 0.9), rsCol('supplier', 'تأمین‌کننده', 'text', 1.5), rsCol('goods', 'مبلغ کالا', 'money', 1.1), rsCol('vat', 'مالیات', 'money', 0.9), rsCol('shipping', 'حمل و تخلیه', 'money', 1), rsCol('total', 'جمع فاکتور', 'money', 1.1)], rows, rsSum(rows, ['goods', 'vat', 'shipping', 'total']))],
    notes: [],
  };
}
function rsBuildPurchasesBySupplier(F, st) {
  let rows = purchasesBySupplierRows(st, rsState.preset, rsRange().custom).map((r) => ({ name: r.name, count: r.count, total: r.total, paid: r.paid, balance: r.balance, last: r.last || '' }));
  if (F.supplierId) rows = rows.filter((r) => { const sup = findSupplier(F.supplierId); return sup && r.name === sup.name; });
  return {
    intro: 'خرید هر تأمین‌کننده در بازهٔ گزارش؛ «پرداخت در بازه» رسیدهای پرداخت ثبت‌شده در همان بازه و «مانده کل بدهی» ماندهٔ فعلی دفتر است.',
    sections: [rsSec('خرید به تفکیک تأمین‌کننده', [rsCol('name', 'تأمین‌کننده', 'text', 1.6), rsCol('count', 'تعداد خرید', 'num', 0.9), rsCol('total', 'مبلغ خرید دوره', 'money', 1.2), rsCol('paid', 'پرداخت در بازه', 'money', 1.1), rsCol('balance', 'مانده کل بدهی', 'money', 1.1), rsCol('last', 'آخرین خرید دوره', 'date', 1)], rows, rsSum(rows, ['count', 'total', 'paid']))],
    notes: [],
  };
}
function rsBuildStockCurrent(F) {
  let list = state.products.slice();
  if (F.category) list = list.filter((p) => (p.category || '') === F.category);
  if (F.productId) list = list.filter((p) => p.id === F.productId);
  const rows = list.map((p) => ({ code: p.code || '—', name: p.name, category: p.category || '—', unit: p.unit || '—', stock: productStock(p), minStock: p.minStock || 0, value: Math.round(batchCostValue(p)) }))
    .sort((a, b) => b.value - a.value);
  const total = rsSum(rows, ['value']);
  return {
    intro: 'موجودی و ارزش فعلی انبار بر اساس بچ‌های موجود؛ ارزش هر کالا از حاصل‌ضرب موجودی هر بچ در قیمت خرید همان بچ محاسبه می‌شود.',
    kpis: [{ label: 'ارزش کل موجودی انبار', value: money(total.value) }, { label: 'تعداد کالا', value: faNum(rows.length) }, { label: 'موجودی صفر', value: faNum(rows.filter((r) => r.stock <= 0).length) }],
    sections: [rsSec('موجودی فعلی', [rsCol('code', 'کد کالا', 'text', 0.9), rsCol('name', 'کالا', 'text', 1.7), rsCol('category', 'دسته', 'text', 0.9), rsCol('unit', 'واحد', 'text', 0.7), rsCol('stock', 'موجودی', 'num', 0.9), rsCol('minStock', 'حداقل هشدار', 'num', 0.9), rsCol('value', 'ارزش موجودی', 'money', 1.1)], rows, total)],
    notes: ['این گزارش لحظه‌ای است؛ بازهٔ زمانی روی موجودی فعلی اثر ندارد و فقط برای فیلتر دسته/کالا تنظیم می‌شود.'],
  };
}
function rsBuildStockLow(F) {
  let list = state.products.slice();
  if (F.category) list = list.filter((p) => (p.category || '') === F.category);
  if (F.productId) list = list.filter((p) => p.id === F.productId);
  const rows = list.map((p) => ({ name: p.name, category: p.category || '—', unit: p.unit || '—', stock: productStock(p), minStock: p.minStock || 0, short: Math.max((p.minStock || 0) - productStock(p), 0), value: Math.round(batchCostValue(p)) }))
    .filter((r) => r.stock <= r.minStock)
    .sort((a, b) => b.short - a.short);
  return {
    intro: 'کالاهایی که موجودی فعلی آن‌ها کمتر یا برابر «حداقل موجودی هشدار» تعریف‌شده برای همان کالا است.',
    sections: [rsSec('کالاهای کم‌موجود', [rsCol('name', 'کالا', 'text', 1.7), rsCol('category', 'دسته', 'text', 0.9), rsCol('unit', 'واحد', 'text', 0.7), rsCol('stock', 'موجودی فعلی', 'num', 1), rsCol('minStock', 'حداقل هشدار', 'num', 1), rsCol('short', 'کسری تا حداقل', 'num', 1), rsCol('value', 'ارزش موجودی', 'money', 1.1)], rows, rsSum(rows, ['value']))],
    notes: ['حداقل موجودی هر کالا در فرم ویرایش کالا تنظیم می‌شود؛ کالای بدون حداقل موجودی (صفر) فقط وقتی موجودی‌اش صفر باشد کم‌موجود حساب می‌شود.'],
  };
}
function rsBuildStockExpiry(F) {
  const hz = expiryHorizonRows();
  const flat = [];
  [['منقضی‌شده', hz.expired], ['تا ۳۰ روز آینده', hz.d30], ['۳۱ تا ۶۰ روز آینده', hz.d60], ['۶۱ تا ۹۰ روز آینده', hz.d90]].forEach((pair) => {
    pair[1].forEach((x) => flat.push({ name: x.pname, batchNo: x.batchNo, expiryDate: x.expiryDate || '', days: x.days >= 99999 ? 'بدون تاریخ انقضا' : x.days, qty: x.qty, unit: x.unit, value: x.value, status: pair[0] }));
  });
  let rows = flat.sort((a, b) => (typeof a.days === 'number' && typeof b.days === 'number' ? a.days - b.days : 0));
  if (F.category) rows = rows.filter((r) => { const p = state.products.find((x) => x.name === r.name); return p && (p.category || '') === F.category; });
  if (F.productId) { const p = findProduct(F.productId); if (p) rows = rows.filter((r) => r.name === p.name); }
  return {
    intro: 'بچ‌های دارای موجودی بر اساس نزدیک‌بودن تاریخ انقضا؛ منقضی‌ها و موارد زیر ۳۰ روز در اولویت بررسی‌اند.',
    kpis: [{ label: 'منقضی‌شده', value: faNum(hz.expired.length) }, { label: 'تا ۳۰ روز آینده', value: faNum(hz.d30.length) }, { label: '۳۱ تا ۶۰ روز', value: faNum(hz.d60.length) }, { label: '۶۱ تا ۹۰ روز', value: faNum(hz.d90.length) }],
    sections: [rsSec('موجودی بر اساس انقضا', [rsCol('name', 'کالا', 'text', 1.6), rsCol('batchNo', 'شماره بچ', 'text', 0.9), rsCol('expiryDate', 'تاریخ انقضا', 'date', 1), rsCol('days', 'روزهای باقی‌مانده', 'text', 1), rsCol('qty', 'موجودی بچ', 'num', 0.9), rsCol('unit', 'واحد', 'text', 0.7), rsCol('value', 'ارزش بچ', 'money', 1), rsCol('status', 'وضعیت انقضا', 'text', 1.1)], rows, rsSum(rows, ['value']))],
    notes: [faNum(hz.laterCount) + ' بچ دیگر انقضای بیش از ۹۰ روز آینده یا بدون تاریخ انقضا دارند و در این گزارش نیامده‌اند.'],
  };
}
function rsBuildStockTurnover(F, st) {
  const rg = rsRange();
  let days = Math.max(1, Math.round((Date.parse(rg.to) - Date.parse(rg.from)) / 86400000) + 1);
  const sold = {};
  const add = (s, sg) => (s.items || []).forEach((i) => { sold[i.productId] = (sold[i.productId] || 0) + sg * (+i.qty || 0); });
  st.normals.forEach((s) => add(s, 1)); st.returns.forEach((s) => add(s, -1));
  let list = state.products.slice();
  if (F.category) list = list.filter((p) => (p.category || '') === F.category);
  if (F.productId) list = list.filter((p) => p.id === F.productId);
  const rows = list.map((p) => {
    const stock = productStock(p), s5 = sold[p.id] || 0;
    const cover = s5 > 0 && stock > 0 ? Math.round(stock / (s5 / days)) : null;
    return { name: p.name, category: p.category || '—', unit: p.unit || '—', stock, sold: s5, cover: cover === null ? '—' : cover, status: s5 <= 0 ? 'راکد در دوره (فروشی نداشته)' : cover === null ? 'فروش داشته، موجودی فعلی صفر' : cover <= 14 ? 'پوشش کم (زیر ۱۴ روز)' : 'در حال گردش' };
  }).filter((r) => r.stock > 0 || r.sold > 0)
    .sort((a, b) => (a.cover === '—' ? 1 : b.cover === '—' ? -1 : a.cover - b.cover) || b.sold - a.sold);
  return {
    intro: 'پوشش موجودی برای هر کالا از فرمول «موجودی فعلی ÷ میانگین فروش روزانهٔ دوره» به دست می‌آید؛ کالای فروخته‌نشده در دوره «راکد» مشخص شده است.',
    sections: [rsSec('گردش و رکود موجودی', [rsCol('name', 'کالا', 'text', 1.6), rsCol('category', 'دسته', 'text', 0.9), rsCol('unit', 'واحد', 'text', 0.7), rsCol('stock', 'موجودی فعلی', 'num', 1), rsCol('sold', 'فروش خالص دوره', 'num', 1.1), rsCol('cover', 'پوشش تقریبی (روز)', 'text', 1.1), rsCol('status', 'وضعیت', 'text', 1.6)], rows, null, { noSort: true })],
    notes: ['طول دوره برای محاسبهٔ میانگین فروش روزانه ' + faNum(days) + ' روز در نظر گرفته شده است.', 'موجودی تاریخی در دسترس نیست؛ مبنای پوشش، موجودی فعلی است و عدد پوشش تقریبی است.'],
  };
}
function rsBuildStockHistory(F) {
  let list = (state.stockEvents || []).filter((e) => rsInR(e.date));
  if (F.productId) list = list.filter((e) => e.productId === F.productId);
  list = list.slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const rows = list.map((e) => ({ date: e.date, time: e.time || '', name: e.name || (findProduct(e.productId) || {}).name || '—', kind: e.kind || '—', delta: e.delta, before: e.before, after: e.after, ref: e.ref || '—' }));
  return {
    intro: 'تاریخچهٔ رویدادهای انبار ثبت‌شده در برنامه (خرید، فروش، برگشت و اصلاحات)؛ هر رویداد موجودی قبل و بعد را نشان می‌دهد.',
    sections: [rsSec('رویدادهای انبار', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('time', 'ساعت', 'text', 0.7), rsCol('name', 'کالا', 'text', 1.5), rsCol('kind', 'نوع رویداد', 'text', 1), rsCol('delta', 'تغییر موجودی', 'num', 1), rsCol('before', 'موجودی قبل', 'num', 1), rsCol('after', 'موجودی بعد', 'num', 1), rsCol('ref', 'مرجع', 'text', 1)], rows, null)],
    notes: rows.length ? [] : ['در بازهٔ انتخاب‌شده رویداد انباری ثبت نشده است.'],
  };
}
function rsBuildReceipts(F) {
  let list = state.receipts.filter((r) => rsInR(r.date));
  if (F.customerId) list = list.filter((r) => r.type === 'customer' && r.partyId === F.customerId);
  if (F.supplierId) list = list.filter((r) => r.type === 'supplier' && r.partyId === F.supplierId);
  list = list.slice().sort(rsDateDesc);
  const rows = list.map((r) => {
    const party = r.type === 'customer' ? findCustomer(r.partyId) : findSupplier(r.partyId);
    return { date: r.date, type: r.type === 'customer' ? 'دریافت از مشتری' : 'پرداخت به تأمین‌کننده', party: party ? party.name : (r.partyName || '—'), method: r.method || '—', amount: r.amount || 0, state: r.method === 'چک' ? (r.cleared ? 'چک وصول‌شده' : 'چک در جریان') : 'نقدی/بانکی', note: r.note || '' };
  });
  const inSum = rows.filter((r) => r.type === 'دریافت از مشتری').reduce((a, r) => a + r.amount, 0);
  const outSum = rows.filter((r) => r.type !== 'دریافت از مشتری').reduce((a, r) => a + r.amount, 0);
  return {
    intro: 'همهٔ دریافت‌ها از مشتریان و پرداخت‌ها به تأمین‌کنندگان در بازهٔ گزارش بر اساس رسیدهای ثبت‌شده.',
    kpis: [{ label: 'جمع دریافت‌ها', value: money(inSum) }, { label: 'جمع پرداخت‌ها', value: money(outSum) }, { label: 'خالص', value: money(inSum - outSum) }],
    sections: [rsSec('دریافت‌ها و پرداخت‌ها', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('type', 'نوع', 'text', 1.3), rsCol('party', 'طرف حساب', 'text', 1.5), rsCol('method', 'روش', 'text', 0.9), rsCol('amount', 'مبلغ', 'money', 1.1), rsCol('state', 'وضعیت', 'text', 1), rsCol('note', 'شرح', 'text', 1.4)], rows, rsSum(rows, ['amount']))],
    notes: [],
  };
}
function rsBuildCheques(F) {
  let list = (state.cheques || []).filter((c) => rsInR(c.date));
  if (F.status) list = list.filter((c) => c.status === F.status);
  if (F.supplierId) list = list.filter((c) => c.partyType === 'supplier' && c.partyId === F.supplierId);
  if (F.customerId) list = list.filter((c) => c.partyType === 'customer' && c.partyId === F.customerId);
  list = list.slice().sort(rsDateDesc);
  const rows = list.map((c) => {
    const party = c.partyType === 'supplier' ? findSupplier(c.partyId) : c.partyType === 'customer' ? findCustomer(c.partyId) : null;
    const purchB = c.refId ? state.purchases.find((x) => x.id === c.refId) : null;
    return { kind: c.kind, party: party ? party.name : (c.partyName || 'بدون طرف مشخص'), number: c.number || '—', sayadId: c.sayadId || '—', purchase: purchB ? purchB.number : '—', amount: c.amount || 0, date: c.date, dueDate: c.dueDate || '', status: c.status, issuer: ((c.issuerFirst || '') + ' ' + (c.issuerLast || '')).trim() || '—' };
  });
  return {
    intro: 'چک‌های دریافتی و پرداختی ثبت‌شده در بازهٔ گزارش (بر اساس تاریخ ثبت چک).',
    sections: [
      rsSec('چک‌های دریافتی', [rsCol('party', 'طرف', 'text', 1.4), rsCol('number', 'شماره چک', 'text', 0.9), rsCol('sayadId', 'شناسه صیاد', 'text', 1.1), rsCol('amount', 'مبلغ', 'money', 1.1), rsCol('date', 'تاریخ ثبت', 'date', 0.9), rsCol('dueDate', 'سررسید', 'date', 0.9), rsCol('purchase', 'بابت فاکتور خرید', 'text', 1), rsCol('issuer', 'صادرکننده', 'text', 1.2), rsCol('status', 'وضعیت', 'text', 1)], rows.filter((r) => r.kind === 'دریافتی'), null),
      rsSec('چک‌های پرداختی', [rsCol('party', 'طرف', 'text', 1.4), rsCol('number', 'شماره چک', 'text', 0.9), rsCol('sayadId', 'شناسه صیاد', 'text', 1.1), rsCol('amount', 'مبلغ', 'money', 1.1), rsCol('date', 'تاریخ ثبت', 'date', 0.9), rsCol('dueDate', 'سررسید', 'date', 0.9), rsCol('purchase', 'بابت فاکتور خرید', 'text', 1), rsCol('issuer', 'صادرکننده', 'text', 1.2), rsCol('status', 'وضعیت', 'text', 1)], rows.filter((r) => r.kind === 'پرداختی'), null),
    ],
    notes: ['وضعیت چک‌ها لحظه‌ای است؛ اگر چکی پس از تولید گزارش وصول یا برگشت بخورد، نسخهٔ ذخیره‌شدهٔ آرشیو همان وضعیت زمان تولید را نشان می‌دهد.'],
  };
}
function rsBuildExpenses(F) {
  const list = state.expenses.filter((e) => rsInR(e.date)).slice().sort(rsDateDesc);
  const rows = list.map((e) => ({ date: e.date, title: e.title || '—', kind: e.kind === 'income' ? 'درآمد جانبی' : 'هزینه', account: accName(e.accountCode || '') + (e.accountCode ? ' (' + e.accountCode + ')' : ''), method: e.method || '—', amount: e.amount || 0 }));
  const expSum = rows.filter((r) => r.kind === 'هزینه').reduce((a, r) => a + r.amount, 0);
  return {
    intro: 'هزینه‌های ثبت‌شده و درآمدهای جانبی در بازهٔ گزارش، بر اساس اسناد هزینهٔ برنامه.',
    kpis: [{ label: 'جمع هزینه‌ها', value: money(expSum) }, { label: 'تعداد سند', value: faNum(rows.length) }],
    sections: [rsSec('ریز هزینه‌ها', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('title', 'عنوان', 'text', 1.8), rsCol('kind', 'نوع', 'text', 1), rsCol('account', 'حساب', 'text', 1.4), rsCol('method', 'روش پرداخت', 'text', 1), rsCol('amount', 'مبلغ', 'money', 1.1)], rows, rsSum(rows, ['amount']))],
    notes: ['جمع پایین جدول، جمع مبلغ همهٔ ردیف‌هاست؛ برای جمع خالص هزینه‌ها به کارت بالای گزارش توجه کنید.'],
  };
}
function rsBuildAging(F) {
  let open = state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده' && saleRemaining(s) > 0)
    .map((s) => ({ sale: s, rem: saleRemaining(s), cust: findCustomer(s.customerId), over: s.dueDate ? daysDiff(s.dueDate, todayISO()) : -9999 }));
  if (F.customerId) open = open.filter((o) => o.sale.customerId === F.customerId);
  const buckets = [
    { label: 'جاری (سررسید آینده یا بدون سررسید)', test: (o) => o.over <= 0 },
    { label: '۱ تا ۳۰ روز گذشته از سررسید', test: (o) => o.over >= 1 && o.over <= 30 },
    { label: '۳۱ تا ۶۰ روز گذشته', test: (o) => o.over > 30 && o.over <= 60 },
    { label: '۶۱ تا ۹۰ روز گذشته', test: (o) => o.over > 60 && o.over <= 90 },
    { label: 'بیش از ۹۰ روز گذشته', test: (o) => o.over > 90 },
  ];
  open.sort((a, b) => (a.sale.dueDate || '').localeCompare(b.sale.dueDate || ''));
  const rows = open.map((o) => ({ customer: o.cust ? o.cust.name : '—', number: o.sale.number, dueDate: o.sale.dueDate || '', over: o.over > 0 ? faNum(o.over) + ' روز گذشته' : o.sale.dueDate ? faNum(-o.over) + ' روز مانده' : 'بدون سررسید', amount: o.rem }));
  return {
    intro: 'سنی مطالبات لحظه‌ای است: فاکتورهای تأییدشدهٔ تسویه‌نشده بر اساس روزهای گذشته از سررسید دسته‌بندی شده‌اند و بازهٔ زمانی گزارش روی آن اثر ندارد.',
    kpis: buckets.map((b) => ({ label: b.label, value: money(open.filter(b.test).reduce((a, o) => a + o.rem, 0)) })),
    sections: [
      rsTwoColSec('خلاصه سنی مطالبات', buckets.map((b) => [b.label, money(open.filter(b.test).reduce((a, o) => a + o.rem, 0))])),
      rsSec('ریز فاکتورهای باز', [rsCol('customer', 'مشتری', 'text', 1.6), rsCol('number', 'شماره فاکتور', 'text', 1), rsCol('dueDate', 'سررسید', 'date', 1), rsCol('over', 'وضعیت سررسید', 'text', 1.2), rsCol('amount', 'مانده فاکتور', 'money', 1.1)], rows, rsSum(rows, ['amount'])),
    ],
    chart: { title: 'مطالبات به تفکیک قدمت (تومان)', labels: buckets.map((b) => b.label.replace(' گذشته', '').replace(' (سررسید آینده یا بدون سررسید)', '')), values: buckets.map((b) => Math.round(open.filter(b.test).reduce((a, o) => a + o.rem, 0))), unit: 'money' },
    notes: [],
  };
}
function rsBuildTrend() {
  const series = dashMonthlySeries();
  const rows = series.map((x) => ({ month: x.label, sales: Math.round(x.sales), buys: Math.round(x.buys), gross: Math.round(x.gross), margin: x.sales > 0 ? (x.gross / x.sales) * 100 : 0 }));
  return {
    intro: 'روند ماهانهٔ شش ماه اخیر شمسی: فروش خالص، خرید و سود ناخالص هر ماه از روی فاکتورها و خریدهای همان ماه.',
    sections: [rsSec('روند ماهانه', [rsCol('month', 'ماه', 'text', 1.2), rsCol('sales', 'فروش خالص', 'money', 1.2), rsCol('buys', 'خرید', 'money', 1.2), rsCol('gross', 'سود ناخالص', 'money', 1.2), rsCol('margin', 'حاشیه سود', 'percent', 1)], rows, rsSum(rows, ['sales', 'buys', 'gross']))],
    chart: { title: 'فروش خالص ماهانه (تومان)', labels: series.map((x) => x.label), values: series.map((x) => Math.round(x.sales)), unit: 'money' },
    notes: ['این گزارش همیشه شش ماه اخیر شمسی را نشان می‌دهد و به بازهٔ انتخاب‌شده وابسته نیست.'],
  };
}
function rsBuildCustomerBalances(F) {
  let rows = state.customers.map((c) => ({ name: c.name, type: c.type || '—', mobile: c.mobile || '—', balance: customerBalance(c.id) }))
    .sort((a, b) => b.balance - a.balance);
  if (F.customerId) rows = rows.filter((r) => { const c = findCustomer(F.customerId); return c && r.name === c.name; });
  return {
    intro: 'ماندهٔ فعلی حساب هر مشتری در کل دفاتر (فروش و برگشت منهای دریافتی‌ها)؛ منفی یعنی مشتری طلبکار برنامه است.',
    sections: [rsSec('مانده مشتریان', [rsCol('name', 'مشتری', 'text', 1.8), rsCol('type', 'نوع', 'text', 0.9), rsCol('mobile', 'موبایل', 'text', 1.1), rsCol('balance', 'مانده (تومان)', 'money', 1.3)], rows, rsSum(rows, ['balance']))],
    notes: ['این گزارش لحظه‌ای است و بازهٔ زمانی روی ماندهٔ کل اثر ندارد.'],
  };
}
function rsBuildSupplierBalances(F) {
  let rows = state.suppliers.map((s2) => ({ name: s2.name, mobile: s2.mobile || '—', nationalId: s2.nationalId || '—', balance: supplierBalance(s2.id) }))
    .sort((a, b) => b.balance - a.balance);
  if (F.supplierId) rows = rows.filter((r) => { const s2 = findSupplier(F.supplierId); return s2 && r.name === s2.name; });
  return {
    intro: 'ماندهٔ فعلی حساب هر تأمین‌کننده در کل دفاتر (خریدها منهای پرداخت‌ها)؛ مثبت یعنی بدهی برنامه به تأمین‌کننده.',
    sections: [rsSec('مانده تأمین‌کنندگان', [rsCol('name', 'تأمین‌کننده', 'text', 1.8), rsCol('mobile', 'موبایل', 'text', 1.1), rsCol('nationalId', 'شناسه ملی', 'text', 1.1), rsCol('balance', 'مانده (تومان)', 'money', 1.3)], rows, rsSum(rows, ['balance']))],
    notes: ['چک‌های پرداختیِ متصل به تأمین‌کننده مانند پرداخت نقدی در مانده لحاظ می‌شوند (از مسیر رسید پرداخت سند چک).'],
  };
}
function rsBuildProductHistory(F) {
  const p = F.productId ? findProduct(F.productId) : null;
  if (!p) return { intro: 'برای تهیهٔ این گزارش ابتدا کالا را از فیلتر «کالا» انتخاب کنید.', sections: [], notes: ['بدون انتخاب کالا، سابقه‌ای ساخته نمی‌شود تا گزارش فقط به همان کالای موردنظر محدود بماند.'] };
  const purRows = state.purchases.filter((x) => rsInR(x.date) && rsItemQty(x, p.id) > 0).slice().sort(rsDateDesc).map((x) => {
    const it = (x.items || []).find((i) => i.productId === p.id);
    return { date: x.date, number: x.number, party: (findSupplier(x.supplierId) || {}).name || '—', qty: it ? it.qty : 0, price: it ? it.unitPrice : 0, amount: it ? (it.qty * it.unitPrice) : 0 };
  });
  const saleRows = state.sales.filter((x) => x.kind === 'sale' && x.status === 'تأییدشده' && rsInR(x.date) && rsItemQty(x, p.id) > 0).slice().sort(rsDateDesc).map((x) => {
    const it = (x.items || []).find((i) => i.productId === p.id);
    return { date: x.date, number: x.number, party: (findCustomer(x.customerId) || {}).name || '—', qty: it ? it.qty : 0, price: it ? it.unitPrice : 0, amount: it ? (it.qty * it.unitPrice) : 0 };
  });
  const evRows = (state.stockEvents || []).filter((e) => e.productId === p.id && rsInR(e.date)).slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
    .map((e) => ({ date: e.date, time: e.time || '', kind: e.kind || '—', delta: e.delta, before: e.before, after: e.after, ref: e.ref || '—' }));
  const lineCols = [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('number', 'شماره سند', 'text', 1), rsCol('party', 'طرف مقابل', 'text', 1.5), rsCol('qty', 'تعداد', 'num', 0.9), rsCol('price', 'قیمت واحد', 'money', 1), rsCol('amount', 'مبلغ ردیف', 'money', 1.1)];
  return {
    intro: 'سابقهٔ کامل «' + p.name + '» در بازهٔ گزارش: خریدها، فروش‌ها و رویدادهای انبار همین کالا.',
    kpis: [{ label: 'موجودی فعلی', value: faNum(productStock(p)) + ' ' + (p.unit || '') }, { label: 'ارزش موجودی', value: money(batchCostValue(p)) }, { label: 'خرید در دوره', value: faNum(purRows.length) }, { label: 'فروش در دوره', value: faNum(saleRows.length) }],
    sections: [
      rsTwoColSec('مشخصات کالا', [['نام کالا', p.name], ['کد کالا', p.code || '—'], ['دسته', p.category || '—'], ['واحد', p.unit || '—'], ['حداقل موجودی هشدار', faNum(p.minStock || 0)], ['قیمت فروش ثبت‌شده', money(p.salePrice || 0)]]),
      rsSec('خریدهای این کالا', lineCols, purRows, rsSum(purRows, ['qty', 'amount'])),
      rsSec('فروش‌های این کالا', lineCols, saleRows, rsSum(saleRows, ['qty', 'amount'])),
      rsSec('رویدادهای انبار این کالا', [rsCol('date', 'تاریخ', 'date', 0.9), rsCol('time', 'ساعت', 'text', 0.7), rsCol('kind', 'نوع رویداد', 'text', 1.2), rsCol('delta', 'تغییر', 'num', 0.9), rsCol('before', 'قبل', 'num', 0.9), rsCol('after', 'بعد', 'num', 0.9), rsCol('ref', 'مرجع', 'text', 1.2)], evRows, null),
    ],
    notes: ['مبلغ ردیف هر سند فقط سهم همین کالا در آن فاکتور است.'],
  };
}

/* ============ کاتالوگ گزارش‌ها ============ */
var RS_DEFS = [
  { id: 'summary', title: 'خلاصه مدیریتی', group: 'مدیریتی', orientation: 'portrait', filters: [], build: rsBuildSummary },
  { id: 'trend', title: 'روند ماهانه (۶ ماه اخیر)', group: 'مدیریتی', orientation: 'portrait', filters: [], build: rsBuildTrend },
  { id: 'profit', title: 'سود و زیان', group: 'مالی و حسابداری', orientation: 'portrait', filters: ['range'], build: rsBuildProfit },
  { id: 'balance', title: 'ترازنامه', group: 'مالی و حسابداری', orientation: 'portrait', filters: [], build: rsBuildBalance },
  { id: 'trial', title: 'تراز آزمایشی', group: 'مالی و حسابداری', orientation: 'portrait', filters: ['range'], build: rsBuildTrial },
  { id: 'cashflow', title: 'گردش نقدینگی', group: 'مالی و حسابداری', orientation: 'portrait', filters: ['range'], build: rsBuildCashflow },
  { id: 'vat', title: 'ارزش افزوده و مالیات', group: 'مالی و حسابداری', orientation: 'portrait', filters: ['range'], build: rsBuildVat },
  { id: 'salesDetail', title: 'فروش تفصیلی', group: 'فروش', orientation: 'landscape', filters: ['range', 'customer', 'product', 'status'], build: rsBuildSalesDetail },
  { id: 'dailySales', title: 'فروش روزانه', group: 'فروش', orientation: 'portrait', filters: ['range', 'customer'], build: rsBuildDailySales },
  { id: 'salesByProduct', title: 'فروش به تفکیک کالا', group: 'فروش', orientation: 'landscape', filters: ['range', 'category', 'product'], build: rsBuildSalesByProduct },
  { id: 'topSelling', title: 'پرفروش‌ترین کالاها', group: 'فروش', orientation: 'portrait', filters: ['range', 'category'], build: rsBuildTopSelling },
  { id: 'salesByCategory', title: 'فروش به تفکیک دسته', group: 'فروش', orientation: 'portrait', filters: ['range', 'category'], build: rsBuildSalesByCategory },
  { id: 'customersSales', title: 'عملکرد مشتریان در دوره', group: 'فروش', orientation: 'landscape', filters: ['range', 'customer'], build: rsBuildCustomersSales },
  { id: 'purchasesDetail', title: 'خریدهای تفصیلی', group: 'خرید و تأمین‌کنندگان', orientation: 'landscape', filters: ['range', 'supplier', 'product'], build: rsBuildPurchasesDetail },
  { id: 'purchasesBySupplier', title: 'خرید به تفکیک تأمین‌کننده', group: 'خرید و تأمین‌کنندگان', orientation: 'landscape', filters: ['range', 'supplier'], build: rsBuildPurchasesBySupplier },
  { id: 'stockCurrent', title: 'موجودی فعلی انبار', group: 'انبار و موجودی', orientation: 'landscape', filters: ['category', 'product'], build: rsBuildStockCurrent },
  { id: 'stockLow', title: 'کالاهای کم‌موجود', group: 'انبار و موجودی', orientation: 'landscape', filters: ['category', 'product'], build: rsBuildStockLow },
  { id: 'stockExpiry', title: 'موجودی و انقضا بچ‌ها', group: 'انبار و موجودی', orientation: 'landscape', filters: ['category', 'product'], build: rsBuildStockExpiry },
  { id: 'stockTurnover', title: 'گردش و رکود موجودی', group: 'انبار و موجودی', orientation: 'landscape', filters: ['range', 'category', 'product'], build: rsBuildStockTurnover },
  { id: 'stockHistory', title: 'تاریخچه گردش انبار', group: 'انبار و موجودی', orientation: 'landscape', filters: ['range', 'product'], build: rsBuildStockHistory },
  { id: 'productHistory', title: 'سابقه یک کالا', group: 'انبار و موجودی', orientation: 'landscape', filters: ['range', 'product'], build: rsBuildProductHistory },
  { id: 'receipts', title: 'دریافت‌ها و پرداخت‌ها', group: 'دریافت، پرداخت و چک', orientation: 'landscape', filters: ['range', 'customer', 'supplier'], build: rsBuildReceipts },
  { id: 'cheques', title: 'چک‌های دریافتی و پرداختی', group: 'دریافت، پرداخت و چک', orientation: 'landscape', filters: ['range', 'status', 'supplier', 'customer'], build: rsBuildCheques },
  { id: 'expenses', title: 'هزینه‌ها و درآمدهای جانبی', group: 'مالی و حسابداری', orientation: 'landscape', filters: ['range'], build: rsBuildExpenses },
  { id: 'aging', title: 'سنی مطالبات', group: 'حساب مشتریان و تأمین‌کنندگان', orientation: 'portrait', filters: ['customer'], build: rsBuildAging },
  { id: 'customerBalances', title: 'مانده مشتریان', group: 'حساب مشتریان و تأمین‌کنندگان', orientation: 'portrait', filters: ['customer'], build: rsBuildCustomerBalances },
  { id: 'supplierBalances', title: 'مانده تأمین‌کنندگان', group: 'حساب مشتریان و تأمین‌کنندگان', orientation: 'portrait', filters: ['supplier'], build: rsBuildSupplierBalances },
];
function rsDefById(id) { return RS_DEFS.find((d) => d.id === id) || RS_DEFS[0]; }
function rsBuildModel(typeId) {
  const def = rsDefById(typeId || rsState.type);
  const rg = rsRange();
  const F = { preset: rg.preset, custom: rg.custom, category: rsState.category, productId: rsState.productId, supplierId: rsState.supplierId, customerId: rsState.customerId, status: rsState.status };
  let st = null;
  try { st = periodStats(rg.preset, rg.custom); } catch (e) { st = null; }
  const model = rsBaseModel(def);
  const part = def.build(F, st) || {};
  model.intro = part.intro ? (Array.isArray(part.intro) ? part.intro : [part.intro]) : [];
  model.kpis = part.kpis || [];
  model.sections = part.sections || [];
  model.chart = part.chart || null;
  model.notes = part.notes ? (Array.isArray(part.notes) ? part.notes : [part.notes]) : [];
  model.filters = Object.assign({}, F);
  if (!rsState.sortDesc) model.sections.forEach((s2) => { if (!s2.noSort && s2.rows.length > 1) s2.rows = s2.rows.slice().reverse(); });
  return model;
}
function rsModelRowCount(model) { return (model.sections || []).reduce((a, s2) => a + (s2.rows || []).length, 0); }

/* ============ آرشیو گزارش‌ها (عکس لحظهٔ تولید + امکان بازتولید) ============ */
var RS_ARCHIVE_KEY = 'saren_rs_archive_v1';
function rsArchiveList() {
  try { return JSON.parse(localStorage.getItem(RS_ARCHIVE_KEY) || '[]'); } catch (e) { return []; }
}
function rsArchiveSave(list) {
  try { localStorage.setItem(RS_ARCHIVE_KEY, JSON.stringify(list)); return true; }
  catch (e) {
    try { localStorage.setItem(RS_ARCHIVE_KEY, JSON.stringify(list.slice(0, Math.max(1, Math.floor(list.length / 2))))); return true; } catch (e2) { return false; }
  }
}
function rsArchiveAdd(model, filters) {
  const entry = {
    id: 'RA' + Date.now() + Math.floor(Math.random() * 999),
    at: new Date().toISOString(), atText: fmtDate(todayISO()) + ' — ساعت ' + nowTimeStr(),
    title: model.title, type: model.id, group: model.group,
    rangeText: model.rangeText, filtersText: (model.filtersText || []).join('، '),
    filters: filters || model.filters || null,
    rowsCount: rsModelRowCount(model), orientation: model.orientation,
    model,
  };
  let list = rsArchiveList();
  list = [entry].concat(list).slice(0, 40);
  return rsArchiveSave(list) ? entry : null;
}
function rsArchiveGet(id) { return rsArchiveList().find((e) => e.id === id) || null; }
function rsArchiveRemove(id) { return rsArchiveSave(rsArchiveList().filter((e) => e.id !== id)); }
