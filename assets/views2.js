/* Saren — نماها: گزارش‌ها و گزارش‌های مالی، دفتر اسناد، صندوق و هزینه‌ها، دریافت/پرداخت، هشدارها، پیشنهاد خرید */
'use strict';

function rangeDates(preset, custom) {
  const t = todayISO();
  let from = t;
  if (preset === 'today') from = t;
  else if (preset === '7d') from = addDaysISO(-6);
  else if (preset === '30d') from = addDaysISO(-29);
  else if (preset === '3m') from = addDaysISO(-89);
  else if (preset === 'thisMonth') {
    const cur = jalaliParts(t); from = t;
    for (let i = 0; i < 32; i++) { const p = jalaliParts(from); if (p.jy !== cur.jy || p.jm !== cur.jm) { from = addDaysISO(1, from); break; } from = addDaysISO(-1, from); }
    // از یک روز عقب‌تر شروع می‌کنیم تا در همان ماه بمانیم
    while (true) { const prev = addDaysISO(-1, from); const p = jalaliParts(prev); if (p.jy !== cur.jy || p.jm !== cur.jm) break; from = prev; }
  } else if (preset === 'thisYear') {
    const cur = jalaliParts(t); from = t;
    while (true) { const prev = addDaysISO(-1, from); if (jalaliParts(prev).jy !== cur.jy) break; from = prev; }
  } else if (preset === 'all') {
    const dates = state.journal.map((j) => j.date).concat(state.sales.map((s) => s.date)).sort();
    from = dates[0] || t;
  } else if (preset === 'custom') {
    from = (custom && custom.from) || t;
  }
  const to = preset === 'custom' && custom && custom.to ? custom.to : t;
  return { from, to };
}
function journalAgg(preset, custom) {
  const map = {};
  state.journal.forEach((j) => {
    if (!inRange(j.date, preset, custom)) return;
    j.lines.forEach((l) => {
      if (!map[l.code]) map[l.code] = { code: l.code, name: accName(l.code), debit: 0, credit: 0 };
      map[l.code].debit += l.debit; map[l.code].credit += l.credit;
    });
  });
  Object.values(map).forEach((a) => { a.netDebit = a.debit - a.credit; });
  return map;
}
function drillAccountHTML(preset, custom) {
  const code = ui.drillAccount;
  if (!code) return '';
  const rows = [];
  state.journal.forEach((j) => {
    if (!inRange(j.date, preset, custom)) return;
    j.lines.forEach((l) => { if (l.code === code && (l.debit || l.credit)) rows.push({ date: j.date, desc: j.desc, debit: l.debit, credit: l.credit }); });
  });
  rows.sort((a, b) => b.date.localeCompare(a.date));
  let h = '<section class="card drill-card"><div class="card-head"><h3>' + icon('doc') + ' ریز حساب ' + esc(accName(code)) + ' <span class="code-chip">' + esc(code) + '</span></h3><button class="btn btn-ghost btn-sm" data-action="clear-drill">بستن ریز</button></div>';
  if (!rows.length) h += '<p class="muted pad">تراکنشی در این بازه نیست.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>تاریخ</th><th>شرح سند</th><th>بدهکار</th><th>بستانکار</th></tr></thead><tbody>';
    rows.forEach((r) => { h += '<tr><td>' + fmtDate(r.date) + '</td><td>' + esc(r.desc) + '</td><td>' + (r.debit ? money(r.debit) : '—') + '</td><td>' + (r.credit ? money(r.credit) : '—') + '</td></tr>'; });
    h += '</tbody></table></div>';
  }
  return h + '</section>';
}

