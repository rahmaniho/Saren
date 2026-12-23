/* SAREN Report Studio — رابط کاربری، پیش‌نمایش سند، چاپ مستقل A4 و آرشیو */
'use strict';

var rsLoadedScripts = {};
function rsLoadScript(src, key) {
  if (rsLoadedScripts[key]) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = src; sc.async = true;
    sc.onload = () => { rsLoadedScripts[key] = true; resolve(); };
    sc.onerror = () => reject(new Error('بارگذاری کتابخانهٔ ' + key + ' ناموفق بود'));
    document.head.appendChild(sc);
  });
}
function rsFileName(model, ext) {
  return 'saren-' + model.id + '-' + todayISO() + '.' + ext;
}
function rsCurrentModel() {
  const m = rsBuildModel(rsState.type);
  if (rsState.orientOverride) m.orientation = rsState.orientOverride;
  return m;
}
function rsChartSVG(chart) {
  if (!chart || !chart.labels || !chart.labels.length) return '';
  const vals = chart.values.map((v) => Math.abs(Number(v) || 0));
  const max = Math.max.apply(null, vals.concat([1]));
  const W = 720, rowH = 26, top = 34, labW = 170, barMax = 380;
  const H = top + chart.labels.length * rowH + 8;
  let g = '<svg class="rs-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(chart.title || '') + '">';
  g += '<text x="' + (W - 4) + '" y="20" text-anchor="end" class="rs-chart-title">' + esc(chart.title || '') + '</text>';
  chart.labels.forEach((lab, i) => {
    const y = top + i * rowH;
    const bw = Math.max(2, Math.round(vals[i] / max * barMax));
    const valTxt = chart.unit === 'money' ? moneyPlain(Math.round(chart.values[i])) : faNum(Math.round(chart.values[i]));
    g += '<text x="' + (labW - 8) + '" y="' + (y + 15) + '" text-anchor="start" class="rs-chart-lab">' + esc(String(lab).slice(0, 26)) + '</text>';
    g += '<rect x="' + (labW + 4) + '" y="' + (y + 3) + '" width="' + bw + '" height="15" rx="3" class="rs-chart-bar"></rect>';
    g += '<text x="' + (labW + 12 + bw) + '" y="' + (y + 15) + '" class="rs-chart-val">' + esc(valTxt) + '</text>';
  });
  return g + '</svg>';
}
function rsDocHTML(model, snapshotMode) {
  const orient = model.orientation === 'landscape' ? 'landscape' : 'portrait';
  let h = '<div class="rs-doc rs-doc-' + orient + '">';
  h += '<div class="rs-doc-head"><div class="rs-doc-shop">' + esc(model.shopName || 'سارن') + '</div>';
  h += '<h2 class="rs-doc-title">' + esc(model.title) + '</h2>';
  h += '<div class="rs-doc-meta"><span>گزارش «' + esc(model.group || '') + '»</span><span>بازه: ' + esc(model.rangeText || '') + '</span><span>تاریخ تولید: ' + esc(model.generatedAt) + '</span><span>واحد پول: ' + esc(model.currency || 'تومان') + '</span></div>';
  if (model.filtersText && model.filtersText.length) h += '<div class="rs-doc-filters">' + model.filtersText.map((t) => '<span class="rs-fchip">' + esc(t) + '</span>').join('') + '</div>';
  if (snapshotMode) h += '<div class="rs-snapshot-note">این نمایش، نسخهٔ ذخیره‌شدهٔ آرشیو در زمان تولید گزارش است؛ داده‌های فعلی ممکن است تغییر کرده باشند. برای دادهٔ امروز «بازتولید» را بزنید.</div>';
  h += '</div>';
  (model.intro || []).forEach((p) => { h += '<p class="rs-doc-intro">' + esc(p) + '</p>'; });
  if (model.kpis && model.kpis.length) {
    h += '<div class="rs-kpis">' + model.kpis.map((k) => '<div class="rs-kpi"><span>' + esc(k.label) + '</span><strong>' + esc(k.value) + '</strong></div>').join('') + '</div>';
  }
  (model.sections || []).forEach((sec) => {
    h += '<div class="rs-section"><h3 class="rs-sec-title">' + esc(sec.heading) + '</h3>';
    if (sec.note) h += '<p class="rs-sec-note">' + esc(sec.note) + '</p>';
    if (!sec.rows || !sec.rows.length) {
      h += '<p class="rs-empty">موردی برای نمایش در این بخش نیست.</p>';
    } else {
      h += '<table class="rs-tbl"><thead><tr>' + sec.columns.map((c) => '<th>' + esc(c.label) + '</th>').join('') + '</tr></thead><tbody>';
      sec.rows.forEach((r) => {
        h += '<tr>' + sec.columns.map((c) => '<td class="k-' + c.kind + '">' + esc(rsFmtVal(r[c.key], c.kind)) + '</td>').join('') + '</tr>';
      });
      if (sec.totals) {
        h += '<tr class="rs-total-row">' + sec.columns.map((c, idx) => {
          if (idx === 0) return '<td class="rs-total-lab">' + esc(sec.totalLabel || 'جمع') + '</td>';
          if (sec.totals[c.key] !== undefined && sec.totals[c.key] !== null) return '<td class="k-' + c.kind + '">' + esc(rsFmtVal(sec.totals[c.key], c.kind)) + '</td>';
          return '<td></td>';
        }).join('') + '</tr>';
      }
      h += '</tbody></table>';
    }
    h += '</div>';
  });
  if (model.chart) h += '<div class="rs-chart-wrap">' + rsChartSVG(model.chart) + '</div>';
  if (model.notes && model.notes.length) {
    h += '<div class="rs-notes"><h4>یادداشت‌ها</h4><ul>' + model.notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul></div>';
  }
  h += '<div class="rs-doc-sign">تهیه‌شده توسط سامانهٔ سارن — ' + esc(model.generatedAt) + '</div>';
  return h + '</div>';
}
function rsCategories() {
  const set = {};
  state.products.forEach((p) => { if (p.category) set[p.category] = 1; });
  return Object.keys(set).sort();
}
function rsColsOptions(list, current, allLabel) {
  return '<option value="">' + allLabel + '</option>' + list.map((x) => '<option value="' + esc(x.id) + '"' + (current === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
}
function rsStudioHTML() {
  const def = rsDefById(rsState.type);
  const groups = [];
  RS_DEFS.forEach((d) => { if (groups.indexOf(d.group) < 0) groups.push(d.group); });
  const presets = [['today', 'امروز'], ['7d', '۷ روز اخیر'], ['30d', '۳۰ روز اخیر'], ['thisMonth', 'این ماه'], ['3m', 'سه ماه اخیر'], ['thisYear', 'سال جاری'], ['all', 'همه'], ['custom', 'بازه دلخواه']];
  const hasF = (k) => def.filters.indexOf(k) >= 0;
  let h = '<section class="card rs-studio" id="rsStudio">';
  h += '<div class="card-head"><h3>' + icon('doc') + ' استودیو گزارش سارن</h3><span class="tiny muted">گزارش واقعی از داده‌های فعلی برنامه — خروجی PDF متنی، Excel با سلول‌های واقعی و Word قابل ویرایش</span></div>';
  h += '<div class="rs-catalog">';
  groups.forEach((g) => {
    h += '<div class="rs-group"><h4>' + esc(g) + '</h4><div class="rs-cat-btns">';
    RS_DEFS.filter((d) => d.group === g).forEach((d) => {
      h += '<button type="button" class="rs-cat-btn' + (d.id === def.id ? ' active' : '') + '" data-rs-type="' + d.id + '">' + esc(d.title) + '</button>';
    });
    h += '</div></div>';
  });
  h += '</div>';
  if (hasF('range')) {
    h += '<div class="rs-filters"><div class="rs-presets">' + presets.map((p) => '<button type="button" class="chip' + (rsState.preset === p[0] ? ' active' : '') + '" data-rs-preset="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
    if (rsState.preset === 'custom') {
      h += '<div class="rs-custom-range"><label class="fld"><span>از تاریخ</span><input id="rsFrom" class="inp" type="date" value="' + esc(rsState.from) + '"></label><label class="fld"><span>تا تاریخ</span><input id="rsTo" class="inp" type="date" value="' + esc(rsState.to) + '"></label><button type="button" class="btn btn-primary btn-sm" data-rs-action="apply-custom">اعمال بازه</button></div>';
    }
    h += '</div>';
  } else {
    h += '<div class="rs-range-note">این گزارش لحظه‌ای است و بازهٔ زمانی روی آن اثر ندارد.</div>';
  }
  h += '<div class="rs-filters2">';
  if (hasF('category')) h += '<label class="fld rs-f"><span>دسته کالا</span><select id="rsCategory" class="inp"><option value="">همه دسته‌ها</option>' + rsCategories().map((c) => '<option value="' + esc(c) + '"' + (rsState.category === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>';
  if (hasF('product')) h += '<label class="fld rs-f"><span>کالا</span><select id="rsProduct" class="inp">' + rsColsOptions(state.products, rsState.productId, 'همه کالاها') + '</select></label>';
  if (hasF('supplier')) h += '<label class="fld rs-f"><span>تأمین‌کننده</span><select id="rsSupplier" class="inp">' + rsColsOptions(state.suppliers, rsState.supplierId, 'همه تأمین‌کننده‌ها') + '</select></label>';
  if (hasF('customer')) h += '<label class="fld rs-f"><span>مشتری</span><select id="rsCustomer" class="inp">' + rsColsOptions(state.customers, rsState.customerId, 'همه مشتریان') + '</select></label>';
  if (hasF('status')) h += '<label class="fld rs-f"><span>وضعیت</span><select id="rsStatus" class="inp"><option value="">همه وضعیت‌ها</option>' + ['در انتظار', 'در جریان', 'وصول‌شده', 'برگشت-خورده', 'ابطال', 'تأییدشده', 'پیش‌فاکتور'].map((s2) => '<option value="' + s2 + '"' + (rsState.status === s2 ? ' selected' : '') + '>' + s2 + '</option>').join('') + '</select></label>';
  h += '<label class="fld rs-f"><span>ترتیب ردیف‌ها</span><select id="rsSort" class="inp"><option value="desc"' + (rsState.sortDesc ? ' selected' : '') + '>نزولی (پیش‌فرض گزارش)</option><option value="asc"' + (!rsState.sortDesc ? ' selected' : '') + '>صعودی (معکوس)</option></select></label>';
  h += '<label class="fld rs-f"><span>جهت صفحه</span><select id="rsOrient" class="inp"><option value="">پیش‌فرض گزارش (' + (def.orientation === 'landscape' ? 'افقی' : 'عمودی') + ')</option><option value="portrait"' + (rsState.orientOverride === 'portrait' ? ' selected' : '') + '>عمودی A4</option><option value="landscape"' + (rsState.orientOverride === 'landscape' ? ' selected' : '') + '>افقی A4</option></select></label>';
  h += '</div>';
  h += '<div class="rs-actions">';
  h += '<button type="button" class="btn btn-primary" data-rs-action="build">' + icon('doc') + ' تهیه گزارش و پیش‌نمایش</button>';
  h += '<button type="button" class="btn btn-ghost" data-rs-action="archive">' + icon('download') + ' ذخیره در آرشیو</button>';
  h += '<button type="button" class="btn btn-ghost" data-rs-action="print">' + icon('printer') + ' چاپ A4</button>';
  h += '<button type="button" class="btn btn-soft-green" data-rs-action="pdf">' + icon('download') + ' دانلود PDF</button>';
  h += '<button type="button" class="btn btn-soft-green" data-rs-action="xlsx">' + icon('download') + ' دانلود Excel</button>';
  h += '<button type="button" class="btn btn-soft-green" data-rs-action="docx">' + icon('download') + ' دانلود Word</button>';
  h += '</div>';
  h += '<div id="rsStatus" class="rs-status">' + (rsState.built ? '' : 'گزارشی هنوز ساخته نشده است؛ نوع و فیلترها را انتخاب و «تهیه گزارش» را بزنید.') + '</div>';
  h += '<div id="rsPreview" class="rs-preview">' + (rsState.built && rsState.currentModel ? rsDocHTML(rsState.currentModel, rsState.snapshotMode) : emptyStatePlain('پیش‌نمایش سند گزارش اینجا نمایش داده می‌شود.')) + '</div>';
  h += rsArchiveHTML();
  return h + '</section>';
}
function rsArchiveHTML() {
  const list = rsArchiveList();
  let h = '<div class="rs-archive-wrap"><div class="rs-archive-head"><h4>' + icon('clock') + ' آرشیو گزارش‌های تولیدشده</h4><span class="tiny muted">' + faNum(list.length) + ' گزارش ذخیره شده — هر نسخه، عکس داده‌ها در زمان تولید است.</span></div>';
  if (!list.length) h += '<p class="muted tiny">هنوز گزارشی در آرشیو ذخیره نشده است. با دکمهٔ «ذخیره در آرشیو» هر گزارش تولیدشده را نگه دارید.</p>';
  else {
    h += '<div class="rs-archive-list">';
    list.forEach((e) => {
      h += '<div class="rs-archive-item"><div class="rs-ai-main"><strong>' + esc(e.title) + '</strong><span class="tiny muted">' + esc(e.atText) + ' — ' + esc(e.rangeText) + ' — ' + faNum(e.rowsCount) + ' ردیف</span>' + (e.filtersText ? '<span class="tiny muted">' + esc(e.filtersText) + '</span>' : '') + '</div>'
        + '<div class="rs-ai-actions"><button type="button" class="btn btn-ghost btn-sm" data-rs-archive="view" data-id="' + e.id + '">مشاهده نسخهٔ ذخیره‌شده</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-rs-archive="regen" data-id="' + e.id + '">بازتولید با دادهٔ فعلی</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-rs-archive="del" data-id="' + e.id + '">حذف</button></div></div>';
    });
    h += '</div>';
  }
  return h + '</div>';
}
function rsSetPreview(model, snapshotMode) {
  rsState.currentModel = model;
  rsState.built = true;
  rsState.snapshotMode = !!snapshotMode;
  const pv = $('#rsPreview');
  if (pv) pv.innerHTML = rsDocHTML(model, snapshotMode);
  const stEl = $('#rsStatus');
  if (stEl) stEl.innerHTML = 'گزارش «' + esc(model.title) + '» ساخته شد — ' + faNum(rsModelRowCount(model)) + ' ردیف داده' + (snapshotMode ? ' (نسخهٔ ذخیره‌شدهٔ آرشیو)' : ' از داده‌های فعلی') + '. برای خروجی، دکمه‌های PDF/Excel/Word/چاپ را بزنید.';
}
async function rsPrintDoc(model) {
  let css = '';
  try { css = await (await fetch('assets/report-studio/rs.css')).text(); } catch (e) { css = ''; }
  const orient = model.orientation === 'landscape' ? 'landscape' : 'portrait';
  const html = '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>' + esc(model.title) + '</title><style>' + css
    + '@page { size: A4 ' + orient + '; margin: 12mm; @bottom-center { content: "صفحه " counter(page) " از " counter(pages); font-family: Vazirmatn; font-size: 9pt; } }'
    + '@media print { body { margin: 0; } .rs-print-foot { position: fixed; bottom: 0; left: 0; right: 0; } }'
    + '</style></head><body>'
    + rsDocHTML(model, rsState.snapshotMode)
    + '<div class="rs-print-foot"><span>' + esc(model.shopName) + ' — ' + esc(model.title) + '</span><span>تولید: ' + esc(model.generatedAt) + '</span><span class="rs-page-no"></span></div>'
    + '</body></html>';
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:-10000px;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  await new Promise((r) => setTimeout(r, 350));
  iframe.contentWindow.focus();
  iframe.contentWindow.print();
  setTimeout(() => iframe.remove(), 1500);
}
function rsBindStudio() {
  const root = $('#rsStudio');
  if (!root) return;
  root.querySelectorAll('[data-rs-type]').forEach((b) => b.addEventListener('click', () => {
    rsState.type = b.dataset.rsType; rsState.built = false; rsState.currentModel = null; rsState.snapshotMode = false;
    rsSaveFilters(); render();
    const m = rsCurrentModel(); rsSetPreview(m, false);
  }));
  root.querySelectorAll('[data-rs-preset]').forEach((b) => b.addEventListener('click', () => {
    rsState.preset = b.dataset.rsPreset;
    if (rsState.preset === 'custom' && !rsState.from) { const rg = rangeDates('30d', {}); rsState.from = rg.from; rsState.to = rg.to; }
    rsSaveFilters(); render();
  }));
  const bindSel = (sel, key) => { const el = $(sel); if (el) el.addEventListener('change', () => { rsState[key] = el.value; rsSaveFilters(); render(); }); };
  bindSel('#rsCategory', 'category'); bindSel('#rsProduct', 'productId'); bindSel('#rsSupplier', 'supplierId'); bindSel('#rsCustomer', 'customerId'); bindSel('#rsStatus', 'status');
  const sortEl = $('#rsSort'); if (sortEl) sortEl.addEventListener('change', () => { rsState.sortDesc = sortEl.value !== 'asc'; rsSaveFilters(); render(); });
  const orientEl = $('#rsOrient'); if (orientEl) orientEl.addEventListener('change', () => { rsState.orientOverride = orientEl.value; rsSaveFilters(); render(); });
  const act = async (name) => {
    try {
      rsSaveFilters();
      const model = rsState.built && rsState.currentModel && !rsState.snapshotMode ? rsState.currentModel : rsCurrentModel();
      if (name === 'apply-custom') {
        rsState.from = ($('#rsFrom') || {}).value || rsState.from;
        rsState.to = ($('#rsTo') || {}).value || rsState.to;
        rsSaveFilters(); render(); return;
      }
      if (name === 'build') { rsSetPreview(rsCurrentModel(), false); return; }
      if (name === 'archive') {
        const entry = rsArchiveAdd(model, model.filters);
        if (entry) { toast('گزارش در آرشیو ذخیره شد'); render(); }
        else toast('ظرفیت ذخیرهٔ محلی پر است؛ گزارش را دانلود کنید', 'error');
        return;
      }
      if (name === 'print') { await rsPrintDoc(model); return; }
      if (name === 'pdf') { const blob = await rsExportPDF(model); downloadBlob(rsFileName(model, 'pdf'), blob); toast('فایل PDF گزارش دانلود شد'); return; }
      if (name === 'xlsx') { const blob = await rsExportXLSX(model); downloadBlob(rsFileName(model, 'xlsx'), blob); toast('فایل Excel گزارش دانلود شد'); return; }
      if (name === 'docx') { const blob = await rsExportDOCX(model); downloadBlob(rsFileName(model, 'docx'), blob); toast('فایل Word گزارش دانلود شد'); return; }
    } catch (err) {
      toast('خطا در تهیهٔ خروجی: ' + (err && err.message ? err.message : err), 'error');
    }
  };
  root.querySelectorAll('[data-rs-action]').forEach((b) => b.addEventListener('click', () => act(b.dataset.rsAction)));
  root.querySelectorAll('[data-rs-archive]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.id, mode = b.dataset.rsArchive;
    if (mode === 'view') {
      const e = rsArchiveGet(id); if (!e) return;
      rsSetPreview(e.model, true);
      const pv = $('#rsPreview'); if (pv) pv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (mode === 'regen') {
      const e = rsArchiveGet(id); if (!e) return;
      rsState.type = e.type || rsState.type;
      if (e.filters) {
        if (e.filters.preset) rsState.preset = e.filters.preset;
        if (e.filters.custom) { rsState.from = e.filters.custom.from || ''; rsState.to = e.filters.custom.to || ''; }
        rsState.category = e.filters.category || ''; rsState.productId = e.filters.productId || '';
        rsState.supplierId = e.filters.supplierId || ''; rsState.customerId = e.filters.customerId || ''; rsState.status = e.filters.status || '';
      }
      rsSaveFilters(); render();
      rsSetPreview(rsCurrentModel(), false);
      toast('گزارش با داده‌های فعلی بازتولید شد');
    } else if (mode === 'del') {
      if (await confirmDialog('حذف از آرشیو', 'نسخهٔ ذخیره‌شدهٔ این گزارش از آرشیو حذف شود؟', 'حذف')) {
        rsArchiveRemove(id); render(); toast('از آرشیو حذف شد');
      }
    }
  }));
  if (rsState.built && rsState.currentModel && !rsState.snapshotMode) {
    /* پس از رندر مجدد (تغییر فیلتر)، پیش‌نمایش تازه با همان فیلترها بازسازی می‌شود */
    const m = rsCurrentModel();
    rsState.currentModel = m;
    const pv = $('#rsPreview');
    if (pv) pv.innerHTML = rsDocHTML(m, false);
  }
}
