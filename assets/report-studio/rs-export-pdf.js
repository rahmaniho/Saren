/* SAREN Report Studio — خروجی PDF واقعی: متن فارسی قابل انتخاب/جستجو با فونت وزیرمتن جاسازی‌شده، A4، سربرگ/پاصفحه، تکرار سرجدول */
'use strict';

async function rsExportPDF(model) {
  await rsLoadScript('assets/vendor/jspdf.min.js', 'jspdf');
  const jsPDF = window.jspdf && window.jspdf.jsPDF;
  if (!jsPDF) throw new Error('کتابخانهٔ PDF در دسترس نیست');
  const landscape = model.orientation === 'landscape';
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: landscape ? 'landscape' : 'portrait', compress: true });
  let fontOk = false;
  try {
    if (window.RS_FONT_REGULAR) {
      doc.addFileToVFS('Vazirmatn.ttf', window.RS_FONT_REGULAR);
      doc.addFont('Vazirmatn.ttf', 'Vazirmatn', 'normal');
      if (window.RS_FONT_BOLD) {
        doc.addFileToVFS('Vazirmatn-Bold.ttf', window.RS_FONT_BOLD);
        doc.addFont('Vazirmatn-Bold.ttf', 'Vazirmatn', 'bold');
      } else {
        doc.addFont('Vazirmatn.ttf', 'Vazirmatn', 'bold');
      }
      fontOk = true;
    }
  } catch (e) { fontOk = false; }
  const PW = landscape ? 297 : 210, PH = landscape ? 210 : 297;
  const M = 12, RX = PW - M, LX = M, CW = PW - 2 * M;
  const BOT = PH - 15;
  const GREEN = [21, 155, 98], GREEND = [13, 95, 58], GRAY = [90, 106, 124], INK = [28, 39, 53];
  function setF(size, bold, color) {
    if (fontOk) doc.setFont('Vazirmatn', bold ? 'bold' : 'normal'); else doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
  }
  /* رسم گلیف‌به‌گلیف با عرض‌های واقعی فونت: متن فارسیِ به‌هم‌پیوسته و قابل‌استخراج می‌ماند */
  function rsAdvTable(bold) { return (bold && window.RS_ADV_BOLD) || window.RS_ADV || {}; }
  function rsWOf(shaped, size, bold) {
    const t = rsAdvTable(bold); let s = 0;
    Array.from(String(shaped)).forEach((ch) => { const a = t[ch.codePointAt(0)]; s += (a === undefined ? 300 : a); });
    return s / 1000 * size * 25.4 / 72;
  }
  function rsDraw(str, x, y, size, bold, color, align) {
    setF(size, !!bold, color || INK);
    const shaped = rsShape(String(str == null ? '' : str));
    const w = rsWOf(shaped, size, bold);
    let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    const t = rsAdvTable(bold);
    Array.from(shaped).forEach((ch) => {
      const a = t[ch.codePointAt(0)]; const cw = (a === undefined ? 300 : a) / 1000 * size * 25.4 / 72;
      if (ch !== ' ') doc.text(ch, cx, y);
      cx += cw;
    });
  }
  function txtR(str, xRight, y, size, bold, color) { rsDraw(str, xRight, y, size, bold, color, 'right'); }
  function txtL(str, xLeft, y, size, bold, color) { rsDraw(str, xLeft, y, size, bold, color, 'left'); }
  function wrapLines(str, maxW, size, bold) {
    setF(size, !!bold, INK);
    const words = String(str == null ? '' : str).split(/\s+/).filter(Boolean);
    const lines = []; let cur = '';
    const fits = (t) => rsWOf(rsShape(t), size, bold) <= maxW;
    words.forEach((w) => {
      if (!fits(w) && w.length > 2) {
        if (cur) { lines.push(cur); cur = ''; }
        let piece = '';
        Array.from(w).forEach((ch) => { if (fits(piece + ch) || !piece) piece += ch; else { lines.push(piece); piece = ch; } });
        cur = piece; return;
      }
      const cand = cur ? cur + ' ' + w : w;
      if (fits(cand) || !cur) cur = cand; else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }
  let y = M + 4;
  function newPage() {
    doc.addPage();
    y = M + 2;
    txtR(model.title, RX, y, 9.5, false, GRAY);
    doc.setDrawColor(210, 220, 232); doc.setLineWidth(0.3); doc.line(LX, y + 2.5, RX, y + 2.5);
    y += 8;
  }
  function ensure(hNeed) { if (y + hNeed > BOT) newPage(); }
  /* سربرگ صفحه اول */
  txtR(model.shopName || '', RX, y, 10, true, GREEN); y += 1;
  txtR(model.title, RX, y + 6, 17, true, INK); y += 11;
  doc.setFillColor(GREEN[0], GREEN[1], GREEN[2]); doc.rect(LX, y, CW, 0.7, 'F'); y += 5;
  const meta = 'بازه گزارش: ' + (model.rangeText || '') + '   |   تاریخ تولید: ' + model.generatedAt + '   |   واحد پول: ' + (model.currency || 'تومان');
  txtR(meta, RX, y, 9.5, false, GRAY); y += 5;
  if (model.filtersText && model.filtersText.length) {
    txtR(model.filtersText.join('  •  '), RX, y, 9, false, GRAY); y += 5;
  }
  (model.intro || []).forEach((p) => {
    const lines = wrapLines(p, CW, 10.5, false);
    ensure(lines.length * 5.4 + 3);
    lines.forEach((ln) => { txtR(ln, RX, y, 10.5, false, INK); y += 5.4; });
    y += 1.5;
  });
  /* کارت‌های شاخص */
  if (model.kpis && model.kpis.length) {
    const perRow = Math.min(4, model.kpis.length);
    const gap = 3, boxW = (CW - gap * (perRow - 1)) / perRow;
    for (let i = 0; i < model.kpis.length; i += perRow) {
      ensure(16);
      const rowItems = model.kpis.slice(i, i + perRow);
      rowItems.forEach((k, j) => {
        const xRight = RX - j * (boxW + gap);
        doc.setFillColor(240, 247, 242); doc.setDrawColor(205, 230, 215); doc.setLineWidth(0.3);
        doc.rect(xRight - boxW, y - 4.5, boxW, 14, 'FD');
        txtR(k.label, xRight - 2, y, 8.5, false, GRAY);
        txtR(k.value, xRight - 2, y + 6, 12, true, GREEND);
      });
      y += 17;
    }
    y += 2;
  }
  function drawTableHeader(cols, widths) {
    doc.setFillColor(GREEN[0], GREEN[1], GREEN[2]); doc.rect(LX, y - 4.6, CW, 7.4, 'F');
    let xr = RX;
    cols.forEach((c, idx) => { txtR(c.label, xr - 1.6, y, 9.5, true, [255, 255, 255]); xr -= widths[idx]; });
    y += 6;
  }
  (model.sections || []).forEach((sec) => {
    ensure(16);
    doc.setFillColor(GREEN[0], GREEN[1], GREEN[2]); doc.rect(RX - 1.6, y - 3.8, 1.6, 5.2, 'F');
    txtR(sec.heading, RX - 3.5, y, 12.5, true, INK); y += 6;
    if (sec.note) { txtR(sec.note, RX, y, 9, false, GRAY); y += 5; }
    if (!sec.rows || !sec.rows.length) {
      txtR('موردی برای نمایش در این بخش نیست.', RX, y + 3, 10, false, GRAY); y += 9; return;
    }
    const wSum = sec.columns.reduce((a, c) => a + (c.w || 1), 0);
    const widths = sec.columns.map((c) => CW * (c.w || 1) / wSum);
    drawTableHeader(sec.columns, widths);
    sec.rows.forEach((r, ri) => {
      const cellLines = sec.columns.map((c) => {
        const kind = c.kind || 'text';
        const val = rsFmtVal(r[c.key], kind);
        if (kind === 'money' || kind === 'num' || kind === 'percent') return [val];
        const idx = sec.columns.indexOf(c);
        return wrapLines(val, widths[idx] - 3.2, 9.5, false);
      });
      const nl = Math.max.apply(null, cellLines.map((l) => l.length).concat([1]));
      const rowH = nl * 4.7 + 2.6;
      if (y + rowH > BOT) { newPage(); drawTableHeader(sec.columns, widths); }
      if (ri % 2 === 1) { doc.setFillColor(246, 249, 252); doc.rect(LX, y - 4.4, CW, rowH, 'F'); }
      let xr = RX;
      sec.columns.forEach((c, idx) => {
        const kind = c.kind || 'text';
        const xl = xr - widths[idx];
        cellLines[idx].forEach((ln, li) => {
          const yy = y + li * 4.7;
          if (kind === 'money' || kind === 'num' || kind === 'percent') txtL(ln, xl + 1.6, yy, 9.5, false, INK);
          else txtR(ln, xr - 1.6, yy, 9.5, false, INK);
        });
        xr = xl;
      });
      y += rowH;
      doc.setDrawColor(226, 234, 242); doc.setLineWidth(0.2); doc.line(LX, y - 0.4, RX, y - 0.4);
    });
    if (sec.totals) {
      const rowH = 7.6;
      if (y + rowH > BOT) { newPage(); drawTableHeader(sec.columns, widths); }
      doc.setFillColor(226, 242, 231); doc.rect(LX, y - 4.4, CW, rowH, 'F');
      doc.setDrawColor(GREEN[0], GREEN[1], GREEN[2]); doc.setLineWidth(0.7); doc.line(LX, y - 4.4, RX, y - 4.4);
      let xr = RX;
      sec.columns.forEach((c, idx) => {
        const kind = c.kind || 'text';
        const xl = xr - widths[idx];
        if (idx === 0) txtR(sec.totalLabel || 'جمع', xr - 1.6, y + 1.2, 10, true, INK);
        else if (sec.totals[c.key] !== undefined && sec.totals[c.key] !== null) {
          const val = rsFmtVal(sec.totals[c.key], kind);
          if (kind === 'money' || kind === 'num' || kind === 'percent') txtL(val, xl + 1.6, y + 1.2, 10, true, INK);
          else txtR(val, xr - 1.6, y + 1.2, 10, true, INK);
        }
        xr = xl;
      });
      y += rowH;
    }
    y += 5;
  });
  /* نمودار میله‌ای */
  if (model.chart && model.chart.labels && model.chart.labels.length) {
    const ch = model.chart;
    ensure(14);
    doc.setFillColor(GREEN[0], GREEN[1], GREEN[2]); doc.rect(RX - 1.6, y - 3.8, 1.6, 5.2, 'F');
    txtR(ch.title || 'نمودار', RX - 3.5, y, 12, true, INK); y += 6;
    const vals = ch.values.map((v) => Math.abs(Number(v) || 0));
    const max = Math.max.apply(null, vals.concat([1]));
    const labW = Math.min(52, CW * 0.28), valW = 38, barMax = CW - labW - valW - 4;
    ch.labels.slice(0, 14).forEach((lab, i) => {
      ensure(7);
      txtR(String(lab).slice(0, 30), RX, y, 9, false, INK);
      const bw = Math.max(1.5, vals[i] / max * barMax);
      const xBarRight = RX - labW - 2;
      doc.setFillColor(GREEN[0], GREEN[1], GREEN[2]);
      doc.rect(xBarRight - bw, y - 3.4, bw, 4.4, 'F');
      const valTxt = ch.unit === 'money' ? rsFmtVal(Math.round(ch.values[i]), 'money') : rsFmtVal(Math.round(ch.values[i]), 'num');
      txtL(valTxt, xBarRight - bw - 2, y, 8.5, false, GRAY);
      y += 6.4;
    });
    y += 3;
  }
  if (model.notes && model.notes.length) {
    ensure(12);
    txtR('یادداشت‌ها', RX, y, 11.5, true, INK); y += 3;
    model.notes.forEach((n) => {
      const lines = wrapLines(n, CW - 5, 9.5, false);
      ensure(lines.length * 5 + 2);
      lines.forEach((ln, li) => { txtR((li === 0 ? '• ' : '') + ln, RX - (li === 0 ? 0 : 4), y, 9.5, false, GRAY); y += 5; });
      y += 0.8;
    });
  }
  /* پاصفحه: شماره صفحه و اطلاعات سند در همهٔ صفحات */
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(200, 212, 226); doc.setLineWidth(0.3); doc.line(LX, PH - 12, RX, PH - 12);
    txtR((model.shopName || '') + ' — ' + model.title, RX, PH - 8, 8, false, GRAY);
    txtR('واحد پول: ' + (model.currency || 'تومان'), RX, PH - 4.6, 8, false, GRAY);
    setF(8, false, GRAY);
    const mid = 'تولید: ' + model.generatedAt;
    rsDraw(mid, LX + CW / 2, PH - 8, 8, false, GRAY, 'center');
    txtL('صفحه ' + faNum(i) + ' از ' + faNum(total), LX, PH - 8, 8, false, GRAY);
  }
  return doc.output('blob');
}
