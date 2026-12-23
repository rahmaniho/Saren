/* ================= SAREN Label Studio — موتور چاپ =================
   مسیرها: چاپ مرورگر با ابعاد دقیق میلی‌متری (رول لیبل یا برگه A4)، فایل دستور پرینتر
   (TSPL/ZPL/EPL)، ارسال مستقیم WebUSB (در صورت پشتیبانی مرورگر) و پل محلی (Local Print Bridge).
   نکته: فونت داخلی بیشتر چاپگرهای حرارتی فارسی ندارد؛ متن فارسی در مسیر پروتکل ممکن است
   روی نمایشگر چاپگر درست رندر نشود — برای متن فارسی مسیر مرورگر/PDF مسیر مطمئن است. */

function lsDots(mm, dpi) { return Math.round(mm * (dpi || 203) / 25.4); }
function lsEscapeQ(s) { return String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }
function lsHasArabic(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }

function lsTsplFont(fs) {
  fs = fs || 10;
  if (fs <= 7) return ['1', 1, 1];
  if (fs <= 11) return ['2', 1, 1];
  if (fs <= 15) return ['3', 1, 1];
  if (fs <= 20) return ['4', 1, 1];
  return ['5', 2, 2];
}

/* ساخت برنامه پرینتر برای یک لیبل (بدون CLS/PRINT) */
function lsProtocolLabel(tpl, ctx, printer, proto, warnings) {
  const dpi = printer.dpi || 203;
  const D = (mm) => lsDots(mm, dpi);
  const wDots = D(tpl.widthMm), hDots = D(tpl.heightMm);
  const lines = [];
  const sorted = (tpl.elements || []).slice().sort((a, b) => (a.z || 0) - (b.z || 0));
  const textOf = (el) => {
    if (el.type === 'text') return el.text || '';
    const raw = lsResolveField(el.field, ctx);
    if (!raw && el.hideIfEmpty !== false) return '';
    return (el.prefix || '') + raw;
  };
  if (proto === 'tspl') {
    lines.push('SIZE ' + tpl.widthMm + ' mm,' + tpl.heightMm + ' mm');
    if (printer.gapType === 'blackmark') lines.push('BLINE ' + (printer.gapMm || 2) + ' mm,0 mm');
    else if (printer.gapType === 'continuous') lines.push('GAP 0 mm,0 mm');
    else lines.push('GAP ' + (printer.gapMm || 2) + ' mm,0 mm');
    lines.push('DIRECTION 1');
    lines.push('CLS');
    sorted.forEach((el) => {
      const x = D(el.x), y = D(el.y);
      if (el.type === 'text' || el.type === 'field') {
        const t = textOf(el); if (!t) return;
        const f = lsTsplFont(el.fontSize || 10);
        lines.push('TEXT ' + x + ',' + y + ',"' + f[0] + '",0,' + f[1] + ',' + f[2] + ',"' + lsEscapeQ(t) + '"');
      } else if (el.type === 'barcode') {
        const val = el.valueMode === 'internal' ? lsBarcodeValue(ctx.product, 'internal') : lsBarcodeValue(ctx.product, 'code');
        const chk = lsValidateBarcode(el.symbology || 'CODE128', val);
        if (!chk.ok) { warnings.push(chk.msg); return; }
        const typeMap = { CODE128: '128', CODE39: '39', EAN13: 'EAN13', EAN8: 'EAN8' };
        lines.push('BARCODE ' + x + ',' + y + ',"' + (typeMap[el.symbology] || '128') + '",' + D(el.h) + ',' + (el.showValue === false ? '0' : '1') + ',0,2,2,"' + lsEscapeQ(chk.value) + '"');
      } else if (el.type === 'qr') {
        const content = lsQrContent(el, ctx); if (!content) return;
        let cell = 3;
        try { const qr = lsMakeQr(content, el.qrLevel || 'M'); cell = Math.max(2, Math.floor(Math.min(D(el.w), D(el.h)) / qr.getModuleCount())); } catch (e) { warnings.push('QR: ' + e.message); return; }
        lines.push('QRCODE ' + x + ',' + y + ',' + (el.qrLevel || 'M') + ',' + cell + ',A,0,"' + lsEscapeQ(content) + '"');
      } else if (el.type === 'line' || el.type === 'box' || el.type === 'image') {
        warnings.push('عنصر ' + ({ line: 'خط', box: 'کادر', image: 'تصویر' })[el.type] + ' در چاپ مستقیم پروتکلی پشتیبانی نمی‌شود و حذف شد');
      }
    });
    lines.push('PRINT 1,1');
  } else if (proto === 'zpl') {
    lines.push('^XA^PW' + wDots + '^LL' + hDots + '^LH0,0');
    sorted.forEach((el) => {
      const x = D(el.x), y = D(el.y);
      if (el.type === 'text' || el.type === 'field') {
        const t = textOf(el); if (!t) return;
        const fh = Math.max(8, Math.round((el.fontSize || 10) * dpi / 72));
        lines.push('^FO' + x + ',' + y + '^A0N,' + fh + ',' + fh + '^FD' + t.replace(/\^|~/g, '') + '^FS');
      } else if (el.type === 'barcode') {
        const val = el.valueMode === 'internal' ? lsBarcodeValue(ctx.product, 'internal') : lsBarcodeValue(ctx.product, 'code');
        const chk = lsValidateBarcode(el.symbology || 'CODE128', val);
        if (!chk.ok) { warnings.push(chk.msg); return; }
        const sh = el.showValue === false ? 'N' : 'Y';
        const hh = D(el.h);
        if (el.symbology === 'CODE39') lines.push('^FO' + x + ',' + y + '^B3N,' + hh + ',' + sh + '^FD' + chk.value + '^FS');
        else if (el.symbology === 'EAN13') lines.push('^FO' + x + ',' + y + '^BEN,' + hh + ',' + sh + ',N,N^FD' + chk.value + '^FS');
        else if (el.symbology === 'EAN8') lines.push('^FO' + x + ',' + y + '^BE8N,' + hh + ',' + sh + ',N,N^FD' + chk.value + '^FS');
        else lines.push('^FO' + x + ',' + y + '^BCN,' + hh + ',' + sh + ',N,N^FD' + chk.value + '^FS');
      } else if (el.type === 'qr') {
        const content = lsQrContent(el, ctx); if (!content) return;
        let cell = 4;
        try { const qr = lsMakeQr(content, el.qrLevel || 'M'); cell = Math.max(2, Math.floor(Math.min(D(el.w), D(el.h)) / qr.getModuleCount())); } catch (e) { warnings.push('QR: ' + e.message); return; }
        lines.push('^FO' + x + ',' + y + '^BQN,2,' + cell + '^FD' + (el.qrLevel || 'M') + content.replace(/\^|~/g, '') + '^FS');
      } else if (el.type === 'line' || el.type === 'box' || el.type === 'image') {
        warnings.push('عنصر ' + ({ line: 'خط', box: 'کادر', image: 'تصویر' })[el.type] + ' در چاپ مستقیم پروتکلی پشتیبانی نمی‌شود و حذف شد');
      }
    });
    lines.push('^PQ1^XZ');
  } else if (proto === 'epl') {
    lines.push('q' + wDots);
    lines.push('Q' + hDots + ',0');
    sorted.forEach((el) => {
      const x = D(el.x), y = D(el.y);
      if (el.type === 'text' || el.type === 'field') {
        const t = textOf(el); if (!t) return;
        const fs = el.fontSize || 10;
        const font = fs <= 8 ? 1 : (fs <= 11 ? 2 : (fs <= 15 ? 3 : (fs <= 20 ? 4 : 5)));
        lines.push('A' + x + ',' + y + ',0,' + font + ',1,1,"' + lsEscapeQ(t) + '"');
      } else if (el.type === 'barcode') {
        const val = el.valueMode === 'internal' ? lsBarcodeValue(ctx.product, 'internal') : lsBarcodeValue(ctx.product, 'code');
        const chk = lsValidateBarcode(el.symbology || 'CODE128', val);
        if (!chk.ok) { warnings.push(chk.msg); return; }
        const typeMap = { EAN13: '3', EAN8: '4', CODE39: '5', CODE128: '9' };
        lines.push('B' + x + ',' + y + ',0,"' + (typeMap[el.symbology] || '9') + '",2,3,' + D(el.h) + ',"' + lsEscapeQ(chk.value) + '"');
      } else if (el.type === 'qr') {
        const content = lsQrContent(el, ctx); if (!content) return;
        let cell = 4;
        try { const qr = lsMakeQr(content, el.qrLevel || 'M'); cell = Math.max(2, Math.floor(Math.min(D(el.w), D(el.h)) / qr.getModuleCount())); } catch (e) { warnings.push('QR: ' + e.message); return; }
        lines.push('b' + x + ',' + y + ',Q,' + (el.qrLevel || 'M') + '2,s' + cell + ',"' + lsEscapeQ(content) + '"');
      } else if (el.type === 'line' || el.type === 'box' || el.type === 'image') {
        warnings.push('عنصر ' + ({ line: 'خط', box: 'کادر', image: 'تصویر' })[el.type] + ' در چاپ مستقیم پروتکلی پشتیبانی نمی‌شود و حذف شد');
      }
    });
    lines.push('P1');
  }
  return lines.join('\r\n') + '\r\n';
}

