/* ================= SAREN Label Studio — Views =================
   خانه ماژول، لیست قالب‌ها، مرکز چاپ (تکی/گروهی/کارتنی)، مدیریت چاپگرها، تاریخچه چاپ.
   روت‌ها: #/labels  #/labels/templates  #/labels/designer/:id?
           #/labels/print  #/labels/printers  #/labels/history
   همه صفحات ایزوله‌اند: خطا در ماژول نباید اپ اصلی را خراب کند.

   APIهای واقعی ماژول:
   - قالب‌ها: lsPresetTemplates() + LabelDB.templatesAll()
   - بافت داده: lsBuildCtx(product, {batchNo, cartonNumber, totalCartons, qtyInCarton, customerId})
   - چاپ: lsPrintJobs({tpl, jobs:[{ctx,copies}], printer, method}) → {ok, warnings, error}
     method: roll | sheet | bridge | usb | download
   - تاریخچه: LabelDB.historyAll/Add/Update/Clear (فیلدها: ts, productName, sku, templateName, copies, printerName, sizeLabel, method, status, job)
*/

const LS_METHODS = [
  { id: 'roll', label: 'چاپ مرورگر — رول حرارتی (دقیق میلی‌متری)' },
  { id: 'sheet', label: 'چاپ مرورگر — برگه A4' },
  { id: 'bridge', label: 'پل چاپ محلی (چاپگر شبکه‌ای 9100)' },
  { id: 'usb', label: 'ارسال مستقیم WebUSB' },
  { id: 'download', label: 'دانلود فایل دستور چاپ (TSPL/ZPL/EPL)' },
];

function lsAllTemplates(users) {
  const presets = lsPresetTemplates();
  const extra = (users || []).filter((u) => !presets.some((p) => p.id === u.id));
  return [...presets, ...extra];
}
function lsStockOf(p) {
  return (p.batches || []).reduce((s, b) => s + (Number(b.qty) || 0), 0);
}
function lsGuardError(root, err) {
  console.error('[LabelStudio]', err);
  if (root) root.innerHTML = '<div class="card alert-card"><p>خطا در ماژول برچسب رخ داد؛ داده‌های برنامه سالم‌اند. لطفاً صفحه را بازخوانی کنید.</p></div>';
}

/* ---------- خانه ماژول ---------- */
function viewLabelsHub() {
  const presets = lsPresetTemplates();
  const cards = [
    { href: '#/labels/designer', icon: 'pencil', title: 'طراحی برچسب جدید', desc: 'ورود به ویرایشگر بصری میلی‌متری — درگ، تغییر اندازه، ذخیرهٔ خودکار' },
    { href: '#/labels/templates', icon: 'layers', title: 'قالب‌های آماده و ذخیره‌شده', desc: presets.length + ' قالب آمادهٔ حرفه‌ای + قالب‌های کاربر، قابل ویرایش و تکثیر' },
    { href: '#/labels/print', icon: 'printer', title: 'مرکز چاپ', desc: 'چاپ تکی، گروهی، دسته‌جمعی، رسیدهای جدید و برچسب کارتن با شماره‌گذاری خودکار' },
    { href: '#/labels/printers', icon: 'sliders', title: 'مدیریت چاپگرها', desc: 'چاپگر حرارتی TSPL/ZPL/EPL، DPI، سرعت، تیرگی، فاصله برچسب و چاپ آزمایشی' },
    { href: '#/labels/history', icon: 'history', title: 'تاریخچه چاپ', desc: 'همه ارسال‌های چاپ با وضعیت دقیق: ارسال به چاپگر / ارسال موفق / تأیید چاپ فیزیکی' },
  ];
  const modes = LS_METHODS.map((m) => {
    const ic = (m.id === 'roll' || m.id === 'sheet') ? 'doc' : 'send';
    return '<div class="ls-mode-chip">' + icon(ic) + '<span>' + m.label + '</span></div>';
  }).join('');

  return pageHead('استودیو برچسب سارن', 'طراحی، مدیریت، پیش‌نمایش و چاپ برچسب‌های محصول، انبار، قفسه، کارتن و بسته‌بندی — آفلاین و با دادهٔ واقعی سارن',
    '<a class="btn btn-primary" href="#/labels/designer">' + icon('plus') + ' قالب جدید</a>') +
    '<div class="ls-hub-grid">' +
      cards.map((c) =>
        '<a class="stat-card ls-hub-card" href="' + c.href + '">' +
          '<span class="stat-ic">' + icon(c.icon) + '</span>' +
          '<span class="stat-t">' + c.title + '</span>' +
          '<span class="stat-s">' + c.desc + '</span>' +
        '</a>'
      ).join('') +
    '</div>' +
    '<div class="card"><h3 class="card-h">' + icon('printer') + ' روش‌های اتصال به چاپگر</h3>' +
      '<div class="ls-modes">' + modes + '</div>' +
      '<p class="muted small">اتصال مستقیم از مرورگر به چاپگر حرارتی در همه سیستم‌عامل‌ها تضمین‌شده نیست: WebUSB فقط در مرورگرهای مبتنی بر Chromium روی HTTPS و با پشتیبانی خود دستگاه کار می‌کند. برای چاپ مستقیم پایدار، «پل چاپ محلی» (Local Bridge) را اجرا کنید — بقیه روش‌ها (درایور سیستم با اندازه دقیق میلی‌متری، فایل دستور چاپ) در همه محیط‌ها کار می‌کنند.</p></div>' +
    '<div class="card"><h3 class="card-h">' + icon('tag') + ' قالب‌های آماده</h3><div class="ls-preset-row" id="ls-hub-presets"></div></div>';
}
function bindLabelsHub() {
  const wrap = document.getElementById('ls-hub-presets');
  if (!wrap) return;
  try {
    const ctx = lsSampleCtx();
    wrap.innerHTML = lsPresetTemplates().map((t) =>
      '<div class="ls-preset-item"><a class="ls-preset-name" href="#/labels/designer/' + t.id + '">' + esc(t.name) + '</a>' +
      '<span class="muted tiny">' + faNum(t.widthMm) + '×' + faNum(t.heightMm) + ' م‌م</span>' +
      '<div class="ls-preset-thumb">' + lsRenderLabelHTML(t, ctx, {}) + '</div></div>'
    ).join('');
    lsDrawBarcodes(wrap);
  } catch (err) { lsGuardError(wrap, err); }
}

