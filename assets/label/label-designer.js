/* ================= SAREN Label Studio — Designer =================
   ویرایشگر WYSIWYG با مقیاس میلی‌متری: درگ، تغییر اندازه، قفل، کپی/حذف،
   لایه‌بندی (z-order)، Undo/Redo، ذخیره خودکار در IndexedDB.
   مختصات عناصر همیشه میلی‌متر است؛ مقیاس نمایش فقط لایه نمایش است. */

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
  };
  window.LSDesigner = ed; // دسترسی تست/دیباگ

  const snap = (v) => Math.round(v * 2) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const byId = (id) => (tpl.elements || []).find((e) => e.id === id) || null;
  const sampleCtx = () => {
    const p = ed.sampleProductId ? findProduct(ed.sampleProductId) : null;
    return lsSampleCtx(p);
  };

  rootEl.innerHTML =
    '<div class="lsd-head card">' +
      '<label class="fld grow"><span>نام قالب</span><input id="lsd-name" class="inp" value="' + esc(tpl.name) + '"></label>' +
      '<label class="fld"><span>اندازه آماده</span><select id="lsd-size" class="inp">' +
        LS_SIZES.map((s) => '<option value="' + s[0] + 'x' + s[1] + '"' + (s[0] === tpl.widthMm && s[1] === tpl.heightMm ? ' selected' : '') + '>' + faNum(s[0]) + '×' + faNum(s[1]) + ' میلی‌متر</option>').join('') +
        '<option value="custom">سفارشی…</option></select></label>' +
      '<label class="fld lsd-dim"><span>عرض (mm)</span><input id="lsd-w" class="inp" type="number" min="10" max="300" step="1" value="' + tpl.widthMm + '"></label>' +
      '<label class="fld lsd-dim"><span>ارتفاع (mm)</span><input id="lsd-h" class="inp" type="number" min="10" max="300" step="1" value="' + tpl.heightMm + '"></label>' +
      '<label class="fld lsd-dim"><span>فاصله (mm)</span><input id="lsd-gap" class="inp" type="number" min="0" max="20" step="0.5" value="' + (tpl.gapMm || 2) + '"></label>' +
      '<label class="fld grow"><span>پیش‌نمایش با کالا</span><select id="lsd-sample" class="inp"><option value="">نمونهٔ پیش‌فرض</option>' +
        state.products.map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' (' + esc(p.code) + ')</option>').join('') + '</select></label>' +
      '<div class="lsd-head-btns">' +
        '<button type="button" class="icon-btn" id="lsd-undo" title="برگردان (Ctrl+Z)">' + icon('refresh') + '</button>' +
        '<button type="button" class="icon-btn" id="lsd-redo" title="ازنو (Ctrl+Y)">' + icon('check') + '</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="lsd-save">' + icon('save') + ' ذخیره قالب</button>' +
      '</div>' +
      '<span class="muted tiny lsd-autosave" id="lsd-autosave"></span>' +
    '</div>' +
    '<div class="lsd-body">' +
      '<div class="lsd-tools card">' +
        '<h4>افزودن عنصر</h4>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="text">' + icon('plus') + ' متن</button>' +
        '<label class="fld"><span>فیلد اطلاعات کالا</span><select id="lsd-fieldpick" class="inp">' + LS_FIELDS.map((f) => '<option value="' + f.key + '">' + f.label + '</option>').join('') + '</select></label>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="field">' + icon('plus') + ' فیلد کالا</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="barcode">' + icon('tag') + ' بارکد</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="qr">' + icon('grid') + ' QR Code</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="line">' + icon('plus') + ' خط</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="box">' + icon('plus') + ' کادر</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="image">' + icon('plus') + ' لوگوی فروشگاه</button>' +
        '<hr class="lsd-hr">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="lsd-fit">' + icon('eye') + ' تناسب با صفحه</button>' +
        '<p class="muted tiny">راهنما: برای جابه‌جایی عنصر را بکشید؛ برای تغییر اندازه دستگیرهٔ گوشه را بکشید. مقادیر دقیق میلی‌متری در پنل تنظیمات وارد می‌شود.</p>' +
      '</div>' +
      '<div class="lsd-canvas-wrap card"><div class="lsd-canvas-scroll" id="lsd-scroll"><div class="lsd-sizer" id="lsd-sizer"><div class="lsd-canvas" id="lsd-canvas"></div></div></div>' +
        '<div class="lsd-scalebar"><span id="lsd-sizelabel"></span></div></div>' +
      '<div class="lsd-props card" id="lsd-props"><p class="muted small">عنصری انتخاب نشده است. روی هر عنصر روی بوم کلیک کنید تا تنظیماتش نمایش داده شود.</p></div>' +
    '</div>';

  const $id = (s) => rootEl.querySelector(s);
  const canvasEl = $id('#lsd-canvas');
  const sizerEl = $id('#lsd-sizer');
  const propsEl = $id('#lsd-props');

  function fitScale() {
    const wrap = $id('#lsd-scroll');
    const availW = Math.max(200, (wrap ? wrap.clientWidth : 600) - 32);
    ed.scale = clamp(availW / tpl.widthMm, 1.2, 9);
  }

  function renderCanvas() {
    const S = ed.scale;
    sizerEl.style.width = (tpl.widthMm * S) + 'px';
    sizerEl.style.height = (tpl.heightMm * S) + 'px';
    sizerEl.style.backgroundSize = (5 * S) + 'px ' + (5 * S) + 'px';
    canvasEl.style.width = tpl.widthMm + 'mm';
    canvasEl.style.height = tpl.heightMm + 'mm';
    canvasEl.style.transform = 'scale(' + (S / LS_MM) + ')';
    canvasEl.innerHTML = lsRenderElementsHTML(tpl, sampleCtx(), { designer: true, selectedId: ed.sel });
    lsDrawBarcodes(canvasEl);
    const lb = $id('#lsd-sizelabel');
    if (lb) lb.textContent = 'ابعاد بوم: ' + faNum(tpl.widthMm) + ' × ' + faNum(tpl.heightMm) + ' میلی‌متر — مقیاس نمایش ' + faNum(Math.round(S * 10) / 10) + 'px/mm';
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
    fitScale(); renderCanvas(); renderProps();
  }
  function pushHistory() {
    ed.undoStack.push(snapshot());
    if (ed.undoStack.length > 60) ed.undoStack.shift();
    ed.redoStack = [];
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
    autosave();
  }

  /* ---------- پنل تنظیمات عنصر انتخاب‌شده ---------- */
  function numRow(label, prop, val, step) {
    return '<label class="fld"><span>' + label + '</span><input class="inp lsd-prop" type="number" step="' + (step || 0.5) + '" data-prop="' + prop + '" value="' + val + '"></label>';
  }
  function renderProps() {
    const el = ed.sel ? byId(ed.sel) : null;
    if (!el) {
      propsEl.innerHTML = '<p class="muted small">عنصری انتخاب نشده است. روی هر عنصر روی بوم کلیک کنید تا تنظیماتش نمایش داده شود.</p>';
      return;
    }
    const typeNames = { text: 'متن', field: 'فیلد کالا', barcode: 'بارکد', qr: 'QR Code', line: 'خط', box: 'کادر', image: 'تصویر' };
    let h = '<div class="lsd-props-head"><strong>' + (typeNames[el.type] || el.type) + '</strong>' +
      '<button type="button" class="icon-btn' + (el.locked ? ' active' : '') + '" id="lsd-lock" title="قفل/بازکردن عنصر">' + icon(el.locked ? 'lock' : 'eye') + '</button></div>';
    if (el.type !== 'line') {
      h += '<div class="form-grid lsd-pos">' +
        numRow('X (mm)', 'x', el.x) + numRow('Y (mm)', 'y', el.y) +
        numRow('عرض (mm)', 'w', el.w) +
        (el.type === 'box' ? '' : numRow('ارتفاع (mm)', 'h', el.h)) +
        '</div>';
    } else {
      h += '<div class="form-grid lsd-pos">' + numRow('X (mm)', 'x', el.x) + numRow('Y (mm)', 'y', el.y) + numRow('طول (mm)', 'w', el.w) + numRow('ضخامت (mm)', 'h', el.h, 0.25) + '</div>';
    }
    if (el.type === 'text') {
      h += '<label class="fld"><span>متن</span><input class="inp lsd-prop" type="text" data-prop="text" value="' + esc(el.text || '') + '"></label>';
    }
    if (el.type === 'field') {
      h += '<label class="fld"><span>فیلد داده</span><select class="inp lsd-prop" data-prop="field">' +
        LS_FIELDS.map((f) => '<option value="' + f.key + '"' + (f.key === el.field ? ' selected' : '') + '>' + f.label + '</option>').join('') + '</select></label>';
      h += '<label class="fld"><span>پیشوند (مثلاً «موجودی:»)</span><input class="inp lsd-prop" type="text" data-prop="prefix" value="' + esc(el.prefix || '') + '"></label>';
    }
    if (el.type === 'text' || el.type === 'field') {
      h += '<div class="form-grid lsd-pos">' +
        numRow('فونت (pt)', 'fontSize', el.fontSize || 10, 0.5) +
        '<label class="fld"><span>تراز</span><select class="inp lsd-prop" data-prop="align">' +
          ['right', 'center', 'left'].map((a) => '<option value="' + a + '"' + ((el.align || 'right') === a ? ' selected' : '') + '>' + ({ right: 'راست‌چین', center: 'وسط‌چین', left: 'چپ‌چین' })[a] + '</option>').join('') + '</select></label></div>';
      h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="bold"' + (el.bold ? ' checked' : '') + '> پررنگ (Bold)</label>';
    }
    if (el.type === 'barcode') {
      h += '<label class="fld"><span>نوع بارکد</span><select class="inp lsd-prop" data-prop="symbology">' +
        LS_SYMBOLOGIES.map((s) => '<option value="' + s + '"' + ((el.symbology || 'CODE128') === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
      h += '<label class="fld"><span>مقدار</span><select class="inp lsd-prop" data-prop="valueMode">' +
        '<option value="code"' + ((el.valueMode || 'code') === 'code' ? ' selected' : '') + '>کد کالا</option>' +
        '<option value="internal"' + (el.valueMode === 'internal' ? ' selected' : '') + '>شناسه داخلی یکتا</option></select></label>';
      h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="showValue"' + (el.showValue === false ? '' : ' checked') + '> نمایش شماره زیر بارکد</label>';
    }
    if (el.type === 'qr') {
      h += '<label class="fld"><span>سطح تصحیح خطا</span><select class="inp lsd-prop" data-prop="qrLevel">' +
        LS_QR_LEVELS.map((s) => '<option value="' + s + '"' + ((el.qrLevel || 'M') === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
      h += '<label class="fld"><span>قالب محتوا</span><input class="inp lsd-prop" type="text" dir="ltr" data-prop="qrTemplate" value="' + esc(el.qrTemplate || '{{sku}}') + '"><small class="hint">توکن‌ها: ' + LS_FIELDS.map((f) => '{{' + f.key + '}}').join('، ') + ' و {{barcode}}</small></label>';
    }
    if (el.type === 'box') {
      h += numRow('ضخامت قاب (mm)', 'borderMm', el.borderMm || 0.5, 0.25);
    }
    if (el.type === 'field' || el.type === 'barcode' || el.type === 'qr') {
      h += '<label class="check-row"><input type="checkbox" class="lsd-prop" data-prop="hideIfEmpty"' + (el.hideIfEmpty === false ? '' : ' checked') + '> اگر داده نبود، عنصر چاپ نشود</label>';
    }
    h += '<div class="lsd-prop-actions">' +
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
        autosave();
        if (hist) pushHistory();
      };
      inp.addEventListener('input', () => apply());
      inp.addEventListener('change', () => { inp._histPushed = false; });
    });
    const q = (s) => propsEl.querySelector(s);
    const lockBtn = q('#lsd-lock');
    if (lockBtn) lockBtn.addEventListener('click', () => { pushHistory(); el.locked = !el.locked; changed(false); renderProps(); });
    const dup = q('#lsd-dup');
    if (dup) dup.addEventListener('click', () => {
      pushHistory();
      const c = lsCloneTemplate(el);
      c.id = 'el' + (++_lsElSeq) + Date.now().toString(36);
      c.x = snap(c.x + 2); c.y = snap(c.y + 2); c.locked = false;
      const maxZ = Math.max(0, ...(tpl.elements || []).map((e) => e.z || 0));
      c.z = maxZ + 1;
      tpl.elements.push(c);
      ed.sel = c.id;
      changed(false); renderProps();
    });
    const del = q('#lsd-del');
    if (del) del.addEventListener('click', () => {
      pushHistory();
      tpl.elements = tpl.elements.filter((e) => e.id !== el.id);
      ed.sel = null;
      changed(false); renderProps();
    });
    const front = q('#lsd-front');
    if (front) front.addEventListener('click', () => { pushHistory(); el.z = Math.max(0, ...(tpl.elements || []).map((e) => e.z || 0)) + 1; changed(false); });
    const back = q('#lsd-back');
    if (back) back.addEventListener('click', () => { pushHistory(); el.z = Math.min(0, ...(tpl.elements || []).map((e) => e.z || 0)) - 1; changed(false); });
  }

  /* ---------- درگ و تغییر اندازه ---------- */
  let drag = null;
  canvasEl.addEventListener('pointerdown', (e) => {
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
      renderCanvas(); renderProps();
      if (!el.locked) {
        drag = { mode: 'move', id: el.id, sx: e.clientX, sy: e.clientY, ox: el.x, oy: el.y, moved: false, preSnap: snapshot() };
        e.preventDefault();
      }
    } else {
      ed.sel = null;
      renderCanvas(); renderProps();
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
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
    // به‌روز نگه‌داشتن ورودی‌های موقعیت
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
    changed(false); renderProps();
  }
  rootEl.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addElement(b.dataset.add)));

  /* ---------- هدر: نام/ابعاد/ذخیره/undo ---------- */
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
  $id('#lsd-sample').addEventListener('change', (e) => { ed.sampleProductId = e.target.value; renderCanvas(); });
  $id('#lsd-fit').addEventListener('click', () => { fitScale(); renderCanvas(); });
  $id('#lsd-save').addEventListener('click', async () => {
    tpl.name = $id('#lsd-name').value.trim() || 'قالب بدون نام';
    await LabelDB.templateSave(tpl);
    toast('قالب «' + tpl.name + '» ذخیره شد');
  });
  const doUndo = () => { if (!ed.undoStack.length) return; ed.redoStack.push(snapshot()); restore(ed.undoStack.pop()); autosave(); };
  const doRedo = () => { if (!ed.redoStack.length) return; ed.undoStack.push(snapshot()); restore(ed.redoStack.pop()); autosave(); };
  $id('#lsd-undo').addEventListener('click', doUndo);
  $id('#lsd-redo').addEventListener('click', doRedo);
  rootEl.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); doRedo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && tag !== 'input' && tag !== 'textarea' && tag !== 'select' && ed.sel) {
      pushHistory();
      tpl.elements = tpl.elements.filter((x) => x.id !== ed.sel);
      ed.sel = null;
      changed(false); renderProps();
    }
  });

  fitScale();
  renderCanvas();
  renderProps();
  return ed;
}
