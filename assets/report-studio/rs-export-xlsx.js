/* SAREN Report Studio — خروجی Excel واقعی (.xlsx): سلول‌های عددی واقعی، فرمول جمع، فیلتر خودकार، فریز سرجدول، چاپ A4 */
'use strict';

async function rsExportXLSX(model) {
  await rsLoadScript('assets/vendor/exceljs.min.js', 'exceljs');
  const ExcelJS = window.ExcelJS;
  if (!ExcelJS) throw new Error('کتابخانهٔ Excel در دسترس نیست');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SAREN Report Studio';
  wb.created = new Date();
  const ws = wb.addWorksheet(String(model.title || 'گزارش').slice(0, 31), { views: [{ rightToLeft: true, showGridLines: false }] });
  const FNAME = 'Vazirmatn';
  const thin = { style: 'thin', color: { argb: 'FFD9E2EC' } };
  const borders = { top: thin, left: thin, bottom: thin, right: thin };
  function colLetter(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function styleCell(cell, opts) {
    cell.font = { name: FNAME, size: (opts && opts.size) || 11, bold: !!(opts && opts.bold), color: { argb: (opts && opts.color) || 'FF1C2735' } };
    if (opts && opts.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opts.fill } };
    cell.alignment = { horizontal: (opts && opts.align) || 'right', vertical: 'center', readingOrder: 2, wrapText: true };
    cell.border = borders;
  }
  const maxCols = Math.max(2, (model.sections || []).reduce((a, s2) => Math.max(a, s2.columns.length), 2), 2);
  const firstWide = (model.sections || []).find((s2) => s2.columns.length === maxCols) || (model.sections || [])[0];
  const wSum = firstWide ? firstWide.columns.reduce((a, c) => a + (c.w || 1), 0) : maxCols;
  for (let i = 1; i <= maxCols; i++) {
    let w = 16;
    if (firstWide && firstWide.columns[i - 1]) w = Math.max(10, Math.min(38, (firstWide.columns[i - 1].w || 1) / wSum * 110));
    ws.getColumn(i).width = w;
  }
  /* عنوان */
  ws.mergeCells(1, 1, 1, maxCols);
  const t = ws.getCell('A1'); t.value = model.title;
  t.font = { name: FNAME, size: 16, bold: true, color: { argb: 'FF0D5C39' } };
  t.alignment = { horizontal: 'right', vertical: 'center', readingOrder: 2 };
  ws.getRow(1).height = 26;
  ws.mergeCells(2, 1, 2, maxCols);
  const sub = ws.getCell('A2');
  sub.value = (model.shopName || '') + ' — بازه: ' + (model.rangeText || '') + ' — تاریخ تولید: ' + model.generatedAt + ' — واحد پول: ' + (model.currency || 'تومان') + (model.filtersText && model.filtersText.length ? ' — ' + model.filtersText.join('، ') : '');
  sub.font = { name: FNAME, size: 10, color: { argb: 'FF5A6A7C' } };
  sub.alignment = { horizontal: 'right', vertical: 'center', readingOrder: 2, wrapText: true };
  ws.getRow(2).height = 30;
  let r = 4;
  function headingRow(text) {
    ws.mergeCells(r, 1, r, maxCols);
    const c = ws.getCell(r, 1); c.value = text;
    c.font = { name: FNAME, size: 12, bold: true, color: { argb: 'FF0D5C39' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2F2E7' } };
    c.alignment = { horizontal: 'right', vertical: 'center', readingOrder: 2 };
    ws.getRow(r).height = 20;
    r++;
  }
  let firstHeaderRow = 0;
  const numFmt = { money: '#,##0', num: '#,##0.##', percent: '#,##0.0"٪"' };
  function writeTable(cols, rows, totals, totalsMode, totalLabel) {
    const headerRow = r;
    if (!firstHeaderRow) firstHeaderRow = headerRow;
    cols.forEach((c, idx) => {
      const cell = ws.getCell(r, idx + 1);
      cell.value = c.label;
      styleCell(cell, { bold: true, color: 'FFFFFFFF', fill: 'FF159B62', align: 'center' });
    });
    ws.getRow(r).height = 19;
    r++;
    const dataStart = r;
    rows.forEach((row) => {
      cols.forEach((c, idx) => {
        const cell = ws.getCell(r, idx + 1);
        const raw = row[c.key];
        if (c.kind === 'money' || c.kind === 'num' || c.kind === 'percent') {
          cell.value = raw === '' || raw === null || raw === undefined ? null : Number(raw) || 0;
          cell.numFmt = numFmt[c.kind] || 'General';
          styleCell(cell, { align: 'left' });
        } else if (c.kind === 'date') {
          cell.value = raw ? fmtDate(raw) : '';
          styleCell(cell, { align: 'center' });
        } else {
          cell.value = raw === null || raw === undefined ? '' : String(raw);
          styleCell(cell, {});
        }
      });
      r++;
    });
    const dataEnd = r - 1;
    if (totals) {
      cols.forEach((c, idx) => {
        const cell = ws.getCell(r, idx + 1);
        if (idx === 0) { cell.value = totalLabel || 'جمع'; styleCell(cell, { bold: true, fill: 'FFE2F2E7' }); return; }
        if ((c.kind === 'money' || c.kind === 'num' || c.kind === 'percent') && totals[c.key] !== undefined && totals[c.key] !== null) {
          if (totalsMode === 'formula' && dataEnd >= dataStart) {
            const L = colLetter(idx + 1);
            cell.value = { formula: 'SUM(' + L + dataStart + ':' + L + dataEnd + ')' };
          } else {
            cell.value = Number(totals[c.key]) || 0;
          }
          cell.numFmt = numFmt[c.kind] || 'General';
          styleCell(cell, { bold: true, fill: 'FFE2F2E7', align: 'left' });
        } else {
          cell.value = (totals[c.key] !== undefined && totals[c.key] !== null) ? String(totals[c.key]) : '';
          styleCell(cell, { bold: true, fill: 'FFE2F2E7' });
        }
      });
      r++;
    }
    r++; /* ردیف خالی بین بخش‌ها */
    return headerRow;
  }
  (model.intro || []).forEach((p) => {
    ws.mergeCells(r, 1, r, maxCols);
    const c = ws.getCell(r, 1); c.value = p;
    c.font = { name: FNAME, size: 10.5, color: { argb: 'FF35506E' } };
    c.alignment = { horizontal: 'right', vertical: 'center', readingOrder: 2, wrapText: true };
    ws.getRow(r).height = 32;
    r += 2;
  });
  if (model.kpis && model.kpis.length) {
    headingRow('شاخص‌های کلیدی');
    writeTable([rsCol('label', 'شرح', 'text', 2), rsCol('value', 'مقدار', 'text', 1)], model.kpis.map((k) => ({ label: k.label, value: k.value })), null, null, '');
  }
  (model.sections || []).forEach((sec) => {
    headingRow(sec.heading);
    if (sec.note) {
      ws.mergeCells(r, 1, r, maxCols);
      const c = ws.getCell(r, 1); c.value = sec.note;
      c.font = { name: FNAME, size: 10, italic: true, color: { argb: 'FF5A6A7C' } };
      c.alignment = { horizontal: 'right', readingOrder: 2 };
      r++;
    }
    if (!sec.rows || !sec.rows.length) {
      ws.mergeCells(r, 1, r, maxCols);
      const c = ws.getCell(r, 1); c.value = 'موردی برای نمایش در این بخش نیست.';
      c.font = { name: FNAME, size: 10.5, color: { argb: 'FF8A97A8' } };
      c.alignment = { horizontal: 'right', readingOrder: 2 };
      r += 2;
      return;
    }
    writeTable(sec.columns, sec.rows, sec.totals, sec.totalsMode, sec.totalLabel);
  });
  if (model.chart) {
    headingRow('داده‌های نمودار: ' + (model.chart.title || ''));
    const rows = model.chart.labels.map((lab, i) => ({ label: lab, value: Number(model.chart.values[i]) || 0 }));
    writeTable([rsCol('label', 'برچسب', 'text', 2), rsCol('value', model.chart.unit === 'money' ? 'مقدار (تومان)' : 'مقدار', model.chart.unit === 'money' ? 'money' : 'num', 1)], rows, null, null, '');
  }
  if (model.notes && model.notes.length) {
    headingRow('یادداشت‌ها');
    model.notes.forEach((n) => {
      ws.mergeCells(r, 1, r, maxCols);
      const c = ws.getCell(r, 1); c.value = '• ' + n;
      c.font = { name: FNAME, size: 10, color: { argb: 'FF45596F' } };
      c.alignment = { horizontal: 'right', readingOrder: 2, wrapText: true };
      r++;
    });
  }
  if (firstHeaderRow) {
    ws.views = [{ rightToLeft: true, showGridLines: false, state: 'frozen', ySplit: firstHeaderRow - 1, topLeftCell: 'A' + firstHeaderRow }];
    ws.autoFilter = { from: { row: firstHeaderRow, column: 1 }, to: { row: firstHeaderRow, column: maxCols } };
    ws.printTitlesRow = firstHeaderRow + ':' + firstHeaderRow;
  }
  ws.properties.pageSetUpPr = { fitToPage: true };
  ws.pageSetup = {
    paperSize: 9, orientation: model.orientation === 'landscape' ? 'landscape' : 'portrait',
    fitToWidth: 1, fitToHeight: 0,
    margins: { left: 0.35, right: 0.35, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  };
  try {
    ws.headerFooter.oddHeader.center = { text: (model.title || ''), size: 14 };
    ws.headerFooter.oddFooter.center = { text: 'صفحه &P از &N — ' + (model.shopName || ''), size: 9 };
  } catch (e) { /* سربرگ/پاصفحه اختیاری است */ }
  ws.printArea = 'A1:' + colLetter(maxCols) + r;
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
