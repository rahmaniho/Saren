/* SAREN Report Studio — خروجی Word واقعی (.docx): جداول قابل ویرایش راست‌به‌چپ، فونت فارسی، سربرگ/پاصفحه و شماره صفحه */
'use strict';

async function rsExportDOCX(model) {
  await rsLoadScript('assets/vendor/docx.min.js', 'docx');
  const D = window.docx;
  if (!D) throw new Error('کتابخانهٔ Word در دسترس نیست');
  const landscape = model.orientation === 'landscape';
  const FONT = 'Vazirmatn';
  function R(text, opts) {
    opts = opts || {};
    return new D.TextRun({
      text: String(text == null ? '' : text),
      font: { name: FONT, hint: 'cs' },
      rightToLeft: true,
      size: opts.size || 22,
      bold: !!opts.bold,
      color: opts.color || '1C2735',
    });
  }
  function P(text, opts) {
    opts = opts || {};
    return new D.Paragraph({
      bidirectional: true,
      alignment: opts.align || D.AlignmentType.RIGHT,
      spacing: { before: opts.before || 0, after: opts.after === undefined ? 80 : opts.after, line: opts.line || 340, lineRule: 'auto' },
      children: [R(text, opts)],
    });
  }
  const pageW = landscape ? 16838 : 11906, pageH = landscape ? 11906 : 16838;
  const margin = 700;
  const contentW = pageW - margin * 2;
  function makeTable(cols, rows, totals, totalsMode, totalLabel) {
    const wSum = cols.reduce((a, c) => a + (c.w || 1), 0);
    const widths = cols.map((c) => Math.round(contentW * (c.w || 1) / wSum));
    const edge = { style: D.BorderStyle.SINGLE, size: 4, color: 'D9E2EC', space: 0 };
    const tblBorders = { top: edge, left: edge, bottom: edge, right: edge, insideHorizontal: edge, insideVertical: edge };
    const cellP = (text, kind, bold, color, fillText) => new D.Paragraph({
      bidirectional: true,
      alignment: (kind === 'money' || kind === 'num' || kind === 'percent') ? D.AlignmentType.LEFT : D.AlignmentType.RIGHT,
      spacing: { before: 20, after: 20 },
      children: [R(text, { bold: !!bold, color: color || (fillText ? 'FFFFFF' : '1C2735'), size: 21 })],
    });
    const headerRow = new D.TableRow({
      tableHeader: true,
      children: cols.map((c) => new D.TableCell({
        width: { size: widths[cols.indexOf(c)], type: D.WidthType.DXA },
        shading: { type: D.ShadingType.CLEAR, fill: '159B62' },
        children: [cellP(c.label, 'text', true, 'FFFFFF', true)],
      })),
    });
    const bodyRows = rows.map((r) => new D.TableRow({
      children: cols.map((c) => new D.TableCell({
        width: { size: widths[cols.indexOf(c)], type: D.WidthType.DXA },
        children: [cellP(rsFmtVal(r[c.key], c.kind || 'text'), c.kind || 'text', false)],
      })),
    }));
    const all = [headerRow].concat(bodyRows);
    if (totals) {
      all.push(new D.TableRow({
        children: cols.map((c, idx) => new D.TableCell({
          width: { size: widths[idx], type: D.WidthType.DXA },
          shading: { type: D.ShadingType.CLEAR, fill: 'E2F2E7' },
          children: [cellP(idx === 0 ? (totalLabel || 'جمع') : (totals[c.key] !== undefined && totals[c.key] !== null ? rsFmtVal(totals[c.key], c.kind || 'text') : ''), c.kind || 'text', true)],
        })),
      }));
    }
    return new D.Table({ width: { size: contentW, type: D.WidthType.DXA }, columnWidths: widths, rows: all, borders: tblBorders });
  }
  const children = [];
  children.push(P(model.shopName || '', { size: 20, bold: true, color: '159B62', after: 0 }));
  children.push(new D.Paragraph({
    bidirectional: true, alignment: D.AlignmentType.RIGHT, spacing: { before: 60, after: 100 },
    children: [R(model.title, { size: 34, bold: true, color: '1C2735' })],
  }));
  children.push(P('بازه گزارش: ' + (model.rangeText || '') + ' | تاریخ تولید: ' + model.generatedAt + ' | واحد پول: ' + (model.currency || 'تومان') + ((model.filtersText && model.filtersText.length) ? ' | ' + model.filtersText.join('، ') : ''), { size: 19, color: '5A6A7C', after: 160 }));
  (model.intro || []).forEach((p) => children.push(P(p, { size: 21, after: 120 })));
  function secHeading(text) {
    children.push(new D.Paragraph({
      bidirectional: true, alignment: D.AlignmentType.RIGHT,
      shading: { type: D.ShadingType.CLEAR, fill: 'E2F2E7' },
      spacing: { before: 240, after: 100 },
      children: [R(text, { size: 24, bold: true, color: '0D5C39' })],
    }));
  }
  if (model.kpis && model.kpis.length) {
    secHeading('شاخص‌های کلیدی');
    children.push(makeTable([rsCol('label', 'شرح', 'text', 2), rsCol('value', 'مقدار', 'text', 1)], model.kpis.map((k) => ({ label: k.label, value: k.value })), null));
  }
  (model.sections || []).forEach((sec) => {
    secHeading(sec.heading);
    if (sec.note) children.push(P(sec.note, { size: 19, color: '5A6A7C', after: 60 }));
    if (!sec.rows || !sec.rows.length) { children.push(P('موردی برای نمایش در این بخش نیست.', { size: 20, color: '8A97A8' })); return; }
    children.push(makeTable(sec.columns, sec.rows, sec.totals, sec.totalsMode, sec.totalLabel));
  });
  if (model.chart) {
    secHeading('داده‌های نمودار: ' + (model.chart.title || ''));
    const rows = model.chart.labels.map((lab, i) => ({ label: lab, value: Number(model.chart.values[i]) || 0 }));
    children.push(makeTable([rsCol('label', 'برچسب', 'text', 2), rsCol('value', model.chart.unit === 'money' ? 'مقدار (تومان)' : 'مقدار', model.chart.unit === 'money' ? 'money' : 'num', 1)], rows, null));
  }
  if (model.notes && model.notes.length) {
    secHeading('یادداشت‌ها');
    model.notes.forEach((n) => children.push(P('• ' + n, { size: 20, color: '45596F' })));
  }
  const footer = new D.Footer({
    children: [new D.Paragraph({
      bidirectional: true, alignment: D.AlignmentType.CENTER,
      children: [
        R('صفحه ', { size: 18, color: '5A6A7C' }),
        new D.TextRun({ children: [D.PageNumber.CURRENT], font: { name: FONT, hint: 'cs' }, rightToLeft: true, size: 18, color: '5A6A7C' }),
        R(' از ', { size: 18, color: '5A6A7C' }),
        new D.TextRun({ children: [D.PageNumber.TOTAL_PAGES], font: { name: FONT, hint: 'cs' }, rightToLeft: true, size: 18, color: '5A6A7C' }),
        R(' — ' + (model.shopName || '') + ' — ' + model.title + ' — تولید: ' + model.generatedAt, { size: 18, color: '5A6A7C' }),
      ],
    })],
  });
  const header = new D.Header({
    children: [new D.Paragraph({
      bidirectional: true, alignment: D.AlignmentType.RIGHT,
      children: [R((model.shopName || '') + ' | ' + model.title, { size: 18, color: '5A6A7C' })],
    })],
  });
  const doc = new D.Document({
    creator: 'SAREN Report Studio',
    title: model.title,
    description: 'گزارش تولیدشده توسط استودیو گزارش سارن در ' + model.generatedAt,
    styles: { default: { document: { run: { font: { name: FONT, hint: 'cs' }, size: 22, rightToLeft: true }, paragraph: { bidirectional: true } } } },
    sections: [{
      properties: {
        page: {
          size: { width: pageW, height: pageH, orientation: landscape ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT },
          margin: { top: margin, right: margin, bottom: margin, left: margin, header: 360, footer: 360 },
          bidi: true,
        },
      },
      headers: { default: header },
      footers: { default: footer },
      children,
    }],
  });
  return D.Packer.toBlob(doc);
}