/* ================= گزارش‌ها ================= */
function financePanelHTML() {
  const preset = ui.reportPreset, custom = { from: ui.customFrom, to: ui.customTo };
  const agg = journalAgg(preset, custom);
  const kind = ui.financeReport;
  let h = '<div class="panel-head"><span>بازه گزارش: <strong>' + esc(rangeLabel(preset)) + '</strong></span></div>';

  if (kind === 'profit') {
    const incomeCodes = ['4101', '4102', '4103', '4201', '4202'].filter((c2) => agg[c2]);
    const expenseCodes = Object.keys(agg).filter((c2) => (ACCOUNTS[c2] || {}).type === 'expense');
    const incomeTotal = incomeCodes.reduce((a, c2) => a + (agg[c2].credit - agg[c2].debit), 0);
    const cogs = (agg['5101'] ? agg['5101'].netDebit : 0) - (agg['5102'] ? -agg['5102'].netDebit : 0);
    const expTotal = expenseCodes.reduce((a, c2) => a + agg[c2].netDebit, 0);
    const gross = incomeTotal - cogs;
    const net = gross - expTotal;
    h += '<div class="export-row no-print"><button class="btn btn-ghost" data-action="export-report" data-kind="profit">' + icon('doc') + ' Excel</button><button class="btn btn-ghost" data-action="print-page">' + icon('doc') + ' PDF</button><button class="btn btn-ghost" data-action="print-page">' + icon('printer') + ' چاپ</button></div>';
    h += '<section class="card"><h3 class="card-title">درآمدها</h3>';
    if (!incomeCodes.length) h += emptyStatePlain('موردی نیست');
    else {
      h += '<table class="tbl report-tbl"><tbody>';
      incomeCodes.forEach((c2) => { h += '<tr class="clickable" data-action="drill" data-code="' + c2 + '"><td>' + esc(agg[c2].name) + ' <span class="code-chip">' + c2 + '</span></td><td class="num">' + money(agg[c2].credit - agg[c2].debit) + '</td></tr>'; });
      h += '</tbody></table>';
    }
    h += '<div class="tbl-total-line"><span>جمع</span><strong>' + money(incomeTotal) + '</strong></div></section>';
    h += '<section class="card"><h3 class="card-title">هزینه‌ها</h3>';
    if (!expenseCodes.length) h += emptyStatePlain('موردی نیست');
    else {
      h += '<table class="tbl report-tbl"><tbody>';
      expenseCodes.forEach((c2) => { h += '<tr class="clickable" data-action="drill" data-code="' + c2 + '"><td>' + esc(agg[c2].name) + ' <span class="code-chip">' + c2 + '</span></td><td class="num">' + money(agg[c2].netDebit) + '</td></tr>'; });
      h += '</tbody></table>';
    }
    h += '<div class="tbl-total-line expense-line"><span>جمع</span><strong>' + money(expTotal) + '</strong></div></section>';
    h += '<section class="card profit-summary"><div class="ps-row"><div><span>سود ناخالص</span><strong>' + money(gross) + '</strong><small>بهای تمام‌شده: ' + money(cogs) + '</small></div><div><span>کل هزینه‌ها</span><strong>' + money(expTotal) + '</strong></div></div>';
    h += '<div class="ps-net ' + (net < 0 ? 'text-danger' : 'text-green') + '"><span>سود خالص</span><strong>' + money(Math.abs(net)) + (net < 0 ? ' تومان زیان' : ' تومان سود') + '</strong></div>';
    h += '<p class="muted tiny">برای دیدن ریز اسناد هر حساب، روی سطرش کلیک کنید.</p></section>';
    h += drillAccountHTML(preset, custom);
  }

  else if (kind === 'cashflow') {
    const cashAgg = journalAgg(preset, custom);
    const codes = ['1101', '1102'].filter((c2) => cashAgg[c2]);
    const inTotal = codes.reduce((a, c2) => a + cashAgg[c2].debit, 0);
    const outTotal = codes.reduce((a, c2) => a + cashAgg[c2].credit, 0);
    h += '<section class="grid-kpi">';
    h += statCard('trend', 'کل ورودی', money(inTotal), 'green');
    h += statCard('wallet', 'کل خروجی', money(outTotal), 'red');
    h += statCard('droplet', 'خالص جریان نقد', money(inTotal - outTotal), inTotal - outTotal >= 0 ? 'blue' : 'red');
    h += '</section>';
    h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>حساب</th><th>ورودی</th><th>خروجی</th></tr></thead><tbody>';
    if (!codes.length) h += '<tr><td>صندوق <span class="code-chip">1101</span></td><td>' + money(0) + '</td><td>' + money(0) + '</td></tr>';
    codes.forEach((c2) => { h += '<tr class="clickable" data-action="drill" data-code="' + c2 + '"><td>' + esc(cashAgg[c2].name) + ' <span class="code-chip">' + c2 + '</span></td><td class="text-green">↑ ' + money(cashAgg[c2].debit) + '</td><td class="text-danger">' + (cashAgg[c2].credit ? '↓ ' + money(cashAgg[c2].credit) : '—') + '</td></tr>'; });
    // چک‌های در جریان
    const pendingCheques = state.receipts.filter((r) => r.type === 'customer' && r.method === 'چک' && !r.cleared).reduce((a, r) => a + r.amount, 0);
    if (pendingCheques) h += '<tr><td>چک‌های مشتریان در جریان <span class="code-chip">1104</span></td><td colspan="2">' + money(pendingCheques) + ' <small class="muted">(پس از وصول، وارد صندوق می‌شود)</small></td></tr>';
    h += '</tbody></table></div><p class="muted tiny">برای دیدن ریز تراکنش‌های هر حساب، روی ردیفش کلیک کنید.</p></section>';
    h += drillAccountHTML(preset, custom);
  }

  else if (kind === 'aging') {
    h = '<div class="note-box">' + icon('clock') + ' گزارش سنی مطالبات لحظه‌ای است و بازهٔ زمانی ندارد؛ همان ماندهٔ امروز را نشان می‌دهد.</div>';
    const open = state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده' && saleRemaining(s) > 0)
      .map((s) => ({ sale: s, rem: saleRemaining(s), cust: findCustomer(s.customerId), over: s.dueDate ? daysDiff(s.dueDate, todayISO()) : -9999 }));
    if (!open.length) {
      h += emptyState('clock', 'مطالبه‌ای وجود ندارد', 'همه فاکتورها تسویه شده‌اند.');
    } else {
      const buckets = [
        { label: 'جاری (سررسید آینده)', test: (o) => o.over <= 0 },
        { label: '۱ تا ۳۰ روز گذشته', test: (o) => o.over >= 1 && o.over <= 30 },
        { label: '۳۱ تا ۶۰ روز گذشته', test: (o) => o.over > 30 && o.over <= 60 },
        { label: '۶۱ تا ۹۰ روز گذشته', test: (o) => o.over > 60 && o.over <= 90 },
        { label: 'بیش از ۹۰ روز گذشته', test: (o) => o.over > 90 },
      ];
      h += '<section class="grid-kpi small-kpis">' + buckets.map((b, i) => {
        const amt = open.filter(b.test).reduce((a, o) => a + o.rem, 0);
        return statCard('clock', b.label, money(amt), ['green', 'amber', 'amber', 'red', 'red'][i]);
      }).join('') + '</section>';
      h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>مشتری</th><th>فاکتور</th><th>سررسید</th><th>وضعیت</th><th>مانده</th></tr></thead><tbody>';
      open.sort((a, b) => (a.sale.dueDate || '').localeCompare(b.sale.dueDate || '')).forEach((o) => {
        h += '<tr><td><a href="#/customers/' + o.sale.customerId + '">' + esc(o.cust ? o.cust.name : '—') + '</a></td><td><a href="#/sales/' + o.sale.id + '">' + esc(o.sale.number) + '</a></td><td>' + fmtDate(o.sale.dueDate) + '</td><td>' + (o.over > 0 ? '<span class="text-danger">' + faNum(o.over) + ' روز گذشته</span>' : '<span class="text-green">' + faNum(-o.over) + ' روز مانده</span>') + '</td><td>' + money(o.rem) + '</td></tr>';
      });
      h += '</tbody></table></div></section>';
    }
  }

  else if (kind === 'vatsales') {
    const st = periodStats(preset, custom);
    if (!st.normals.length) {
      h += emptyState('percent', 'فاکتور تأییدشده‌ای در این بازه نیست', 'با تأیید فاکتور فروش، مالیات وصولی این بازه محاسبه می‌شود.');
    } else {
      h += '<section class="card"><div class="dual-stats"><div><span>مالیات وصولی فاکتورها (2103)</span><strong class="text-green">' + money(st.vatSales) + '</strong></div><div><span>تعداد فاکتور تأییدشده</span><strong>' + faNum(st.count) + '</strong></div></div>';
      h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>فاکتور</th><th>مشتری</th><th>مبلغ فروش</th><th>مالیات</th></tr></thead><tbody>';
      st.normals.forEach((s) => { h += '<tr><td><a href="#/sales/' + s.id + '">' + esc(s.number) + '</a></td><td>' + esc((findCustomer(s.customerId) || {}).name || '—') + '</td><td>' + money(saleCalc(s).revenue) + '</td><td>' + money(saleCalc(s).vat) + '</td></tr>'; });
      h += '</tbody></table></div><p class="muted tiny">مالیات برگشت‌ها (' + money(st.returns.reduce((a, s) => a + saleCalc(s).vat, 0)) + ') از این مبلغ کسر شده است.</p></section>';
    }
  }

  else if (kind === 'vat') {
    const st = periodStats(preset, custom);
    const rd = rangeDates(preset, custom);
    const netPayable = Math.max(st.vatSales - st.vatBuy, 0);
    const creditCarry = Math.max(st.vatBuy - st.vatSales, 0);
    h += '<section class="card vat-card"><div class="dual-stats">';
    h += '<div><span>مالیات فروش (2103)</span><strong class="text-green">' + money(st.vatSales) + '</strong></div>';
    h += '<div><span>مالیات خرید (1107)</span><strong>' + money(st.vatBuy) + '</strong></div>';
    h += '<div><span>خالص قابل پرداخت</span><strong>' + money(netPayable) + '</strong></div>';
    h += '<div><span>اعتبار قابل انتقال</span><strong>' + money(creditCarry) + '</strong></div>';
    h += '</div>';
    h += '<div class="note-box plain">بازه: ' + fmtDate(rd.from) + ' تا ' + fmtDate(rd.to) + '؛ مانده 2103: ' + money(st.vatSales) + '، مانده 1107: ' + money(st.vatBuy) + '</div>';
    h += '<button class="btn ' + (netPayable > 0 ? 'btn-primary' : 'btn-ghost') + '" data-action="vat-settle" ' + (netPayable > 0 ? '' : 'disabled') + '>ثبت سند تهاتر دوره</button>';
    h += '<p class="muted tiny">سند تهاتر، مالیات خرید دوره را از مالیات فروش کسر می‌کند؛ خالص قابل پرداخت به سازمان مالیاتی در حساب 2103 می‌نشیند.</p>';
    h += '</section>';
  }

  else if (kind === 'ratios') {
    const balsR = accountBalances();
    const bOf = (code) => (balsR[code] ? balsR[code].balance : 0);
    const sumP = (p) => Object.keys(balsR).filter((c2) => c2.indexOf(p) === 0).reduce((a, c2) => a + balsR[c2].balance, 0);
    const CA = sumP('11'), TA = sumP('1');
    const CL = -sumP('21'), TL = -sumP('2');
    const cashR = bOf('1101') + bOf('1102');
    const quickR = cashR + bOf('1103') + bOf('1104');
    const ratioTxt = (n, d) => (d > 0 ? faNum(Math.round((n / d) * 100) / 100) : '—');
    const pctTxt = (n, d) => (d > 0 ? faNum(Math.round((n / d) * 1000) / 10) + '٪' : '—');
    const incCodes = ['4101', '4102', '4103', '4201', '4202'].filter((c2) => agg[c2]);
    const incTot = incCodes.reduce((a, c2) => a + (agg[c2].credit - agg[c2].debit), 0);
    const cogsR = (agg['5101'] ? agg['5101'].netDebit : 0) - (agg['5102'] ? -agg['5102'].netDebit : 0);
    const expCodesR = Object.keys(agg).filter((c2) => (ACCOUNTS[c2] || {}).type === 'expense');
    const expTotR = expCodesR.reduce((a, c2) => a + agg[c2].netDebit, 0);
    const grossR = incTot - cogsR;
    const netR = grossR - expTotR;
    const rowsR = [
      ['نسبت جاری', ratioTxt(CA, CL), 'دارایی جاری ÷ بدهی جاری — مطلوب: بالای ۱٫۵'],
      ['نسبت آنی', ratioTxt(quickR, CL), 'بدون موجودی کالا: نقد + بانک + دریافتنی + اسناد'],
      ['نسبت نقدی', ratioTxt(cashR, CL), 'صندوق و بانک ÷ بدهی جاری'],
      ['نسبت بدهی به دارایی', pctTxt(TL, TA), 'جمع بدهی‌ها ÷ کل دارایی‌ها'],
      ['حاشیه سود ناخالص', pctTxt(grossR, incTot), 'در بازه گزارش'],
      ['حاشیه سود خالص', pctTxt(netR, incTot), 'سود خالص بازه ÷ درآمد بازه'],
      ['بازده دارایی‌ها (ROA)', pctTxt(netR, TA), 'سود خالص بازه ÷ کل دارایی‌ها'],
    ];
    h += '<section class="card"><h3 class="card-title">' + icon('chart') + ' نسبت‌های مالی</h3>';
    h += '<p class="muted small">نسبت‌های ترازنامه‌ای از مانده‌های لحظه‌ای دفاتر و نسبت‌های سودآوری از بازه گزارش (' + esc(rangeLabel(preset)) + ') محاسبه می‌شوند.</p>';
    h += '<div class="table-wrap"><table class="tbl report-tbl"><thead><tr><th>نسبت</th><th>مقدار</th><th>توضیح</th></tr></thead><tbody>';
    rowsR.forEach((r) => { h += '<tr><td><strong>' + r[0] + '</strong></td><td class="num">' + r[1] + '</td><td class="muted small">' + r[2] + '</td></tr>'; });
    h += '</tbody></table></div></section>';
  }
  else if (kind === 'trial') {
    let td = 0, tc = 0;
    const rows = Object.values(agg).filter((a) => Math.abs(a.netDebit) > 0.5).sort((a, b) => a.code.localeCompare(b.code));
    Object.values(agg).forEach((a) => { td += a.debit; tc += a.credit; });
    const balanced = Math.abs(td - tc) < 0.5;
    h += '<section class="card"><div class="tb-banner ' + (balanced ? 'tb-ok' : 'tb-bad') + '">' + icon(balanced ? 'checkCircle' : 'alert') + '<div><strong>' + (balanced ? 'دفاتر متوازن است' : 'دفاتر متوازن نیست!') + '</strong><small>جمع بدهکار ' + money(td) + ' تومان؛ جمع بستانکار ' + money(tc) + ' تومان</small></div></div>';
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>کد</th><th>نام حساب</th><th>بدهکار</th></tr></thead><tbody>';
    rows.forEach((a) => {
      const isD = a.netDebit > 0;
      h += '<tr class="clickable" data-action="drill" data-code="' + a.code + '"><td><span class="code-chip">' + a.code + '</span></td><td>' + esc(a.name) + (isAbnormalBalance(a.code, a.netDebit) ? ' ' + badge('ماهیت غیرعادی', 'b-amber') : '') + '</td><td>' + (isD ? '<span class="text-green">↑ ' + money(a.netDebit) + '</span>' : '<span class="text-danger">↓ ' + money(-a.netDebit) + '</span>') + '</td></tr>';
    });
    h += '<tr class="tbl-total"><td colspan="2">جمع کل</td><td>' + money(Math.round((td + tc) / 2)) + ' تومان</td></tr>';
    h += '</tbody></table></div><p class="muted tiny">برای دیدن گردش و ریز اسناد هر حساب، روی ردیفش کلیک کنید.</p></section>';
    h += drillAccountHTML(preset, custom);
  }

  else if (kind === 'balance') {
    const bal = accountBalances();
    const bOf = (code) => (bal[code] ? bal[code].balance : 0);
    const codesInGroup = (g) => chartDetailCodes().filter((c2) => { const m = accMeta(c2); return m && m.group && m.group.charAt(0) === g; });
    const assetCodes = codesInGroup('1');
    const liabCodes = codesInGroup('2');
    const capCodes = codesInGroup('3');
    const assetsTotal = assetCodes.reduce((a, c2) => a + bOf(c2), 0);
    const liabsTotal = liabCodes.reduce((a, c2) => a + (-bOf(c2)), 0);
    const capDetail = capCodes.reduce((a, c2) => a + (-bOf(c2)), 0);
    let inc = 0, exp = 0;
    chartDetailCodes().forEach((c2) => {
      const t = accountType(c2);
      if (t === 'income' || t === 'contra-income') inc += -bOf(c2);
      if (t === 'cogs' || t === 'contra-cogs' || t === 'expense') exp += bOf(c2);
    });
    const retained = inc - exp;
    const capitalTotal = capDetail + retained;
    const abnormalCount = chartDetailCodes().filter((c2) => isAbnormalBalance(c2, bOf(c2))).length;
    const balanced = Math.abs(assetsTotal - (liabsTotal + capitalTotal)) < 1;
    const row = (code, sign) => {
      const v = bOf(code) * sign;
      const ab = isAbnormalBalance(code, bOf(code));
      return '<tr class="clickable" data-action="drill" data-code="' + code + '"><td>' + esc(accName(code)) + ' <span class="code-chip">' + code + '</span>' + (ab && v !== 0 ? ' ' + badge('ماهیت غیرعادی', 'b-amber') : '') + '</td><td class="num ' + (v < 0 ? 'text-danger' : '') + '">' + money(v) + '</td></tr>';
    };
    h = '<div class="note-box">' + icon('landmark') + '<span>ترازنامه ماندهٔ تجمیعی تا امروز است؛ بازهٔ زمانی روی آن اثر ندارد.</span></div>';
    h += '<div class="tb-banner ' + (balanced ? 'tb-ok' : 'tb-bad') + '">' + icon(balanced ? 'checkCircle' : 'alert') + '<div><strong>' + (balanced ? 'تراز است؛ دارایی‌ها برابر بدهی‌ها و سرمایه‌اند.' : 'ترازنامه تراز نیست!') + '</strong></div></div>';
    h += '<section class="card"><h3 class="card-title">دارایی‌ها</h3><table class="tbl report-tbl"><tbody>' + assetCodes.map((c2) => row(c2, 1)).join('') + '</tbody></table><div class="tbl-total-line"><span>جمع دارایی‌ها</span><strong>' + money(assetsTotal) + '</strong></div></section>';
    h += '<section class="card"><h3 class="card-title">بدهی‌ها</h3><table class="tbl report-tbl"><tbody>' + liabCodes.map((c2) => row(c2, -1)).join('') + '</tbody></table><div class="tbl-total-line"><span>جمع بدهی‌ها</span><strong>' + money(liabsTotal) + '</strong></div></section>';
    h += '<section class="card"><h3 class="card-title">سرمایه</h3><table class="tbl report-tbl"><tbody>';
    capCodes.forEach((c2) => { h += row(c2, -1); });
    if (!capCodes.some((c2) => bOf(c2) !== 0)) h += '<tr><td colspan="2" class="muted small">مانده‌ای ندارد.</td></tr>';
    h += '<tr><td>سود/زیان دورهٔ باز</td><td class="num ' + (retained < 0 ? 'text-danger' : 'text-green') + '">' + money(retained) + '</td></tr>';
    h += '</tbody></table><div class="tbl-total-line"><span>جمع سرمایه</span><strong>' + money(capitalTotal) + '</strong></div></section>';
    h += '<div class="balance-boxes"><div class="b-box"><span>جمع دارایی</span><strong>' + money(assetsTotal) + '</strong></div><div class="b-box"><span>بدهی + سرمایه</span><strong>' + money(liabsTotal + capitalTotal) + '</strong></div></div>';
    if (abnormalCount) h += '<div class="note-box plain">' + icon('alert') + '<span>' + faNum(abnormalCount) + ' حساب مانده‌ای برخلاف ماهیت دارد (مثلاً دارایی بستانکار). همیشه خطا نیست، ولی باید بررسی شود.</span></div>';
    h += drillAccountHTML('all', {});
  }
  else if (kind === 'balance') {
    const bal = accountBalances();
    const bOf = (code) => (bal[code] ? bal[code].balance : 0);
    const assetCodes = ['1101', '1102', '1105', '1104', '1107', '1103'];
    const liabCodes = ['2101', '2103', '2102'];
    const assets = assetCodes.reduce((a, c2) => a + Math.max(bOf(c2), 0), 0) + assetCodes.reduce((a, c2) => a + Math.min(bOf(c2), 0), 0);
    const assetsPos = assetCodes.reduce((a, c2) => a + bOf(c2), 0);
    const liabs = liabCodes.reduce((a, c2) => a + (-bOf(c2)), 0);
    const capital = -bOf('3101');
    const retained = assetsPos - liabs - capital;
    const row = (code, sign) => { const v = bOf(code) * sign; return '<tr class="clickable" data-action="drill" data-code="' + code + '"><td>' + esc(accName(code)) + ' <span class="code-chip">' + code + '</span></td><td class="num">' + money(v) + '</td></tr>'; };
    h += '<section class="card"><h3 class="card-title">دارایی‌ها</h3><table class="tbl report-tbl"><tbody>' + assetCodes.map((c2) => row(c2, 1)).join('') + '</tbody></table><div class="tbl-total-line"><span>جمع دارایی‌ها</span><strong>' + money(assetsPos) + '</strong></div></section>';
    h += '<section class="card"><h3 class="card-title">بدهی‌ها و سرمایه</h3><table class="tbl report-tbl"><tbody>' + liabCodes.map((c2) => row(c2, -1)).join('') + '<tr><td>سرمایه <span class="code-chip">3011</span></td><td class="num">' + money(capital) + '</td></tr><tr><td>سود و زیان انباشته</td><td class="num ' + (retained < 0 ? 'text-danger' : 'text-green') + '">' + money(retained) + '</td></tr></tbody></table><div class="tbl-total-line"><span>جمع بدهی‌ها و سرمایه</span><strong>' + money(liabs + capital + retained) + '</strong></div>';
    h += '<p class="muted tiny">دارایی = بدهی + سرمایه — ' + (Math.abs(assetsPos - (liabs + capital + retained)) < 1 ? badge('ترازنامه متوازن است', 'b-green') : badge('مغایرت دارد', 'b-red')) + '</p></section>';
    h += drillAccountHTML('all', {});
  }
  return h;
}
function emptyStatePlain(txt) { return '<p class="muted pad">' + esc(txt) + '</p>'; }