/* ساخت کل برنامه چاپ برای همه کارها (jobs: [{ctx, copies}]) */
function lsProtocolBuild(tpl, jobs, printer) {
  const proto = printer.protocol === 'zpl' ? 'zpl' : (printer.protocol === 'epl' ? 'epl' : 'tspl');
  const warnings = [];
  let text = '';
  let arabicSeen = false;
  jobs.forEach((j) => {
    for (let i = 0; i < (j.copies || 1); i++) {
      text += lsProtocolLabel(tpl, j.ctx, printer, proto, warnings);
      (tpl.elements || []).forEach((el) => {
        if ((el.type === 'text' || el.type === 'field') && lsHasArabic(lsElementText(el, j.ctx))) arabicSeen = true;
      });
    }
  });
  if (arabicSeen) warnings.push('توجه: متن فارسی در فونت داخلی چاپگر ممکن است درست چاپ نشود؛ برای متن فارسی چاپ مرورگر/PDF مطمئن‌تر است.');
  return { text, warnings: [...new Set(warnings)], proto };
}

/* چاپ مرورگر با ابعاد دقیق — رول لیبل یا برگه A4 */
function lsPrintBrowser(tpl, jobs, printer, sheetMode) {
  const labels = [];
  jobs.forEach((j) => { for (let i = 0; i < (j.copies || 1); i++) labels.push(lsRenderLabelHTML(tpl, j.ctx, {})); });
  const root = document.createElement('div');
  root.id = 'lsPrintRoot';
  root.className = sheetMode ? 'ls-sheet-mode' : 'ls-roll-mode';
  if (sheetMode) {
    const gap = tpl.gapMm || 2;
    const cols = Math.max(1, Math.floor((194 + gap) / (tpl.widthMm + gap)));
    const rows = Math.max(1, Math.floor((281 + gap) / (tpl.heightMm + gap)));
    const per = cols * rows;
    let html = '';
    for (let i = 0; i < labels.length; i += per) {
      html += '<div class="ls-a4page">' + labels.slice(i, i + per).join('') + '</div>';
    }
    root.innerHTML = html;
    root.style.setProperty('--ls-gap', gap + 'mm');
  } else {
    root.innerHTML = labels.join('');
  }
  const prevRoot = document.getElementById('lsPrintRoot');
  if (prevRoot) prevRoot.remove();
  document.body.appendChild(root);
  lsDrawBarcodes(root);
  let st = document.getElementById('lsPageStyle');
  if (!st) { st = document.createElement('style'); st.id = 'lsPageStyle'; document.head.appendChild(st); }
  st.textContent = sheetMode ? '@page { size: A4 portrait; margin: 8mm; }' : '@page { size: ' + tpl.widthMm + 'mm ' + tpl.heightMm + 'mm; margin: 0; }';
  document.body.classList.add('ls-printing');
  const done = () => { root.remove(); document.body.classList.remove('ls-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 4000); }, 90);
}

/* دانلود فایل دستور پرینتر */
function lsDownloadProtocol(text, proto) {
  const ext = proto === 'zpl' ? 'zpl' : (proto === 'epl' ? 'epl' : 'tspl');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  if (typeof downloadBlob === 'function') downloadBlob('saren-labels.' + ext, blob);
  else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'saren-labels.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
}

/* ارسال مستقیم با WebUSB (فقط در مرورگرهای پشتیبانی‌شده؛ خطا صریح گزارش می‌شود) */
async function lsSendUSB(raw) {
  if (!navigator.usb) throw new Error('WebUSB در این مرورگر پشتیبانی نمی‌شود؛ از Chrome دسکتاپ یا مسیر پل محلی/فایل دستور استفاده کنید.');
  const dev = await navigator.usb.requestDevice({ filters: [] });
  await dev.open();
  if (!dev.configuration) { try { await dev.selectConfiguration(dev.configurations[0].configurationValue); } catch (e) { /* ادامه با پیکربندی فعال */ } }
  const iface = (dev.configuration && dev.configuration.interfaces[0]) || null;
  if (!iface) throw new Error('اینترفیس چاپگر پیدا نشد.');
  try { await dev.claimInterface(iface.interfaceNumber); } catch (e) { /* ممکن است قبلاً claim شده باشد */ }
  const eps = (iface.alternate && iface.alternate.endpoints) || [];
  const ep = eps.find((x) => x.direction === 'out') || eps[0];
  if (!ep) throw new Error('endpoint خروجی چاپگر پیدا نشد.');
  await dev.transferOut(ep.endpointNumber, new TextEncoder().encode(raw));
  try { await dev.close(); } catch (e) { /* بی‌اهمیت */ }
  return true;
}

/* ارسال از طریق Local Print Bridge (bridge/label-bridge.js روی کامپیوتر متصل به پرینتر) */
async function lsSendBridge(printer, raw) {
  const base = printer.host && /^https?:\/\//i.test(printer.host) ? printer.host.replace(/\/+$/, '') : 'http://127.0.0.1:39871';
  const r = await fetch(base + '/print', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host: printer.host || '', port: printer.port || 9100, raw }),
  });
  if (!r.ok) throw new Error('پاسخ پل چاپ محلی خطا بود (' + r.status + ')');
  return true;
}

