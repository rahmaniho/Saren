/* Saren — فاز ۳: مدیریت چک‌ها، هوش انبار، بازدید باغ، باشگاه مشتریان، اقساط، پیش‌فاکتورها، لیست برگشت از خرید */
'use strict';

Object.assign(ui, {
  chequeKind: 'همه انواع', chequeStatus: 'همه', preselectCheque: null,
  whPreset: 'thisMonth', whStagnation: 90,
  dashMoreOpen: false,
  visitFilter: 'همه بازدیدها',
  prReason: 'همه', prQuery: '',
  purchaseFrom: '', purchaseTo: '',
  productStatus: 'همه',
  proformaPreset: 'all', proformaShowFilters: false,
  menuQuery: '',
});

/* ================= مدیریت چک‌ها ================= */
function allChequesUnified() {
  const list = (state.cheques || []).map((c2) => Object.assign({}, c2, { _src: 'cheque' }));
  state.receipts.filter((r) => r.method === 'چک' && !r.fromChequeId).forEach((r) => {
    const cust = r.type === 'customer' ? findCustomer(r.partyId) : findSupplier(r.partyId);
    const sale = r.saleId ? findSale(r.saleId) : null;
    const purch = r.purchaseId ? state.purchases.find((x) => x.id === r.purchaseId) : null;
    list.push({
      id: r.id, _src: 'receipt', number: r.chequeNumber || r.note || '—', chequeOwner: r.chequeOwner || '', kind: r.type === 'customer' ? 'دریافتی' : 'پرداختی',
      partyType: r.type === 'customer' ? 'customer' : 'supplier', partyId: r.partyId,
      partyName: cust ? cust.name : '', bank: '—', amount: r.amount, date: r.date, dueDate: r.chequeDue || '',
      status: r.cleared ? 'وصول‌شده' : 'در جریان',
      refId: r.saleId || r.purchaseId || '', refLabel: sale ? 'فاکتور ' + sale.number : (purch ? 'خرید ' + purch.number : ''),
      note: r.note || '', cleared: r.cleared,
    });
  });
  return list.sort((a, b) => (b.dueDate || b.date).localeCompare(a.dueDate || a.date));
}
function chequeStatusBadge(status) {
  const map = {
    'در انتظار': 'b-blue', 'در جریان': 'b-blue', 'وصول‌شده': 'b-green',
    'برگشت-خورده': 'b-red', 'ابطال': 'b-gray',
  };
  return badge(status, map[status] || 'b-gray');
}
function viewCheques() {
  const t = chequeTotals();
  const kind = ui.chequeKind || 'همه انواع', st = ui.chequeStatus || 'همه';
  let h = pageHead('مدیریت چک‌ها', 'چک‌های دریافتی و پرداختی');
  h += '<p class="muted small page-note">ثبت چک به تنهایی ماندهٔ مشتری را تغییر نمی‌دهد؛ اثر مالی هنگام وصول ثبت می‌شود.</p>';
  h += '<a class="btn btn-primary wide-btn" href="#/cheques/new">' + icon('plus') + ' ثبت چک جدید</a>';
  h += '<section class="grid-kpi cheque-kpis">';
  h += statCard('trend', 'چک‌های دریافتی', money(t.inTotal), 'green', faNum(t.inCount) + ' فقره در جریان');
  h += statCard('trendDown', 'چک‌های پرداختی', money(t.outTotal), 'red', faNum(t.outCount) + ' فقره در جریان');
  h += statCard('clock', 'این هفته', faNum(t.thisWeek) + ' فقره', 'blue', 'سررسید در ۷ روز آینده');
  h += statCard('alert', 'معوق', faNum(t.overdue) + ' فقره', t.overdue ? 'red' : 'gray', 'سررسید گذشته و تسویه‌نشده');
  h += '</section>';
  h += '<section class="card cheque-filters">';
  h += '<div class="seg-row">' + ['همه انواع', 'دریافتی', 'پرداختی'].map((k2) => '<button type="button" class="seg-btn' + (kind === k2 ? ' active' : '') + '" data-action="cheque-kind" data-value="' + k2 + '">' + k2 + '</button>').join('') + '</div>';
  h += '<div class="seg-row wrap">' + ['همه', 'در انتظار', 'در جریان', 'وصول‌شده', 'برگشت'].map((k2) => {
    const val = k2 === 'برگشت' ? 'برگشت-خورده' : k2;
    return '<button type="button" class="seg-btn' + (st === val ? ' active' : '') + '" data-action="cheque-status-filter" data-value="' + val + '">' + k2 + '</button>';
  }).join('') + '</div>';
  h += '</section>';
  const list = allChequesUnified().filter((c2) =>
    (kind === 'همه انواع' || c2.kind === kind) && (st === 'همه' || c2.status === st));
  h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>نوع</th><th>شماره چک</th><th>بانک</th><th>طرف حساب</th><th>مبلغ</th><th>سررسید</th><th>وضعیت</th><th></th></tr></thead><tbody>';
  if (!list.length) h += '<tr><td colspan="8">' + emptyStatePlain('چکی با این فیلتر یافت نشد') + '</td></tr>';
  list.forEach((c2) => {
    const editable = c2._src === 'cheque' && c2.status !== 'ابطال';
    const deletable = c2._src === 'cheque';
    const subs = [];
    if (c2.refLabel) subs.push('<small class="cell-sub">' + esc(c2.refLabel) + '</small>');
    else if (c2.note && c2._src === 'cheque') subs.push('<small class="cell-sub">' + esc(c2.note) + '</small>');
    const purchB = c2.refId ? state.purchases.find((x) => x.id === c2.refId) : null;
    if (purchB) subs.push('<small class="cell-sub">بابت فاکتور خرید: ' + esc(purchB.number) + '</small>');
    const issuerName = [c2.issuerFirst, c2.issuerLast].filter(Boolean).join(' ');
    if (issuerName) subs.push('<small class="cell-sub">صادرکننده: ' + esc(issuerName) + '</small>');
    if (c2.chequeOwner) subs.push('<small class="cell-sub">صاحب چک: ' + esc(c2.chequeOwner) + '</small>');
    if (c2.sayadId) subs.push('<small class="cell-sub">شناسه صیاد: <span dir="ltr">' + esc(c2.sayadId) + '</span></small>');
    const subsHTML = subs.join('');
    h += '<tr><td>' + badge(c2.kind, c2.kind === 'دریافتی' ? 'b-green' : 'b-red') + '</td>' +
      '<td dir="ltr">' + esc(c2.number || '—') + '</td><td>' + esc(c2.bank || '—') + '</td>' +
      '<td>' + esc(c2.partyName || '—') + subsHTML + '</td>' +
      '<td class="num">' + money(c2.amount) + '</td>' +
      '<td>' + (c2.dueDate ? fmtDate(c2.dueDate) : '—') + '</td>' +
      '<td>' + chequeStatusBadge(c2.status) + '</td>' +
      '<td class="row-actions">' +
      (editable ? '<button type="button" class="icon-btn" data-action="cheque-edit" data-id="' + c2.id + '" aria-label="ویرایش">' + icon('pencil') + '</button>' : '') +
      (deletable ? '<button type="button" class="icon-btn danger-ghost" data-action="cheque-del" data-id="' + c2.id + '" aria-label="حذف">' + icon('trash') + '</button>' : '') +
      (c2._src === 'receipt' ? '<button type="button" class="icon-btn danger-ghost" data-action="receipt-del" data-id="' + c2.id + '" aria-label="حذف پرداخت">' + icon('trash') + '</button>' : '') +
      (c2._src === 'cheque' && (c2.status === 'در انتظار' || c2.status === 'برگشت-خورده') ? '<button type="button" class="btn btn-ghost btn-sm" data-action="cheque-set" data-id="' + c2.id + '" data-value="در جریان">در جریان</button>' : '') +
      (c2._src === 'receipt' && !c2.cleared ? '<button type="button" class="btn btn-primary btn-sm" data-action="clear-cheque" data-id="' + c2.id + '">وصول</button>' : '') +
      '</td></tr>';
  });
  h += '</tbody></table></div></section>';
  return h;
}
function viewChequeForm(id) {
  const ch = id ? (state.cheques || []).find((c2) => c2.id === id) : null;
  const pre = (!ch && ui.preselectCheque) ? ui.preselectCheque : null;
  if (pre) ui.preselectCheque = null;
  let h = backLink('#/cheques', 'بازگشت به چک‌ها');
  h += pageHead(ch ? 'ویرایش چک' : 'ثبت چک جدید', 'ثبت چک به تنهایی مانده را تغییر نمی‌دهد؛ اثر مالی هنگام وصول ثبت می‌شود.');
  h += '<form id="chequeForm" class="card form-card" data-id="' + (ch ? ch.id : '') + '"><div class="form-grid">';
  h += '<label class="fld"><span>نوع چک</span><select id="ch-kind" class="inp"><option' + ((!ch && !(pre && pre.kind === 'پرداختی')) || (ch && ch.kind === 'دریافتی') ? ' selected' : '') + '>دریافتی</option><option' + ((ch && ch.kind === 'پرداختی') || (pre && pre.kind === 'پرداختی') ? ' selected' : '') + '>پرداختی</option></select></label>';
  h += '<label class="fld"><span>طرف حساب (دستی)</span><input id="ch-party" class="inp" value="' + esc(ch ? (ch.partyName || '') : '') + '" placeholder="نام شخص / شرکت"></label>';
  h += '<label class="fld"><span>مشتری / تأمین‌کننده مرتبط</span><select id="ch-party-sel" class="inp"><option value="">— بدون ارتباط —</option>' +
    '<optgroup label="مشتریان">' + state.customers.map((c2) => '<option value="customer:' + c2.id + '"' + ((ch && ch.partyType === 'customer' && ch.partyId === c2.id) || (pre && pre.partyType === 'customer' && pre.partyId === c2.id) ? ' selected' : '') + '>' + esc(c2.name) + '</option>').join('') + '</optgroup>' +
    '<optgroup label="تأمین‌کنندگان">' + state.suppliers.map((s2) => '<option value="supplier:' + s2.id + '"' + ((ch && ch.partyType === 'supplier' && ch.partyId === s2.id) || (pre && pre.partyType === 'supplier' && pre.partyId === s2.id) ? ' selected' : '') + '>' + esc(s2.name) + '</option>').join('') + '</optgroup></select></label>';
  h += '<p id="ch-supbal" class="muted small" style="flex-basis:100%"></p>';
  const purchOpts = state.purchases.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((p2) => {
    const sup2 = findSupplier(p2.supplierId);
    return '<option value="' + p2.id + '" data-supplier="' + esc(p2.supplierId || '') + '"' + (ch && ch.refId === p2.id ? ' selected' : '') + '>فاکتور ' + esc(p2.number) + ' — ' + esc(sup2 ? sup2.name : '—') + ' — ' + fmtDate(p2.date) + ' — ' + money(purchaseCalc(p2).total) + '</option>';
  }).join('');
  h += '<label class="fld" id="ch-purchase-row"><span>بابت فاکتور خرید</span><select id="ch-purchase" class="inp"><option value="">— بدون فاکتور خرید مشخص —</option>' + purchOpts + '</select></label>';
  h += '<label class="fld"><span>بانک</span><input id="ch-bank" class="inp" value="' + esc(ch ? (ch.bank || '') : '') + '" placeholder="مثلاً بانک ملی"></label>';
  h += '<label class="fld"><span>شماره چک *</span><input id="ch-number" class="inp" dir="ltr" required value="' + esc(ch ? (ch.number || '') : '') + '" placeholder="۰۱۲۳۴۵"></label>';
  h += '<label class="fld"><span>شناسه صیاد</span><input id="ch-sayad" class="inp" dir="ltr" inputmode="numeric" maxlength="16" value="' + esc(ch ? (ch.sayadId || '') : '') + '" placeholder="شناسه ۱۶ رقمی روی چک"></label>';
  h += '<label class="fld"><span>نام و نام خانوادگی صادرکننده</span><input id="ch-issuer" class="inp" value="' + esc(ch ? [ch.issuerFirst, ch.issuerLast].filter(Boolean).join(' ') : '') + '" placeholder="مثلاً علی رضایی"></label>';
  h += '<label class="fld"><span>مبلغ (تومان) *</span><input id="ch-amount" class="inp" type="text" inputmode="numeric" required value="' + (ch ? faNum(ch.amount) : '') + '"></label>';
  h += '<label class="fld"><span>تاریخ ثبت</span><input id="ch-date" class="inp" type="date" value="' + esc(ch ? ch.date : todayISO()) + '"></label>';
  h += '<label class="fld"><span>تاریخ سررسید</span><input id="ch-due" class="inp" type="date" value="' + esc(ch ? (ch.dueDate || '') : '') + '"></label>';
  if (!ch) h += '<label class="fld"><span>وضعیت اولیه</span><select id="ch-status" class="inp"><option>در انتظار</option><option>در جریان</option></select></label>';
  h += '<label class="fld grow"><span>توضیحات</span><input id="ch-note" class="inp" value="' + esc(ch ? (ch.note || '') : '') + '" placeholder="مثلاً بابت فاکتور … (دستی، بدون فاکتور)"></label>';
  h += '</div>';
  if (ch && ch.status === 'وصول‌شده') h += '<p class="muted small">این چک وصول‌شده است و قابل ویرایش؛ تغییر مبلغ یا طرف حساب، سند وصول و سند ثبت آن را به‌صورت خودکار با مقادیر جدید اصلاح می‌کند.</p>';
  if (ch && ch.status !== 'وصول‌شده') {
    h += '<div class="fld"><span>تغییر وضعیت</span><div class="method-chips">' +
      (ch.status !== 'در جریان' ? '<button type="button" class="mchip" data-action="cheque-set" data-id="' + ch.id + '" data-value="در جریان">در جریان</button>' : '') +
      '<button type="button" class="mchip" data-action="cheque-set" data-id="' + ch.id + '" data-value="وصول‌شده">وصول شد</button>' +
      '<button type="button" class="mchip danger" data-action="cheque-set" data-id="' + ch.id + '" data-value="برگشت-خورده">برگشت خورد</button>' +
      '<button type="button" class="mchip" data-action="cheque-set" data-id="' + ch.id + '" data-value="ابطال">ابطال</button></div></div>';
  }
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' ' + (ch ? 'ذخیره تغییرات' : 'ثبت چک') + '</button>' + (ch ? '<button type="button" class="btn btn-danger" data-action="cheque-del" data-id="' + ch.id + '">' + icon('trash') + ' حذف چک</button>' : '') + '</div></form>';
  return h;
}
function bindChequeForm() {
  const f = $('#chequeForm'); if (!f) return;
  const updSupBal = () => {
    const el = $('#ch-supbal'); if (!el) return;
    const sel = $('#ch-party-sel').value;
    if ($('#ch-kind').value === 'پرداختی' && sel && sel.indexOf('supplier:') === 0) {
      const sid = sel.split(':')[1];
      let bal = supplierBalance(sid);
      const fid = f.dataset.id;
      if (fid) { const cur = (state.cheques || []).find((c2) => c2.id === fid); if (cur && cur.partyId === sid && cur.receiptId) bal += cur.amount; }
      const amt = parseNum($('#ch-amount').value);
      el.innerHTML = 'مانده بدهی به این تأمین‌کننده: <b>' + money(bal) + '</b>' + (amt > 0 ? ' ← پس از صدور این چک: <b class="' + (bal - amt < 0 ? 'text-danger' : 'text-green') + '">' + money(bal - amt) + '</b>' : '');
    } else el.textContent = '';
  };
  const updPurchaseVis = () => {
    const row = $('#ch-purchase-row'); if (!row) return;
    row.style.display = $('#ch-kind').value === 'پرداختی' ? '' : 'none';
  };
  const filterPurchases = () => {
    const sel = $('#ch-purchase'); if (!sel) return;
    const pv = $('#ch-party-sel').value;
    const sid = pv.indexOf('supplier:') === 0 ? pv.split(':')[1] : '';
    Array.from(sel.options).forEach((o) => { o.disabled = !!sid && !!o.value && o.dataset.supplier !== sid; });
    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) sel.value = '';
  };
  const purSel0 = $('#ch-purchase');
  if (purSel0) purSel0.addEventListener('change', () => {
    const pv = purSel0.value; if (!pv) return;
    const pur = state.purchases.find((x) => x.id === pv); if (!pur || !pur.supplierId) return;
    const psel = $('#ch-party-sel');
    if (psel.value !== 'supplier:' + pur.supplierId) { psel.value = 'supplier:' + pur.supplierId; filterPurchases(); updSupBal(); }
    if ($('#ch-kind').value !== 'پرداختی') { $('#ch-kind').value = 'پرداختی'; updPurchaseVis(); }
  });
  $('#ch-kind').addEventListener('change', () => {
    const sel = $('#ch-party-sel');
    const v = sel.value;
    if ($('#ch-kind').value === 'پرداختی' && v.indexOf('customer:') === 0) sel.value = '';
    if ($('#ch-kind').value === 'دریافتی' && v.indexOf('supplier:') === 0) sel.value = '';
    updPurchaseVis(); filterPurchases(); updSupBal();
  });
  $('#ch-party-sel').addEventListener('change', () => { filterPurchases(); updSupBal(); });
  $('#ch-amount').addEventListener('input', updSupBal);
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = f.dataset.id;
    const amt = parseNum($('#ch-amount').value);
    if (!$('#ch-number').value.trim() || amt <= 0) { toast('شماره چک و مبلغ را وارد کنید', 'error'); return; }
    const sayad = toEnDigits($('#ch-sayad').value.trim());
    if (sayad && !/^\d{16}$/.test(sayad)) { toast('شناسه صیاد باید دقیقاً ۱۶ رقم باشد', 'error'); return; }
    const issuerFull = ($('#ch-issuer') ? $('#ch-issuer').value : '').trim();
    const issuerParts = issuerFull.split(/\s+/).filter(Boolean);
    const issuerFirst = issuerParts[0] || '';
    const issuerLast = issuerParts.slice(1).join(' ');
    const sel = $('#ch-party-sel').value;
    const parts = sel ? sel.split(':') : ['', ''];
    let purchaseId = '';
    if ($('#ch-kind').value === 'پرداختی') {
      purchaseId = $('#ch-purchase') ? $('#ch-purchase').value : '';
      if (purchaseId && !parts[1]) { const pur0 = state.purchases.find((x) => x.id === purchaseId); if (pur0 && pur0.supplierId) { parts[0] = 'supplier'; parts[1] = pur0.supplierId; } }
    }
    if (id) {
      const ch0 = state.cheques.find((c2) => c2.id === id);
      if (!ch0) return;
      const upd = {
        kind: $('#ch-kind').value, bank: $('#ch-bank').value.trim(), number: toEnDigits($('#ch-number').value.trim()),
        amount: amt, date: $('#ch-date').value || todayISO(), dueDate: $('#ch-due').value || '',
        note: $('#ch-note').value.trim(), sayadId: sayad, issuerFirst: issuerFirst, issuerLast: issuerLast, refId: purchaseId,
      };
      if (parts[1]) { const p = parts[0] === 'customer' ? findCustomer(parts[1]) : findSupplier(parts[1]); upd.partyType = parts[0]; upd.partyId = parts[1]; upd.partyName = p ? p.name : ch0.partyName; }
      else { upd.partyType = 'manual'; upd.partyId = ''; upd.partyName = $('#ch-party').value.trim(); }
      const finDiff = upd.amount !== ch0.amount || upd.kind !== ch0.kind || upd.partyType !== ch0.partyType || upd.partyId !== ch0.partyId || (upd.refId || '') !== (ch0.refId || '');
      const doSave = () => { updateCheque(ch0, upd); toast('چک به‌روز شد'); location.hash = '#/cheques'; render(); };
      if (ch0.status === 'وصول‌شده' && finDiff && typeof confirmDialog === 'function') {
        confirmDialog('ویرایش چک وصول‌شده', 'این چک وصول‌شده است؛ تغییر مبلغ یا طرف حساب، سند وصول و سند ثبت آن را با مقادیر جدید اصلاح می‌کند. ادامه می‌دهید؟', 'اصلاح و ذخیره').then((ok2) => { if (ok2) doSave(); });
      } else doSave();
      return;
    } else {
      createCheque({
        kind: $('#ch-kind').value, bank: $('#ch-bank').value.trim(), number: toEnDigits($('#ch-number').value.trim()),
        amount: amt, date: $('#ch-date').value || todayISO(), dueDate: $('#ch-due').value || '',
        note: $('#ch-note').value.trim(), sayadId: sayad, issuerFirst: issuerFirst, issuerLast: issuerLast,
        partyType: parts[1] ? parts[0] : 'manual', partyId: parts[1] || '', refId: purchaseId,
        status: ($('#ch-status') ? $('#ch-status').value : 'در انتظار'),
        partyName: parts[1] ? '' : $('#ch-party').value.trim(),
      });
      toast('چک ثبت شد؛ اثر مالی هنگام وصول ثبت می‌شود');
    }
    location.hash = '#/cheques'; render();
  });
  updPurchaseVis(); filterPurchases(); updSupBal();
}

