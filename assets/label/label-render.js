/* ================= SAREN Label Studio — رندر برچسب =================
   تبدیل قالب (مختصات میلی‌متری) + بافت داده واقعی به HTML دقیق چاپی.
   بارکد با JsBarcode (استاندارد و قابل اسکن) و QR با qrcode-generator (UTF-8) رسم می‌شود. */

function lsMakeQr(content, level) {
  const mk = (tn) => { const qr = qrcode(tn, level || 'M'); qr.addData(String(content == null ? '' : content)); qr.make(); return qr; };
  try { return mk(0); } catch (e) { /* نوع خودکار پشتیبانی نشد: کوچک‌ترین نوع جاگیرنده */ }
  for (let tn = 1; tn <= 40; tn++) { try { return mk(tn); } catch (e) { /* بزرگ‌تر امتحان شود */ } }
  throw new Error('محتوای QR بیش از ظرفیت است');
}

function lsQrSvg(content, level) {
  const qr = lsMakeQr(content, level || 'M');
  let svg = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  svg = svg.replace('<svg', '<svg style="width:100%;height:100%;display:block" preserveAspectRatio="none"');
  return svg;
}

function lsElPosStyle(el) {
  return 'position:absolute;left:' + el.x + 'mm;top:' + el.y + 'mm;width:' + el.w + 'mm;height:' + el.h + 'mm;';
}

function lsRenderElementsHTML(tpl, ctx, opts) {
  opts = opts || {};
  const warnings = opts.warnings || null;
  const sorted = (tpl.elements || []).slice().sort((a, b) => (a.z || 0) - (b.z || 0));
  let h = '';
  sorted.forEach((el) => {
    const wrapCls = 'ls-el' + (opts.designer ? ' ls-el-des' : '') + (opts.designer && opts.selectedId === el.id ? ' selected' : '') + (el.locked ? ' locked' : '');
    const wrapAttrs = opts.designer ? ' data-el-id="' + el.id + '"' : '';
    const handle = opts.designer && opts.selectedId === el.id && !el.locked ? '<span class="ls-resize" data-resize="1"></span>' : '';
    if (el.type === 'text' || el.type === 'field') {
      let value = '';
      if (el.type === 'text') value = lsElementText(el, ctx);
      else {
        const raw = lsResolveField(el.field, ctx);
        if (!raw && el.hideIfEmpty !== false) {
          if (!opts.designer) return;
          value = '';
        } else value = (el.prefix || '') + raw;
      }
      const fs = el.fontSize || 10;
      const fw = el.bold ? '700' : '400';
      const align = el.align === 'center' ? 'center' : (el.align === 'left' ? 'left' : 'right');
      const emptyPh = opts.designer && (!value || !String(value).trim());
      const shown = emptyPh ? ('‹' + (el.type === 'field' ? lsFieldLabel(el.field) : 'متن') + '›') : esc(value);
      h += '<div class="' + wrapCls + (emptyPh ? ' ls-el-empty' : '') + '"' + wrapAttrs + ' style="' + lsElPosStyle(el) + 'font-size:' + fs + 'pt;font-weight:' + fw + ';text-align:' + align + ';">' + shown + handle + '</div>';
    } else if (el.type === 'barcode') {
      const val = el.valueMode === 'internal' ? lsBarcodeValue(ctx.product, 'internal') : lsBarcodeValue(ctx.product, 'code');
      const chk = lsValidateBarcode(el.symbology || 'CODE128', val);
      if (!chk.ok) {
        if (warnings) warnings.push(chk.msg);
        if (opts.designer) h += '<div class="' + wrapCls + ' ls-el-bad" data-el-id="' + el.id + '" style="' + lsElPosStyle(el) + '"><span class="ls-el-badtx">بارکد نامعتبر</span>' + handle + '</div>';
        return;
      }
      h += '<div class="' + wrapCls + '"' + wrapAttrs + ' style="' + lsElPosStyle(el) + '"><svg class="ls-barcode" data-sym="' + esc(el.symbology || 'CODE128') + '" data-val="' + esc(chk.value) + '" data-show="' + (el.showValue === false ? '0' : '1') + '" data-hmm="' + el.h + '" data-wmm="' + el.w + '"></svg>' + handle + '</div>';
    } else if (el.type === 'qr') {
      let inner = '';
      try {
        const content = lsQrContent(el, ctx);
        inner = content ? lsQrSvg(content, el.qrLevel || 'M') : '';
        if (!content && warnings && el.hideIfEmpty !== false) warnings.push('محتوای QR خالی است و حذف شد');
      } catch (e) {
        if (warnings) warnings.push('QR: ' + e.message);
        inner = opts.designer ? '<span class="ls-el-badtx">QR بیش از ظرفیت</span>' : '';
      }
      if (!inner && !opts.designer) return;
      h += '<div class="' + wrapCls + '"' + wrapAttrs + ' style="' + lsElPosStyle(el) + '">' + inner + handle + '</div>';
    } else if (el.type === 'line') {
      h += '<div class="' + wrapCls + '"' + wrapAttrs + ' style="' + lsElPosStyle(el) + '"><div style="width:100%;height:' + Math.max(el.h, 0.3) + 'mm;background:#000;"></div>' + handle + '</div>';
    } else if (el.type === 'box') {
      h += '<div class="' + wrapCls + '"' + wrapAttrs + ' style="' + lsElPosStyle(el) + 'border:' + ((el.borderMm || 0.5)) + 'mm solid #000;box-sizing:border-box;">' + handle + '</div>';
    } else if (el.type === 'image') {
      const src = (state.shop && state.shop.logoData) || 'assets/logo-saren.jpg';
      h += '<div class="' + wrapCls + '"' + wrapAttrs + ' style="' + lsElPosStyle(el) + '"><img class="ls-el-img" src="' + esc(src) + '" alt=""></div>';
    }
  });
  return h;
}