/* ---------- لیست قالب‌ها ---------- */
function viewLabelsTemplates() {
  return pageHead('قالب‌های برچسب', 'قالب‌های آماده و قالب‌های ذخیره‌شدهٔ شما — ویرایش، تکثیر و حذف', '<a class="btn btn-primary" href="#/labels/designer">' + icon('plus') + ' قالب جدید</a>') +
    '<div class="card"><div class="ls-tpl-grid" id="ls-tpl-grid"><p class="muted">در حال بارگذاری…</p></div></div>';
}
async function bindLabelsTemplates() {
  const grid = document.getElementById('ls-tpl-grid');
  if (!grid) return;
  try {
    await LabelDB.ready();
    const users = await LabelDB.templatesAll();
    const ctx = lsSampleCtx();
    const all = lsAllTemplates(users);
    grid.innerHTML = all.map((t) =>
      '<div class="ls-tpl-card card-inset">' +
        '<div class="ls-tpl-head"><strong>' + esc(t.name) + '</strong><span class="chip">' + (t.builtin ? 'آماده' : 'کاربر') + '</span>' +
          '<span class="muted tiny">' + faNum(t.widthMm) + '×' + faNum(t.heightMm) + ' م‌م</span></div>' +
        '<div class="ls-tpl-thumb">' + lsRenderLabelHTML(t, ctx, {}) + '</div>' +
        '<div class="ls-tpl-actions">' +
          '<a class="btn btn-primary btn-sm" href="#/labels/designer/' + t.id + '">' + icon('pencil') + ' ' + (t.builtin ? 'استفاده و ویرایش' : 'ویرایش') + '</a>' +
          '<button class="btn btn-ghost btn-sm" data-ls-dup="' + t.id + '">' + icon('plus') + ' تکثیر</button>' +
          (t.builtin ? '' : '<button class="btn btn-ghost btn-sm" data-ls-del-tpl="' + t.id + '">' + icon('trash') + ' حذف</button>') +
        '</div></div>'
    ).join('');
    lsDrawBarcodes(grid);
    grid.querySelectorAll('[data-ls-dup]').forEach((b) => b.addEventListener('click', async () => {
      const src = all.find((t) => t.id === b.dataset.lsDup);
      if (!src) return;
      const copy = lsCloneTemplate(src);
      copy.id = uid('LT');
      copy.builtin = false;
      copy.name = src.name + ' (کپی)';
      await LabelDB.templateSave(copy);
      toast('قالب تکثیر شد: «' + copy.name + '»');
      bindLabelsTemplates();
    }));
    grid.querySelectorAll('[data-ls-del-tpl]').forEach((b) => b.addEventListener('click', () => {
      const t = users.find((x) => x.id === b.dataset.lsDelTpl);
      if (!t) return;
      confirmBox('حذف قالب', 'قالب «' + t.name + '» حذف شود؟ این عمل برگشت‌پذیر نیست.', async () => {
        await LabelDB.templateDelete(t.id);
        toast('قالب حذف شد');
        bindLabelsTemplates();
      });
    }));
  } catch (err) { lsGuardError(grid, err); }
}