/* ================= هوش انبار ================= */
function whStatusWord(score, goodAt, midAt) {
  if (score >= goodAt) return ['مطلوب', 'good'];
  if (score >= (midAt || 0)) return ['متوسط', 'mid'];
  return ['ضعیف', 'bad'];
}
function whCard(ic, tone, title, valueHTML, beforeHTML, statusHTML, footHTML, topBorder) {
  return '<article class="card wh-card' + (topBorder ? ' border-' + topBorder : '') + '" tabindex="0">' +
    '<div class="wh-top"><span class="mini-ic tone-' + tone + '">' + icon(ic) + '</span>' +
    '<span class="wh-tools"><button type="button" class="icon-btn sm" data-action="wh-info" data-value="' + esc(title) + '" aria-label="توضیح شاخص"><b>i</b></button>' + icon('chevL') + '</span></div>' +
    '<div class="wh-title">' + esc(title) + '</div>' +
    '<div class="wh-value">' + valueHTML + '</div>' +
    '<div class="wh-before">' + beforeHTML + ' ' + (statusHTML || '') + '</div>' +
    (footHTML ? '<div class="wh-foot">' + footHTML + '</div>' : '') +
    '</article>';
}
function sparklineSVG(values, color) {
  const w = 260, hgt = 46, max = Math.max(1, ...values), min = Math.min(0, ...values);
  const rng = (max - min) || 1;
  const pts = values.map((v, i) => ((i / Math.max(values.length - 1, 1)) * (w - 8) + 4) + ',' + (hgt - 6 - ((v - min) / rng) * (hgt - 14))).join(' ');
  return '<svg class="spark" viewBox="0 0 ' + w + ' ' + hgt + '" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linejoin="round"/><line x1="4" y1="' + (hgt - 6) + '" x2="' + (w - 4) + '" y2="' + (hgt - 6) + '" stroke="#cbd5e1" stroke-width="1"/></svg>';
}
function viewWarehouseAI() {
  const preset = ui.whPreset || 'thisMonth';
  const stagn = ui.whStagnation || 90;
  const k = warehouseKPIs(preset, stagn);
  const rd = k.period;
  const trend = warehouseTrend6m();
  const turnSt = whStatusWord(k.turnover, 4, 1.5);
  const wasteSt = k.wasteRate <= 2 ? ['مطلوب', 'good'] : (k.wasteRate <= 5 ? ['متوسط', 'mid'] : ['ضعیف', 'bad']);
  const stagnSt = k.stagnantShare <= 20 ? ['مطلوب', 'good'] : (k.stagnantShare <= 50 ? ['متوسط', 'mid'] : ['ضعیف', 'bad']);
  const accSt = k.accuracy === null ? null : whStatusWord(k.accuracy, 98, 90);
  const shortageSt = k.shortageRate <= 5 ? ['مطلوب', 'good'] : (k.shortageRate <= 20 ? ['متوسط', 'mid'] : ['ضعیف', 'bad']);
  const stBadge = (s) => s ? '<span class="wh-badge ' + s[1] + '">● ' + s[0] + '</span>' : '';
  let h = pageHead('هوش انبار', 'شش شاخص کلیدی انبارداری؛ روی هر کارت بزنید تا جزئیاتش را ببینید',
    '<a class="btn btn-primary btn-sm" href="#/warehouse-ai/count">' + icon('checkSquare') + ' انبارگردانی</a><button type="button" class="btn btn-ghost btn-sm" data-action="wh-refresh">' + icon('refresh') + ' به‌روزرسانی</button>');
  h += '<section class="card wh-range"><h3 class="card-title">' + icon('calendar') + ' بازه</h3>';
  h += '<div class="seg-row wrap">' + [['today', 'امروز'], ['7d', 'این هفته'], ['thisMonth', 'این ماه'], ['30d', 'ماه گذشته'], ['3m', 'سه‌ماهه'], ['thisYear', 'امسال'], ['custom', 'بازه دلخواه']].map((p) =>
    '<button type="button" class="seg-btn' + (preset === p[0] ? ' active' : '') + '" data-action="wh-preset" data-value="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
  h += '<div class="wh-stagn"><span>آستانه رکود</span>' + [30, 60, 90, 180].map((d2) =>
    '<button type="button" class="seg-btn' + (stagn === d2 ? ' active' : '') + '" data-action="wh-stagnation" data-value="' + d2 + '">' + faNum(d2) + ' روز</button>').join('') + '</div>';
  h += '<p class="muted tiny">بازه: ' + esc(rangeLabel(preset)) + ' (' + fmtDate(rd.from) + ' تا ' + fmtDate(rd.to) + ')</p></section>';
  h += '<div class="wh-grid">';
  h += whCard('refresh', 'red', 'گردش موجودی', faNum(Math.round(k.turnover * 10) / 10) + ' <small>بار</small>',
    '<span>قبل: —</span>' + stBadge(turnSt),
    'بهای فروش‌رفته: <strong>' + money(k.cogs) + '</strong> — معیار مطلوب: ' + faNum(4), 'red');
  h += whCard('box', 'gray', 'نرخ کسری موجودی', faNum(Math.round(k.shortageRate)) + '٪',
    '<span>ناموجود: ' + faNum(k.zeroStock) + ' از ' + faNum(k.totalProducts) + ' کالا</span>' + stBadge(shortageSt),
    'کالاهای صفر موجودی در انبار', k.shortageRate > 20 ? 'red' : '');
  h += whCard('checkSquare', 'gray', 'دقت موجودی',
    k.accuracy === null ? '—' : faNum(Math.round(k.accuracy)) + '٪',
    k.accuracy === null ? '<span>—</span>' : '<span>آخرین شمارش: ' + fmtDate(k.lastCount.date) + '</span>' + stBadge(accSt),
    k.accuracy === null ? 'هنوز انبارگردانی نکرده‌اید؛ برای محاسبه، یک شمارش ثبت کنید' : 'دقت آخرین شمارش انبار بر اساس موجودی دفتری', '');
  h += whCard('trash', 'gray', 'نرخ ضایعات', faNum(Math.round(k.wasteRate * 10) / 10) + '٪',
    '<span>قبل: ' + faNum(Math.round(k.wasteRate)) + '٪</span>' + stBadge(wasteSt),
    'ارزش ضایعات: <strong class="text-danger">' + money(k.wasteCost) + '</strong>', k.wasteRate > 5 ? 'red' : '');
  h += whCard('box', 'purple', 'سرمایه خوابیده (کالای راکد)', money(k.stagnantValue),
    '<span>—</span>' + stBadge(stagnSt),
    faNum(k.stagnantCount) + ' کالا از ' + faNum(k.totalProducts) + ' — سهم از انبار: ' + faNum(Math.round(k.stagnantShare)) + '٪', k.stagnantShare > 50 ? 'red' : '');
  h += whCard('wallet', 'blue', 'ارزش کل موجودی', money(k.stockValue),
    '<span>قبل: ' + money(k.beforeValue) + '</span>',
    'برآورد فروش ازدست‌رفته از کسری: <strong>' + money(k.lostSales) + '</strong>', '');
  h += '</div>';
  // روندها
  const tVals = trend.map((x) => x.turnover), vVals = trend.map((x) => x.value);
  const tMin = Math.min(...tVals, 0), tMax = Math.max(...tVals, 0.0001);
  const vMin = Math.min(...vVals), vMax = Math.max(...vVals, 1);
  h += '<section class="card wh-trend"><div class="card-head"><h3>' + icon('chart') + ' روند گردش موجودی</h3><a class="link-arrow" href="#/reports" data-action="goto-finance" data-value="balance">جزئیات ' + icon('chevL') + '</a></div><p class="muted small">۶ ماه اخیر · بار در ماه</p>' +
    sparklineSVG(tVals, '#16a34a') +
    '<div class="trend-months">' + trend.map((x) => '<span>' + esc(x.label) + '</span>').join('') + '</div>' +
    '<p class="muted small">کمینه: ' + faNum(Math.round(tMin * 10) / 10) + ' — بیشینه: ' + faNum(Math.round(tMax * 10) / 10) + '</p></section>';
  h += '<section class="card wh-trend"><div class="card-head"><h3>' + icon('wallet') + ' روند ارزش موجودی</h3><a class="link-arrow" href="#/reports">جزئیات ' + icon('chevL') + '</a></div><p class="muted small">۶ ماه اخیر · سرمایه خوابیده در انبار</p>' +
    sparklineSVG(vVals, '#7c3aed') +
    '<div class="trend-months">' + trend.map((x) => '<span>' + esc(x.label) + '</span>').join('') + '</div>' +
    '<p class="muted small">کمینه: ' + money(vMin) + ' — بیشینه: ' + money(vMax) + '</p></section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('box') + ' کالاهای راکد (بدون فروش ' + faNum(stagn) + ' روز)</h3></div>';
  const stagnantList = state.products.filter((p) => productStock(p) > 0).map((p) => {
    const ss = state.sales.filter((s) => s.status === 'تأییدشده' && s.kind === 'sale' && s.items.some((i) => i.productId === p.id)).map((s) => s.date).sort();
    return { p, last: ss.length ? ss[ss.length - 1] : '' };
  }).filter((x) => !x.last || daysDiff(x.last, todayISO()) > stagn);
  if (!stagnantList.length) h += emptyStatePlain('کالای راکدی با این آستانه نیست');
  else h += '<ul class="mini-list">' + stagnantList.slice(0, 8).map((x) =>
    '<li><a href="#/products/' + x.p.id + '"><span class="mini-ic tone-purple">' + icon('box') + '</span><span><strong>' + esc(x.p.name) + '</strong><small>' + (x.last ? 'آخرین فروش: ' + fmtDate(x.last) : 'بدون فروش از ابتدا') + '</small></span><strong>' + money(batchCostValue(x.p)) + '</strong></a></li>').join('') + '</ul>';
  h += '</section>';
  return h;
}
function viewStockCountForm() {
  let h = backLink('#/warehouse-ai', 'بازگشت به هوش انبار');
  h += pageHead('انبارگردانی', 'موجودی دفتری هر کالا را با شمارش واقعی مقایسه کنید؛ اختلاف به حساب ۵۹۰۳ سند می‌خورد.');
  h += '<form id="stockCountForm" class="card form-card"><div class="form-grid">';
  h += '<label class="fld"><span>تاریخ شمارش</span><input id="sc-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld grow"><span>یادداشت</span><input id="sc-note" class="inp" placeholder="مثلاً انبارگردانی پایان آذر"></label>';
  h += '</div>';
  h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>موجودی دفتری</th><th>شمارش واقعی</th></tr></thead><tbody>';
  state.products.forEach((p) => {
    h += '<tr><td><strong>' + esc(p.name) + '</strong><small class="cell-sub">' + esc(p.unit) + '</small></td><td>' + faNum(productStock(p)) + '</td>' +
      '<td><input class="inp sc-qty" type="number" min="0" data-pid="' + p.id + '" data-book="' + productStock(p) + '" placeholder="همان دفتری"></td></tr>';
  });
  h += '</tbody></table></div>';
  h += '<p class="muted tiny">خانه خالی یعنی «بدون تغییر». اختلاف بهای موجودی خودکار با سند اختلافات موجودی (۵۹۰۳) ثبت می‌شود و دقت موجودی برای هوش انبار محاسبه می‌گردد.</p>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' ثبت شمارش و سند اختلاف</button></div></form>';
  return h;
}
function bindStockCountForm() {
  const f = $('#stockCountForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const lines = [];
    $$('.sc-qty').forEach((inp) => {
      if (inp.value === '' || inp.value === null) return;
      lines.push({ productId: inp.dataset.pid, bookQty: +inp.dataset.book, actualQty: +inp.value });
    });
    if (!lines.length) { toast('حداقل برای یک کالا شمارش واقعی وارد کنید', 'error'); return; }
    recordStockCount(lines, $('#sc-date').value || todayISO(), $('#sc-note').value.trim());
    toast('انبارگردانی ثبت شد؛ اختلاف در دفتر سند خورد');
    location.hash = '#/warehouse-ai'; render();
  });
}

