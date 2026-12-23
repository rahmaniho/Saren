/* SAREN Report Studio — شکل\u200Cدهندهٔ متن فارسی/عربی برای PDF (فرم\u200Cهای ارائه\u200Cای + ترتیب دیداری راست\u200Cبه\u200Cچپ)
   خروجی: رشته\u200Cای با حروف به\u200Cهم\u200Cپیوسته (Presentation Forms) که در jsPDF به\u200Cدرستی و به\u200Cصورت قابل\u200Cاستخراج رسم می\u200Cشود. */
'use strict';

function rsCharClass(ch) {
  const c = ch.codePointAt(0);
  if ((c >= 0x30 && c <= 0x39) || (c >= 0x660 && c <= 0x669) || (c >= 0x6f0 && c <= 0x6f9) || c === 0x66b || c === 0x66c) return 'digit';
  if (c >= 0x590 && c <= 0x8ff) return 'rtl';
  if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || c >= 0xc0) return 'ltr';
  return 'neutral';
}

/* شکل\u200Cدهی یک قطعهٔ خالص راست\u200Cبه\u200Cچپ (بدون عدد/لاتین): تبدیل به فرم ارائه\u200Cای و معکوس\u200Cکردن ترتیب دیداری */
function rsShapeRTL(word) {
  const forms = window.RS_FORMS || {}, lig = window.RS_LIG || {};
  const dual = window.RS_DUAL || '', right = window.RS_RIGHT || '';
  const chars = Array.from(word);
  const toks = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\u200D' || ch === '\u200C') { toks.push({ zw: ch === '\u200D' ? 'zwj' : 'zwnj' }); continue; }
    const nx = chars[i + 1];
    if (ch === 'ل' && nx && String('اآأإ').indexOf(nx) >= 0 && lig[ch + nx]) {
      toks.push({ lig: ch + nx, rightJoin: true });
      i++;
      continue;
    }
    toks.push({ ch, dual: dual.indexOf(ch) >= 0, rightJoin: right.indexOf(ch) >= 0 });
  }
  const canJoinBack = (t) => !!t && (t.dual || t.rightJoin || !!t.lig);
  const canJoinFwd = (t) => !!t && t.dual;
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.zw) continue;
    let joinPrev = false, joinNext = false;
    const prev = toks[i - 1], next = toks[i + 1];
    if (prev && prev.zw === 'zwj') joinPrev = canJoinBack(t);
    else if (prev && !prev.zw) joinPrev = canJoinFwd(prev) && canJoinBack(t);
    if (next && next.zw === 'zwj') joinNext = t.dual;
    else if (next && !next.zw) joinNext = t.dual && canJoinBack(next);
    if (t.lig) {
      const pair = lig[t.lig];
      out.push(joinPrev ? pair[1] : pair[0]);
    } else if (forms[t.ch]) {
      const f = forms[t.ch];
      out.push(joinPrev && joinNext ? f[3] : joinPrev ? f[1] : joinNext ? f[2] : f[0]);
    } else {
      const mirror = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{' };
      out.push(mirror[t.ch] || t.ch);
    }
  }
  return out.reverse().join('');
}

/* شکل\u200Cدهی کامل رشتهٔ مخلوط (فارسی + عدد + لاتین + علائم) برای رسم دیداری صحیح */
function rsShape(text) {
  const s = String(text == null ? '' : text);
  if (!s) return s;
  const runs = [];
  let cur = null;
  const pushCh = (ch) => {
    let cls = rsCharClass(ch);
    if (ch === ' ' || ch === '	') cls = 'rtl';
    else if (cls === 'neutral') cls = cur ? cur.cls : 'rtl';
    if (cls === 'digit' && cur && cur.cls === 'ltr') cls = 'ltr';
    if (cls === 'ltr' && cur && cur.cls === 'digit') cls = 'digit';
    if (!cur || cur.cls !== cls) { cur = { cls, text: '' }; runs.push(cur); }
    cur.text += ch;
  };
  Array.from(s).forEach(pushCh);
  /* چسباندن ارقام به قطعهٔ قبلیِ عددی وقتی جداکننده (٬/٫/./,/\u200C/) بین ارقام است */
  if (!runs.some((r) => r.cls === 'rtl')) return s;
  return runs.reverse().map((r) => (r.cls === 'rtl' ? rsShapeRTL(r.text) : r.text)).join('').replace(/ {2,}/g, ' ');
}