function salesByProductRows(st) {
  const byProd = {};
  st.normals.forEach((s) => s.items.forEach((i) => {
    byProd[i.productId] = byProd[i.productId] || { name: i.name || (findProduct(i.productId) || {}).name || 'کالا', qty: 0, rev: 0, cogs: 0 };
    byProd[i.productId].qty += i.qty; byProd[i.productId].rev += i.qty * i.unitPrice;
    byProd[i.productId].cogs += (i.allocations || []).reduce((a, al) => a + al.qty * al.unitCost, 0);
  }));
  return Object.values(byProd).sort((a, b) => b.rev - a.rev).map((r) => ({ name: r.name, qty: r.qty, rev: r.rev, profit: r.rev - r.cogs }));
}
function salesByCustomerRows(st) {
  const by = {};
  const ensure = (cid) => {
    if (!by[cid]) { const c = findCustomer(cid); by[cid] = { id: cid, name: c ? c.name : 'مشتری حذف‌شده', count: 0, gross: 0, ret: 0, last: '' }; }
    return by[cid];
  };
  st.normals.forEach((s) => { const c = ensure(s.customerId); c.count++; c.gross += saleCalc(s).revenue; if (s.date > c.last) c.last = s.date; });
  st.returns.forEach((s) => { const c = ensure(s.customerId); c.ret += saleCalc(s).revenue; });
  return Object.values(by).map((c) => ({ id: c.id, name: c.name, count: c.count, gross: c.gross, ret: c.ret, net: c.gross - c.ret, last: c.last, balance: customerBalance(c.id) })).sort((a, b) => b.net - a.net);
}
function purchasesBySupplierRows(st, preset, custom) {
  const by = {};
  const ensure = (sid) => {
    if (!by[sid]) { const s2 = findSupplier(sid); by[sid] = { id: sid, name: s2 ? s2.name : 'تأمین‌کننده حذف‌شده', count: 0, total: 0, paid: 0, last: '' }; }
    return by[sid];
  };
  st.purchasesIn.forEach((p) => { const s2 = ensure(p.supplierId); s2.count++; s2.total += purchaseCalc(p).total; if (p.date > s2.last) s2.last = p.date; });
  state.receipts.filter((r) => r.type === 'supplier' && inRange(r.date, preset, custom)).forEach((r) => { if (r.partyId && by[r.partyId]) by[r.partyId].paid += r.amount || 0; });
  return Object.values(by).map((s2) => ({ id: s2.id, name: s2.name, count: s2.count, total: s2.total, paid: s2.paid, last: s2.last, balance: supplierBalance(s2.id) })).sort((a, b) => b.total - a.total);
}
function expiryHorizonRows() {
  const t0 = todayISO();
  const out = { expired: [], d30: [], d60: [], d90: [], laterCount: 0 };
  state.products.forEach((p) => (p.batches || []).forEach((b) => {
    if (!b || !(b.qty > 0)) return;
    const it = { pid: p.id, pname: p.name, unit: p.unit, batchNo: b.batchNo || '—', expiryDate: b.expiryDate || '', qty: b.qty, value: Math.round(b.qty * (b.cost || 0)), days: b.expiryDate ? daysDiff(t0, b.expiryDate) : 99999 };
    if (it.days < 0) out.expired.push(it);
    else if (it.days <= 30) out.d30.push(it);
    else if (it.days <= 60) out.d60.push(it);
    else if (it.days <= 90) out.d90.push(it);
    else out.laterCount++;
  }));
  const byDays = (a, b) => a.days - b.days;
  out.expired.sort(byDays); out.d30.sort(byDays); out.d60.sort(byDays); out.d90.sort(byDays);
  return out;
}
function reportTabHTML() {
  const preset = ui.reportPreset, custom = { from: ui.customFrom, to: ui.customTo };
  const st = periodStats(preset, custom);
  const tab = ui.reportTab;
  let h = '';
  if (tab === 'overview') {
    h += '<section class="grid-kpi">';
    h += statCard('trend', 'فروش خالص', money(st.netRev), 'green', 'فروش ناخالص: ' + money(st.grossRev));
    h += statCard('wallet', 'بهای تمام‌شده', money(st.cogs), 'amber');
    h += statCard('chart', 'سود ناخالص', money(st.grossProfit), 'blue');
    h += statCard('percent', 'حاشیه سود', faNum(Math.round(st.margin)) + '٪', 'purple');
    h += statCard('cart', 'تعداد فروش', faNum(st.count), 'gray');
    h += statCard('undo', 'برگشت از فروش', money(st.retRev), 'red', 'نرخ برگشت ' + faNum(Math.round(st.returnRate)) + '٪');
    h += '</section>';
    // فروش به تفکیک دسته کود/سم/بذر
    const byCat = {};
    st.normals.forEach((s) => s.items.forEach((i) => {
      const p = findProduct(i.productId);
      const cat = p ? p.category : 'سایر';
      byCat[cat] = byCat[cat] || { qty: 0, rev: 0 };
      byCat[cat].qty += i.qty; byCat[cat].rev += i.qty * i.unitPrice;
    }));
    st.returns.forEach((s) => s.items.forEach((i) => {
      const p = findProduct(i.productId);
      const cat = p ? p.category : 'سایر';
      if (byCat[cat]) { byCat[cat].qty -= i.qty; byCat[cat].rev -= i.qty * i.unitPrice; }
    }));
    if (Object.keys(byCat).length) {
      h += '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' فروش به تفکیک کود، سم و بذر</h3></div><div class="cat-bars">';
      const max = Math.max(1, ...Object.values(byCat).map((v) => v.rev));
      Object.entries(byCat).forEach(([cat, v]) => {
        h += '<div class="cat-bar-row"><span class="cat-bar-ic tone-' + categoryTone(cat) + '">' + icon(categoryIcon(cat)) + '</span><div class="cat-bar-track"><div class="cat-bar-fill tone-' + categoryTone(cat) + '" style="width:' + Math.round((v.rev / max) * 100) + '%"></div></div><span><strong>' + esc(cat) + '</strong><small>' + money(v.rev) + ' · ' + faNum(v.qty) + ' واحد</small></span></div>';
      });
      h += '</div></section>';
    }
    h += '<section class="card"><div class="card-head"><h3>' + icon('users') + ' مشتریان</h3><a class="link-arrow" href="#/reports" data-action="goto-finance" data-value="aging">سنی مطالبات ' + icon('chevL') + '</a></div>';
    h += sumRow('کل مشتریان:', faNum(state.customers.length) + ' نفر');
    h += sumRow('طلب از مشتریان:', money(totalCustomerDebt()), 'text-danger');
    h += sumRow('خرید این بازه:', money(st.purchasesTotal) + ' (' + faNum(st.purchasesCount) + ' سفارش)');
    h += sumRow('بدهی به تأمین‌کنندگان:', money(totalSupplierDebt()), 'text-danger');
    h += '</section>';
  } else if (tab === 'sales') {
    const rows = salesByProductRows(st);
    if (!rows.length) h += emptyState('cart', 'فروشی در این بازه نیست', 'با ثبت و تأیید فاکتور فروش، جدول پرفروش‌ترین کالاها پر می‌شود.', '<a class="btn btn-primary" href="#/sales/new">' + icon('plus') + ' فاکتور جدید</a>');
    else {
      h += '<section class="card"><div class="card-head"><h3>' + icon('trend') + ' پرفروش‌ترین کالاها در بازه</h3><button type="button" class="btn btn-ghost btn-sm" data-action="export-report" data-kind="tab-products">' + icon('download') + ' Excel</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>تعداد فروش</th><th>فروش (بدون تخفیف)</th><th>سود تقریبی</th></tr></thead><tbody>';
      rows.forEach((r) => { h += '<tr><td><strong>' + esc(r.name) + '</strong></td><td>' + faNum(r.qty) + '</td><td>' + money(r.rev) + '</td><td class="text-green">' + money(r.profit) + '</td></tr>'; });
      h += '</tbody></table></div></section>';
    }
  } else if (tab === 'customers') {
    const rows = salesByCustomerRows(st);
    if (!rows.length) h += emptyState('users', 'خریدی از مشتریان در این بازه نیست', 'مشتری‌ای در این بازه خرید یا برگشتی نداشته است.');
    else {
      const totNet = rows.reduce((a, r) => a + r.net, 0);
      h += '<section class="card"><div class="card-head"><h3>' + icon('users') + ' مشتریان برتر در بازه</h3><button type="button" class="btn btn-ghost btn-sm" data-action="export-report" data-kind="tab-customers">' + icon('download') + ' Excel</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>مشتری</th><th>فاکتور</th><th>خرید ناخالص</th><th>برگشت</th><th>خرید خالص</th><th>سهم</th><th>مانده کل</th><th>آخرین خرید</th></tr></thead><tbody>';
      rows.forEach((r) => { h += '<tr><td><a href="#/customers/' + r.id + '"><strong>' + esc(r.name) + '</strong></a></td><td>' + faNum(r.count) + '</td><td>' + money(r.gross) + '</td><td>' + (r.ret ? '<span class="text-danger">− ' + money(r.ret) + '</span>' : '—') + '</td><td><strong>' + money(r.net) + '</strong></td><td>' + faNum(totNet > 0 ? Math.round(r.net / totNet * 100) : 0) + '٪</td><td>' + money(r.balance) + '</td><td>' + (r.last ? fmtDate(r.last) : '—') + '</td></tr>'; });
      h += '<tr class="tbl-total"><td>جمع</td><td>' + faNum(rows.reduce((a, r) => a + r.count, 0)) + '</td><td>' + money(rows.reduce((a, r) => a + r.gross, 0)) + '</td><td>' + money(rows.reduce((a, r) => a + r.ret, 0)) + '</td><td>' + money(totNet) + '</td><td></td><td></td><td></td></tr>';
      h += '</tbody></table></div><p class="muted tiny">مانده کل، مانده امروز مشتری است (همه دوره‌ها)؛ بقیه ستون‌ها مربوط به بازه انتخاب‌شده‌اند.</p></section>';
    }
  } else if (tab === 'purchases') {
    const rows = purchasesBySupplierRows(st, preset, custom);
    if (!rows.length) h += emptyState('truck', 'خریدی در این بازه نیست', 'با ثبت خرید، جدول تأمین‌کنندگان بازه پر می‌شود.', '<a class="btn btn-primary" href="#/purchases/new">' + icon('plus') + ' ثبت خرید</a>');
    else {
      h += '<section class="card"><div class="card-head"><h3>' + icon('truck') + ' خرید به تفکیک تأمین‌کننده</h3><button type="button" class="btn btn-ghost btn-sm" data-action="export-report" data-kind="tab-suppliers">' + icon('download') + ' Excel</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>تأمین‌کننده</th><th>سفارش</th><th>مبلغ خرید</th><th>پرداخت در بازه</th><th>مانده کل بدهی</th><th>آخرین خرید</th></tr></thead><tbody>';
      rows.forEach((r) => { h += '<tr><td><a href="#/suppliers/' + r.id + '"><strong>' + esc(r.name) + '</strong></a></td><td>' + faNum(r.count) + '</td><td>' + money(r.total) + '</td><td>' + money(r.paid) + '</td><td>' + money(r.balance) + '</td><td>' + (r.last ? fmtDate(r.last) : '—') + '</td></tr>'; });
      h += '<tr class="tbl-total"><td>جمع</td><td>' + faNum(rows.reduce((a, r) => a + r.count, 0)) + '</td><td>' + money(rows.reduce((a, r) => a + r.total, 0)) + '</td><td>' + money(rows.reduce((a, r) => a + r.paid, 0)) + '</td><td></td><td></td></tr>';
      h += '</tbody></table></div><p class="muted tiny">مانده کل بدهی، مانده امروز به تأمین‌کننده است؛ پرداخت در بازه فقط رسیدهای پرداخت همین بازه را می‌شمارد.</p></section>';
    }
  } else if (tab === 'returns') {
    if (!st.returns.length) h += emptyState('undo', 'برگشتی در این بازه نیست', 'موردی ثبت نشده است. برگشت از فروش از داخل هر فاکتور انجام می‌شود.');
    else {
      h += '<div class="list-stack">' + st.returns.map((s) => saleCardHTML(s)).join('') + '</div>';
      h += '<section class="card"><div class="dual-stats"><div><span>مبلغ برگشتی این بازه</span><strong class="text-danger">' + money(st.retRev) + '</strong></div><div><span>نرخ برگشت</span><strong>' + faNum(Math.round(st.returnRate)) + '٪</strong></div></div></section>';
    }
  } else if (tab === 'trend') {
    const series = dashMonthlySeries();
    h += '<div class="note-box">' + icon('chart') + ' روند ۶ ماه اخیر شمسی — مستقل از بازه بالا. فروش خالص یعنی فروش منهای برگشت از فروش همان ماه.</div>';
    h += '<section class="card"><div class="card-head"><h3>' + icon('chart') + ' روند ماهانه فروش، خرید و سود ناخالص</h3><button type="button" class="btn btn-ghost btn-sm" data-action="export-report" data-kind="tab-trend">' + icon('download') + ' Excel</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>ماه</th><th>فروش خالص</th><th>خرید</th><th>سود ناخالص</th><th>حاشیه سود</th></tr></thead><tbody>';
    series.forEach((x) => { h += '<tr><td><strong>' + esc(x.label) + '</strong></td><td>' + money(x.sales) + '</td><td>' + money(x.buys) + '</td><td class="' + (x.gross >= 0 ? 'text-green' : 'text-danger') + '">' + money(x.gross) + '</td><td>' + faNum(x.sales > 0 ? Math.round(x.gross / x.sales * 100) : 0) + '٪</td></tr>'; });
    h += '<tr class="tbl-total"><td>جمع ۶ ماه</td><td>' + money(series.reduce((a, x) => a + x.sales, 0)) + '</td><td>' + money(series.reduce((a, x) => a + x.buys, 0)) + '</td><td>' + money(series.reduce((a, x) => a + x.gross, 0)) + '</td><td></td></tr>';
    h += '</tbody></table></div></section>';
  } else if (tab === 'inventory') {
    const hz = expiryHorizonRows();
    const hzVal = (arr) => arr.reduce((a2, x) => a2 + x.value, 0);
    h += '<section class="grid-kpi small-kpis">'
      + statCard('alert', 'بچ منقضی‌شده', faNum(hz.expired.length) + ' بچ', 'red', money(hzVal(hz.expired)))
      + statCard('clock', 'انقضاء تا ۳۰ روز', faNum(hz.d30.length) + ' بچ', 'amber', money(hzVal(hz.d30)))
      + statCard('clock', '۳۱ تا ۶۰ روز آینده', faNum(hz.d60.length) + ' بچ', 'amber', money(hzVal(hz.d60)))
      + statCard('clock', '۶۱ تا ۹۰ روز آینده', faNum(hz.d90.length) + ' بچ', 'blue', money(hzVal(hz.d90)))
      + '</section>';
    const risk = hz.expired.concat(hz.d30);
    if (risk.length) {
      h += '<section class="card"><div class="card-head"><h3>' + icon('alert') + ' بچ‌های در معرض خطر (منقضی یا تا ۳۰ روز)</h3>' + badge(faNum(risk.length) + ' بچ', 'b-red') + '</div><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>بچ</th><th>انقضاء</th><th>موجودی بچ</th><th>ارزش در معرض خطر</th></tr></thead><tbody>';
      risk.forEach((x) => { h += '<tr><td><a href="#/products/' + x.pid + '"><strong>' + esc(x.pname) + '</strong></a></td><td>' + esc(x.batchNo) + '</td><td>' + (x.expiryDate ? fmtDate(x.expiryDate) : '—') + (x.days < 0 ? ' <span class="badge b-red">منقضی</span>' : ' <span class="badge b-amber">' + faNum(x.days) + ' روز مانده</span>') + '</td><td>' + faNum(x.qty) + ' ' + esc(x.unit) + '</td><td>' + money(x.value) + '</td></tr>'; });
      h += '</tbody></table></div></section>';
    }
    const rows = state.products.slice().sort((a, b) => categoryTone(a.category).localeCompare(categoryTone(b.category)));
    h += '<section class="card"><div class="card-head"><h3>' + icon('box') + ' وضعیت انبار کود، سم و بذر</h3><span class="head-actions-row"><button type="button" class="btn btn-ghost btn-sm" data-action="export-report" data-kind="tab-inventory">' + icon('download') + ' Excel</button><a class="link-arrow" href="#/reorder">پیشنهاد خرید ' + icon('chevL') + '</a></span></div><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>دسته</th><th>موجودی</th><th>نزدیک‌ترین انقضاء</th><th>ارزش موجودی</th></tr></thead><tbody>';
    rows.forEach((p) => {
      const nb = nearestBatch(p);
      const expTxt = nb && nb.expiryDate ? fmtDate(nb.expiryDate) + (daysDiff(todayISO(), nb.expiryDate) <= 30 ? ' <span class="badge b-amber">زیر ۳۰ روز</span>' : '') : '—';
      h += '<tr><td><a href="#/products/' + p.id + '">' + esc(p.name) + '</a></td><td>' + badge(p.category, 'b-gray') + '</td><td>' + faNum(productStock(p)) + ' ' + esc(p.unit) + '</td><td>' + expTxt + '</td><td>' + money(batchCostValue(p)) + '</td></tr>';
    });
    h += '<tr class="tbl-total"><td>جمع ارزش انبار</td><td></td><td></td><td></td><td>' + money(state.products.reduce((a, p) => a + batchCostValue(p), 0)) + '</td></tr>';
    h += '</tbody></table></div></section>';
  }
  return h;
}