/* ================= اقساط ================= */
function viewInstallments() {
  const t = todayISO();
  const rows = [];
  state.sales.filter((s) => s.kind === 'sale' && s.status === 'تأییدشده').forEach((s) => {
    const cust = findCustomer(s.customerId);
    if (s.installments && s.installments.length) {
      saleInstallments(s).filter((x) => x.remaining > 0).forEach((x) => rows.push({ s, cust, dueDate: x.dueDate, amount: x.remaining, inst: x.no, instCount: s.installments.length }));
    } else if (saleRemaining(s) > 0) {
      rows.push({ s, cust, dueDate: s.dueDate, amount: saleRemaining(s), inst: 0, instCount: 0 });
    }
  });
  rows.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  const overdue = rows.filter((x) => x.dueDate && daysDiff(x.dueDate, t) > 0);
  const soon = rows.filter((x) => !x.dueDate || (daysDiff(x.dueDate, t) <= 0 && daysDiff(x.dueDate, t) >= -14));
  const future = rows.filter((x) => x.dueDate && daysDiff(x.dueDate, t) < -14);
  let h = pageHead('اقساط و سررسیدها', 'جدول اقساط فاکتورهای نسیه و سررسیدهای پرداخت‌نشده؛ پرداخت هر قسط از همین‌جا انجام می‌شود.',
    '<a class="btn btn-primary btn-sm" href="#/sales/new">' + icon('plus') + ' فاکتور جدید</a>');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('alert', 'سررسید گذشته', faNum(overdue.length) + ' مورد', 'red', money(overdue.reduce((a, x) => a + x.amount, 0)));
  h += statCard('clock', '۱۴ روز آینده', faNum(soon.length) + ' مورد', 'amber', money(soon.reduce((a, x) => a + x.amount, 0)));
  h += statCard('calendar', 'پس از آن', faNum(future.length) + ' مورد', 'blue', money(future.reduce((a, x) => a + x.amount, 0)));
  h += '</section>';
  const group = (title, tone, items) => {
    if (!items.length) return '';
    let g = '<section class="card"><div class="card-head"><h3><span class="mini-ic tone-' + tone + '">' + icon('calendar') + '</span> ' + title + '</h3>' + badge(faNum(items.length) + ' مورد', 'b-gray') + '</div><div class="table-wrap"><table class="tbl"><thead><tr><th>مشتری</th><th>فاکتور</th><th>قسط</th><th>سررسید</th><th>مبلغ قابل دریافت</th><th></th></tr></thead><tbody>';
    items.forEach((x) => {
      const over = x.dueDate ? daysDiff(x.dueDate, t) : -9999;
      g += '<tr><td><a href="#/customers/' + x.s.customerId + '">' + esc(x.cust ? x.cust.name : '—') + '</a></td><td><a href="#/sales/' + x.s.id + '">فاکتور ' + esc(x.s.number) + '</a></td>' +
        '<td>' + (x.inst ? 'قسط ' + faNum(x.inst) + ' از ' + faNum(x.instCount) : '—') + '</td>' +
        '<td>' + (x.dueDate ? fmtDate(x.dueDate) : '—') + (over > 0 ? ' <span class="text-danger small">(' + faNum(over) + ' روز گذشته)</span>' : over <= 0 && over >= -14 ? ' <span class="text-warn small">(' + faNum(-over) + ' روز مانده)</span>' : '') + '</td>' +
        '<td class="num">' + money(x.amount) + '</td><td>' + (x.inst ? '<button type="button" class="btn btn-primary btn-sm" data-action="pay-installment" data-id="' + x.s.id + '" data-value="' + x.inst + '">دریافت قسط</button>' : '<a class="btn btn-primary btn-sm" href="#/payment/sale/' + x.s.id + '">دریافت</a>') + '</td></tr>';
    });
    return g + '</tbody></table></div></section>';
  };
  h += group('سررسید گذشته', 'red', overdue) + group('سررسید در ۱۴ روز آینده', 'amber', soon) + group('سررسیدهای بعدی', 'blue', future);
  if (!rows.length) h += emptyState('checkCircle', 'قسط باز وجود ندارد', 'همه فاکتورهای نسیه تسویه شده‌اند.');
  return h;
}