/* اجرای چاپ + ثبت تاریخچه. method: roll|sheet|download|usb|bridge */
async function lsPrintJobs(opts) {
  const { tpl, jobs, printer, method } = opts;
  const warnings = [];
  jobs.forEach((j) => lsRenderLabelHTML(tpl, j.ctx, { warnings }));
  let status = (method === 'roll' || method === 'sheet') ? 'sent' : 'ok';
  let errMsg = '';
  try {
    if (method === 'roll') lsPrintBrowser(tpl, jobs, printer, false);
    else if (method === 'sheet') lsPrintBrowser(tpl, jobs, printer, true);
    else if (method === 'download') {
      const b = lsProtocolBuild(tpl, jobs, printer);
      b.warnings.forEach((w) => warnings.push(w));
      lsDownloadProtocol(b.text, b.proto);
    } else if (method === 'usb') {
      const b = lsProtocolBuild(tpl, jobs, printer);
      b.warnings.forEach((w) => warnings.push(w));
      await lsSendUSB(b.text);
    } else if (method === 'bridge') {
      const b = lsProtocolBuild(tpl, jobs, printer);
      b.warnings.forEach((w) => warnings.push(w));
      await lsSendBridge(printer, b.text);
    } else throw new Error('روش چاپ نامعتبر است');
  } catch (e) {
    status = 'failed';
    errMsg = e.message;
  }
  for (const j of jobs) {
    await LabelDB.historyAdd({
      id: uid('LH'),
      ts: new Date().toISOString(),
      productName: (j.ctx.product && j.ctx.product.name) || '',
      sku: (j.ctx.product && j.ctx.product.code) || '',
      templateId: tpl.id,
      templateName: tpl.name,
      copies: j.copies || 1,
      printerName: printer ? printer.name : '—',
      sizeLabel: lsSizeLabel(tpl),
      method,
      status,
      note: errMsg,
      job: {
        productId: j.ctx.product ? j.ctx.product.id : '',
        templateId: tpl.id,
        copies: j.copies || 1,
        batchNo: j.ctx.batch ? j.ctx.batch.batchNo : '',
        cartonNumber: j.ctx.cartonNumber || null,
        totalCartons: j.ctx.totalCartons || null,
        qtyInCarton: j.ctx.qtyInCarton || null,
        customerId: j.ctx.customer ? j.ctx.customer.id : '',
      },
    });
  }
  return { ok: status !== 'failed', warnings: [...new Set(warnings)], error: errMsg };
}
