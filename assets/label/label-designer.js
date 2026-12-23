/* ================= SAREN Label Studio — Designer (محیط طراحی حرفه‌ای) =================
   محیط ویرایش WYSIWYG شبیه نرم‌افزارهای طراحی حرفه‌ای: نوار ابزار بالا (زوم،
   undo/redo، چفت شبکه، ذخیره)، پنل ابزار و لایه‌ها، استیج با خط‌کش میلی‌متری،
   پنل ویژگی‌های عنصر انتخاب‌شده و نوار وضعیت. مختصات عناصر همیشه میلی‌متر است؛
   مقیاس نمایش فقط لایه نمایش است. ذخیره خودکار در IndexedDB. */

function initLabelDesigner(rootEl, tplIn) {
  let tpl = lsCloneTemplate(tplIn);
  if (tpl.builtin) {
    tpl.id = uid('LT');
    tpl.builtin = false;
    tpl.name = tpl.name + ' (کپی)';
    setTimeout(() => toast('نسخهٔ قابل ویرایش از قالب آماده ساخته شد؛ تغییرات روی همین کپی ذخیره می‌شود.'), 300);
  }
  const ed = {
    tpl,
    sel: null,
    undoStack: [],
    redoStack: [],
    scale: 3.78,
    sampleProductId: '',
    saveTimer: null,
    snap: true,
    grid: true,
    mtab: 'tools',
  };
  window.LSDesigner = ed; // دسترسی تست/دیباگ

  const snapStep = () => (ed.snap ? 0.5 : 0.1);
  const snap = (v) => Math.round(v / snapStep()) * snapStep();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const byId = (id) => (tpl.elements || []).find((e) => e.id === id) || null;
  const sampleCtx = () => {
    const p = ed.sampleProductId ? findProduct(ed.sampleProductId) : null;
    return lsSampleCtx(p);
  };
  const typeNames = { text: 'متن', field: 'فیلد کالا', barcode: 'بارکد', qr: 'QR Code', line: 'خط', box: 'کادر', image: 'تصویر' };
  function elDisplayName(el) {
    if (el.type === 'field') return lsFieldLabel(el.field);
    if (el.type === 'text') return (el.text || 'متن').slice(0, 20) || 'متن';
    return typeNames[el.type] || el.type;
  }

  rootEl.innerHTML =
    '<div class="lsd-app" data-mtab="tools">' +
      /* ----- نوار ابزار بالا ----- */
      '<div class="lsd-topbar">' +
        '<input id="lsd-name" class="lsd-name-inp" value="' + esc(tpl.name) + '" title="نام قالب" aria-label="نام قالب">' +
        '<span class="lsd-sep"></span>' +
        '<label class="lsd-tb-fld"><span>اندازه</span><select id="lsd-size" class="inp lsd-size-sel">' +
          LS_SIZES.map((s) => '<option value="' + s[0] + 'x' + s[1] + '"' + (s[0] === tpl.widthMm && s[1] === tpl.heightMm ? ' selected' : '') + '>' + faNum(s[0]) + '×' + faNum(s[1]) + '</option>').join('') +
          '<option value="custom">سفارشی…</option></select></label>' +
        '<label class="lsd-tb-fld"><span>عرض</span><input id="lsd-w" class="inp lsd-dim-inp" type="number" min="10" max="300" step="1" value="' + tpl.widthMm + '"></label>' +
        '<label class="lsd-tb-fld"><span>ارتفاع</span><input id="lsd-h" class="inp lsd-dim-inp" type="number" min="10" max="300" step="1" value="' + tpl.heightMm + '"></label>' +
        '<label class="lsd-tb-fld"><span>فاصله</span><input id="lsd-gap" class="inp lsd-dim-inp" type="number" min="0" max="20" step="0.5" value="' + (tpl.gapMm || 2) + '"></label>' +
        '<span class="lsd-sep"></span>' +
        '<button type="button" class="icon-btn" id="lsd-undo" title="برگردان (Ctrl+Z)">' + icon('refresh') + '</button>' +
        '<button type="button" class="icon-btn" id="lsd-redo" title="ازنو (Ctrl+Y)">' + icon('check') + '</button>' +
        '<span class="lsd-sep"></span>' +
        '<div class="lsd-zoomgrp">' +
          '<button type="button" class="icon-btn" id="lsd-zoomout" title="کوچک‌نمایی">−</button>' +
          '<input id="lsd-zoompct" class="inp lsd-zoom-inp" type="number" min="20" max="400" step="5" value="100" dir="ltr" title="درصد بزرگ‌نمایی">%' +
          '<button type="button" class="icon-btn" id="lsd-zoomin" title="بزرگ‌نمایی">+</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="lsd-fit" title="تناسب با صفحه">' + icon('eye') + ' تناسب</button>' +
        '</div>' +
        '<button type="button" class="lsd-tbtn active" id="lsd-snap" title="چفت‌شدن روی شبکه ۰٫۵ میلی‌متری">چفت شبکه</button>' +
        '<button type="button" class="lsd-tbtn active" id="lsd-grid" title="نمایش شبکه بوم">شبکه</button>' +
        '<span class="lsd-sep"></span>' +
        '<label class="lsd-tb-fld grow"><span>نمایش با کالا</span><select id="lsd-sample" class="inp lsd-sample-sel"><option value="">نمونهٔ پیش‌فرض</option>' +
          state.products.map((p) => '<option value="' + p.id + '"' + (p.id === ed.sampleProductId ? ' selected' : '') + '>' + esc(p.name) + ' (' + esc(p.code) + ')</option>').join('') + '</select></label>' +
        '<span class="muted tiny lsd-autosave" id="lsd-autosave"></span>' +
        '<button type="button" class="btn btn-primary btn-sm" id="lsd-save">' + icon('save') + ' ذخیره قالب</button>' +
      '</div>' +
      /* ----- بدنه: پنل ابزار و لایه‌ها | استیج | پنل ویژگی‌ها ----- */
      '<div class="lsd-main">' +
        '<aside class="lsd-panel lsd-tools">' +
          '<div class="lsd-tools-add">' +
          '<h4>' + icon('plus') + ' افزودن عنصر</h4>' +
          '<div class="lsd-addgrid">' +
            '<button type="button" class="lsd-addbtn" data-add="text">' + icon('doc') + '<span>متن</span></button>' +
            '<button type="button" class="lsd-addbtn" data-add="barcode">' + icon('tag') + '<span>بارکد</span></button>' +
            '<button type="button" class="lsd-addbtn" data-add="qr">' + icon('grid') + '<span>QR Code</span></button>' +
            '<button type="button" class="lsd-addbtn" data-add="line"><span class="lsd-addline"></span><span>خط</span></button>' +
            '<button type="button" class="lsd-addbtn" data-add="box"><span class="lsd-addbox"></span><span>کادر</span></button>' +
            '<button type="button" class="lsd-addbtn" data-add="image">' + icon('eye') + '<span>لوگوی فروشگاه</span></button>' +
          '</div>' +
          '<label class="fld"><span>فیلد اطلاعات کالا</span><select id="lsd-fieldpick" class="inp">' + LS_FIELDS.map((f) => '<option value="' + f.key + '">' + f.label + '</option>').join('') + '</select></label>' +
          '<button type="button" class="btn btn-ghost btn-sm wide-btn" data-add="field">' + icon('plus') + ' افزودن فیلد انتخاب‌شده</button>' +
          '</div>' +
          '<div class="lsd-layers-wrap"><hr class="lsd-hr">' +
          '<h4>' + icon('layers') + ' لایه‌ها <small class="muted" id="lsd-layercount"></small></h4>' +
          '<div class="lsd-layers" id="lsd-layers"></div>' +
          '<p class="muted tiny lsd-hint">میانبرها: <b dir="ltr">Ctrl+Z/Y</b> برگردان/ازنو · <b dir="ltr">Ctrl+D</b> تکثیر · <b dir="ltr">Ctrl+S</b> ذخیره · جهت‌ها جابه‌جایی عنصر (با <b>Shift</b> پنج‌برابر) · <b dir="ltr">Delete</b> حذف</p></div>' +
        '</aside>' +
        '<section class="lsd-stage">' +
          '<div class="lsd-stage-scroll" id="lsd-scroll">' +
            '<div class="lsd-stage-grid">' +
              '<div class="lsd-ruler-corner"></div>' +
              '<div class="lsd-ruler-top" id="lsd-ruler-top"></div>' +
              '<div class="lsd-ruler-left" id="lsd-ruler-left"></div>' +
              '<div class="lsd-sizer" id="lsd-sizer"><div class="lsd-canvas" id="lsd-canvas"></div></div>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<div class="lsd-quickbar" id="lsd-quickbar">' +
          '<button type="button" id="qb-dup">تکثیر</button>' +
          '<button type="button" id="qb-front">جلو</button>' +
          '<button type="button" id="qb-back">عقب</button>' +
          '<button type="button" id="qb-center">وسط‌چین</button>' +
          '<button type="button" id="qb-lock">قفل</button>' +
          '<button type="button" id="qb-del" class="qb-danger">حذف</button>' +
        '</div>' +
        '<div class="lsd-mtabbar" id="lsd-mtabbar">' +
          '<button type="button" data-mtab="tools" class="active">ابزارها</button>' +
          '<button type="button" data-mtab="layers">لایه‌ها</button>' +
          '<button type="button" data-mtab="props">ویژگی‌ها</button>' +
        '</div>' +
        '<aside class="lsd-panel lsd-props" id="lsd-props"></aside>' +
      '</div>' +
      /* ----- نوار وضعیت ----- */
      '<div class="lsd-statusbar">' +
        '<span id="lsd-cursor">مختصات بوم: —</span>' +
        '<span id="lsd-selinfo">عنصری انتخاب نشده است</span>' +
        '<span id="lsd-sizelabel"></span>' +
        '<span id="lsd-count"></span>' +
        '<span class="lsd-status-hint">برای جابه‌جایی عنصر را بکشید؛ برای تغییر اندازه دستگیرهٔ گوشه را بکشید؛ دوبارکلیک روی عنصر = ویرایش سریع</span>' +
      '</div>' +
    '</div>';

  const $id = (s) => rootEl.querySelector(s);
  const canvasEl = $id('#lsd-canvas');
  const sizerEl = $id('#lsd-sizer');
  const propsEl = $id('#lsd-props');
  const layersEl = $id('#lsd-layers');
  const scrollEl = $id('#lsd-scroll');

  const clampScale = () => { ed.scale = clamp(ed.scale, 0.8, 14); };
  function fitScale() {
    const availW = Math.max(200, (scrollEl ? scrollEl.clientWidth : 600) - 90);
    ed.scale = clamp(availW / tpl.widthMm, 0.8, 9);
  }
  function syncZoomUI() {
    const pct = Math.round((ed.scale / LS_MM) * 100);
    const inp = $id('#lsd-zoompct');
    if (inp && document.activeElement !== inp) inp.value = pct;
    const lb = $id('#lsd-sizelabel');
    if (lb) lb.textContent = 'ابعاد بوم: ' + faNum(tpl.widthMm) + ' × ' + faNum(tpl.heightMm) + ' میلی‌متر — بزرگ‌نمایی ' + faNum(pct) + '٪';
  }

  function renderCanvas() {
    const S = ed.scale;
    sizerEl.style.width = (tpl.widthMm * S) + 'px';
    sizerEl.style.height = (tpl.heightMm * S) + 'px';
    sizerEl.style.backgroundSize = (5 * S) + 'px ' + (5 * S) + 'px';
    sizerEl.style.backgroundImage = ed.grid
      ? 'linear-gradient(to left, rgba(21,155,98,.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(21,155,98,.13) 1px, transparent 1px)'
      : 'none';
    canvasEl.style.width = tpl.widthMm + 'mm';
    canvasEl.style.height = tpl.heightMm + 'mm';
    canvasEl.style.transform = 'scale(' + (S / LS_MM) + ')';
    canvasEl.innerHTML = lsRenderElementsHTML(tpl, sampleCtx(), { designer: true, selectedId: ed.sel });
    lsDrawBarcodes(canvasEl);
    const rt = $id('#lsd-ruler-top'); const rl = $id('#lsd-ruler-left');
    if (rt) {
      rt.style.width = (tpl.widthMm * S) + 'px';
      rt.style.backgroundImage = 'linear-gradient(to right, rgba(15,23,42,.45) 1px, transparent 1px), linear-gradient(to right, rgba(15,23,42,.18) 1px, transparent 1px)';
      rt.style.backgroundSize = (10 * S) + 'px 9px, ' + (5 * S) + 'px 5px';
      rt.style.backgroundPosition = '0 100%, 0 100%';
      rt.style.backgroundRepeat = 'repeat-x';
    }
    if (rl) {
      rl.style.height = (tpl.heightMm * S) + 'px';
      rl.style.backgroundImage = 'linear-gradient(to bottom, rgba(15,23,42,.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,.18) 1px, transparent 1px)';
      rl.style.backgroundSize = '9px ' + (10 * S) + 'px, 5px ' + (5 * S) + 'px';
      rl.style.backgroundPosition = '100% 0, 100% 0';
      rl.style.backgroundRepeat = 'repeat-y';
    }
    syncZoomUI();
    const cnt = $id('#lsd-count');
    if (cnt) cnt.textContent = faNum((tpl.elements || []).length) + ' عنصر';
    const lc = $id('#lsd-layercount');
    if (lc) lc.textContent = ' (' + faNum((tpl.elements || []).length) + ')';
  }

  function snapshot() {
    return JSON.stringify({ name: tpl.name, widthMm: tpl.widthMm, heightMm: tpl.heightMm, gapMm: tpl.gapMm, elements: tpl.elements });
  }
  function restore(snapStr) {
    const o = JSON.parse(snapStr);
    tpl.name = o.name; tpl.widthMm = o.widthMm; tpl.heightMm = o.heightMm; tpl.gapMm = o.gapMm; tpl.elements = o.elements;
    if (ed.sel && !byId(ed.sel)) ed.sel = null;
    const nm = $id('#lsd-name'); if (nm) nm.value = tpl.name;
    const w = $id('#lsd-w'); if (w) w.value = tpl.widthMm;
    const hh = $id('#lsd-h'); if (hh) hh.value = tpl.heightMm;
    const gp = $id('#lsd-gap'); if (gp) gp.value = tpl.gapMm;
    fitScale(); renderCanvas(); renderProps(); renderLayers(); syncHistBtns(); syncSelInfo();
  }
  function syncHistBtns() {
    const u = $id('#lsd-undo'); const r = $id('#lsd-redo');
    if (u) { u.disabled = !ed.undoStack.length; u.classList.toggle('is-disabled', !ed.undoStack.length); }
    if (r) { r.disabled = !ed.redoStack.length; r.classList.toggle('is-disabled', !ed.redoStack.length); }
  }
  function pushHistory() {
    ed.undoStack.push(snapshot());
    if (ed.undoStack.length > 60) ed.undoStack.shift();
    ed.redoStack = [];
    syncHistBtns();
  }
  async function saveNow(showToast) {
    tpl.name = ($id('#lsd-name') || {}).value ? $id('#lsd-name').value.trim() : tpl.name;
    if (!tpl.name) tpl.name = 'قالب بدون نام';
    await LabelDB.templateSave(tpl);
    const el = $id('#lsd-autosave');
    if (el) el.textContent = 'ذخیره شد: ' + new Date().toLocaleTimeString('fa-IR');
    if (showToast) toast('قالب «' + tpl.name + '» ذخیره شد');
  }
  function autosave() {
    clearTimeout(ed.saveTimer);
    ed.saveTimer = setTimeout(async () => {
      await LabelDB.templateSave(tpl);
      const el = $id('#lsd-autosave');
      if (el) el.textContent = 'ذخیره خودکار: ' + new Date().toLocaleTimeString('fa-IR');
    }, 650);
  }
  function changed(pushHist) {
    if (pushHist) pushHistory();
    renderCanvas();
    renderLayers();
    autosave();
  }
  function syncQuickbar(el) {
    const qb = $id('#lsd-quickbar');
    if (!qb) return;
    qb.classList.toggle('show', !!el);
    const lockBtn = $id('#qb-lock');
    if (lockBtn && el) lockBtn.classList.toggle('active', !!el.locked);
  }
  function setMobilePanel(which) {
    ed.mtab = which;
    const app = rootEl.querySelector('.lsd-app');
    if (app) app.dataset.mtab = which;
    rootEl.querySelectorAll('#lsd-mtabbar [data-mtab]').forEach((b) => b.classList.toggle('active', b.dataset.mtab === which));
  }
  function mobileFocusProps() {
    if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) setMobilePanel('props');
  }
  function syncSelInfo() {
    const el = ed.sel ? byId(ed.sel) : null;
    const si = $id('#lsd-selinfo');
    if (!si) return;
    si.textContent = el
      ? 'انتخاب‌شده: ' + elDisplayName(el) + ' — X:' + faNum(Math.round(el.x * 10) / 10) + ' Y:' + faNum(Math.round(el.y * 10) / 10) + ' ' + faNum(Math.round(el.w * 10) / 10) + '×' + faNum(Math.round(el.h * 10) / 10) + 'mm'
      : 'عنصری انتخاب نشده است';
    syncQuickbar(el);
  }

  /* ---------- پنل لایه‌ها ---------- */
  function layerOrder() {
    return (tpl.elements || []).slice().sort((a, b) => ((b.z || 0) - (a.z || 0)) || String(a.id).localeCompare(String(b.id)));
  }
  function renderLayers() {
    if (!layersEl) return;
    const ord = layerOrder();
    if (!ord.length) { layersEl.innerHTML = '<p class="muted tiny">هنوز عنصری نیست؛ از ابزارهای بالا عنصر اضافه کنید.</p>'; return; }
    layersEl.innerHTML = ord.map((el) => {
      const ic = el.type === 'barcode' ? 'tag' : el.type === 'qr' ? 'grid' : el.type === 'text' ? 'doc' : el.type === 'image' ? 'eye' : 'plus';
      return '<div class="lsd-layer' + (el.id === ed.sel ? ' selected' : '') + '" data-layer-id="' + el.id + '">' +
        icon(ic) +
        '<span class="lsd-layer-name">' + esc(elDisplayName(el)) + '</span>' +
        (el.locked ? '<span class="lsd-layer-lock" title="قفل است">' + icon('lock') + '</span>' : '') +
        '<span class="lsd-layer-btns">' +
          '<button type="button" data-layer-up="' + el.id + '" title="لایه جلوتر">↑</button>' +
          '<button type="button" data-layer-down="' + el.id + '" title="لایه عقب‌تر">↓</button>' +
        '</span></div>';
    }).join('');
    layersEl.querySelectorAll('[data-layer-id]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-layer-up],[data-layer-down]')) return;
        ed.sel = row.dataset.layerId;
        renderCanvas(); renderProps(); renderLayers(); syncSelInfo(); mobileFocusProps();
      });
    });
    const move = (id, dir) => {
      const o = layerOrder();
      const i = o.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= o.length) return;
      pushHistory();
      const ta = o[i].z || 0;
      o[i].z = o[j].z || 0;
      o[j].z = ta;
      changed(false);
    };
    layersEl.querySelectorAll('[data-layer-up]').forEach((b) => b.addEventListener('click', () => move(b.dataset.layerUp, -1)));
    layersEl.querySelectorAll('[data-layer-down]').forEach((b) => b.addEventListener('click', () => move(b.dataset.layerDown, 1)));
  }

  /* ---------- پنل تنظیمات عنصر انتخاب‌شده ---------- */
  function numRow(label, prop, val, step) {
    return '<label class="fld"><span>' + label + '</span><input class="inp lsd-prop" type="number" step="' + (step || 0.5) + '" data-prop="' + prop + '" value="' + val + '"></label>';
  }
  function duplicateSelected() {
    const el = ed.sel ? byId(ed.sel) : null;
    if (!el) return false;
    pushHistory();
    const c = JSON.parse(JSON.stringify(el));
    c.id = 'el' + (++_lsElSeq) + Date.now().toString(36);
    c.x = snap(clamp(c.x + 2, 0, Math.max(0, tpl.widthMm - c.w)));
    c.y = snap(clamp(c.y + 2, 0, Math.max(0, tpl.heightMm - c.h)));
    c.locked = false;
    c.z = Math.max(0, ...(tpl.elements || []).map((e) => e.z || 0)) + 1;
    tpl.elements.push(c);
    ed.sel = c.id;
    changed(false); renderProps(); syncSelInfo();
    return true;
  }
  function deleteSelected() {
    if (!ed.sel) return false;
    pushHistory();
    tpl.elements = tpl.elements.filter((x) => x.id !== ed.sel);
    ed.sel = null;
    changed(false); renderProps(); syncSelInfo();
    return true;
  }
  function alignSelected(mode) {
    const el = byId(ed.sel);
    if (!el || el.locked) return;
    pushHistory();
    if (mode === 'right') el.x = snap(tpl.widthMm - el.w);
    else if (mode === 'center') el.x = snap((tpl.widthMm - el.w) / 2);
    else if (mode === 'left') el.x = 0;
    else if (mode === 'top') el.y = 0;
    else if (mode === 'middle') el.y = snap((tpl.heightMm - el.h) / 2);
    else if (mode === 'bottom') el.y = snap(tpl.heightMm - el.h);
    changed(false); renderProps(); syncSelInfo();
  }
  function renderProps() {
    const el = ed.sel ? byId(ed.sel) : null;
    if (!el) {
      propsEl.innerHTML = '<h4>' + icon('sliders') + ' تنظیمات عنصر</h4><p class="muted small">عنصری انتخاب نشده است. روی هر عنصر روی بوم یا در فهرست لایه‌ها کلیک کنید تا تنظیماتش نمایش داده شود.</p>';
      return;
    }
    let h = '<div class="lsd-props-head"><h4>' + icon('sliders') + ' تنظیمات عنصر</h4>' +
      '<span class="lsd-props-type">' + esc(typeNames[el.type] || el.type) + '</span></div>';
    h += '<div class="lsd-sec-title">موقعیت و اندازه (mm)</div>';
    if (el.type !== 'line') {
      h += '<div class="form-grid lsd-pos">' +
        numRow('X', 'x', el.x) + numRow('Y', 'y', el.y) +
        numRow('عرض', 'w', el.w) +
        (el.type === 'box' ? '' : numRow('ارتفاع', 'h', el.h)) +
        '</div>';
    } else {
      h += '<div class="form-grid lsd-pos">' + numRow('X', 'x', el.x) + numRow('Y', 'y', el.y) + numRow('طول', 'w', el.w) + numRow('ضخامت', 'h', el.h, 0.25) + '</div>';
    }
    h += '<div class="lsd-sec-title">تراز نسبت به برچسب</div><div class="lsd-alignrow">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-align="right">راست</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-align="center">وسط</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-align="left">چپ</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-align="top">بالا</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-align="middle">میانه</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-align="bottom">پایین</button></div>';
    if (el.type === 'text') {
      h += '<div class="lsd-sec-title">متن</div>';
      h += '<label class="fld"><span>متن نمایشی</span><input class="inp lsd-prop" type="text" data-prop="text" value="' + esc(el.text || '') + '"></label>';
    }
    if (el.type === 'field') {
      h += '<div class="lsd-sec-title">منبع داده</div>';
      h += '<label class="fld"><span>فیلد داده</span><select class="inp lsd-prop" data-prop="field">' +
        LS_FIELDS.map((f) => '<option value="' + f.key + '"' + (f.key === el.field ? ' selected' : '') + '>' + f.label + '</option>').join('') + '</select></label>';
      h += '<label class="fld"><span>پیشوند (مثلاً «موجودی:»)</span><input class="inp lsd-prop" type="text" data-prop="prefix" value="' + esc(el.prefix || '') + '"></label>';
    }
    if (el.type === 'text' || el.type === 'field') {
      h += '<div class="lsd-sec-title">قلم و تراز متن</div>';
      h += '<div class="form-grid lsd-pos">' +
        numRow('فونت (pt)', 'fontSize', el.fontSize || 10, 0.5) +
        '<label class="fld"><span>تراز</span><select class="inp lsd-prop" data-prop="align">' +
          ['right', 'center', 'left'].map((a) => '<option value="' + a + '"' + ((el.align || 'right') === a ? ' selected' : '') + '>' + ({ right: 'راست‌چین', center: 'وسط‌چین', left: 'چپ‌چین' })[a] + '</option>').join('') + '</select></label></div>';
      h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="bold"' + (el.bold ? ' checked' : '') + '> پررنگ (Bold)</label>';
    }
    if (el.type === 'barcode') {
      h += '<div class="lsd-sec-title">بارکد</div>';
      h += '<label class="fld"><span>نوع بارکد</span><select class="inp lsd-prop" data-prop="symbology">' +
        LS_SYMBOLOGIES.map((s) => '<option value="' + s + '"' + ((el.symbology || 'CODE128') === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
      h += '<label class="fld"><span>مقدار</span><select class="inp lsd-prop" data-prop="valueMode">' +
        '<option value="code"' + ((el.valueMode || 'code') === 'code' ? ' selected' : '') + '>کد کالا</option>' +
        '<option value="internal"' + (el.valueMode === 'internal' ? ' selected' : '') + '>شناسه داخلی یکتا</option></select></label>';
      h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="showValue"' + (el.showValue === false ? '' : ' checked') + '> نمایش شماره زیر بارکد</label>';
    }
    if (el.type === 'qr') {
      h += '<div class="lsd-sec-title">QR Code</div>';
      h += '<label class="fld"><span>سطح تصحیح خطا</span><select class="inp lsd-prop" data-prop="qrLevel">' +
        LS_QR_LEVELS.map((s) => '<option value="' + s + '"' + ((el.qrLevel || 'M') === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
      h += '<label class="fld"><span>قالب محتوا</span><input class="inp lsd-prop" type="text" dir="ltr" data-prop="qrTemplate" value="' + esc(el.qrTemplate || '{{sku}}') + '"><small class="hint">توکن‌ها: ' + LS_FIELDS.map((f) => '{{' + f.key + '}}').join('، ') + ' و {{barcode}}</small></label>';
    }
    if (el.type === 'box') {
      h += '<div class="lsd-sec-title">کادر</div>';
      h += numRow('ضخامت قاب (mm)', 'borderMm', el.borderMm || 0.5, 0.25);
    }
    if (el.type === 'field' || el.type === 'barcode' || el.type === 'qr') {
      h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="hideIfEmpty"' + (el.hideIfEmpty === false ? '' : ' checked') + '> اگر داده نبود، عنصر چاپ نشود</label>';
    }
    h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="locked"' + (el.locked ? ' checked' : '') + '> قفل عنصر (جابه‌جایی ممنوع)</label>';
    h += '<div class="lsd-sec-title">عملیات</div><div class="lsd-prop-actions">' +
      '<button type="button" class="btn btn-ghost btn-sm" id="lsd-dup">' + icon('plus') + ' تکثیر</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="lsd-front">لایه جلو</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="lsd-back">لایه عقب</button>' +
      '<button type="button" class="btn btn-danger btn-sm" id="lsd-del">' + icon('trash') + ' حذف</button></div>';
    propsEl.innerHTML = h;

    propsEl.querySelectorAll('.lsd-prop').forEach((inp) => {
      const apply = () => {
        if (!inp._histPushed) { pushHistory(); inp._histPushed = true; }
        const prop = inp.dataset.prop;
        if (inp.type === 'checkbox') el[prop] = inp.checked;
        else if (inp.type === 'number') el[prop] = parseFloat(inp.value) || 0;
        else el[prop] = inp.value;
        if (prop === 'x' || prop === 'y') { el.x = clamp(el.x, 0, tpl.widthMm); el.y = clamp(el.y, 0, tpl.heightMm); }
        renderCanvas();
        renderLayers();
        syncSelInfo();
        autosave();
      };
      inp.addEventListener('input', () => apply());
      inp.addEventListener('change', () => { inp._histPushed = false; });
    });
    propsEl.querySelectorAll('[data-align]').forEach((b) => b.addEventListener('click', () => alignSelected(b.dataset.align)));
    const q = (s) => propsEl.querySelector(s);
    const dup = q('#lsd-dup');
    if (dup) dup.addEventListener('click', duplicateSelected);
    const del = q('#lsd-del');
    if (del) del.addEventListener('click', deleteSelected);
    const front = q('#lsd-front');
    if (front) front.addEventListener('click', () => { pushHistory(); el.z = Math.max(0, ...(tpl.elements || []).map((e) => e.z || 0)) + 1; changed(false); });
    const back = q('#lsd-back');
    if (back) back.addEventListener('click', () => { pushHistory(); el.z = Math.min(0, ...(tpl.elements || []).map((e) => e.z || 0)) - 1; changed(false); });
  }

  /* ---------- درگ و تغییر اندازه ---------- */
  let drag = null;
  function cursorMm(e) {
    const r = canvasEl.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: clamp(((e.clientX - r.left) / r.width) * tpl.widthMm, 0, tpl.widthMm),
      y: clamp(((e.clientY - r.top) / r.height) * tpl.heightMm, 0, tpl.heightMm),
    };
  }
  canvasEl.addEventListener('pointermove', (e) => {
    const p = cursorMm(e);
    const c = $id('#lsd-cursor');
    if (p && c) c.textContent = 'مختصات بوم: X ' + faNum(Math.round(p.x * 10) / 10) + ' · Y ' + faNum(Math.round(p.y * 10) / 10) + ' mm';
  });
  let pinching = false;
  const pinchPointers = new Map();
  let pinchState = null;
  function pinchDist() {
    const pts = Array.from(pinchPointers.values());
    return pts.length < 2 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
  canvasEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchPointers.size === 2) { pinching = true; drag = null; pinchState = { d0: pinchDist(), s0: ed.scale }; }
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (!pinchPointers.has(e.pointerId)) return;
    pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinching && pinchState && pinchPointers.size === 2) {
      const d = pinchDist();
      if (d > 0 && pinchState.d0 > 0) { ed.scale = clamp(pinchState.s0 * (d / pinchState.d0), 0.8, 14); renderCanvas(); }
    }
  });
  const pinchEnd = (e) => { pinchPointers.delete(e.pointerId); if (pinchPointers.size < 2) { pinching = false; pinchState = null; } };
  window.addEventListener('pointerup', pinchEnd);
  window.addEventListener('pointercancel', pinchEnd);
  canvasEl.addEventListener('pointerdown', (e) => {
    if (pinching) return;
    const resEl = e.target.closest('[data-resize]');
    const elEl = e.target.closest('[data-el-id]');
    if (resEl && ed.sel) {
      const el = byId(ed.sel);
      if (el && !el.locked) {
        drag = { mode: 'resize', id: el.id, sx: e.clientX, sy: e.clientY, sw: el.w, sh: el.h, moved: false, preSnap: snapshot() };
        e.preventDefault();
      }
      return;
    }
    if (elEl) {
      const el = byId(elEl.dataset.elId);
      if (!el) return;
      ed.sel = el.id;
      renderCanvas(); renderProps(); renderLayers(); syncSelInfo(); mobileFocusProps();
      if (!el.locked) {
        drag = { mode: 'move', id: el.id, sx: e.clientX, sy: e.clientY, ox: el.x, oy: el.y, moved: false, preSnap: snapshot() };
        e.preventDefault();
      }
    } else {
      ed.sel = null;
      renderCanvas(); renderProps(); renderLayers(); syncSelInfo();
    }
  });
  canvasEl.addEventListener('dblclick', (e) => {
    const elEl = e.target.closest('[data-el-id]');
    if (!elEl) return;
    const inp = propsEl.querySelector('input[data-prop="text"], input[data-prop="x"]');
    if (inp) { inp.focus(); inp.select(); }
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!rootEl.isConnected) { drag = null; return; }
    const el = byId(drag.id);
    if (!el) { drag = null; return; }
    const dxMm = (e.clientX - drag.sx) / ed.scale;
    const dyMm = (e.clientY - drag.sy) / ed.scale;
    if (Math.abs(dxMm) > 0.05 || Math.abs(dyMm) > 0.05) drag.moved = true;
    if (drag.mode === 'move') {
      el.x = snap(clamp(drag.ox + dxMm, 0, Math.max(0, tpl.widthMm - el.w)));
      el.y = snap(clamp(drag.oy + dyMm, 0, Math.max(0, tpl.heightMm - el.h)));
    } else {
      el.w = snap(clamp(drag.sw + dxMm, 2, Math.max(2, tpl.widthMm - el.x)));
      el.h = snap(clamp(drag.sh + dyMm, 1, Math.max(1, tpl.heightMm - el.y)));
    }
    renderCanvas();
    syncSelInfo();
    propsEl.querySelectorAll('.lsd-prop').forEach((inp) => {
      const p = inp.dataset.prop;
      if (p === 'x' || p === 'y' || p === 'w' || p === 'h') inp.value = el[p];
    });
  });
  window.addEventListener('pointerup', () => {
    if (drag && drag.moved) {
      ed.undoStack.push(drag.preSnap);
      if (ed.undoStack.length > 60) ed.undoStack.shift();
      ed.redoStack = [];
      syncHistBtns();
      autosave();
    }
    drag = null;
  });

  /* ---------- افزودن عنصر ---------- */
  function addElement(type) {
    pushHistory();
    const n = (tpl.elements || []).length;
    const off = (n % 5) * 3;
    const cx = clamp(4 + off, 0, Math.max(0, tpl.widthMm - 20));
    const cy = clamp(4 + off, 0, Math.max(0, tpl.heightMm - 10));
    const maxZ = Math.max(0, ...(tpl.elements || []).map((e) => e.z || 0)) + 1;
    let el = null;
    if (type === 'text') el = lsEl('text', cx, cy, 30, 6, { text: 'متن جدید', fontSize: 12, bold: false, align: 'right', z: maxZ });
    else if (type === 'field') {
      const fk = ($id('#lsd-fieldpick') || {}).value || 'product_name';
      el = lsEl('field', cx, cy, 34, 6, { field: fk, fontSize: 11, bold: false, align: 'right', prefix: '', z: maxZ });
    } else if (type === 'barcode') el = lsEl('barcode', clamp(tpl.widthMm / 2 - 18, 0, tpl.widthMm), clamp(tpl.heightMm - 16, 0, tpl.heightMm), 36, 13, { symbology: 'CODE128', showValue: true, valueMode: 'code', z: maxZ });
    else if (type === 'qr') el = lsEl('qr', clamp(tpl.widthMm - 20, 0, tpl.widthMm), 3, 16, 16, { qrLevel: 'M', qrTemplate: '{{sku}}', valueMode: 'code', z: maxZ });
    else if (type === 'line') el = lsEl('line', 3, clamp(tpl.heightMm / 2, 0, tpl.heightMm), Math.max(10, tpl.widthMm - 6), 0.6, { z: maxZ });
    else if (type === 'box') el = lsEl('box', 2, 2, Math.max(10, tpl.widthMm - 4), Math.max(8, tpl.heightMm - 4), { borderMm: 0.5, z: maxZ });
    else if (type === 'image') el = lsEl('image', clamp(tpl.widthMm - 22, 0, tpl.widthMm), 2, 18, 12, { z: maxZ });
    if (!el) return;
    tpl.elements.push(el);
    ed.sel = el.id;
    changed(false); renderProps(); syncSelInfo(); mobileFocusProps();
  }
  rootEl.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addElement(b.dataset.add)));

  /* ---------- نوار ابزار: زوم/چفت/شبکه/ذخیره ---------- */
  const setScale = (v) => { ed.scale = clamp(v, 0.8, 14); renderCanvas(); };
  $id('#lsd-zoomin').addEventListener('click', () => setScale(ed.scale * 1.25));
  $id('#lsd-zoomout').addEventListener('click', () => setScale(ed.scale / 1.25));
  $id('#lsd-fit').addEventListener('click', () => { fitScale(); renderCanvas(); });
  $id('#lsd-zoompct').addEventListener('change', (e) => {
    const v = parseFloat(e.target.value);
    if (v > 0) setScale((v / 100) * LS_MM);
  });
  $id('#lsd-snap').addEventListener('click', (e) => {
    ed.snap = !ed.snap;
    e.currentTarget.classList.toggle('active', ed.snap);
    toast(ed.snap ? 'چفت شبکه ۰٫۵ میلی‌متری فعال شد' : 'چفت شبکه خاموش شد (دقت ۰٫۱ میلی‌متر)');
  });
  $id('#lsd-grid').addEventListener('click', (e) => {
    ed.grid = !ed.grid;
    e.currentTarget.classList.toggle('active', ed.grid);
    renderCanvas();
  });
  $id('#lsd-save').addEventListener('click', () => saveNow(true));
  $id('#lsd-sample').addEventListener('change', (e) => { ed.sampleProductId = e.target.value; renderCanvas(); });
  rootEl.querySelectorAll('#lsd-mtabbar [data-mtab]').forEach((b) => b.addEventListener('click', () => setMobilePanel(b.dataset.mtab)));
  const qb = (id) => $id('#' + id);
  if (qb('qb-dup')) qb('qb-dup').addEventListener('click', duplicateSelected);
  if (qb('qb-del')) qb('qb-del').addEventListener('click', deleteSelected);
  if (qb('qb-center')) qb('qb-center').addEventListener('click', () => alignSelected('center'));
  if (qb('qb-front')) qb('qb-front').addEventListener('click', () => { const el = byId(ed.sel); if (el) { pushHistory(); el.z = Math.max(0, ...(tpl.elements || []).map((e) => e.z || 0)) + 1; changed(false); } });
  if (qb('qb-back')) qb('qb-back').addEventListener('click', () => { const el = byId(ed.sel); if (el) { pushHistory(); el.z = Math.min(0, ...(tpl.elements || []).map((e) => e.z || 0)) - 1; changed(false); } });
  if (qb('qb-lock')) qb('qb-lock').addEventListener('click', () => { const el = byId(ed.sel); if (el) { pushHistory(); el.locked = !el.locked; changed(false); renderProps(); syncSelInfo(); } });

  /* ---------- هدر سند: نام/ابعاد ---------- */
  $id('#lsd-name').addEventListener('input', (e) => {
    if (!e.target._histPushed) { pushHistory(); e.target._histPushed = true; }
    tpl.name = e.target.value; autosave();
  });
  $id('#lsd-name').addEventListener('change', (e) => { e.target._histPushed = false; });
  $id('#lsd-size').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === 'custom') return;
    const [w, h] = v.split('x').map(Number);
    pushHistory();
    tpl.widthMm = w; tpl.heightMm = h;
    $id('#lsd-w').value = w; $id('#lsd-h').value = h;
    fitScale(); changed(false);
  });
  [['#lsd-w', 'widthMm'], ['#lsd-h', 'heightMm'], ['#lsd-gap', 'gapMm']].forEach(([sel, prop]) => {
    $id(sel).addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      if (!(v > 0)) return;
      if (!e.target._histPushed) { pushHistory(); e.target._histPushed = true; }
      tpl[prop] = v; fitScale(); renderCanvas(); autosave();
    });
    $id(sel).addEventListener('change', (e) => { e.target._histPushed = false; });
  });

  /* ---------- Undo/Redo و میانبرهای محیط ---------- */
  const doUndo = () => { if (!ed.undoStack.length) return; ed.redoStack.push(snapshot()); restore(ed.undoStack.pop()); autosave(); };
  const doRedo = () => { if (!ed.redoStack.length) return; ed.undoStack.push(snapshot()); restore(ed.redoStack.pop()); autosave(); };
  $id('#lsd-undo').addEventListener('click', doUndo);
  $id('#lsd-redo').addEventListener('click', doRedo);
  const inField = (e) => {
    const t = e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  };
  document.addEventListener('keydown', (e) => {
    if (!rootEl.isConnected) return;
    if (e.target !== document.body && !rootEl.contains(e.target)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault(); e.stopPropagation();
      saveNow(true);
      return;
    }
    if (inField(e)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
    else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); doRedo(); }
    else if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelected(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && ed.sel) { e.preventDefault(); deleteSelected(); }
    else if (e.key === 'Escape' && ed.sel) { ed.sel = null; renderCanvas(); renderProps(); renderLayers(); syncSelInfo(); }
    else if (ed.sel && e.key.indexOf('Arrow') === 0) {
      const step = (ed.snap ? 0.5 : 0.1) * (e.shiftKey ? 10 : 1);
      const el = byId(ed.sel);
      if (!el || el.locked) return;
      e.preventDefault();
      pushHistory();
      if (e.key === 'ArrowLeft') el.x = snap(clamp(el.x - step, 0, Math.max(0, tpl.widthMm - el.w)));
      else if (e.key === 'ArrowRight') el.x = snap(clamp(el.x + step, 0, Math.max(0, tpl.widthMm - el.w)));
      else if (e.key === 'ArrowUp') el.y = snap(clamp(el.y - step, 0, Math.max(0, tpl.heightMm - el.h)));
      else if (e.key === 'ArrowDown') el.y = snap(clamp(el.y + step, 0, Math.max(0, tpl.heightMm - el.h)));
      changed(false); renderProps(); syncSelInfo();
    }
  }, true);

  fitScale();
  renderCanvas();
  renderProps();
  renderLayers();
  syncHistBtns();
  syncSelInfo();
  return ed;
}