/* ================= پیش‌فاکتورها ================= */
function viewProformas() {
  const preset = ui.proformaPreset || 'all';
  let h = pageHead('پیش‌فاکتورها', faNum(state.sales.filter((s) => s.status === 'پیش‌فاکتور').length) + ' پیش‌فاکتور ثبت‌شده',
    '<a class="btn btn-primary" href="#/sales/new">' + icon('plus') + ' پیش‌فاکتور جدید</a>');
  h += '<section class="card"><h3 class="card-title">' + icon('calendar') + ' بازه گزارش: ' + esc(rangeLabel(preset)) + '</h3>';
  h += '<div class="chips scroll-chips">' + [['today', 'امروز'], ['thisMonth', 'این ماه'], ['3m', 'سه ماه اخیر'], ['thisYear', 'امسال'], ['all', 'همه'], ['custom', 'بازه دلخواه']].map((p) =>
    '<button type="button" class="chip' + (preset === p[0] ? ' active' : '') + '" data-action="proforma-preset" data-value="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
  if (preset === 'custom') {
    h += '<form id="proformaRangeForm" class="inline-form"><label class="fld"><span>از تاریخ</span><input id="pf3-from" class="inp" type="date" value="' + esc(ui.customFrom) + '"></label><label class="fld"><span>تا تاریخ</span><input id="pf3-to" class="inp" type="date" value="' + esc(ui.customTo) + '"></label><button class="btn btn-primary" type="submit">اعمال بازه</button></form>';
  }
  h += '</section>';
  h += '<button type="button" class="btn btn-ghost wide-btn" data-action="proforma-filters-toggle">' + icon('sliders') + ' فیلترها ' + icon(ui.proformaShowFilters ? 'chevL' : 'chevR') + '</button>';
  let list = state.sales.filter((s) => s.status === 'پیش‌فاکتور' && inRange(s.date, preset, { from: ui.customFrom, to: ui.customTo }));
  if (ui.proformaShowFilters) list = list;
  h += '<div class="list-stack">';
  if (!list.length) h += emptyState('cart', 'هیچ پیش‌فاکتوری ثبت نشده', 'اولین سند را از دکمهٔ بالا ثبت کنید.');
  else h += list.sort((a, b) => b.date.localeCompare(a.date)).map((s) => {
    const c = saleCalc(s);
    const cust = findCustomer(s.customerId);
    return '<a class="list-card" href="#/sales/' + s.id + '"><span class="list-ic tone-amber">' + icon('doc') + '</span><span class="list-main"><span class="list-title">پیش‌فاکتور ' + esc(s.number) + ' — ' + esc(cust ? cust.name : '—') + ' ' + badge('پیش‌فاکتور', 'b-amber') + '</span><span class="list-sub">' + s.items.map((i) => esc(i.name) + ' × ' + faNum(i.qty)).join('، ') + '</span><span class="list-sub muted">' + fmtDate(s.date) + '</span></span><span class="list-side"><strong>' + money(c.total) + '</strong><span class="muted tiny">قابل تبدیل به فاکتور</span></span>' + icon('chevL') + '</a>';
  }).join('');
  h += '</div>';
  return h;
}
function bindProformas() {
  const f = $('#proformaRangeForm');
  if (f) f.addEventListener('submit', (e) => { e.preventDefault(); ui.customFrom = $('#pf3-from').value; ui.customTo = $('#pf3-to').value; render(); });
}

/* ================= لیست برگشت از خرید ================= */
function viewPurchaseReturns() {
  const reasons = ['همه', 'آسیب‌دیده', 'تاریخ‌گذشته', 'کالای اشتباه', 'کیفیت نامناسب', 'مازاد بر نیاز', 'سایر'];
  const q = (ui.prQuery || '').trim();
  const reason = ui.prReason || 'همه';
  let list = (state.purchaseReturns || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  if (reason !== 'همه') list = list.filter((x) => (x.reason || 'سایر') === reason);
  if (q) list = list.filter((x) => x.number.includes(q) || (findSupplier(x.supplierId) || {}).name?.includes(q));
  const total = list.reduce((a, x) => a + x.total, 0);
  let h = backLink('#/purchases', 'بازگشت به خریدها');
  h += pageHead('برگشت از خرید', 'مرجوعی کالا به تأمین‌کننده؛ موجودی و بدهی با هم اصلاح می‌شوند',
    '<a class="btn btn-primary btn-sm" href="#/purchase-returns/new">' + icon('plus') + ' مرجوعی جدید</a>');
  h += '<div class="search-box">' + icon('search') + '<input id="prSearch" type="search" placeholder="جستجوی شماره مرجوعی..." value="' + esc(ui.prQuery || '') + '"></div>';
  h += '<div class="chips scroll-chips">' + reasons.map((r) => '<button type="button" class="chip' + (reason === r ? ' active' : '') + '" data-action="pr-reason" data-value="' + r + '">' + r + '</button>').join('') + '</div>';
  h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>شماره مرجوعی</th><th>سفارش خرید</th><th>تأمین‌کننده</th><th>دلیل</th><th>مبلغ</th></tr></thead><tbody>';
  if (!list.length) h += '<tr><td colspan="5">' + emptyStatePlain('مرجوعی‌ای با این فیلتر یافت نشد') + '</td></tr>';
  list.forEach((x) => {
    const purch = state.purchases.find((p) => p.id === x.purchaseId);
    const sup = findSupplier(x.supplierId);
    h += '<tr><td><span class="jv-num" dir="ltr">' + esc(x.number) + '</span><small class="cell-sub">' + fmtDate(x.date) + '</small></td>' +
      '<td>' + (purch ? '<a href="#/purchases/' + purch.id + '" dir="ltr">PO-' + String(purch.number).padStart(5, '0') + '</a>' : '—') + '</td>' +
      '<td>' + esc(sup ? sup.name : '—') + '</td>' +
      '<td>' + badge(x.reason || 'سایر', (x.reason === 'آسیب‌دیده' || x.reason === 'تاریخ‌گذشته') ? 'b-red' : 'b-amber') + '</td>' +
      '<td class="num">' + money(x.total) + '</td></tr>';
  });
  h += '</tbody></table></div><div class="tbl-total-line"><span>' + faNum(list.length) + ' مرجوعی · مجموع</span><strong>' + money(total) + '</strong></div></section>';
  return h;
}
function viewPurchaseReturnNew() {
  let h = backLink('#/purchase-returns', 'بازگشت به لیست مرجوعی‌ها');
  h += pageHead('مرجوعی جدید', 'سفارش خرید را انتخاب کنید تا اقلام آن برای برگشت باز شود.');
  h += '<form id="prnForm" class="card form-card"><div class="form-grid">';
  h += '<label class="fld grow"><span>سفارش خرید *</span><select id="prn-purchase" class="inp" required><option value="">انتخاب سفارش…</option>' +
    state.purchases.slice().sort((a, b) => b.date.localeCompare(a.date)).map((p) =>
      '<option value="' + p.id + '">PO-' + String(p.number).padStart(5, '0') + ' — ' + esc((findSupplier(p.supplierId) || {}).name || '—') + ' (' + fmtDate(p.date) + ')</option>').join('') + '</select></label>';
  h += '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('undo') + ' ادامه و ثبت اقلام برگشتی</button></div></form>';
  return h;
}
function bindPurchaseReturnNew() {
  const f = $('#prnForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = $('#prn-purchase').value;
    if (!id) { toast('سفارش خرید را انتخاب کنید', 'error'); return; }
    location.hash = '#/purchases/' + id + '/return';
    render();
  });
}

/* ================= باشگاه مشتریان ================= */
function viewClub() {
  const levels = (state.clubLevels || []).slice().sort((a, b) => a.minPoints - b.minPoints);
  const rules = state.clubRules || [];
  let h = pageHead('باشگاه مشتریان', 'مدیریت سطوح و قوانین امتیازدهی');
  h += '<div class="info-card green-note"><span class="info-ic tone-green">' + icon('sparkles') + '</span><div><strong>باشگاه مشتریان چیست؟</strong><p>با تعریف قوانین امتیازدهی و سطوح مختلف، مشتریان وفادار خود را تشویق کنید. هر خرید امتیاز کسب می‌کند و با رسیدن به حد نصاب، وارد سطح بالاتر شده و از تخفیف‌های ویژه بهره‌مند می‌شود.</p></div></div>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('layers') + ' سطوح باشگاه</h3><span class="muted small">' + faNum(levels.length) + ' سطح تعریف شده</span></div>';
  if (!levels.length) h += emptyState('layers', 'هنوز سطحی تعریف نشده', '', '<button type="button" class="btn btn-primary" data-action="club-add-level">تعریف سطح جدید</button>');
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>سطح</th><th>حد نصاب امتیاز</th><th>تخفیف ویژه</th><th>مشتریان</th></tr></thead><tbody>';
    levels.forEach((l) => {
      const cnt = state.customers.filter((c2) => { const lv = clubLevelForCustomer(c2.id); return lv && lv.id === l.id; }).length;
      h += '<tr><td><strong>' + esc(l.name) + '</strong></td><td>' + faNum(l.minPoints) + ' امتیاز</td><td>' + faNum(l.discountPercent || 0) + '٪</td><td>' + faNum(cnt) + ' نفر</td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<button type="button" class="btn btn-ghost btn-sm" data-action="club-add-level">' + icon('plus') + ' تعریف سطح جدید</button>';
  }
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('star') + ' قوانین امتیازدهی</h3><span class="muted small">' + faNum(rules.filter((r) => r.active).length) + ' قانون فعال</span></div>';
  if (!rules.length) h += emptyStatePlain('قانونی تعریف نشده است');
  else h += '<ul class="mini-list">' + rules.map((r) =>
    '<li><span class="mini-ic ' + (r.active ? 'tone-green' : 'tone-gray') + '">' + icon('star') + '</span><span><strong>' + esc(r.title) + '</strong><small>' + esc(r.kind) + ' ← ' + faNum(r.points) + ' امتیاز</small></span>' + badge(r.active ? 'فعال' : 'غیرفعال', r.active ? 'b-green' : 'b-gray') + '</li>').join('') + '</ul>';
  h += '<button type="button" class="btn btn-ghost btn-sm" data-action="club-add-rule">' + icon('plus') + ' افزودن قانون</button>';
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('users') + ' امتیاز مشتریان</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>مشتری</th><th>امتیاز کسب‌شده</th><th>سطح فعلی</th><th>قابل استفاده</th></tr></thead><tbody>' +
    state.customers.map((c2) => ({ c: c2, pts: clubEarnedPoints(c2.id), lv: clubLevelForCustomer(c2.id) })).sort((a, b) => b.pts - a.pts).map((x) =>
      '<tr><td><a href="#/customers/' + x.c.id + '">' + esc(x.c.name) + '</a></td><td>' + faNum(x.pts) + ' امتیاز</td><td>' + (x.lv ? badge(x.lv.name, 'b-purple') : '—') + '</td><td><strong>' + faNum(clubAvailablePoints(x.c.id)) + '</strong></td></tr>').join('') +
    '</tbody></table></div></section>';
  const cs = clubSettings();
  h += '<section class="card"><div class="card-head"><h3>' + icon('star') + ' معرفی مشتریان جدید و امتیاز قابل خرج</h3></div><div class="pad">';
  h += '<p class="muted small">هر مشتری می‌تواند مشتری جدیدی معرفی کند؛ معرفی‌کننده <strong>' + faNum(cs.referralBonusPoints) + ' امتیاز</strong> می‌گیرد و می‌تواند امتیازهایش را در خریدهای بعدی خرج کند (هر امتیاز = <strong>' + money(cs.pointValueToman) + '</strong> تومان تخفیف). امتیاز کسب‌شده در عمر رابطه، سطح باشگاه را تعیین می‌کند و با خرج‌کردن امتیاز، سطح پایین نمی‌آید.</p>';
  h += '<div class="form-grid"><label class="fld"><span>ارزش هر امتیاز (تومان)</span><input id="club-pointvalue" class="inp" type="number" min="1" value="' + cs.pointValueToman + '"></label>';
  h += '<label class="fld"><span>امتیاز هدیه معرفی مشتری جدید</span><input id="club-refbonus" class="inp" type="number" min="0" value="' + cs.referralBonusPoints + '"></label></div>';
  h += '<button class="btn btn-primary" id="club-save-settings">' + icon('save') + ' ذخیره تنظیمات امتیاز</button>';
  const refRows = state.customers.map((cu) => ({ c: cu, kids: state.customers.filter((x) => x.referredBy === cu.id) })).filter((r) => r.kids.length || (r.c.clubBonus || 0) > 0 || (r.c.clubRedeemed || 0) > 0);
  if (!refRows.length) h += '<p class="muted small">هنوز هیچ معرفی یا خرج امتیازی ثبت نشده است. در فرم ثبت مشتری، «معرف» را انتخاب کنید.</p>';
  else {
    h += '<div class="table-wrap"><table class="tbl"><thead><tr><th>مشتری</th><th>معرفی‌شده‌ها</th><th>امتیاز هدیه معرفی</th><th>امتیاز خرج‌شده</th><th>قابل استفاده</th></tr></thead><tbody>';
    refRows.forEach((r) => { h += '<tr><td><a href="#/customers/' + r.c.id + '">' + esc(r.c.name) + '</a></td><td>' + (r.kids.length ? r.kids.map((k) => esc(k.name)).join('، ') : '—') + '</td><td>' + faNum(r.c.clubBonus || 0) + '</td><td>' + faNum(r.c.clubRedeemed || 0) + '</td><td><strong>' + faNum(clubAvailablePoints(r.c.id)) + '</strong></td></tr>'; });
    h += '</tbody></table></div>';
  }
  h += '</div></section>';
  setTimeout(() => {
    const btn = $('#club-save-settings');
    if (btn) btn.addEventListener('click', () => {
      const pv = Math.max(1, Math.floor(parseInt($('#club-pointvalue').value, 10) || 0) || 1000);
      const rb = Math.max(0, Math.floor(parseInt($('#club-refbonus').value, 10) || 0));
      state.clubSettings = { pointValueToman: pv, referralBonusPoints: rb };
      saveState(); toast('تنظیمات امتیاز باشگاه ذخیره شد');
    });
  }, 0);
  return h;
}

/* ================= بازدید باغ ================= */
function visitStats() {
  const t = todayISO();
  const visits = state.visits || [];
  const inWeek = (dstr) => dstr && dstr >= addDaysISO(-7) && dstr <= t;
  const nextWeek = (dstr) => dstr && dstr > t && dstr <= addDaysISO(7);
  return {
    all: visits.length,
    open: visits.filter((v) => v.status === 'باز').length,
    overdue: visits.filter((v) => v.status === 'باز' && v.nextVisitDate && v.nextVisitDate < t).length,
    thisWeek: visits.filter((v) => inWeek(v.date)).length,
    lastWeek: visits.filter((v) => v.date && v.date < addDaysISO(-7) && v.date >= addDaysISO(-14)).length,
    upcoming: visits.filter((v) => nextWeek(v.nextVisitDate)).length,
    followed: visits.filter((v) => v.status === 'پیگیری‌شده').length,
  };
}
function viewVisits() {
  const st = visitStats();
  const t = todayISO();
  const filter = ui.visitFilter || 'همه بازدیدها';
  const cards = [
    ['همه بازدیدها', st.all, 'sprout', 'green'],
    ['پیگیری‌های باز', st.open, 'calendar', 'blue'],
    ['عقب‌افتاده', st.overdue, 'alert', 'red'],
    ['هفته جاری', st.thisWeek, 'calendar', 'amber'],
    ['هفته گذشته', st.lastWeek, 'history', 'amber'],
    ['مراجعه‌های آینده', st.upcoming, 'calendar', 'purple'],
    ['پیگیری‌شده', st.followed, 'checkCircle', 'green'],
  ];
  let h = pageHead('بازدید باغ', 'گزارش‌های کارشناسی و پیگیری مراجعه بعدی',
    '<a class="btn btn-primary" href="#/visits/new">' + icon('plus') + ' ثبت بازدید جدید</a>');
  h += '<div class="visit-stats">' + cards.map((c2) =>
    '<button type="button" class="visit-stat' + (filter === c2[0] ? ' active' : '') + '" data-action="visit-filter" data-value="' + c2[0] + '"><span class="mini-ic tone-' + c2[3] + '">' + icon(c2[2]) + '</span><span><strong>' + faNum(c2[1]) + ' مورد</strong><small>' + c2[0] + '</small></span></button>').join('') + '</div>';
  let list = (state.visits || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  if (filter === 'پیگیری‌های باز') list = list.filter((v) => v.status === 'باز');
  else if (filter === 'عقب‌افتاده') list = list.filter((v) => v.status === 'باز' && v.nextVisitDate && v.nextVisitDate < t);
  else if (filter === 'هفته جاری') list = list.filter((v) => v.date >= addDaysISO(-7) && v.date <= t);
  else if (filter === 'هفته گذشته') list = list.filter((v) => v.date < addDaysISO(-7) && v.date >= addDaysISO(-14));
  else if (filter === 'مراجعه‌های آینده') list = list.filter((v) => v.nextVisitDate && v.nextVisitDate > t && v.nextVisitDate <= addDaysISO(7));
  else if (filter === 'پیگیری‌شده') list = list.filter((v) => v.status === 'پیگیری‌شده');
  h += '<div class="list-stack">';
  if (!list.length) h += emptyState('sprout', 'بازدیدی در این دسته نیست', 'با «ثبت بازدید جدید» اولین گزارش کارشناسی را ثبت کنید.');
  else h += list.map((v) => {
    const cust = findCustomer(v.customerId);
    const due = v.nextVisitDate && v.nextVisitDate < t && v.status === 'باز';
    return '<article class="card visit-card"><div class="visit-main"><span class="mini-ic tone-green">' + icon('sprout') + '</span><div><strong>' + esc(v.farmName || (cust ? cust.name : 'مزرعه')) + '</strong>' +
      '<small>' + esc(cust ? cust.name : '') + ' · ' + esc(v.location || '') + ' · ' + esc(v.crop || '') + (v.stage ? ' — ' + esc(v.stage) : '') + '</small>' +
      '<p class="visit-findings">' + esc(v.findings || '') + '</p>' +
      (v.recommendation ? '<p class="visit-rec">' + icon('sparkles') + ' ' + esc(v.recommendation) + '</p>' : '') +
      '</div></div><div class="visit-side">' + badge(v.status, v.status === 'باز' ? (due ? 'b-red' : 'b-blue') : 'b-green') +
      '<small>' + fmtDate(v.date) + (v.expert ? ' · ' + esc(v.expert) : '') + '</small>' +
      (v.nextVisitDate ? '<small class="' + (due ? 'text-danger' : '') + '">مراجعه بعدی: ' + fmtDate(v.nextVisitDate) + '</small>' : '') +
      '<span class="visit-btns">' +
      (v.status === 'باز' ? '<button type="button" class="btn btn-ghost btn-sm" data-action="visit-follow" data-id="' + v.id + '">پیگیری شد</button>' : '') +
      (cust ? '<a class="btn btn-ghost btn-sm" href="#/customers/' + cust.id + '">پرونده مشتری</a>' : '') +
      '</span></div></article>';
  }).join('');
  h += '</div>';
  return h;
}
function viewVisitForm() {
  let h = backLink('#/visits', 'بازگشت به بازدیدها');
  h += pageHead('ثبت بازدید باغ', 'گزارش کارشناسی مزرعه و زمان مراجعه بعدی');
  h += '<form id="visitForm" class="card form-card"><div class="form-grid">';
  h += '<label class="fld"><span>مشتری *</span><select id="vs-customer" class="inp" required><option value="">انتخاب مشتری…</option>' + state.customers.map((c2) => '<option value="' + c2.id + '">' + esc(c2.name) + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>نام مزرعه / گلخانه</span><input id="vs-farm" class="inp" placeholder="مثلاً مزرعه گندم علی‌آباد"></label>';
  h += '<label class="fld"><span>منطقه / شهر</span><input id="vs-location" class="inp"></label>';
  h += '<label class="fld"><span>تاریخ بازدید</span><input id="vs-date" class="inp" type="date" value="' + todayISO() + '"></label>';
  h += '<label class="fld"><span>محصول کشت‌شده</span><input id="vs-crop" class="inp" placeholder="گندم، یونجه، خیار گلخانه‌ای…"></label>';
  h += '<label class="fld"><span>مرحله رشد</span><input id="vs-stage" class="inp" placeholder="سبز شدن، ساقه‌رفتن، باردهی…"></label>';
  h += '<label class="fld"><span>کارشناس</span><input id="vs-expert" class="inp" value="' + esc((state.user || {}).name || '') + '"></label>';
  h += '<label class="fld"><span>تاریخ مراجعه بعدی</span><input id="vs-next" class="inp" type="date"></label>';
  h += '</div>';
  h += '<label class="fld"><span>مشاهدات کارشناسی (آفات، بیماری، کمبود عناصر)</span><textarea id="vs-findings" class="inp" rows="3"></textarea></label>';
  h += '<label class="fld"><span>توصیه کود / سم / برنامه بعدی</span><textarea id="vs-rec" class="inp" rows="2"></textarea></label>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('save') + ' ثبت بازدید</button></div></form>';
  return h;
}
function bindVisitForm() {
  const f = $('#visitForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!$('#vs-customer').value) { toast('مشتری را انتخاب کنید', 'error'); return; }
    state.visits.push({
      id: uid('V'), customerId: $('#vs-customer').value, farmName: $('#vs-farm').value.trim(),
      location: $('#vs-location').value.trim(), date: $('#vs-date').value || todayISO(),
      crop: $('#vs-crop').value.trim(), stage: $('#vs-stage').value.trim(), expert: $('#vs-expert').value.trim(),
      findings: $('#vs-findings').value.trim(), recommendation: $('#vs-rec').value.trim(),
      nextVisitDate: $('#vs-next').value || '', status: 'باز',
    });
    saveState(); toast('بازدید باغ ثبت شد');
    location.hash = '#/visits'; render();
  });
}