function viewReports() {
  const presets = [['today', 'امروز'], ['7d', '۷ روز اخیر'], ['30d', '۳۰ روز اخیر'], ['thisMonth', 'این ماه'], ['3m', 'سه ماه اخیر'], ['thisYear', 'سال جاری'], ['all', 'همه']];
  let h = pageHead('گزارش‌ها', 'تحلیل تفصیلی عملکرد کسب‌وکار: ' + rangeLabel(ui.reportPreset), '<button type="button" class="btn btn-ghost" data-action="print-page">' + icon('printer') + ' چاپ گزارش</button>');
  if (typeof rsStudioHTML === 'function') h += rsStudioHTML();
  h += '<div class="chips scroll-chips">' + presets.map((p) => '<button type="button" class="chip' + (ui.reportPreset === p[0] ? ' active' : '') + '" data-action="preset" data-value="' + p[0] + '">' + p[1] + '</button>').join('') + '<button type="button" class="chip' + (ui.reportPreset === 'custom' ? ' active' : '') + '" data-action="preset" data-value="custom">بازه دلخواه</button></div>';
  if (ui.reportPreset === 'custom') {
    h += '<form id="customRangeForm" class="card inline-form"><label class="fld"><span>از تاریخ</span><input id="cr-from" class="inp" type="date" value="' + esc(ui.customFrom) + '"></label><label class="fld"><span>تا تاریخ</span><input id="cr-to" class="inp" type="date" value="' + esc(ui.customTo) + '"></label><button class="btn btn-primary" type="submit">اعمال بازه</button></form>';
  }
  h += '<div class="tabs">';
  [['overview', 'نمای کلی', 'doc'], ['sales', 'فروش', 'trend'], ['customers', 'مشتریان', 'users'], ['purchases', 'خرید و تأمین‌کنندگان', 'truck'], ['returns', 'برگشت از فروش', 'undo'], ['inventory', 'انبار و انقضا', 'box'], ['trend', 'روند ماهانه', 'chart']].forEach((t) => {
    h += '<button type="button" class="tab' + (ui.reportTab === t[0] ? ' active' : '') + '" data-action="report-tab" data-value="' + t[0] + '">' + icon(t[2]) + ' ' + t[1] + '</button>';
  });
  h += '</div>';
  h += '<button type="button" class="btn btn-soft-green wide-btn" data-action="toggle-custom-report">' + icon('doc') + ' گزارش سفارشی</button>';
  if (ui.showCustomReport) {
    h += '<form id="customReportForm" class="card form-card"><h3>گزارش سفارشی</h3><div class="form-grid">';
    h += '<label class="fld"><span>نوع گزارش</span><select id="rep-type" class="inp"><option value="sales">فروش تفصیلی</option><option value="profit">سود و زیان</option><option value="stock">موجودی انبار</option><option value="customers">مانده مشتریان</option><option value="purchases">خریدها</option></select></label>';
    h += '</div><div class="form-actions"><button type="button" class="btn btn-primary" data-action="export-custom">' + icon('download') + ' خروجی Excel</button><button type="button" class="btn btn-ghost" data-action="print-page">' + icon('printer') + ' چاپ / PDF</button></div></form>';
  }
  h += '<div id="reportTabContent">' + reportTabHTML() + '</div>';
  h += '<h2 class="section-title">گزارش‌های مالی</h2><div class="finance-grid">';
  const fin = [
    ['trial', 'تراز آزمایشی', 'کنترل توازن دفاتر', 'scale', 'gray'],
    ['balance', 'ترازنامه', 'دارایی = بدهی + سرمایه', 'landmark', 'gray'],
    ['profit', 'سود و زیان', 'درآمد منهای هزینه', 'trend', 'gray'],
    ['cashflow', 'گردش نقدینگی', 'ورودی و خروجی نقد', 'droplet', 'gray'],
    ['aging', 'سنی مطالبات', 'قدمت طلب‌ها', 'clock', 'gray'],
    ['vatsales', 'مالیات فروش', 'مالیات وصولی فاکتورها', 'percent', 'gray'],
    ['vat', 'ارزش افزوده', 'خرید، فروش و تهاتر', 'receipt', 'green'],
  ];
  fin.forEach((f) => {
    const active = ui.financeReport === f[0];
    h += '<button type="button" class="finance-card' + (active ? ' active' : '') + '" data-action="finance-report" data-value="' + f[0] + '"><span class="finance-ic tone-' + (active ? 'green' : 'gray') + '">' + icon(f[3]) + '</span><span><strong>' + f[1] + '</strong><small>' + f[2] + '</small></span></button>';
  });
  h += '</div>';
  h += '<div id="financePanel">' + financePanelHTML() + '</div>';
  return h;
}
function bindReports() {
  if (typeof rsBindStudio === 'function') rsBindStudio();
  const f = $('#customRangeForm');
  if (f) f.addEventListener('submit', (e) => { e.preventDefault(); ui.customFrom = $('#cr-from').value; ui.customTo = $('#cr-to').value; render(); });
  const cf = $('#customReportForm');
  if (cf) cf.addEventListener('submit', (e) => e.preventDefault());
}

