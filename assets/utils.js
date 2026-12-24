/* Saren — ابزارهای عمومی: قالب‌بندی فارسی، تاریخ شمسی، مبلغ به حروف، آیکن‌ها */
'use strict';

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let _uid = 1000;
const uid = (p) => (p || 'id') + '-' + (++_uid) + '-' + Date.now().toString(36);

/* ---------- اعداد و پول ---------- */
const faNum = (n) => {
  const num = Number(n) || 0;
  const abs = Math.abs(Math.round(num));
  let s = abs.toLocaleString('en-US').replace(/,/g, '٬');
  const latin = (typeof state !== 'undefined' && state && state.appearance && state.appearance.persianDigits === false);
  if (!latin) s = s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
  return (num < 0 && Math.round(Math.abs(num)) > 0 ? '−' : '') + s;
};
const enNum = (n) => String(Math.round(Number(n) || 0)); // برای ورودی‌ها و کدها
const toFaDigits = (s) => String(s ?? '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
const toEnDigits = (s) => String(s ?? '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const parseNum = (s) => {
  if (typeof s === 'number') return s;
  const t = toEnDigits(String(s ?? '')).replace(/[^0-9.\-]/g, '');
  const v = parseFloat(t);
  return isNaN(v) ? 0 : v;
};
let _currency = 'تومان';
const money = (n) => faNum(n) + ' ' + _currency;
const moneyPlain = (n) => faNum(n);

/* ---------- تاریخ شمسی ---------- */
function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function addDaysISO(n, fromISO) {
  const base = fromISO ? new Date(fromISO + 'T12:00:00') : new Date();
  base.setDate(base.getDate() + (Number(n) || 0));
  return base.getFullYear() + '-' + String(base.getMonth() + 1).padStart(2, '0') + '-' + String(base.getDate()).padStart(2, '0');
}
function daysDiff(fromISO, toISO) {
  const a = new Date((fromISO || todayISO()) + 'T12:00:00');
  const b = new Date((toISO || todayISO()) + 'T12:00:00');
  return Math.round((b - a) / 86400000);
}
const _jalaliFmt = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' });
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return esc(iso);
  return _jalaliFmt.format(d).replace(/\d/g, (x) => '۰۱۲۳۴۵۶۷۸۹'[+x]);
}
const MONTH_NAMES_J = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
function jalaliParts(iso) {
  const d = new Date((iso || todayISO()) + 'T12:00:00');
  const parts = new Intl.DateTimeFormat('fa-IR-u-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d);
  const o = {};
  parts.forEach((p) => { o[p.type] = p.value; });
  return { jy: +o.year, jm: +o.month, jd: +o.day };
}
function inRange(iso, preset, custom) {
  if (!iso || preset === 'all') return true;
  const t = todayISO();
  if (preset === 'today') return iso === t;
  if (preset === '7d') return daysDiff(addDaysISO(-6), iso) >= 0 && iso <= t;
  if (preset === '30d') return daysDiff(addDaysISO(-29), iso) >= 0 && iso <= t;
  if (preset === '3m') return daysDiff(addDaysISO(-89), iso) >= 0 && iso <= t;
  if (preset === 'thisMonth') {
    const a = jalaliParts(iso), b = jalaliParts(t);
    return a.jy === b.jy && a.jm === b.jm;
  }
  if (preset === 'thisYear') return jalaliParts(iso).jy === jalaliParts(t).jy;
  if (preset === 'custom') {
    if (custom && custom.from && iso < custom.from) return false;
    if (custom && custom.to && iso > custom.to) return false;
    return true;
  }
  return true;
}
const rangeLabel = (preset) => ({ today: 'امروز', '7d': '۷ روز اخیر', '30d': '۳۰ روز اخیر', thisMonth: 'این ماه', '3m': 'سه ماه اخیر', thisYear: 'سال جاری', all: 'همه', custom: 'بازه دلخواه' }[preset] || preset);

/* ---------- مبلغ به حروف (فارسی) ---------- */
function amountWords(n) {
  n = Math.round(Math.abs(Number(n) || 0));
  if (n === 0) return 'صفر تومان';
  const ones = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
  const teens = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
  const tens = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
  const hundreds = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
  const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد', 'بیلیارد'];
  const three = (g) => {
    const parts = [];
    const h = Math.floor(g / 100), t = Math.floor((g % 100) / 10), o = g % 10;
    if (h) parts.push(hundreds[h]);
    if (t === 1) parts.push(teens[o]);
    else {
      if (t) parts.push(tens[t]);
      if (o) parts.push(ones[o]);
    }
    return parts.join(' و ');
  };
  const groups = [];
  let x = n, i = 0;
  while (x > 0 && i < scales.length) {
    const g = x % 1000;
    if (g) {
      let w = three(g);
      if (scales[i]) {
        if (g === 1 && i === 1) w = 'هزار';
        else w += ' ' + scales[i];
      }
      groups.unshift(w);
    }
    x = Math.floor(x / 1000); i++;
  }
  return groups.join(' و ') + ' تومان';
}

/* ---------- بارکد CSS ---------- */
function barcodeHTML(text) {
  let seed = 7;
  const code = String(text || 'SARAN');
  let bars = '';
  for (let i = 0; i < 42; i++) {
    seed = (seed * 9301 + 49297) % 233280;
    const r = seed / 233280;
    const w = r < 0.35 ? 1 : r < 0.7 ? 2 : r < 0.9 ? 3 : 4;
    bars += '<span style="width:' + w + 'px"></span><span style="width:1px;background:transparent"></span>';
  }
  return '<div class="barcode" dir="ltr" title="' + esc(code) + '">' + bars + '</div>';
}

/* ---------- آیکن‌های SVG ---------- */
/* صدای «دینگ» ملایم اعلان جدید (WebAudio — بدون فایل صوتی؛ دو نت نرم با محو تدریجی) */
let _dingCtx = null, _lastDingAt = 0;
function playNotifDing() {
  if (typeof state !== 'undefined' && state && state.notifSound === false) return;
  const now = Date.now();
  if (now - _lastDingAt < 2500) return;
  _lastDingAt = now;
  try { if (navigator.vibrate) navigator.vibrate(35); } catch (e) { void e; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    _dingCtx = _dingCtx || new AC();
    if (_dingCtx.state === 'suspended') _dingCtx.resume();
    const t0 = _dingCtx.currentTime;
    [[1318.5, 0], [1760, 0.15]].forEach((pair) => {
      const o = _dingCtx.createOscillator();
      const g = _dingCtx.createGain();
      o.type = 'sine';
      o.frequency.value = pair[0];
      const s = t0 + pair[1];
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.11, s + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.6);
      o.connect(g); g.connect(_dingCtx.destination);
      o.start(s); o.stop(s + 0.65);
    });
  } catch (e) { void e; }
}
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.8-3.2 3.2-5 6-5s5.2 1.8 6 5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M17.5 15.2c2 .6 3.2 2.1 3.7 4.3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-3.8 4-6 8-6s7.2 2.2 8 6"/>',
  userPlus: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.7-3.2 3.4-5 7-5"/><path d="M19 8v6M16 11h6"/>',
  userGear: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.7-3.2 3.4-5 7-5 1 0 2 .2 2.8.6"/><path d="M18.5 15.5a2 2 0 1 0 0 .01M20 18h.01M18.5 20.5h.01M16 18h.01M21 18h.01"/>',
  dots: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  bell: '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  back: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevL: '<path d="m14 6-6 6 6 6"/>',
  chevR: '<path d="m10 6 6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  leaf: '<path d="M5 19C5 10.5 10 5 20 4c-1 10-5.5 15-15 15Z"/><path d="M5 19c2.5-5.5 6-8.5 10-10"/>',
  alert: '<path d="M12 3 2.5 20h19Z"/><path d="M12 10v4M12 17.2h.01"/>',
  wallet: '<path d="M4 7a3 3 0 0 1 3-3h11a1 1 0 0 1 1 1v2"/><path d="M3 7v10a3 3 0 0 0 3 3h13a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H6a3 3 0 0 1-3-3Z"/><circle cx="16.5" cy="14.5" r="1.2" fill="currentColor" stroke="none"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" transform="translate(-1 0)"/>',
  scale: '<path d="M12 3v18M8 21h8M12 6H5m7 0h7"/><path d="M5 6l-2.5 6a3.5 3.5 0 0 0 5 0Z"/><path d="M19 6l-2.5 6a3.5 3.5 0 0 0 5 0Z"/>',
  landmark: '<path d="M3 21h18M4 18h16M6 18v-7M10 18v-7M14 18v-7M18 18v-7"/><path d="m12 3 9 5H3Z"/>',
  accOverview: '<path d="M5 19a8.5 8.5 0 1 1 14 0"/><path d="m12 15 3.8-3.8"/><circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none"/><path d="M3 19h18"/>',
  accTree: '<rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="3" y="16" width="6" height="5" rx="1.5"/><rect x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v3.5M6 11.5h12M6 11.5V16M18 11.5V16"/>',
  accDocs: '<path d="M6 2h12v19l-3-2-3 2-3-2-3 2Z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  accLedger: '<path d="M12 6c-2-1.6-4.6-2.2-8-2v14c3.4 0 6 .6 8 2 2-1.4 4.6-2 8-2V4c-3.4 0-6 .6-8 2Z"/><path d="M12 6v14"/>',
  accDetail: '<path d="M12 6c-2-1.6-4.6-2.2-8-2v14c3.4 0 6 .6 8 2 2-1.4 4.6-2 8-2V4c-3.4 0-6 .6-8 2Z"/><path d="M12 6v14"/><path d="M14.6 9.8h2.9M14.6 12.8h2.9M14.6 15.8h2"/>',
  accNew: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M12 11.5v5M9.5 14h5"/>',
  accEi: '<path d="M4 7.5h11M12.5 4 16 7.5 12.5 11"/><path d="M20 16.5H9M11.5 13 8 16.5l3.5 3.5"/>',
  accClose: '<rect x="3" y="4" width="18" height="16" rx="3"/><rect x="7" y="8" width="10" height="8" rx="2"/><path d="M12 8.2v1.6M12 14.2v1.6M8.2 12h1.6M14.2 12h1.6"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  accAssets: '<path d="M4 21V9.5L10 14V9.5l6 4.5V5.5h4V21"/><path d="M2.5 21h19"/><path d="M7.5 17.5h.01M12 17.5h.01"/>',
  accOpening: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="m12 11.2.85 1.75 1.95.3-1.4 1.35.35 1.9L12 15.6l-1.75.9.35-1.9-1.4-1.35 1.95-.3Z"/>',
  accReports: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 17v-3.5M12 17V10M15 17v-5"/>',
  droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="17" r="2.6"/>',
  receipt: '<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21Z"/><path d="M9 8h6M9 12h6"/>',
  download: '<path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5"/><path d="M4 19h16"/>',
  upload: '<path d="M12 15V3m0 0 4.5 4.5M12 3 7.5 7.5"/><path d="M4 19h16"/>',
  printer: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 14h10v7H7Z"/>',
  save: '<path d="M5 3h11l5 5v13H5Z"/><path d="M8 3v5h8V3"/><rect x="8" y="14" width="8" height="7"/>',
  sliders: '<path d="M5 7h9M18 7h1M5 17h3M12 17h7"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  shield: '<path d="M12 3 5 5.8v5.4c0 4.6 3 8.2 7 9.8 4-1.6 7-5.2 7-9.8V5.8Z"/><path d="m9 12 2 2 4-4.5"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16 7l3 3"/>',
  store: '<path d="M4 7l1.2-3h13.6L20 7"/><path d="M4 7a2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.6 0A2.8 2.8 0 0 0 20 7"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-6h5v6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2s-.8-1.6-.8-2.6c0-1.2 1-2 2.3-2H18a3 3 0 0 0 3-3c0-4.7-4-8.4-9-8.4Z"/><circle cx="7.5" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.5" cy="10" r="1.1" fill="currentColor" stroke="none"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>',
  pencil: '<path d="M4 20h4L19.5 8.5a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  volumeOn: '<path d="M11 5 6.5 9H3v6h3.5L11 19Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 5.8a8.8 8.8 0 0 1 0 12.4"/>',
  volumeOff: '<path d="M11 5 6.5 9H3v6h3.5L11 19Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  phone: '<path d="M5 4h4l1.5 4.5L8 10a13 13 0 0 0 6 6l1.5-2.5L20 15v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  pin: '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 3h2l2.4 12.4a1.5 1.5 0 0 0 1.5 1.1h7.9a1.5 1.5 0 0 0 1.5-1.2L20 7H6"/>',
  truck: '<path d="M2 6h12v11H2z"/><path d="M14 10h4l4 4v3h-8"/><circle cx="7" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 14h9"/>',
  wheat: '<path d="M12 22V8"/><path d="M12 8C12 5 10 3 7 3c0 3 2 5 5 5ZM12 8c0-3 2-5 5-5 0 3-2 5-5 5Z"/><path d="M12 14c0-3-2-5-5-5 0 3 2 5 5 5ZM12 14c0-3 2-5 5-5 0 3-2 5-5 5Z"/>',
  sprout: '<path d="M12 22v-8"/><path d="M12 14c0-4-3-7-8-7 0 5 3 8 8 7Z"/><path d="M12 11c0-4 3-7 8-7 0 5-3 8-8 7Z"/>',
  flower: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="6" r="2.6"/><circle cx="17" cy="10" r="2.6"/><circle cx="15" cy="16.5" r="2.6"/><circle cx="9" cy="16.5" r="2.6"/><circle cx="7" cy="10" r="2.6"/>',
  tree: '<circle cx="12" cy="8" r="5"/><path d="M12 13v8M8 21h8"/>',
  bird: '<path d="M20 4c-1 4-3 6-6 7-2.5.8-5 .5-7-1 1 4 4 7 8 7"/><path d="M15 17c-1 2-1 4 .5 6"/><path d="M9 10c-2-1-4-1-6 0 2 1 3 2 4 4"/>',
  bug: '<ellipse cx="12" cy="13" rx="5" ry="6"/><path d="M12 7V4M12 13H4M12 13h8M5 21l3-3M19 21l-3-3M7 7l-3-2M17 7l3-2"/>',
  tractor: '<circle cx="7" cy="17" r="3"/><circle cx="17.5" cy="18.5" r="2.2"/><path d="M10 17h5.3M7 14V7h6l2.5 5H19v4.3"/><path d="M13 7v5"/>',
  flame: '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1.2-3.4-2.5-5-.3 1.2-1 2-2 2.5C12.5 8 13 5 12 3Z"/>',
  cloudSun: '<circle cx="8" cy="8" r="2.6"/><path d="M8 2.5v1.5M2.5 8H4M4.2 4.2l1 1"/><path d="M10 21h8a3.5 3.5 0 0 0 .8-6.9A5 5 0 0 0 9.6 15 3.4 3.4 0 0 0 10 21Z"/>',
  cherry: '<circle cx="8" cy="17" r="3.4"/><circle cx="16.5" cy="18.5" r="2.8"/><path d="M8 13.6C9 9 12 5.5 17 4"/><path d="M17 4c0 3-2 5-5 5"/>',
  heart: '<path d="M12 20.5C5 16 2.5 12.4 2.5 9a4.8 4.8 0 0 1 8-3.2A4.8 4.8 0 0 1 21.5 9c0 3.4-2.5 7-9.5 11.5Z"/>',
  crown: '<path d="m3 8 4.5 3.5L12 5l4.5 6.5L21 8l-1.6 10H4.6Z"/><path d="M5 21h14"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8Z"/>',
  gem: '<path d="m7 4h10l4 5-9 12L3 9Z"/><path d="M3 9h18M7 4l3.5 5L12 21l1.5-12L17 4"/>',
  logout: '<path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"/><path d="m10 12 10 0m0 0-3.5-3.5M20 12l-3.5 3.5"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 1 2.5 6"/><path d="M3.5 12H8M3.5 12l2-4"/><path d="M12 8v4.5l3 2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-8 8Z"/><circle cx="7.5" cy="7.5" r="1.4"/>',
  eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/>',
  undo: '<path d="M8 5 4 9l4 4"/><path d="M4 9h9a7 7 0 0 1 0 14h-3"/>',
  send: '<path d="m21 3-9.5 9.5M21 3 14 21l-2.5-8.5L3 10Z"/>',
  banknote: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5h.01M18 14.5h.01"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  sparkles: '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  hierarchy: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12m0 0-6.5 4.5M12 12l6.5 4.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  docPlus: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M12 11v6M9 14h6"/>',
  piggy: '<path d="M5 12.5a7 5.2 0 1 1 13.5 1.2c-.4 1.4-1.6 2.3-3 2.8l.8 2.5h-2.2l-.9-2.1H9.9L9 19H6.8l.7-2.7C6.1 15.7 5.2 14.3 5 12.5Z"/><circle cx="9.2" cy="11.2" r=".7" fill="currentColor" stroke="none"/><path d="M12.5 4.2c1.6-1 3.6-.9 5 .6"/>',
  trendDown: '<path d="m3 7 6 6 4-4 8 8"/><path d="M14 17h7v-7"/>',
  checkSquare: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
  external: '<path d="M14 4h6v6M20 4 11 13"/><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/>',
  calcPlus: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M12 10v6M9 13h6"/><path d="M8.5 6.5h7"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12.6 2.6 2.6 5-5.6"/>',
};
function icon(name, cls) {
  return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.box) + '</svg>';
}