function lsRenderLabelHTML(tpl, ctx, opts) {
  opts = opts || {};
  return '<div class="ls-label" style="width:' + tpl.widthMm + 'mm;height:' + tpl.heightMm + 'mm;">' + lsRenderElementsHTML(tpl, ctx, opts) + '</div>';
}

/* رسم بارکدهای SVG داخل یک ریشه DOM (پس از درج در صفحه) */
function lsDrawBarcodes(root) {
  if (!root || typeof JsBarcode === 'undefined') return;
  root.querySelectorAll('svg.ls-barcode').forEach((svg) => {
    const sym = svg.dataset.sym || 'CODE128';
    const val = svg.dataset.val || '';
    const show = svg.dataset.show === '1';
    const hMm = parseFloat(svg.dataset.hmm || '12') || 12;
    try {
      JsBarcode(svg, val, {
        format: sym,
        width: 2,
        height: Math.max(12, Math.round(hMm * LS_MM * (show ? 0.76 : 1))),
        displayValue: show,
        fontSize: Math.max(9, Math.round(hMm * LS_MM * 0.17)),
        margin: 0,
        lineColor: '#000000',
        background: '#ffffff',
      });
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.style.width = '100%';
      svg.style.height = '100%';
      svg.style.display = 'block';
    } catch (e) {
      svg.innerHTML = '';
    }
  });
}

/* بافت نمونه برای پیش‌نمایش (اولین کالا یا ساختار خالی) */
function lsSampleCtx(product) {
  const p = product || state.products[0] || null;
  if (!p) return { product: { name: '', code: '', salePrice: 0, unit: '', category: '', batches: [] }, batch: null, stock: 0, cartonNumber: 1, totalCartons: 1, qtyInCarton: null, customer: null };
  return lsBuildCtx(p, { cartonNumber: 1, totalCartons: 12, qtyInCarton: 10 });
}

function lsShopLogoSrc() {
  return (state.shop && state.shop.logoData) || 'assets/logo-saren.jpg';
}