/* خروجی Excel (CSV) گزارش‌ها */
function exportReport(kind) {
  const preset = ui.reportPreset, custom = { from: ui.customFrom, to: ui.customTo };
  let rows = [], name = 'saren-report.csv';
  if (kind === 'profit') {
    const agg = journalAgg(preset, custom);
    rows = [['حساب', 'کد', 'مبلغ (تومان)']];
    Object.values(agg).forEach((a) => rows.push([a.name, a.code, Math.abs(a.netDebit)]));
    name = 'profit-loss.csv';
  } else if (kind === 'trial') {
    const agg = journalAgg(preset, custom);
    rows = [['کد', 'حساب', 'بدهکار', 'بستانکار']];
    Object.values(agg).forEach((a) => rows.push([a.code, a.name, a.debit, a.credit]));
    name = 'trial-balance.csv';
  } else if (kind === 'custom-sales') {
    const st = periodStats(preset, custom);
    rows = [['شماره فاکتور', 'تاریخ', 'مشتری', 'مبلغ (بدون مالیات)', 'مالیات', 'جمع']];
    st.normals.forEach((s) => rows.push([s.number, fmtDate(s.date), (findCustomer(s.customerId) || {}).name, saleCalc(s).revenue, saleCalc(s).vat, saleCalc(s).total]));
    name = 'sales.csv';
  } else if (kind === 'custom-stock') {
    rows = [['کالا', 'دسته', 'موجودی', 'واحد', 'ارزش موجودی']];
    state.products.forEach((p) => rows.push([p.name, p.category, productStock(p), p.unit, batchCostValue(p)]));
    name = 'stock.csv';
  } else if (kind === 'custom-customers') {
    rows = [['مشتری', 'نوع', 'موبایل', 'مانده (تومان)']];
    state.customers.forEach((c) => rows.push([c.name, c.type, c.mobile, customerBalance(c.id)]));
    name = 'customers.csv';
  } else if (kind === 'custom-purchases') {
    rows = [['شماره خرید', 'تاریخ', 'تأمین‌کننده', 'جمع']];
    state.purchases.forEach((p) => rows.push([p.number, fmtDate(p.date), (findSupplier(p.supplierId) || {}).name, purchaseCalc(p).total]));
    name = 'purchases.csv';
  }
  else if (kind === 'tab-products') {
    const st2 = periodStats(preset, custom);
    rows = [['کالا', 'تعداد فروش', 'فروش (بدون تخفیف)', 'سود تقریبی']];
    salesByProductRows(st2).forEach((r) => rows.push([r.name, r.qty, r.rev, r.profit]));
    name = 'sales-by-product.csv';
  } else if (kind === 'tab-customers') {
    const st2 = periodStats(preset, custom);
    rows = [['مشتری', 'تعداد فاکتور', 'خرید ناخالص', 'برگشت', 'خرید خالص', 'مانده کل', 'آخرین خرید']];
    salesByCustomerRows(st2).forEach((r) => rows.push([r.name, r.count, r.gross, r.ret, r.net, r.balance, r.last ? fmtDate(r.last) : '']));
    name = 'customers-report.csv';
  } else if (kind === 'tab-suppliers') {
    const st2 = periodStats(preset, custom);
    rows = [['تأمین‌کننده', 'تعداد سفارش', 'مبلغ خرید', 'پرداخت در بازه', 'مانده کل بدهی', 'آخرین خرید']];
    purchasesBySupplierRows(st2, preset, custom).forEach((r) => rows.push([r.name, r.count, r.total, r.paid, r.balance, r.last ? fmtDate(r.last) : '']));
    name = 'suppliers-report.csv';
  } else if (kind === 'tab-trend') {
    rows = [['ماه', 'فروش خالص', 'خرید', 'سود ناخالص', 'حاشیه سود (٪)']];
    dashMonthlySeries().forEach((x) => rows.push([x.label, x.sales, x.buys, x.gross, x.sales > 0 ? Math.round(x.gross / x.sales * 100) : 0]));
    name = 'monthly-trend.csv';
  } else if (kind === 'tab-inventory') {
    const hz = expiryHorizonRows();
    rows = [['کالا', 'بچ', 'تاریخ انقضاء', 'موجودی بچ', 'واحد', 'ارزش (تومان)', 'وضعیت']];
    [['منقضی‌شده', hz.expired], ['تا ۳۰ روز آینده', hz.d30], ['۳۱ تا ۶۰ روز آینده', hz.d60], ['۶۱ تا ۹۰ روز آینده', hz.d90]].forEach((pair) => { const lab = pair[0], arr = pair[1]; arr.forEach((x) => rows.push([x.pname, x.batchNo, x.expiryDate ? fmtDate(x.expiryDate) : '—', x.qty, x.unit, x.value, lab])); });
    name = 'inventory-expiry.csv';
  }
  if (rows.length) downloadCSV(name, rows);
}