/* آواتارهای آماده کشاورزی (بر اساس اسکرین‌شات حساب کاربری) */
/* آواتارها: گرافیک‌های تخصصی کشاورزی (صحنه‌های SVG رنگی ۶۴×۶۴) */
const AVATARS = [
  { id: 'tractor', label: 'تراکتور', bg: '#DBEAFE', art: '<rect x="0" y="52" width="64" height="12" fill="#BBF7D0"/><rect x="15" y="20" width="4.5" height="12" rx="1.5" fill="#475569"/><path d="M11 43V32h22l6 7h13v4H11z" fill="#2563EB"/><rect x="35" y="12" width="17" height="21" rx="3" fill="#2563EB"/><rect x="38.5" y="15.5" width="10" height="9" rx="1.5" fill="#BFDBFE"/><rect x="8" y="39" width="5" height="4.5" rx="1.2" fill="#FDE047"/><circle cx="43" cy="45" r="10" fill="#1F2937"/><circle cx="43" cy="45" r="4.5" fill="#E5E7EB"/><circle cx="17" cy="49" r="6.5" fill="#1F2937"/><circle cx="17" cy="49" r="2.8" fill="#E5E7EB"/>' },
  { id: 'wheat', label: 'خوشه گندم', bg: '#FEF3C7', art: '<path d="M32 60V18" stroke="#B45309" stroke-width="3" stroke-linecap="round"/><ellipse cx="25" cy="25" rx="4.2" ry="9" fill="#F59E0B" transform="rotate(-38 25 25)"/><ellipse cx="39" cy="25" rx="4.2" ry="9" fill="#F59E0B" transform="rotate(38 39 25)"/><ellipse cx="24" cy="37" rx="4.2" ry="9" fill="#FBBF24" transform="rotate(-38 24 37)"/><ellipse cx="40" cy="37" rx="4.2" ry="9" fill="#FBBF24" transform="rotate(38 40 37)"/><ellipse cx="32" cy="13" rx="4.4" ry="9.5" fill="#F59E0B"/><path d="M32 8l-7-6M32 6V1M32 8l7-6" stroke="#D97706" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M32 49c-9-2-15-8-17-16 8 2 14 8 17 16z" fill="#84CC16"/><path d="M32 53c9-2 15-8 17-16-8 2-14 8-17 16z" fill="#65A30D"/>' },
  { id: 'sprout', label: 'نهال', bg: '#ECFCCB', art: '<circle cx="49" cy="12" r="5" fill="#FACC15"/><path d="M32 50V35" stroke="#16A34A" stroke-width="3.5" stroke-linecap="round"/><path d="M32 37C24 31 15 31 10 23c9-2 18 2 22 14z" fill="#22C55E"/><path d="M32 33c8-6 17-6 22-14-9-2-18 2-22 14z" fill="#16A34A"/><path d="M6 64V56c7-6 16-9 26-9s19 3 26 9v8z" fill="#92400E"/><path d="M20 55c3.5-3 7.5-4.5 12-4.5s8.5 1.5 12 4.5" stroke="#B45309" stroke-width="2.2" fill="none" stroke-linecap="round"/>' },
  { id: 'field', label: 'مزرعه و آفتاب', bg: '#E0F2FE', art: '<circle cx="16" cy="13" r="3.4" fill="#FFFFFF"/><circle cx="21" cy="11.5" r="4.4" fill="#FFFFFF"/><circle cx="26.5" cy="13.5" r="3" fill="#FFFFFF"/><circle cx="47" cy="15" r="6.5" fill="#FACC15"/><path d="M47 4v4M47 22v4M36 15h-4M58 15h4M39.2 7.2l2.8 2.8M54.8 20l2.8 2.8M54.8 10l-2.8 2.8M39.2 22.8l2.8-2.8" stroke="#F59E0B" stroke-width="2.4" stroke-linecap="round"/><rect x="0" y="38" width="64" height="26" fill="#A3E635"/><path d="M32 38 10 64M32 38l-7 26M32 38l7 26M32 38l22 26" stroke="#65A30D" stroke-width="2.4"/><path d="M0 38h64" stroke="#4D7C0F" stroke-width="3"/>' },
  { id: 'barn', label: 'انبار و سیلو', bg: '#FFE4E6', art: '<rect x="0" y="54" width="64" height="10" fill="#BBF7D0"/><rect x="48" y="23" width="9" height="31" fill="#9CA3AF"/><path d="M48 23a4.5 4.5 0 0 1 9 0z" fill="#6B7280"/><path d="M10 54V30l20-15 20 15v24z" fill="#DC2626"/><path d="M6 31l24-18 24 18-3.5 4.5L30 21.5 9.5 35.5z" fill="#991B1B"/><rect x="24" y="38" width="12" height="16" fill="#7F1D1D"/><path d="M26 40l8 12M34 40l-8 12" stroke="#FECACA" stroke-width="2.4" stroke-linecap="round"/><rect x="27" y="27" width="6" height="6" rx="1.2" fill="#FECACA"/>' },
  { id: 'droplet', label: 'قطره و جوانه', bg: '#F0F9FF', art: '<path d="M32 4S15 25 15 38a17 17 0 0 0 34 0C49 25 32 4 32 4z" fill="#38BDF8"/><ellipse cx="24" cy="31" rx="3" ry="6.5" fill="#BAE6FD" transform="rotate(-16 24 31)"/><path d="M32 49V37" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/><path d="M32 39C27 34 22 33 19 28c6-1 11 2 13 11z" fill="#FFFFFF"/><path d="M32 36c5-5 10-6 13-11-6-1-11 2-13 11z" fill="#FFFFFF"/>' },
  { id: 'sprayer', label: 'سم‌پاش', bg: '#E0E7FF', art: '<path d="M42 35c6 3 8 8 5.5 13" stroke="#334155" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="52" cy="51" r="2" fill="#38BDF8"/><circle cx="57.5" cy="55" r="1.7" fill="#38BDF8"/><circle cx="50" cy="57.5" r="1.4" fill="#7DD3FC"/><circle cx="58" cy="49" r="1.3" fill="#7DD3FC"/><rect x="19" y="23" width="23" height="32" rx="6" fill="#0EA5E9"/><path d="M23.5 24c0-6.5 3.2-9.5 7-9.5s7 3 7 9.5" stroke="#0369A1" stroke-width="3" fill="none"/><rect x="26.5" y="11" width="8" height="6" rx="2" fill="#0369A1"/><path d="M24 36h13M24 44h13" stroke="#7DD3FC" stroke-width="3" stroke-linecap="round"/>' },
  { id: 'seedbag', label: 'کیسه بذر', bg: '#FEF3C7', art: '<path d="M27 15h10c1 5 5 8.5 6 13.5 2 9 .5 19.5-4.5 24.5-1.7 1.7-4 2.6-6.5 2.6s-4.8-.9-6.5-2.6C20.5 48 19 37.5 21 28.5c1-5 5-8.5 6-13.5z" fill="#D97706"/><rect x="24.5" y="10.5" width="15" height="6.5" rx="3.2" fill="#92400E"/><path d="M27.5 20h9" stroke="#92400E" stroke-width="2.6" stroke-linecap="round"/><rect x="23.5" y="32" width="17" height="14" rx="2.5" fill="#FFFBEB"/><path d="M32 43v-6" stroke="#15803D" stroke-width="2.2" stroke-linecap="round"/><path d="M32 39c-3-.5-5-2.5-5.5-5.5 3 .5 5 2.5 5.5 5.5z" fill="#22C55E"/><path d="M32 37c3-.5 5-2.5 5.5-5.5-3 .5-5 2.5-5.5 5.5z" fill="#16A34A"/>' },
  { id: 'greenhouse', label: 'گلخانه', bg: '#ECFEFF', art: '<path d="M10 54V34a22 22 0 0 1 44 0v20z" fill="#A5F3FC" fill-opacity=".6"/><path d="M32 52V41" stroke="#16A34A" stroke-width="3" stroke-linecap="round"/><path d="M32 43c-5-4-10-4.5-13-9.5 6-1 11 1.5 13 9.5z" fill="#22C55E"/><path d="M32 40c5-4 10-4.5 13-9.5-6-1-11 1.5-13 9.5z" fill="#16A34A"/><path d="M23 52c2.5-3 5.5-4.5 9-4.5s6.5 1.5 9 4.5z" fill="#92400E"/><path d="M10 34a22 22 0 0 1 44 0M32 12v40M19.5 54V31M44.5 54V31" stroke="#0891B2" stroke-width="2.4" fill="none"/><rect x="7" y="52" width="50" height="5" rx="2.2" fill="#0E7490"/>' },
  { id: 'drone', label: 'پهپاد کشاورزی', bg: '#EDE9FE', art: '<path d="M4 20h56M4 32h56M4 44h56" stroke="#DDD6FE" stroke-width="5"/><path d="M21 21l7.5 6M43 21l-7.5 6M21 43l7.5-6M43 43l-7.5-6" stroke="#374151" stroke-width="4" stroke-linecap="round"/><circle cx="15" cy="16" r="7.5" fill="none" stroke="#6B7280" stroke-width="3"/><circle cx="49" cy="16" r="7.5" fill="none" stroke="#6B7280" stroke-width="3"/><circle cx="15" cy="48" r="7.5" fill="none" stroke="#6B7280" stroke-width="3"/><circle cx="49" cy="48" r="7.5" fill="none" stroke="#6B7280" stroke-width="3"/><circle cx="32" cy="32" r="7" fill="#111827"/><circle cx="32" cy="32" r="3" fill="#F59E0B"/><circle cx="15" cy="16" r="2" fill="#374151"/><circle cx="49" cy="16" r="2" fill="#374151"/><circle cx="15" cy="48" r="2" fill="#374151"/><circle cx="49" cy="48" r="2" fill="#374151"/>' },
  { id: 'hat', label: 'کلاه حصیری', bg: '#FFEDD5', art: '<ellipse cx="32" cy="38" rx="26" ry="7" fill="#FBBF24" stroke="#D97706" stroke-width="1.6"/><path d="M17 35C17 21 23 12 32 12s15 9 15 23z" fill="#F59E0B"/><path d="M18.2 30.5C24 27.5 40 27.5 45.8 30.5l.8 4.5C40 32 24 32 17.4 35z" fill="#B45309"/><path d="M44 31c3-5 3-8 1-12-3 3-3.5 7-1 12z" fill="#65A30D"/>' },
  { id: 'leaf', label: 'برگ', bg: '#DCFCE7', art: '<path d="M52 11C37 12 22 22 14.5 38.5c-1.6 4.6.9 9.3 5.6 9.8C37 50.5 51 35.5 52.5 20c.2-3.2.1-6.3-.5-9z" fill="#22C55E"/><path d="M19 47C27 35 38 24 50 14.5" stroke="#15803D" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M27 39.5l-6.5-.8M33.5 32.5l-6.5-.8M40 25.5l-6.5-.8" stroke="#15803D" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M17.5 50.5c-2 3-4.8 5-8 6.5" stroke="#15803D" stroke-width="2.6" stroke-linecap="round" fill="none"/>' },
];
function agriAvatarArt(a) {
  return '<svg viewBox="0 0 64 64" aria-hidden="true">' + (a.art || '') + '</svg>';
}
function avatarHTML(user, sizeCls) {
  const a = AVATARS.find((x) => x.id === (user && user.avatar)) || AVATARS[0];
  return '<span class="avatar agri-avatar ' + (sizeCls || '') + '" style="background:' + a.bg + '" title="' + a.label + '">' + agriAvatarArt(a) + '</span>';
}
function logoHTML(sizeCls) {
  if (state && state.shop && state.shop.logoData) {
    return '<img class="shop-logo ' + (sizeCls || '') + '" src="' + state.shop.logoData + '" alt="لوگو">';
  }
  return '<img class="shop-logo brand-badge ' + (sizeCls || '') + '" src="assets/logo-saren.jpg" alt="لوگوی سارن">';
}

