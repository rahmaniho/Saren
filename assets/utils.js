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
const AVATARS = [
  { id: 'flower', icon: 'flower', bg: '#fce7f3', fg: '#db2777' },
  { id: 'sprout', icon: 'sprout', bg: '#dcfce7', fg: '#16a34a' },
  { id: 'leaf', icon: 'leaf', bg: '#dcfce7', fg: '#15803d' },
  { id: 'tree', icon: 'tree', bg: '#ccfbf1', fg: '#0f766e' },
  { id: 'sun', icon: 'sun', bg: '#fef3c7', fg: '#d97706' },
  { id: 'bird', icon: 'bird', bg: '#dbeafe', fg: '#2563eb' },
  { id: 'bug', icon: 'bug', bg: '#ecfccb', fg: '#65a30d' },
  { id: 'tractor', icon: 'tractor', bg: '#ffedd5', fg: '#ea580c' },
  { id: 'flame', icon: 'flame', bg: '#ffedd5', fg: '#ea580c' },
  { id: 'weather', icon: 'cloudSun', bg: '#e0e7ff', fg: '#4f46e5' },
  { id: 'wheat', icon: 'wheat', bg: '#fef9c3', fg: '#ca8a04' },
  { id: 'cherry', icon: 'cherry', bg: '#ffe4e6', fg: '#e11d48' },
  { id: 'heart', icon: 'heart', bg: '#ffe4e6', fg: '#e11d48' },
  { id: 'crown', icon: 'crown', bg: '#fef3c7', fg: '#d97706' },
  { id: 'star', icon: 'star', bg: '#dbeafe', fg: '#2563eb' },
  { id: 'gem', icon: 'gem', bg: '#ede9fe', fg: '#7c3aed' },
];
function avatarHTML(user, sizeCls) {
  const a = AVATARS.find((x) => x.id === (user && user.avatar)) || AVATARS[0];
  return '<span class="avatar ' + (sizeCls || '') + '" style="background:' + a.bg + ';color:' + a.fg + '">' + icon(a.icon) + '</span>';
}
function logoHTML(sizeCls) {
  if (state && state.shop && state.shop.logoData) {
    return '<img class="shop-logo ' + (sizeCls || '') + '" src="' + state.shop.logoData + '" alt="لوگو">';
  }
  return '<img class="shop-logo brand-badge ' + (sizeCls || '') + '" src="assets/logo-saren.jpg" alt="لوگوی ساران">';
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