/* ================= اسناد حسابداری ================= */
function journalEntryHTML(j) {
  let h = '<article class="card je-card"><div class="je-head"><span><strong>' + esc(j.desc) + '</strong>' + (j.ref ? ' <span class="code-chip">' + esc(j.ref) + '</span>' : '') + '</span><small>' + fmtDate(j.date) + '</small></div>';
  h += '<table class="tbl je-tbl"><tbody>';
  j.lines.forEach((l) => { h += '<tr><td><span class="code-chip">' + esc(l.code) + '</span> ' + esc(l.name || accName(l.code)) + '</td><td class="num">' + (l.debit ? money(l.debit) : '—') + '</td><td class="num">' + (l.credit ? money(l.credit) : '—') + '</td></tr>'; });
  h += '</tbody></table></article>';
  return h;
}
function viewJournal() {
  const sorted = state.journal.slice().sort((a, b) => b.date.localeCompare(a.date));
  let td = 0, tc = 0;
  sorted.forEach((j) => j.lines.forEach((l) => { td += l.debit; tc += l.credit; }));
  let h = pageHead('اسناد حسابداری', 'دفتر روزنامه — همه سندهای فروش، خرید، دریافت، پرداخت و هزینه');
  h += '<section class="grid-kpi small-kpis">' + statCard('doc', 'تعداد سند', faNum(sorted.length), 'blue') + statCard('scale', 'جمع بدهکار = بستانکار', money(td), 'green', 'اختلاف: ' + money(Math.abs(td - tc))) + statCard('landmark', 'سرمایه ثبت‌شده', money(-(accountBalances()['3101'] || { balance: 0 }).balance), 'amber') + '</section>';
  h += '<div class="search-box">' + icon('search') + '<input id="journalSearch" type="search" placeholder="جستجو در شرح سند یا کد حساب…"></div>';
  h += '<div id="journalList" class="list-stack">' + sorted.map(journalEntryHTML).join('') + '</div>';
  return h;
}
function bindJournal() {
  const inp = $('#journalSearch'); if (!inp) return;
  inp.addEventListener('input', () => {
    const q = inp.value.trim();
    const list = state.journal.slice().sort((a, b) => b.date.localeCompare(a.date))
      .filter((j) => !q || j.desc.includes(q) || j.ref.includes(q) || j.lines.some((l) => l.code.includes(q) || (l.name || '').includes(q)));
    $('#journalList').innerHTML = list.length ? list.map(journalEntryHTML).join('') : emptyStatePlain('سندی یافت نشد');
  });
}