/* ---------- ویرایشگر ---------- */
function viewLabelDesigner(id) {
  return pageHead('ویرایشگر برچسب', 'محیط طراحی حرفه‌ای: بوم میلی‌متری با خط‌کش و زوم، پنل لایه‌ها و ویژگی‌ها، ذخیرهٔ خودکار',
    '<a class="btn btn-ghost" href="#/labels/templates">' + icon('layers') + ' همه قالب‌ها</a>') +
    '<section id="ls-designer-root"></section>';
}
async function bindLabelDesigner(id) {
  const root = document.getElementById('ls-designer-root');
  if (!root) return;
  try {
    await LabelDB.ready();
    const users = await LabelDB.templatesAll();
    let tpl = lsAllTemplates(users).find((t) => t.id === id) || null;
    if (!tpl) tpl = lsCloneTemplate(lsPresetTemplates()[1]); // پیش‌فرض: قیمت و بارکد
    if (!id) { tpl.id = uid('LT'); tpl.builtin = false; tpl.name = 'قالب جدید بدون نام'; }
    initLabelDesigner(root, tpl);
  } catch (err) { lsGuardError(root, err); }
}

/* ---------- مرکز چاپ ---------- */
function viewLabelsPrint() {
  const cats = [...new Set(state.products.map((p) => p.category || 'بدون دسته'))].sort();
  return pageHead('مرکز چاپ برچسب', 'چاپ تکی و گروهی، دسته‌جمعی، کالاهای تازه‌وارد و برچسب کارتن با شماره‌گذاری خودکار', '<a class="btn btn-ghost" href="#/labels/printers">' + icon('sliders') + ' تنظیمات چاپگر</a>') +
    '<div class="card ls-print-panel">' +
      '<div class="form-grid ls-print-controls">' +
        '<label class="fld"><span>قالب</span><select id="lsp-tpl" class="inp"></select></label>' +
        '<label class="fld"><span>روش چاپ</span><select id="lsp-mode" class="inp">' +
          LS_METHODS.map((m) => '<option value="' + m.id + '">' + m.label + '</option>').join('') + '</select></label>' +
        '<label class="fld"><span>چاپگر (برای روش‌های مستقیم)</span><select id="lsp-printer" class="inp"></select></label>' +
        '<label class="fld"><span>دسته</span><select id="lsp-cat" class="inp"><option value="">همه دسته‌ها</option>' +
          cats.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('') + '</select></label>' +
        '<label class="fld"><span>جستجو در کالاها</span><input id="lsp-q" class="inp" type="search" placeholder="نام یا کد کالا…"></label>' +
        '<label class="fld"><span>تعداد در هر کارتن</span><input id="lsp-percarton" class="inp" type="number" min="1" value="12"></label>' +
        '<label class="fld"><span>تعداد کارتن</span><input id="lsp-cartons" class="inp" type="number" min="1" value="1"></label>' +
      '</div>' +
      '<div class="ls-print-quick">' +
        '<button class="btn btn-ghost btn-sm" id="lsp-selall" type="button">انتخاب همه</button>' +
        '<button class="btn btn-ghost btn-sm" id="lsp-selnone" type="button">حذف انتخاب</button>' +
        '<button class="btn btn-ghost btn-sm" id="lsp-selnew" type="button">کالاهای تازه‌وارد</button>' +
        '<button class="btn btn-ghost btn-sm" id="lsp-selcat" type="button">کل دسته انتخاب‌شده</button>' +
        '<span class="muted small" id="lsp-selcount"></span>' +
      '</div>' +
      '<div class="ls-product-list" id="lsp-products"></div>' +
      '<div class="ls-print-actions">' +
        '<button class="btn btn-ghost" id="lsp-preview" type="button">' + icon('eye') + ' پیش‌نمایش</button>' +
        '<button class="btn btn-primary" id="lsp-go" type="button">' + icon('printer') + ' چاپ انتخاب‌شده‌ها</button>' +
        '<button class="btn btn-ghost" id="lsp-carton-go" type="button">' + icon('box') + ' چاپ برچسب کارتن</button>' +
      '</div>' +
      '<div id="lsp-preview-wrap"></div>' +
    '</div>';
}
async function bindLabelsPrint() {
  const $id = (s) => document.querySelector(s);
  const tplSel = $id('#lsp-tpl');
  const printerSel = $id('#lsp-printer');
  const modeSel = $id('#lsp-mode');
  const listEl = $id('#lsp-products');
  if (!tplSel || !listEl) return;
  try {
    await LabelDB.ready();
    await LabelDB.ensureDefaultPrinter();
    const allTpls = lsAllTemplates(await LabelDB.templatesAll());
    tplSel.innerHTML = allTpls.map((t) => '<option value="' + t.id + '">' + esc(t.name) + ' (' + faNum(t.widthMm) + '×' + faNum(t.heightMm) + ')</option>').join('');

    async function fillPrinters() {
      const printers = await LabelDB.printersAll();
      printerSel.innerHTML = printers.length
        ? printers.map((p) => '<option value="' + p.id + '"' + (p.isDefault ? ' selected' : '') + '>' + esc(p.name) + (p.protocol && p.protocol !== 'driver' ? ' — ' + p.protocol : '') + '</option>').join('')
        : '<option value="">— چاپگر تعریف نشده —</option>';
    }
    await fillPrinters();

    function filteredProducts() {
      const q = ($id('#lsp-q').value || '').trim();
      const cat = $id('#lsp-cat').value;
      return state.products.filter((p) =>
        (!cat || (p.category || 'بدون دسته') === cat) &&
        (!q || p.name.includes(q) || p.code.includes(q))
      );
    }
    function renderList() {
      const items = filteredProducts();
      listEl.innerHTML = items.length ? items.map((p) =>
        '<label class="ls-prod-row"><input type="checkbox" class="lsp-check" value="' + p.id + '">' +
          '<span class="ls-prod-name">' + esc(p.name) + '</span>' +
          '<span class="muted tiny" dir="ltr">' + esc(p.code) + '</span>' +
          '<span class="chip">' + (p.category || 'بدون دسته') + '</span>' +
          '<span class="muted tiny">موجودی: ' + faNum(lsStockOf(p)) + ' ' + esc(p.unit || '') + '</span>' +
          '<span class="ls-prod-copies"><input type="number" class="inp lsp-copies" data-pid="' + p.id + '" min="1" value="1" title="تعداد نسخه"></span></label>'
      ).join('') : '<p class="muted">کالایی با این فیلتر یافت نشد.</p>';
      updateCount();
    }
    function updateCount() {
      const n = document.querySelectorAll('.lsp-check:checked').length;
      const el = $id('#lsp-selcount');
      if (el) el.textContent = n ? (faNum(n) + ' کالا انتخاب شده است') : 'کالایی انتخاب نشده است';
    }
    function selectedProductJobs(kind) {
      const tpl = allTpls.find((t) => t.id === tplSel.value) || allTpls[0];
      const jobs = [];
      document.querySelectorAll('.lsp-check:checked').forEach((cb) => {
        const p = findProduct(cb.value);
        if (!p) return;
        const copiesInp = listEl.querySelector('.lsp-copies[data-pid="' + p.id + '"]');
        const copies = Math.max(1, parseInt(copiesInp && copiesInp.value, 10) || 1);
        // اعتبارسنجی بارکد قبل از چاپ (از روی عناصر بارکد قالب)
        let bad = null;
        (tpl.elements || []).forEach((el) => {
          if (bad || el.type !== 'barcode') return;
          const v = lsBarcodeValue(p, el.valueMode || 'code');
          const chk = lsValidateBarcode(el.symbology || 'CODE128', v);
          if (!chk.ok) bad = chk.msg;
        });
        if (bad) { toast('بارکد «' + p.name + '» قابل چاپ نیست: ' + bad); return; }
        if (kind === 'carton') {
          const per = Math.max(1, parseInt($id('#lsp-percarton').value, 10) || 1);
          const count = Math.max(1, parseInt($id('#lsp-cartons').value, 10) || 1);
          for (let c = 1; c <= count; c++) {
            jobs.push({ ctx: lsBuildCtx(p, { cartonNumber: c, totalCartons: count, qtyInCarton: per }), copies });
          }
        } else {
          jobs.push({ ctx: lsBuildCtx(p), copies });
        }
      });
      return { tpl, jobs };
    }
    async function doPrint(kind) {
      const { tpl, jobs } = selectedProductJobs(kind);
      if (!jobs.length) { toast('ابتدا حداقل یک کالا را انتخاب کنید'); return; }
      const method = modeSel.value;
      const printer = (await LabelDB.printersAll()).find((p) => p.id === printerSel.value) || (await LabelDB.ensureDefaultPrinter());
      if ((method === 'bridge') && !printer.host) {
        toast('برای چاپگر شبکه‌ای، IP چاپگر را در صفحه مدیریت چاپگرها وارد کنید');
        return;
      }
      const res = await lsPrintJobs({ tpl, jobs, printer, method });
      const totalCopies = jobs.reduce((s, j) => s + (j.copies || 1), 0);
      if (res.ok) {
        toast('چاپ ارسال شد: ' + faNum(totalCopies) + ' نسخه' + (res.warnings.length ? ' (با هشدار)' : ''));
        if (res.warnings.length) setTimeout(() => toast('هشدار چاپ: ' + res.warnings.join('؛ ')), 350);
      } else {
        toast('خطا در چاپ: ' + (res.error || 'نامشخص'));
      }
    }
    function doPreview() {
      const { tpl, jobs } = selectedProductJobs('product');
      const wrap = $id('#lsp-preview-wrap');
      if (!jobs.length) { toast('برای پیش‌نمایش ابتدا کالا انتخاب کنید'); return; }
      const sample = jobs.slice(0, 12);
      wrap.innerHTML = '<h4 class="ls-preview-h">پیش‌نمایش (' + faNum(jobs.length) + ' کالا' + (jobs.length > 12 ? ' — ۱۲ تای اول' : '') + ')</h4>' +
        '<div class="ls-preview-grid">' +
        sample.map((j) => '<div class="ls-preview-cell">' + lsRenderLabelHTML(tpl, j.ctx, {}) + '<span class="muted tiny">' + esc(j.ctx.product.name) + ' ×' + faNum(j.copies) + '</span></div>').join('') +
        '</div>';
      lsDrawBarcodes(wrap);
    }

    $id('#lsp-q').addEventListener('input', renderList);
    $id('#lsp-cat').addEventListener('change', renderList);
    listEl.addEventListener('change', updateCount);
    $id('#lsp-selall').addEventListener('click', () => { document.querySelectorAll('.lsp-check').forEach((c) => { c.checked = true; }); updateCount(); });
    $id('#lsp-selnone').addEventListener('click', () => { document.querySelectorAll('.lsp-check').forEach((c) => { c.checked = false; }); updateCount(); });
    $id('#lsp-selnew').addEventListener('click', () => {
      const since = Date.now() - 7 * 24 * 3600 * 1000;
      let hit = 0;
      document.querySelectorAll('.lsp-check').forEach((c) => {
        const p = findProduct(c.value);
        const fresh = p && (p.batches || []).some((b) => b.receivedAt && new Date(b.receivedAt).getTime() >= since);
        c.checked = !!fresh;
        if (fresh) hit++;
      });
      updateCount();
      toast(faNum(hit) + ' کالای تازه‌وارد (۷ روز اخیر) انتخاب شد');
    });
    $id('#lsp-selcat').addEventListener('click', () => {
      const cat = $id('#lsp-cat').value;
      if (!cat) { toast('ابتدا یک دسته انتخاب کنید'); return; }
      document.querySelectorAll('.lsp-check').forEach((c) => {
        const p = findProduct(c.value);
        c.checked = !!(p && (p.category || 'بدون دسته') === cat);
      });
      updateCount();
    });
    $id('#lsp-preview').addEventListener('click', doPreview);
    $id('#lsp-go').addEventListener('click', () => doPrint('product'));
    $id('#lsp-carton-go').addEventListener('click', () => doPrint('carton'));
    renderList();
  } catch (err) { lsGuardError(listEl && listEl.closest('.card'), err); }
}