/* ---------- خروجی فایل ---------- */
function downloadBlob(filename, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function downloadCSV(filename, rows) {
  const csv = rows.map((r) => r.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  downloadBlob(filename, new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
}


/* ================= تقویم شمسی: تبدیل، پارس ورودی، انتخاب‌گر تاریخ ================= */
function _jdiv(a, b) { return Math.trunc(a / b); }
function _jmod(a, b) { return a - Math.trunc(a / b) * b; }
function _jalCal(jy) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jm = 0, jump = 0, leap = 0, n = 0, i = 0;
  if (jy < jp || jy >= breaks[bl - 1]) throw new Error('سال شمسی نامعتبر: ' + jy);
  for (i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += _jdiv(jump, 33) * 8 + _jdiv(_jmod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ += _jdiv(n, 33) * 8 + _jdiv(_jmod(n, 33) + 3, 4);
  if (_jmod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = _jdiv(gy, 4) - _jdiv((_jdiv(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + _jdiv(jump + 4, 33) * 33;
  leap = _jmod(_jmod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap: leap, gy: gy, march: march };
}
function _g2d(gy, gm, gd) {
  let d = _jdiv((gy + _jdiv(gm - 8, 6) + 100100) * 1461, 4) + _jdiv(153 * _jmod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - _jdiv(_jdiv(gy + 100100 + _jdiv(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function _d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + _jdiv(_jdiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = _jdiv(_jmod(j, 1461), 4) * 5 + 308;
  const gd = _jdiv(_jmod(i, 153), 5) + 1;
  const gm = _jmod(_jdiv(i, 153), 12) + 1;
  const gy = _jdiv(j, 1461) - 100100 + _jdiv(8 - gm, 6);
  return { gy: gy, gm: gm, gd: gd };
}
function _j2d(jy, jm, jd) {
  const r = _jalCal(jy);
  return _g2d(r.gy, 3, r.march) + (jm - 1) * 31 - _jdiv(jm, 7) * (jm - 7) + jd - 1;
}
function _d2j(jdn) {
  const gy = _d2g(jdn).gy;
  let jy = gy - 621;
  const r = _jalCal(jy);
  const jdn1f = _g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jm = 0, jd = 0;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + _jdiv(k, 31);
      jd = _jmod(k, 31) + 1;
      return { jy: jy, jm: jm, jd: jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + _jdiv(k, 30);
  jd = _jmod(k, 30) + 1;
  return { jy: jy, jm: jm, jd: jd };
}
function toJalaali(gy, gm, gd) { return _d2j(_g2d(gy, gm, gd)); }
function toGregorian(jy, jm, jd) { return _d2g(_j2d(jy, jm, jd)); }
function isLeapJalaali(jy) { return _jalCal(jy).leap === 0; }
function jalaliMonthDays(jy, jm) { return jm <= 6 ? 31 : jm <= 11 ? 30 : (isLeapJalaali(jy) ? 30 : 29); }
function jalaliToISO(jy, jm, jd) {
  const g = toGregorian(jy, jm, jd);
  return g.gy + '-' + String(g.gm).padStart(2, '0') + '-' + String(g.gd).padStart(2, '0');
}
/* پارس تاریخ ورودی کاربر: شمسی (ارقام فارسی/لاتین، جداکننده / - . ) یا ISO میلادی — خروجی ISO یا '' */
function parseDateInput(str) {
  if (!str) return '';
  const s = String(str).trim()
    .replace(/[۰-۹]/g, (c) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m && +m[1] >= 1600) {
    const iso = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    return isNaN(new Date(iso + 'T12:00:00')) ? '' : iso;
  }
  m = s.match(/^(\d{3,4})[\/\-.](\d{1,2})(?:[\/\-.](\d{1,2}))?$/);
  if (!m) return '';
  const jy = +m[1], jm = +m[2], jd = m[3] ? +m[3] : 1;
  if (jy < 1200 || jy > 1600 || jm < 1 || jm > 12 || jd < 1 || jd > jalaliMonthDays(jy, jm)) return '';
  try { return jalaliToISO(jy, jm, jd); } catch (e) { return ''; }
}

/* ---------- انتخاب‌گر تقویم شمسی روی همه فیلدهای type=date ---------- */
let _jdPopup = null;
const _jdState = { target: null, display: null, jy: 0, jm: 0, open: false };
function _jdEnsurePopup() {
  if (_jdPopup) return _jdPopup;
  const d = document.createElement('div');
  d.id = 'jalaliPopup';
  d.className = 'jd-popup';
  d.hidden = true;
  document.body.appendChild(d);
  d.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
  d.addEventListener('click', (e) => {
    const dayBtn = e.target.closest('[data-jd-day]');
    const navBtn = e.target.closest('[data-jd-nav]');
    const todayBtn = e.target.closest('[data-jd-today]');
    if (dayBtn) { _jdPick(_jdState.jy, _jdState.jm, +dayBtn.dataset.jdDay); return; }
    if (navBtn) { _jdStep(+navBtn.dataset.jdNav); return; }
    if (todayBtn) { const t = jalaliParts(todayISO()); _jdPick(t.jy, t.jm, t.jd); }
  });
  _jdPopup = d;
  return d;
}
function _jdClose() {
  if (!_jdPopup) return;
  _jdPopup.hidden = true;
  _jdState.open = false;
  document.removeEventListener('mousedown', _jdDocDown, true);
  document.removeEventListener('scroll', _jdOnScroll, true);
}
function _jdOnScroll() { if (_jdState.open) requestAnimationFrame(_jdPosition); }
function _jdDocDown(e) {
  if (!_jdState.open) return;
  const t = e.target;
  if (_jdPopup && _jdPopup.contains(t)) return;
  if (t === _jdState.display || (t.classList && t.classList.contains('jd-text'))) return;
  _jdClose();
}
function _jdOpen(target, display) {
  _jdEnsurePopup();
  _jdState.target = target;
  _jdState.display = display;
  const cur = target.value ? jalaliParts(target.value) : jalaliParts(todayISO());
  _jdState.jy = cur.jy;
  _jdState.jm = cur.jm;
  _jdRender();
  _jdPopup.hidden = false;
  _jdState.open = true;
  document.addEventListener('mousedown', _jdDocDown, true);
  document.addEventListener('scroll', _jdOnScroll, true);
  _jdPosition();
  requestAnimationFrame(_jdPosition);
  setTimeout(_jdPosition, 80);
}
function _jdPosition() {
  if (!_jdPopup || !_jdState.display) return;
  const r = _jdState.display.getBoundingClientRect();
  const w = _jdPopup.offsetWidth, h = _jdPopup.offsetHeight;
  const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
  let top = r.bottom + 6;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  _jdPopup.style.left = left + 'px';
  _jdPopup.style.top = top + 'px';
}
function _jdStep(n) {
  let jm = _jdState.jm + n, jy = _jdState.jy;
  if (jm > 12) { jm = 1; jy += 1; }
  if (jm < 1) { jm = 12; jy -= 1; }
  _jdState.jm = jm; _jdState.jy = jy;
  _jdRender();
}
function _jdPick(jy, jm, jd) {
  const iso = jalaliToISO(jy, jm, jd);
  const target = _jdState.target, display = _jdState.display;
  if (target) { target.value = iso; target.dispatchEvent(new Event('change', { bubbles: true })); }
  if (display) display.value = fmtDate(iso);
  _jdClose();
  if (display) display.focus();
}
function _jdRender() {
  const jy = _jdState.jy, jm = _jdState.jm;
  const first = toGregorian(jy, jm, 1);
  const dow = new Date(Date.UTC(first.gy, first.gm - 1, first.gd)).getUTCDay();
  const offset = (dow + 1) % 7;
  const days = jalaliMonthDays(jy, jm);
  const sel = _jdState.target && _jdState.target.value ? jalaliParts(_jdState.target.value) : null;
  const today = jalaliParts(todayISO());
  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<span class="jd-day jd-blank"></span>';
  for (let d = 1; d <= days; d++) {
    let cls = 'jd-day';
    if (sel && sel.jy === jy && sel.jm === jm && sel.jd === d) cls += ' sel';
    if (today.jy === jy && today.jm === jm && today.jd === d) cls += ' today';
    cells += '<button type="button" class="' + cls + '" data-jd-day="' + d + '">' + faNum(d) + '</button>';
  }
  const wd = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map((w) => '<span class="jd-wd">' + w + '</span>').join('');
  _jdPopup.innerHTML =
    '<div class="jd-head">' +
      '<button type="button" class="jd-nav" data-jd-nav="-1" aria-label="ماه قبل">' + icon('chevR') + '</button>' +
      '<strong class="jd-title">' + MONTH_NAMES_J[jm - 1] + ' ' + faNum(jy) + '</strong>' +
      '<button type="button" class="jd-nav" data-jd-nav="1" aria-label="ماه بعد">' + icon('chevL') + '</button>' +
    '</div>' +
    '<div class="jd-grid jd-wdrow">' + wd + '</div>' +
    '<div class="jd-grid">' + cells + '</div>' +
    '<div class="jd-foot"><button type="button" class="jd-today" data-jd-today="1">امروز</button></div>';
}
function enhanceDateInputs(root) {
  _jdBoot();
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll('input[type="date"]').forEach((inp) => {
    if (inp.dataset.jdDone) return;
    inp.dataset.jdDone = '1';
    const disp = document.createElement('input');
    disp.type = 'text';
    disp.className = (inp.className || '') + ' jd-text';
    disp.setAttribute('inputmode', 'numeric');
    disp.setAttribute('autocomplete', 'off');
    disp.placeholder = '۱۴۰۵/۰۹/۳۰';
    if (inp.getAttribute('aria-label')) disp.setAttribute('aria-label', inp.getAttribute('aria-label'));
    if (inp.required) { inp.required = false; disp.required = true; }
    inp.classList.add('jd-hidden');
    const sync = () => { disp.value = inp.value ? fmtDate(inp.value) : ''; };
    const commit = () => {
      const raw = disp.value.trim();
      if (!raw) { inp.value = ''; inp.dispatchEvent(new Event('change', { bubbles: true })); sync(); return; }
      const iso = parseDateInput(raw);
      if (iso) { inp.value = iso; inp.dispatchEvent(new Event('change', { bubbles: true })); sync(); }
      else sync();
    };
    inp._jdDisplay = disp;
    inp.addEventListener('change', sync);
    disp.addEventListener('focus', () => { sync(); _jdOpen(inp, disp); });
    disp.addEventListener('click', () => { sync(); _jdOpen(inp, disp); });
    disp.addEventListener('change', commit);
    disp.addEventListener('blur', commit);
    sync();
    inp.parentNode.insertBefore(disp, inp);
  });
}
let _jdBootDone = false;
function _jdBoot() {
  if (_jdBootDone) return;
  _jdBootDone = true;
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t && t.type === 'date' && !t.dataset.jdDone) {
      enhanceDateInputs(document);
      if (t._jdDisplay) t._jdDisplay.focus();
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && _jdState.open) _jdClose(); });
  window.addEventListener('resize', () => { if (_jdState.open) _jdPosition(); });
}


/* ================= پشتیبان‌گیری و بازیابی (فاز ۲) ================= */
const BACKUP_KIND = 'saren-backup';
const BACKUP_FORMAT_VERSION = 1;
const DB_SCHEMA_ID = 'saren-fa-v2'; /* باید با LS_KEY در state.js یکی باشد */
const BACKUP_PBKDF2_ITER = 150000;
function _b64encode(bytes) {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(s);
}
function _b64decode(str) {
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function _deriveBackupKey(password, salt) {
  const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: BACKUP_PBKDF2_ITER, hash: 'SHA-256' }, mat, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function buildBackupObject(password) {
  if (!crypto.subtle) throw new Error('مرورگر شما از WebCrypto پشتیبانی نمی‌کند؛ در مرورگر به‌روز یا روی HTTPS/لوکال‌هاست تلاش کنید');
  const payloadStr = JSON.stringify(state);
  const meta = { app: 'SAREN', kind: BACKUP_KIND, formatVersion: BACKUP_FORMAT_VERSION, schema: DB_SCHEMA_ID, createdAt: new Date().toISOString() };
  const checksum = await sha256Hex(payloadStr);
  if (password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await _deriveBackupKey(password, salt);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(payloadStr));
    return Object.assign(meta, { encrypted: true, checksum: checksum, cipher: { algo: 'AES-GCM-256', kdf: 'PBKDF2-SHA256', iterations: BACKUP_PBKDF2_ITER, salt: _b64encode(salt), iv: _b64encode(iv), data: _b64encode(new Uint8Array(ct)) } });
  }
  return Object.assign(meta, { encrypted: false, checksum: checksum, payload: JSON.parse(payloadStr) });
}
function validateBackupEnvelope(env) {
  if (!env || typeof env !== 'object' || env.kind !== BACKUP_KIND) throw new Error('این فایل، پشتیبان معتبر سارن نیست');
  if (env.formatVersion !== BACKUP_FORMAT_VERSION) throw new Error('نسخه قالب این پشتیبان (' + env.formatVersion + ') با برنامه فعلی سازگار نیست');
  if (env.schema !== DB_SCHEMA_ID) throw new Error('ناسازگاری نسخه پایگاه داده: این پشتیبان برای طرح «' + env.schema + '» است و برنامه فعلی طرح «' + DB_SCHEMA_ID + '» را می‌خواند');
  return env;
}
async function openBackupObject(env, password) {
  validateBackupEnvelope(env);
  let payloadStr = '';
  if (env.encrypted) {
    if (!password) throw new Error('این پشتیبان رمزدار است؛ رمز آن را وارد کنید');
    if (!crypto.subtle) throw new Error('مرورگر شما از رمزگشایی پشتیبانی نمی‌کند');
    try {
      const key = await _deriveBackupKey(password, _b64decode(env.cipher.salt));
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _b64decode(env.cipher.iv) }, key, _b64decode(env.cipher.data));
      payloadStr = new TextDecoder().decode(pt);
    } catch (e) { throw new Error('رمز پشتیبان اشتباه است یا فایل خراب شده است'); }
  } else {
    payloadStr = JSON.stringify(env.payload);
  }
  if ((await sha256Hex(payloadStr)) !== env.checksum) throw new Error('صحت فایل تأیید نشد؛ فایل خراب یا دستکاری شده است');
  const st = JSON.parse(payloadStr);
  if (!st || typeof st !== 'object' || !st.shop || !Array.isArray(st.products)) throw new Error('محتوای فایل پشتیبان، پایگاه داده معتبر نیست');
  return { stateObj: st, meta: env };
}
function backupSummary(st) {
  return {
    shop: (st.shop && st.shop.name) || '—',
    sales: (st.sales || []).length, purchases: (st.purchases || []).length,
    products: (st.products || []).length, customers: (st.customers || []).length,
    journal: (st.journal || []).length,
  };
}
function lastBackupISO() { try { return localStorage.getItem('saren-last-backup') || ''; } catch (e) { return ''; } }
function markBackupDone() { try { localStorage.setItem('saren-last-backup', new Date().toISOString()); } catch (e) { void e; } }
function backupOverdue() {
  const last = lastBackupISO();
  if (!last) return true;
  return (Date.now() - new Date(last).getTime()) > 7 * 86400000;
}
async function downloadBackup(password) {
  const env = await buildBackupObject(password || '');
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
  downloadBlob('saren-backup-' + todayISO() + '-' + hhmm + (password ? '-enc' : '') + '.json', new Blob([JSON.stringify(env)], { type: 'application/json' }));
  markBackupDone();
  return env;
}
const PRERESTORE_KEY = 'saren-fa-v2-prerestore';
function hasPreRestore() { try { return !!localStorage.getItem(PRERESTORE_KEY); } catch (e) { return false; } }
function restoreBackupState(stObj) {
  try {
    const cur = localStorage.getItem(LS_KEY);
    if (cur) localStorage.setItem(PRERESTORE_KEY, cur);
  } catch (e) { void e; }
  // نسخهٔ دادهٔ بازیابی‌شده دست‌کم ۳ شود تا مهاجرت حذف دادهٔ نمونه روی آن اجرا نشود
  try { stObj.schemaVersion = Math.max(+stObj.schemaVersion || 0, 3); } catch (e) { void e; }
  localStorage.setItem(LS_KEY, JSON.stringify(stObj));
  try { sessionStorage.removeItem('saren-locked'); } catch (e) { void e; }
  location.reload();
}
function restorePreRestoreState() {
  try {
    const pre = localStorage.getItem(PRERESTORE_KEY);
    if (!pre) return false;
    localStorage.setItem(LS_KEY, pre);
    localStorage.removeItem(PRERESTORE_KEY);
  } catch (e) { return false; }
  try { sessionStorage.removeItem('saren-locked'); } catch (e) { void e; }
  location.reload();
  return true;
}

/* ================= هش رمز عبور و PIN (PBKDF2 نمک‌دار با WebCrypto) =================
   قالب ذخیره: pbkdf2$<تعداد تکرار>$<نمک base64>$<هش base64>
   مقدارهای قدیمیِ متن ساده هنگام تأیید موفق، شفاف به هش ارتقا می‌یابند. */
const SECRET_HASH_PREFIX = 'pbkdf2$';
const SECRET_HASH_ITER = 150000;
const DEFAULT_LOCK_PIN_HASH = 'pbkdf2$150000$GG+HWsbMn+Po/ngfrCvyqw==$EiH1/sT4fE1rW+SmYUXukehKmSrY8Pj5pvC0B1p8bUk=';
const DEFAULT_USER_PASS_HASH = 'pbkdf2$150000$G+UJNmLBijDY7tEjokEvww==$K017yfSaG4IFDm+iz69h2JkkrbeA1mHSFW6vJ7Arjw8=';
function isHashedSecret(v) { return typeof v === 'string' && v.indexOf(SECRET_HASH_PREFIX) === 0; }
function _secretSubtle() { try { return !!(window.crypto && window.crypto.subtle); } catch (e) { return false; } }
async function hashSecret(pw) {
  const s2 = String(pw == null ? '' : pw);
  if (!_secretSubtle()) return s2; /* محیط بدون WebCrypto: پس‌رفت به رفتار قبلی */
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(s2), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: SECRET_HASH_ITER, hash: 'SHA-256' }, mat, 256);
  return SECRET_HASH_PREFIX + SECRET_HASH_ITER + '$' + _b64encode(salt) + '$' + _b64encode(new Uint8Array(bits));
}
async function verifySecret(input, stored) {
  const v = String(input == null ? '' : input);
  const s2 = String(stored == null ? '' : stored);
  if (!isHashedSecret(s2)) return v === s2; /* مقدار قدیمی متن ساده */
  if (!_secretSubtle()) return false;
  const parts = s2.split('$');
  if (parts.length !== 4) return false;
  const iter = parseInt(parts[1], 10) || SECRET_HASH_ITER;
  try {
    const salt = _b64decode(parts[2]);
    const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(v), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, mat, 256);
    const got = _b64encode(new Uint8Array(bits));
    const exp = parts[3];
    if (got.length !== exp.length) return false;
    let diff = 0;
    for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ exp.charCodeAt(i);
    return diff === 0;
  } catch (e) { return false; }
}