/* ================= صندوق، چک‌ها و هزینه‌ها ================= */
function viewCash() {
  const bal = accountBalances();
  const bOf = (c2) => (bal[c2] ? bal[c2].balance : 0);
  const pending = state.receipts.filter((r) => r.type === 'customer' && r.method === 'چک' && !r.cleared);
  const pendingPay = state.receipts.filter((r) => r.type === 'supplier' && r.method === 'چک' && !r.cleared && !r.fromChequeId);
  let h = pageHead('صندوق، بانک و هزینه‌ها', 'گردش نقد، چک‌های در جریان و هزینه‌های شرکت', '<a class="btn btn-primary" href="#/expenses/new">' + icon('plus') + ' ثبت هزینه</a>');
  h += '<section class="grid-kpi">';
  h += statCard('wallet', 'موجودی صندوق (1101)', money(bOf('1101')), 'green');
  h += statCard('landmark', 'موجودی بانک (1102)', money(bOf('1102')), 'blue');
  h += statCard('doc', 'چک مشتریان در جریان (1104)', money(bOf('1104')), 'amber', faNum(pending.length) + ' فقره چک');
  h += statCard('receipt', 'چک‌های پرداختی (2102)', money(-bOf('2102')), 'purple', faNum(pendingPay.length) + ' فقره');
  h += '</section>';
  if (pending.length) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('clock') + ' چک‌های مشتریان — در انتظار وصول</h3></div><ul class="mini-list">';
    pending.forEach((r) => {
      const cust = findCustomer(r.partyId);
      h += '<li><span class="mini-ic tone-amber">' + icon('doc') + '</span><span><strong>' + money(r.amount) + ' — ' + esc(cust ? cust.name : '') + '</strong><small>سررسید: ' + (r.chequeDue ? fmtDate(r.chequeDue) : '—') + ' · ثبت ' + fmtDate(r.date) + '</small></span><button class="btn btn-primary btn-sm" data-action="clear-cheque" data-id="' + r.id + '">وصول چک</button></li>';
    });
    h += '</ul></section>';
  }
  h += '<section class="card"><div class="card-head"><h3>' + icon('receipt') + ' آخرین هزینه‌ها</h3><a class="link-arrow" href="#/expenses/new">هزینه جدید ' + icon('chevL') + '</a></div>';
  const exps = state.expenses.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  if (!exps.length) h += emptyStatePlain('هزینه‌ای ثبت نشده است');
  else {
    h += '<ul class="mini-list">';
    exps.forEach((e) => { h += '<li><span class="mini-ic tone-purple">' + icon('receipt') + '</span><span><strong>' + esc(e.title) + '</strong><small>' + fmtDate(e.date) + ' · ' + esc(accName(e.accountCode)) + ' <span class="code-chip">' + e.accountCode + '</span>' + (e.adjustment ? ' · تعدیل انبار (غیرنقدی)' : ' · ' + esc(e.method) + (e.sourceAccount ? ' · ' + esc(accName(e.sourceAccount)) + ' (' + e.sourceAccount + ')' : '') + (e.chequeOwner ? ' · صاحب چک: ' + esc(e.chequeOwner) : '')) + '</small></span><strong>' + money(e.amount) + '</strong><a class="icon-btn" href="#/expenses/' + e.id + '/edit" aria-label="ویرایش سند">' + icon('pencil') + '</a><button type="button" class="icon-btn danger-ghost" data-action="ei-del" data-id="' + e.id + '" aria-label="حذف سند">' + icon('trash') + '</button></li>'; });
    h += '</ul>';
  }
  h += '</section>';
  const cashEntries = state.journal.filter((j) => j.lines.some((l) => ['1101', '1102'].includes(l.code))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' آخرین گردش صندوق و بانک</h3><a class="link-arrow" href="#/journal">دفتر اسناد ' + icon('chevL') + '</a></div><ul class="mini-list">';
  cashEntries.forEach((j) => {
    const line = j.lines.find((l) => ['1101', '1102'].includes(l.code));
    const amt = line.debit - line.credit;
    h += '<li><span class="mini-ic ' + (amt >= 0 ? 'tone-green' : 'tone-red') + '">' + icon(amt >= 0 ? 'trend' : 'wallet') + '</span><span><strong>' + esc(j.desc) + '</strong><small>' + fmtDate(j.date) + ' · ' + esc(line.name || accName(line.code)) + '</small></span><strong class="' + (amt >= 0 ? 'text-green' : 'text-danger') + '">' + (amt >= 0 ? '+' : '−') + ' ' + money(Math.abs(amt)) + '</strong></li>';
  });
  h += '</ul></section>';
  return h;
}
/* ================= ثبت دریافت / پرداخت ================= */
function viewPayment(kind, id) {
  let title = '', sub = '', back = '#/more', partyName = '', defAmt = 0, partyId = '', saleId = '', purchaseId = '', partyType = '', instNo = '';
  if (kind === 'sale') {
    const s = findSale(id); if (!s) return emptyState('wallet', 'فاکتور یافت نشد', 'این فاکتور وجود ندارد.');
    partyType = 'customer'; partyId = s.customerId; saleId = s.id; defAmt = Math.max(saleRemaining(s), 0);
    partyName = (findCustomer(s.customerId) || {}).name || '';
    title = 'ثبت دریافت — فاکتور ' + s.number; sub = 'از ' + partyName + ' · مانده فاکتور ' + money(defAmt); back = '#/sales/' + s.id;
    if (ui.preselectInst && ui.preselectInst.saleId === s.id) {
      const inst = saleInstallments(s).find((x) => x.no == ui.preselectInst.no);
      if (inst) { defAmt = inst.remaining; instNo = inst.no; title += ' — قسط ' + faNum(inst.no) + ' از ' + faNum((s.installments || []).length); sub += ' · سررسید قسط: ' + fmtDate(inst.dueDate); }
      ui.preselectInst = null;
    }
  } else if (kind === 'customer') {
    const c = findCustomer(id); if (!c) return emptyState('wallet', 'مشتری یافت نشد', 'این مشتری وجود ندارد.');
    partyType = 'customer'; partyId = c.id; defAmt = Math.max(customerBalance(c.id), 0);
    partyName = c.name; title = 'ثبت دریافت از مشتری'; sub = c.name + ' · مانده بدهی ' + money(defAmt); back = '#/customers/' + c.id;
  } else if (kind === 'purchase') {
    const p = state.purchases.find((x) => x.id === id); if (!p) return emptyState('wallet', 'خرید یافت نشد', 'این خرید وجود ندارد.');
    partyType = 'supplier'; partyId = p.supplierId; purchaseId = p.id; defAmt = Math.max(purchaseCalc(p).total - purchasePaid(p.id), 0);
    partyName = (findSupplier(p.supplierId) || {}).name || '';
    title = 'ثبت پرداخت — خرید ' + p.number; sub = 'به ' + partyName + ' · مانده بدهی ' + money(defAmt); back = '#/purchases/' + p.id;
  } else {
    const s = findSupplier(id); if (!s) return emptyState('wallet', 'تأمین‌کننده یافت نشد', 'این تأمین‌کننده وجود ندارد.');
    partyType = 'supplier'; partyId = s.id; defAmt = Math.max(supplierBalance(s.id), 0);
    partyName = s.name; title = 'ثبت پرداخت به تأمین‌کننده'; sub = s.name + ' · بدهی ما ' + money(defAmt); back = '#/suppliers/' + s.id;
  }
  let h = backLink(back, 'بازگشت');
  h += pageHead(title, sub);
  h += '<form id="paymentForm" class="card form-card" data-type="' + partyType + '" data-party="' + partyId + '" data-sale="' + saleId + '" data-purchase="' + purchaseId + '" data-inst="' + instNo + '">';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>مبلغ (تومان) *</span><input id="pay-amount" class="inp" type="text" inputmode="numeric" required value="' + (defAmt ? faNum(defAmt) : '') + '"></label>';
  h += '<label class="fld"><span>روش ' + (partyType === 'customer' ? 'دریافت' : 'پرداخت') + '</span><select id="pay-method" class="inp"><option>نقد</option><option>حواله بانکی</option><option>کارت</option><option>چک</option></select></label>';
  h += '<label class="fld"><span>تاریخ</span><input id="pay-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<div id="pay-cheque-row" style="display:none"><div class="form-grid"><label class="fld"><span>سررسید چک</span><input id="pay-cheque-due" class="inp" type="date"></label><label class="fld"><span>شماره چک</span><input id="pay-cheque-no" class="inp" dir="ltr" placeholder="شماره روی برگ چک"></label><label class="fld grow"><span>صاحب چک</span><input id="pay-cheque-owner" class="inp" placeholder="نام صاحب حساب/صادرکننده چک"></label></div></div>';
  h += '<label class="fld"><span>توضیحات</span><input id="pay-note" class="inp" placeholder="شماره پیگیری / شماره چک"></label>';
  h += '</div>';
  h += '<p class="muted tiny">' + (partyType === 'customer' ? 'دریافت نقدی/کارت' : 'پرداخت نقدی/کارت') + ' در حساب صندوق یا بانک می‌نشیند؛ پرداخت با چک در «اسناد» ثبت می‌شود تا زمان وصول از صندوق کسر شود.</p>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' ثبت ' + (partyType === 'customer' ? 'دریافت' : 'پرداخت') + '</button></div></form>';
  return h;
}
function bindPayment() {
  const form = $('#paymentForm'); if (!form) return;
  const methodSel = $('#pay-method');
  methodSel.addEventListener('change', () => { $('#pay-cheque-row').style.display = methodSel.value === 'چک' ? '' : 'none'; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const amt = parseNum($('#pay-amount').value);
    if (amt <= 0) { toast('مبلغ را وارد کنید', 'error'); return; }
    recordReceipt({ type: form.dataset.type, partyId: form.dataset.party, saleId: form.dataset.sale, purchaseId: form.dataset.purchase, amount: amt, method: methodSel.value, date: $('#pay-date').value || todayISO(), chequeDue: methodSel.value === 'چک' ? $('#pay-cheque-due').value : '', chequeNumber: methodSel.value === 'چک' ? ($('#pay-cheque-no') || {}).value.trim() : '', chequeOwner: methodSel.value === 'چک' ? ($('#pay-cheque-owner') || {}).value.trim() : '', installmentNo: form.dataset.inst || '', note: $('#pay-note').value.trim() });
    toast(form.dataset.type === 'customer' ? 'دریافت ثبت شد' : 'پرداخت ثبت شد');
    history.back();
  });
}