/* ---------- مدیریت چاپگرها ---------- */
function viewLabelsPrinters() {
  return pageHead('مدیریت چاپگرها', 'چاپگرهای حرارتی TSPL/ZPL/EPL و چاپ از طریق درایور سیستم — هر چاپگر تنظیمات خودش را دارد',
    '<button class="btn btn-primary" id="lsp-add-printer" type="button">' + icon('plus') + ' چاپگر جدید</button>') +
    '<div class="card"><div id="ls-printer-root"><p class="muted">در حال بارگذاری…</p></div></div>';
}
async function bindLabelsPrinters() {
  const root = document.getElementById('ls-printer-root');
  if (!root) return;
  try {
    await LabelDB.ready();
    await LabelDB.ensureDefaultPrinter();

    function emptyPrinter() {
      return {
        id: uid('LP'), name: 'چاپگر جدید', connection: 'bridge', protocol: 'tspl', dpi: 203,
        defaultW: 60, defaultH: 40, gapMm: 2, gapType: 'gap',
        speed: 4, darkness: 12, host: '192.168.1.50', port: 9100, isDefault: false,
        createdAt: new Date().toISOString(),
      };
    }
    function printerFormHTML(p) {
      const num = (label, prop, val, step) =>
        '<label class="fld"><span>' + label + '</span><input class="inp ls-prn-inp" data-prop="' + prop + '" type="number" step="' + (step || 0.5) + '" value="' + val + '"></label>';
      const sel = (label, prop, opts, cur) =>
        '<label class="fld"><span>' + label + '</span><select class="inp ls-prn-inp" data-prop="' + prop + '">' +
          opts.map(([v, l]) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>';
      return '<form class="ls-prn-form" data-printer-id="' + p.id + '" onsubmit="return false">' +
        '<div class="ls-prn-form-grid">' +
        '<label class="fld grow"><span>نام چاپگر</span><input class="inp ls-prn-inp" data-prop="name" type="text" value="' + esc(p.name) + '"></label>' +
        sel('نوع اتصال', 'connection', [['driver', 'درایور سیستم (چاپ مرورگر)'], ['bridge', 'پل چاپ محلی (شبکه/9100)'], ['usb', 'WebUSB (مستقیم)'], ['file', 'دانلود فایل دستور چاپ']], p.connection || 'driver') +
        sel('پروتکل چاپ', 'protocol', [['driver', '— (درایور سیستم)'], ['tspl', 'TSPL'], ['zpl', 'ZPL'], ['epl', 'EPL']], p.protocol || 'driver') +
        sel('رزولوشن (DPI)', 'dpi', [[203, '203'], [300, '300'], [600, '600']], Number(p.dpi) || 203) +
        num('عرض پیش‌فرض کاغذ (mm)', 'defaultW', p.defaultW || 60) +
        num('ارتفاع پیش‌فرض برچسب (mm)', 'defaultH', p.defaultH || 40) +
        num('فاصله برچسب/Gap (mm)', 'gapMm', p.gapMm == null ? 2 : p.gapMm) +
        sel('نوع مدیا', 'gapType', [['gap', 'Gap (فاصله)'], ['blackmark', 'Blackmark (علامت مشکی)'], ['continuous', 'پیوسته (بدون فاصله)']], p.gapType || 'gap') +
        num('سرعت چاپ', 'speed', p.speed || 4, 1) +
        num('تیرگی (Darkness)', 'darkness', p.darkness == null ? 12 : p.darkness, 1) +
        '<label class="fld"><span>IP یا نام میزبان چاپگر</span><input class="inp ls-prn-inp" data-prop="host" type="text" dir="ltr" value="' + esc(p.host || '') + '"></label>' +
        num('پورت چاپگر', 'port', p.port || 9100, 1) +
        '</div>' +
        '<label class="check-row"><input type="checkbox" class="ls-prn-inp" data-prop="isDefault"' + (p.isDefault ? ' checked' : '') + '> چاپگر پیش‌فرض باشد</label>' +
        '<div class="ls-prn-actions">' +
          '<button type="button" class="btn btn-primary btn-sm ls-prn-test">' + icon('printer') + ' چاپ تست</button>' +
          '<button type="button" class="btn btn-ghost btn-sm ls-prn-save">' + icon('save') + ' ذخیره</button>' +
          '<button type="button" class="btn btn-danger btn-sm ls-prn-del">' + icon('trash') + ' حذف چاپگر</button>' +
        '</div></form>';
    }
    function collect(form) {
      const p = { id: form.dataset.printerId };
      form.querySelectorAll('.ls-prn-inp').forEach((inp) => {
        const prop = inp.dataset.prop;
        if (inp.type === 'checkbox') p[prop] = inp.checked;
        else if (inp.type === 'number') p[prop] = parseFloat(inp.value) || 0;
        else if (prop === 'dpi') p[prop] = parseInt(inp.value, 10) || 203;
        else p[prop] = inp.value;
      });
      return p;
    }
    async function render() {
      const list = await LabelDB.printersAll();
      root.innerHTML = list.length
        ? list.map((p) =>
            '<div class="ls-prn-card' + (p.isDefault ? ' is-default' : '') + '">' +
              '<div class="ls-prn-card-head"><strong>' + esc(p.name) + '</strong>' +
              (p.isDefault ? '<span class="chip chip-ok">پیش‌فرض</span>' : '') +
              '<span class="muted tiny">' + esc(p.protocol || '') + ' · ' + faNum(p.dpi || 203) + 'dpi · ' + esc(p.connection || '') + '</span></div>' +
              printerFormHTML(p) + '</div>'
          ).join('')
        : '<p class="muted">چاپگری تعریف نشده است.</p>';
      root.querySelectorAll('.ls-prn-form').forEach((form) => {
        const id = form.dataset.printerId;
        form.querySelector('.ls-prn-save').addEventListener('click', async () => {
          await LabelDB.printerSave(collect(form));
          toast('تنظیمات چاپگر ذخیره شد');
          render();
        });
        form.querySelector('.ls-prn-del').addEventListener('click', () => {
          const p = list.find((x) => x.id === id);
          confirmBox('حذف چاپگر', 'چاپگر «' + (p ? p.name : '') + '» حذف شود؟', async () => {
            await LabelDB.printerDelete(id);
            toast('چاپگر حذف شد');
            render();
          });
        });
        form.querySelector('.ls-prn-test').addEventListener('click', async () => {
          const p = collect(form);
          await LabelDB.printerSave(p);
          const methodMap = { file: 'download', usb: 'usb', bridge: 'bridge', driver: 'roll' };
          const tpl = lsPresetTemplates()[1];
          const res = await lsPrintJobs({ tpl, jobs: [{ ctx: lsSampleCtx(), copies: 1 }], printer: p, method: methodMap[p.connection] || 'roll' });
          if (res.ok) toast('چاپ تست چاپگر «' + p.name + '» ارسال شد');
          else toast('خطا در چاپ تست: ' + (res.error || 'نامشخص'));
        });
      });
    }
    const addBtn = document.getElementById('lsp-add-printer');
    if (addBtn) addBtn.addEventListener('click', async () => {
      await LabelDB.printerSave(emptyPrinter());
      render();
    });
    render();
  } catch (err) { lsGuardError(root, err); }
}

/* ---------- تاریخچه چاپ ---------- */
function viewLabelsHistory() {
  return pageHead('تاریخچه چاپ', 'همه ارسال‌های چاپ برچسب با وضعیت دقیق ارسال و امکان چاپ مجدد',
    '<button class="btn btn-ghost" id="lsh-clear" type="button">' + icon('trash') + ' پاک‌کردن تاریخچه</button>') +
    '<div class="card">' +
      '<div class="form-grid ls-h-controls">' +
        '<label class="fld"><span>جستجو</span><input id="lsh-q" class="inp" type="search" placeholder="نام کالا، کد یا قالب…"></label>' +
        '<label class="fld"><span>وضعیت</span><select id="lsh-status" class="inp">' +
          '<option value="">همه وضعیت‌ها</option>' +
          '<option value="sent">ارسال به چاپگر</option>' +
          '<option value="ok">ارسال موفق</option>' +
          '<option value="physical">تأیید چاپ فیزیکی</option>' +
          '<option value="failed">خطا</option>' +
        '</select></label>' +
      '</div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr>' +
        '<th>زمان</th><th>کالا</th><th>کد</th><th>قالب</th><th>تعداد</th><th>چاپگر</th><th>اندازه</th><th>روش</th><th>وضعیت</th><th></th>' +
      '</tr></thead><tbody id="lsh-body"><tr><td colspan="10" class="muted">در حال بارگذاری…</td></tr></tbody></table></div>' +
    '</div>';
}
async function bindLabelsHistory() {
  const body = document.getElementById('lsh-body');
  if (!body) return;
  try {
    await LabelDB.ready();
    const STATUS_LABEL = { sent: 'ارسال به چاپگر', ok: 'ارسال موفق', physical: 'تأیید چاپ فیزیکی', failed: 'خطا' };
    const STATUS_CHIP = { sent: 'chip-warn', ok: 'chip-ok', physical: 'chip-info', failed: 'chip-bad' };
    const METHOD_LABEL = { roll: 'مرورگر/رول', sheet: 'مرورگر/A4', bridge: 'پل محلی', usb: 'WebUSB', download: 'فایل دستور' };
    function fmtTime(ts) {
      try { return new Date(ts).toLocaleString('fa-IR'); } catch (e) { return '—'; }
    }
    async function render() {
      const q = (document.getElementById('lsh-q').value || '').trim();
      const st = document.getElementById('lsh-status').value;
      let rows = await LabelDB.historyAll();
      rows = rows.filter((r) =>
        (!st || r.status === st) &&
        (!q || (r.productName || '').includes(q) || (r.sku || '').includes(q) || (r.templateName || '').includes(q))
      );
      body.innerHTML = rows.length ? rows.map((r) =>
        '<tr>' +
          '<td class="nowrap">' + fmtTime(r.ts) + '</td>' +
          '<td>' + esc(r.productName || '—') + '</td>' +
          '<td dir="ltr" class="nowrap">' + esc(r.sku || '—') + '</td>' +
          '<td>' + esc(r.templateName || '—') + '</td>' +
          '<td>' + faNum(r.copies || 1) + '</td>' +
          '<td>' + esc(r.printerName || '—') + '</td>' +
          '<td class="nowrap">' + esc(r.sizeLabel || '—') + '</td>' +
          '<td>' + (METHOD_LABEL[r.method] || esc(r.method || '—')) + '</td>' +
          '<td><span class="chip ' + (STATUS_CHIP[r.status] || '') + '">' + (STATUS_LABEL[r.status] || r.status) + '</span></td>' +
          '<td class="nowrap"><button class="btn btn-ghost btn-sm" data-lsh-reprint="' + r.id + '">' + icon('refresh') + ' چاپ مجدد</button>' +
          (r.status === 'ok' ? ' <button class="btn btn-ghost btn-sm" data-lsh-phys="' + r.id + '">' + icon('check') + ' تأیید چاپ فیزیکی</button>' : '') +
          '</td></tr>'
      ).join('') : '<tr><td colspan="10" class="muted">رکوردی یافت نشد.</td></tr>';
      body.querySelectorAll('[data-lsh-phys]').forEach((b) => b.addEventListener('click', async () => {
        await LabelDB.historyUpdate(b.dataset.lshPhys, { status: 'physical' });
        toast('چاپ فیزیکی تأیید شد');
        render();
      }));
      body.querySelectorAll('[data-lsh-reprint]').forEach((b) => b.addEventListener('click', async () => {
        const rec = (await LabelDB.historyAll()).find((x) => x.id === b.dataset.lshReprint);
        if (!rec || !rec.job) { toast('دادهٔ چاپ مجدد برای این رکورد در دسترس نیست'); return; }
        const p = findProduct(rec.job.productId);
        if (!p) { toast('کالای این رکورد دیگر در سیستم نیست'); return; }
        const users = await LabelDB.templatesAll();
        const tpl = lsAllTemplates(users).find((t) => t.id === rec.job.templateId);
        if (!tpl) { toast('قالب این رکورد دیگر در دسترس نیست'); return; }
        const printers = await LabelDB.printersAll();
        const printer = printers.find((x) => x.name === rec.printerName) || printers.find((x) => x.isDefault) || printers[0] || (await LabelDB.ensureDefaultPrinter());
        const ctx = lsBuildCtx(p, {
          batchNo: rec.job.batchNo || undefined,
          cartonNumber: rec.job.cartonNumber || undefined,
          totalCartons: rec.job.totalCartons || undefined,
          qtyInCarton: rec.job.qtyInCarton || undefined,
          customerId: rec.job.customerId || undefined,
        });
        const method = ['roll', 'sheet', 'bridge', 'usb', 'download'].includes(rec.method) ? rec.method : 'roll';
        const res = await lsPrintJobs({ tpl, jobs: [{ ctx, copies: rec.job.copies || 1 }], printer, method });
        if (res.ok) toast('چاپ مجدد ارسال شد');
        else toast('خطا در چاپ مجدد: ' + (res.error || 'نامشخص'));
        render();
      }));
    }
    document.getElementById('lsh-q').addEventListener('input', render);
    document.getElementById('lsh-status').addEventListener('change', render);
    const clearBtn = document.getElementById('lsh-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      confirmBox('پاک‌کردن تاریخچه چاپ', 'تمام تاریخچه چاپ برچسب پاک شود؟ این عمل برگشت‌پذیر نیست.', async () => {
        await LabelDB.historyClear();
        toast('تاریخچه چاپ پاک شد');
        render();
      });
    });
    render();
  } catch (err) { lsGuardError(body.closest('.card'), err); }
}
