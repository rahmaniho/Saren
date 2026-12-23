/* تست تم‌های برنامه: ۸ تم جدید (شیشه‌ای سبز، شبکه‌ای، مینیمال، کلاسیک شرکتی، نئومورفیسم،
   تیره لوکس، سوئیسی مدرن، بوتانیکال) + Apple White Neumorphism (فقط روشن) + روشن/تیره قدیمی
   — اجرای مستقل: node tests/test-themes.js
   نیازمند: puppeteer-core و @sparticuz/chromium (در پوشه tests نصب شوند: npm i)
   چک‌ها: حضور ۱۱ کارت تم با نام‌های درست و نبود رادیوهای قدیمی؛ پیش‌نمایش زنده با data-theme/data-mode
   و متای رنگ درست برای هر تم؛ متغیرهای CSS اختصاصی هر تم؛ بازگشت پیش‌نمایش ذخیره‌نشده با ناوبری؛
   ذخیره و ماندگاری پس از ریلود؛ دکمه هدر (تغییر خانواده روشن/تیره)؛ سایدبار تیره خوانا در تم روشن
   (رگرسیون لایه‌بندی پس‌زمینه)؛ بدون سرریز در موبایل ۳۹۰px و بدون خطای صفحه. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const NEW_THEMES = ['glass-green', 'bento-grid', 'minimal', 'classic', 'neumorphism', 'dark-premium', 'swiss-modern', 'botanical'];
const MODES = { 'glass-green': 'dark', 'bento-grid': 'dark', 'minimal': 'light', 'classic': 'light', 'neumorphism': 'light', 'dark-premium': 'dark', 'swiss-modern': 'light', 'botanical': 'light', 'apple-white': 'light', 'light': 'light', 'dark': 'dark' };

let pass = 0, fail = 0;
const pageErrors = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? '  >> ' + String(extra).slice(0, 180) : '')); }
}
async function waitBoot(page, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (timeoutMs || 15000)) {
    const ready = await page.evaluate(() => !document.querySelector('#sarenLoader') && !!document.querySelector('#app .page')).catch(() => false);
    if (ready) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}
async function nav(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await new Promise((r) => setTimeout(r, 900));
}

(async () => {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;

  const exe = await (chromium.default || chromium).executablePath();
  const env = Object.assign({}, process.env);
  if (fs.existsSync('/tmp/chromlibs/lib')) env.LD_LIBRARY_PATH = '/tmp/chromlibs/lib';
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--disable-gpu'], env });
  const page = await browser.newPage();
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.setViewport({ width: 1280, height: 950 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  ok('app boots', await waitBoot(page));

  // --- داده ثابت تم‌ها در APP_THEMES ---
  const defs = await page.evaluate(() => APP_THEMES.map((t) => ({ key: t.key, mode: t.mode, meta: t.meta })));
  ok('APP_THEMES has 11 entries', defs.length === 11, defs.length);
  ok('APP_THEMES keys unique', new Set(defs.map((d) => d.key)).size === 11 && defs.some((d) => d.key === 'apple-white' && d.mode === 'light'));
  ok('all 8 screenshot themes defined', NEW_THEMES.every((k) => defs.some((d) => d.key === k)));
  ok('legacy light/dark kept', defs.some((d) => d.key === 'light') && defs.some((d) => d.key === 'dark'));
  ok('modes match design (4 dark / 7 light)', defs.every((d) => MODES[d.key] === d.mode && /^#[0-9A-Fa-f]{6}$/.test(d.meta)), JSON.stringify(defs));

  // --- صفحه ظاهر: کارت‌ها ---
  await nav(page, '#/settings/appearance');
  const Ui = await page.evaluate(() => ({
    cards: document.querySelectorAll('.ap-theme-card').length,
    keys: [...document.querySelectorAll('.ap-theme-card')].map((c) => c.dataset.themeKey),
    radios: document.querySelectorAll('input[name="ap-theme"]').length,
    active: (document.querySelector('.ap-theme-card.active') || {}).dataset?.themeKey,
    names: [...document.querySelectorAll('.ap-theme-card strong')].map((e) => e.textContent),
  }));
  ok('picker shows 11 theme cards', Ui.cards === 11, Ui.cards);
  ok('card order: screenshot 5 + apple-white + rest', JSON.stringify(Ui.keys.slice(0, 5)) === JSON.stringify(NEW_THEMES.slice(0, 5)) && Ui.keys[5] === 'apple-white' && NEW_THEMES.every((k) => Ui.keys.includes(k)), Ui.keys.join(','));
  ok('old light/dark radios removed', Ui.radios === 0, Ui.radios);
  ok('default active card is light', Ui.active === 'light', Ui.active);
  ok('English names from screenshot present', ['Glass Green', 'Bento Grid', 'Minimal', 'Classic', 'Neumorphism', 'Dark Premium', 'Swiss Modern', 'Botanical', 'Apple White Neumorphism'].every((n) => Ui.names.includes(n)));

  // --- پیش‌نمایش زنده هر تم: data-theme/data-mode/متا/متغیرها ---
  const EXPECT_VARS = {
    'dark-premium': ['--primary', '#C9A24B'], 'swiss-modern': ['--radius', '6px'],
    'minimal': ['--bg', '#FAFAFA'], 'classic': ['--primary', '#1E3A5F'],
    'glass-green': ['--primary', '#34D399'], 'botanical': ['--primary', '#52796F'],
  };
  for (const key of NEW_THEMES) {
    await page.click(`[data-theme-key="${key}"]`);
    await new Promise((r) => setTimeout(r, 350));
    const st = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        theme: document.documentElement.dataset.theme,
        mode: document.documentElement.dataset.mode,
        meta: (document.querySelector('meta[name="theme-color"]') || {}).content,
        active: (document.querySelector('.ap-theme-card.active') || {}).dataset?.themeKey,
        primary: cs.getPropertyValue('--primary').trim(),
        radius: cs.getPropertyValue('--radius').trim(),
        bg: cs.getPropertyValue('--bg').trim(),
      };
    });
    const def = defs.find((d) => d.key === key);
    ok('preview ' + key, st.theme === key && st.mode === MODES[key] && st.meta === def.meta && st.active === key, JSON.stringify(st));
    if (EXPECT_VARS[key]) {
      const [vname, vval] = EXPECT_VARS[key];
      ok('vars ' + key + ' ' + vname, st[vname === '--primary' ? 'primary' : vname === '--radius' ? 'radius' : 'bg'] === vval, st.primary + '/' + st.radius + '/' + st.bg);
    }
  }

  // --- تم سفید اپل: پیش‌نمایش زنده با پالت دقیق و سایدبار سفید (فقط روشن) ---
  await page.click('[data-theme-key="apple-white"]');
  await new Promise((r) => setTimeout(r, 350));
  const ast = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const brand = document.querySelector('#sidebar .side-brand-tx strong');
    const link = document.querySelector('#sidebar .side-nav a');
    return {
      theme: document.documentElement.dataset.theme,
      mode: document.documentElement.dataset.mode,
      meta: (document.querySelector('meta[name="theme-color"]') || {}).content,
      bg: cs.getPropertyValue('--bg').trim(),
      surface: cs.getPropertyValue('--surface').trim(),
      primary: cs.getPropertyValue('--primary').trim(),
      brandColor: brand ? getComputedStyle(brand).color : '',
      linkColor: link ? getComputedStyle(link).color : '',
    };
  });
  ok('preview apple-white: light-only with exact palette', ast.theme === 'apple-white' && ast.mode === 'light' && ast.meta === '#EEF2F9' && ast.bg === '#EEF2F9' && ast.primary === '#159B62' && ast.surface === '#F8FAFF', JSON.stringify(ast));
  ok('apple-white sidebar: white surface, dark readable text', ast.brandColor === 'rgb(23, 36, 58)' && ast.linkColor === 'rgb(66, 83, 107)', JSON.stringify(ast));

  // --- پیش‌نمایش ذخیره‌نشده با ناوبری برمی‌گردد ---
  await nav(page, '#/dashboard');
  const reverted = await page.evaluate(() => document.documentElement.dataset.theme);
  ok('unsaved preview reverts on navigate', reverted === 'light', reverted);

  // --- سایدبار در تم روشن خوانا است (رگرسیون لایه پس‌زمینه) ---
  const side = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('#sidebar'));
    return cs.backgroundImage;
  });
  ok('sidebar has dark gradient layer in light mode', side.includes('linear-gradient'), side.slice(0, 120));

  // --- ذخیره و ماندگاری تم سفید اپل ---
  await nav(page, '#/settings/appearance');
  await page.click('[data-theme-key="apple-white"]');
  await new Promise((r) => setTimeout(r, 400));
  await page.click('#appearanceForm button[type="submit"]');
  await new Promise((r) => setTimeout(r, 900));
  await page.reload({ waitUntil: 'domcontentloaded' });
  ok('app reboots after apple-white save', await waitBoot(page));
  await new Promise((r) => setTimeout(r, 700));
  const apPersist = await page.evaluate(() => ({
    ds: document.documentElement.dataset.theme,
    mode: document.documentElement.dataset.mode,
    stored: state.appearance.theme,
  }));
  ok('apple-white persists after reload (stays light)', apPersist.ds === 'apple-white' && apPersist.mode === 'light' && apPersist.stored === 'apple-white', JSON.stringify(apPersist));

  // --- ذخیره و ماندگاری ---
  await nav(page, '#/settings/appearance');
  await page.click('[data-theme-key="dark-premium"]');
  await new Promise((r) => setTimeout(r, 400));
  await page.click('#appearanceForm button[type="submit"]');
  await new Promise((r) => setTimeout(r, 900));
  await page.reload({ waitUntil: 'domcontentloaded' });
  ok('app reboots after save', await waitBoot(page));
  await new Promise((r) => setTimeout(r, 700));
  const persisted = await page.evaluate(() => ({
    ds: document.documentElement.dataset.theme,
    mode: document.documentElement.dataset.mode,
    stored: state.appearance.theme,
    meta: (document.querySelector('meta[name="theme-color"]') || {}).content,
  }));
  ok('dark-premium persists after reload', persisted.ds === 'dark-premium' && persisted.mode === 'dark' && persisted.stored === 'dark-premium' && persisted.meta === '#0A0A0C', JSON.stringify(persisted));

  // --- دکمه هدر: جهش بین خانواده روشن/تیره ---
  await page.click('#themeBtn');
  await new Promise((r) => setTimeout(r, 500));
  let t = await page.evaluate(() => state.appearance.theme + '/' + document.documentElement.dataset.mode);
  ok('header toggle dark-premium -> light', t === 'light/light', t);
  await page.click('#themeBtn');
  await new Promise((r) => setTimeout(r, 500));
  t = await page.evaluate(() => state.appearance.theme + '/' + document.documentElement.dataset.mode);
  ok('header toggle light -> dark', t === 'dark/dark', t);

  // --- موبایل 390: بدون سرریز ---
  const cdp = await page.target().createCDPSession();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await nav(page, '#/dashboard');
  await nav(page, '#/settings/appearance');
  const mob = await page.evaluate(() => ({
    iw: window.innerWidth,
    sw: document.documentElement.scrollWidth,
    cards: document.querySelectorAll('.ap-theme-card').length,
    active: (document.querySelector('.ap-theme-card.active') || {}).dataset?.themeKey,
    stored: state.appearance.theme,
  }));
  ok('mobile 390 no horizontal overflow', mob.iw === 390 && mob.sw <= 390, JSON.stringify(mob));
  ok('mobile picker shows 11 cards with stored theme active', mob.cards === 11 && mob.active === mob.stored, JSON.stringify(mob));
  await cdp.send('Emulation.clearDeviceMetricsOverride');

  ok('no page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

  await browser.close();
  server.close();
  console.log(`\nTHEMES: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