/* ================= هشدارها ================= */
function viewAlerts() {
  const alerts = visibleAlerts();
  const totalActive = alertsList().length;
  const soundOn = state.notifSound !== false;
  let h = pageHead('اعلان‌ها و هشدارها', 'موجودی کم، انقضای نزدیک، چک‌های سررسید، مطالبات گذشته و یادآوری پشتیبان‌گیری', '<button type="button" class="btn btn-ghost btn-sm" data-action="notif-sound-toggle">' + icon(soundOn ? 'volumeOn' : 'volumeOff') + ' صدای اعلان: ' + (soundOn ? 'روشن' : 'خاموش') + '</button>');
  if (!alerts.length) {
    h += totalActive > 0
      ? emptyState('bell', 'همه اعلان‌ها رد شده‌اند', 'هشدارهای فعال را رد کرده‌اید؛ با برطرف‌شدن علت یا ایجاد شرایط جدید، اعلان‌ها دوباره نمایش داده می‌شوند.')
      : emptyState('bell', 'هشداری وجود ندارد', 'همه‌چیز مرتب است؛ موجودی‌ها کافی و مطالبات به‌روزند.');
    return h;
  }
  h += '<div class="alerts-bar"><p class="muted tiny">بازکردن این صفحه یعنی اعلان‌ها را دیده‌اید و نشان زنگوله پاک می‌شود؛ با × کنار هر مورد می‌توانید آن را رد کنید تا دیگر نمایش داده نشود.</p><button type="button" class="btn btn-ghost btn-sm" data-action="notif-dismiss-all">' + icon('x') + ' رد کردن همه</button></div>';
  const groups = { backup: ['پشتیبان‌گیری', 'save', 'amber'], expiry: ['انقضای سم و بذر', 'clock', 'red'], overdue: ['مطالبات سررسیدگذشته', 'alert', 'red'], stock: ['موجودی کم', 'box', 'amber'], reorder: ['نقطه سفارش و پیشنهاد خرید', 'cart', 'amber'], cheque: ['چک‌های نزدیک سررسید', 'doc', 'purple'] };
  Object.entries(groups).forEach(([key, g]) => {
    const items = alerts.filter((a) => a.type === key);
    if (!items.length) return;
    h += '<section class="card"><div class="card-head"><h3><span class="mini-ic tone-' + g[2] + '">' + icon(g[1]) + '</span> ' + g[0] + '</h3>' + badge(faNum(items.length) + ' مورد', 'b-gray') + '</div><ul class="mini-list">';
    items.forEach((a) => { h += '<li class="alert-row"><a href="' + a.link + '"><span class="mini-ic tone-' + g[2] + '">' + icon(g[1]) + '</span><span><strong>' + esc(a.title) + '</strong><small>' + esc(a.desc) + '</small></span>' + icon('chevL') + '</a><button type="button" class="icon-btn danger-ghost alert-dismiss" data-action="notif-dismiss" data-key="' + esc(a.key) + '" aria-label="رد کردن اعلان" title="رد کردن اعلان">' + icon('x') + '</button></li>'; });
    h += '</ul></section>';
  });
  return h;
}
function bindAlerts() {
  markAlertsSeen();
  renderShell('dashboard');
}

/* ================= پیشنهاد خرید (نقطه سفارش) ================= */
function viewReorder() {
  const w = state.warehouse;
  const rows = reorderCalculations();
  let h = pageHead('پیشنهاد خرید و نقطه سفارش', 'پارامترهای نقطهٔ سفارش خودکار و پیشنهاد خرید', '<a class="btn btn-ghost" href="#/settings/warehouse">' + icon('sliders') + ' تنظیمات انبار</a>');
  h += '<div class="note-box">' + icon('box') + '<span>نقطهٔ سفارش = مصرف روزانه × زمان تأمین + موجودی ایمنی؛ پنجرهٔ مصرف ' + faNum(w.windowDays) + ' روز، روزهای ایمنی ' + faNum(w.safetyDays) + '، دورهٔ پوشش ' + faNum(w.coverDays) + ' روز. کالاهای «دستی» از این قاعده مستثنایند.</span></div>';
  const suggested = rows.filter((r) => r.suggested > 0);
  h += '<section class="card"><div class="card-head"><h3>' + icon('cart') + ' سفارش‌های پیشنهادی (' + faNum(suggested.length) + ' قلم)</h3></div>';
  if (!suggested.length) h += '<p class="muted pad">موجودی همه کالاها برای دورهٔ پوشش کافی است؛ پیشنهادی لازم نیست.</p>';
  else {
    const groups = {};
    suggested.forEach((r) => { const k = r.product.supplierId || ''; if (!groups[k]) groups[k] = []; groups[k].push(r); });
    Object.keys(groups).forEach((k) => {
      const sup = k ? findSupplier(k) : null;
      const gitems = groups[k];
      const gTotal = gitems.reduce((a, r2) => a + r2.suggested * (r2.product.purchasePrice || 0), 0);
      h += '<div class="reorder-group"><div class="card-head"><h3>' + icon('truck') + ' ' + (sup ? esc(sup.name) : 'بدون تأمین‌کننده مشخص') + '</h3>' + badge('تخمین سفارش: ' + money(gTotal), 'b-amber') + '</div>';
      h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>موجودی</th><th>مصرف روزانه</th><th>نقطه سفارش</th><th>پیشنهاد خرید</th><th></th></tr></thead><tbody>';
      gitems.forEach((r) => {
        h += '<tr><td><strong>' + esc(r.product.name) + '</strong><small class="cell-sub">' + esc(r.product.category) + ' · ' + esc(r.product.unit) + '</small></td><td>' + faNum(r.stock) + '</td><td>' + faNum(Math.round(r.daily * 100) / 100) + '</td><td>' + faNum(Math.round(r.point)) + '</td><td><strong class="text-warn">' + faNum(r.suggested) + ' ' + esc(r.product.unit) + '</strong></td><td><button class="btn btn-primary btn-sm" data-action="order-product" data-id="' + r.product.id + '">ثبت سفارش خرید</button></td></tr>';
      });
      h += '</tbody></table></div>';
      h += '<div class="form-actions"><button type="button" class="btn btn-primary" data-action="order-group" data-id="' + k + '">' + icon('truck') + ' ثبت سفارش خرید همه اقلام (' + faNum(gitems.length) + ' قلم)</button></div></div>';
    });
  }
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' همه کالاها — محاسبه نقطه سفارش</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>حالت</th><th>موجودی</th><th>زمان تأمین</th><th>موجودی ایمنی</th><th>نقطه سفارش</th></tr></thead><tbody>';
  rows.forEach((r) => {
    h += '<tr><td><a href="#/products/' + r.product.id + '">' + esc(r.product.name) + '</a></td><td>' + badge(r.manual ? 'دستی' : 'خودکار', r.manual ? 'b-purple' : 'b-blue') + '</td><td>' + faNum(r.stock) + ' ' + esc(r.product.unit) + '</td><td>' + faNum(r.lead) + ' روز</td><td>' + faNum(Math.round(r.safety * 10) / 10) + '</td><td>' + faNum(Math.round(r.point * 10) / 10) + '</td></tr>';
  });
  h += '</tbody></table></div></section>';
  return h;
}
