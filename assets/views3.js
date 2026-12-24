/* Saren — نماها: بیشتر، تنظیمات (حساب کاربری، فروشگاه، ظاهر، کاربران، قالب فاکتور، تنظیمات انبار، ورود داده، پلن) */
'use strict';

function settingsRow(ic, tone, title, sub, href) {
  return '<a class="settings-row" href="' + href + '"><span class="settings-ic tone-' + tone + '">' + icon(ic) + '</span><span class="settings-tx"><strong>' + esc(title) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + icon('chevL') + '</a>';
}
function settingsGroup(ic, title, sub, countLabel, rowsHTML) {
  return '<section class="card settings-group"><div class="sg-head"><span class="settings-ic tone-gray">' + icon(ic) + '</span><span class="sg-tx"><strong>' + esc(title) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + badge(countLabel, 'b-gray') + '</div>' + rowsHTML + '</section>';
}

/* ================= صفحه بیشتر ================= */
function viewMore() {
  let h = pageHead('بیشتر', 'عملیات، مالی، گزارش‌ها و تنظیمات شرکت پخش');
  h += '<h3 class="section-title">دسترسی سریع</h3><div class="quick-chips">';
  [['حساب کاربری من', 'userGear', 'green', '#/settings/profile'], ['امنیت و رمز عبور', 'shield', 'red', '#/settings/security'], ['اطلاعات فروشگاه', 'store', 'blue', '#/settings/shop'], ['ظاهر و واحد پول', 'palette', 'purple', '#/settings/appearance'], ['قالب فاکتور', 'doc', 'green', '#/settings/invoice-template'], ['پلن و اشتراک', 'card', 'purple', '#/settings/plan'], ['کاربران و نقش‌ها', 'users', 'amber', '#/settings/users']].forEach((q) => {
    h += '<a class="qchip tone-' + q[2] + '" href="' + q[3] + '"><span>' + icon(q[1]) + '</span>' + q[0] + '</a>';
  });
  h += '</div>';
  h += settingsGroup('cart', 'خرید و انبار', 'خرید از تأمین‌کننده، بچ‌ها و هوش انبار', faNum(6) + ' بخش',
    settingsRow('chart', 'purple', 'هوش انبار', 'شش شاخص کلیدی و انبارگردانی', '#/warehouse-ai') +
    settingsRow('undo', 'red', 'برگشت از خرید', 'مرجوعی به تأمین‌کننده با دلیل', '#/purchase-returns') +
    settingsRow('truck', 'amber', 'خریدهای تأمین‌کنندگان', 'ورود بچ جدید با تاریخ انقضاء', '#/purchases') +
    settingsRow('box', 'blue', 'کالاها و انبار کود، سم و بذر', 'موجودی، بچ و هشدار انقضاء', '#/products') +
    settingsRow('cart', 'green', 'پیشنهاد خرید (نقطه سفارش)', 'محاسبه خودکار بر اساس مصرف', '#/reorder') +
    settingsRow('truck', 'purple', 'تأمین‌کنندگان', 'شرکت‌های کود، سموم و بذر', '#/suppliers'));
  h += settingsGroup('wallet', 'مالی و حسابداری', 'دفاتر، اسناد، چک‌ها و بستن صندوق', faNum(7) + ' بخش',
    settingsRow('doc', 'red', 'مدیریت چک‌ها', 'دریافتی/پرداختی، وصول و برگشت', '#/cheques') +
    settingsRow('piggy', 'green', 'ماژول حسابداری', 'نمای کلی، درخت حساب‌ها و دفترها', '#/accounting') +
    settingsRow('doc', 'blue', 'اسناد حسابداری', 'JV؛ جستجو، فیلتر منشأ و ریز سند', '#/accounting/journal') +
    settingsRow('book', 'purple', 'دفتر حساب‌ها و تفصیلی', 'گردش هر حساب به تفکیک طرف‌حساب', '#/accounting/ledger') +
    settingsRow('landmark', 'blue', 'بانک‌ها و بستن صندوق', 'حساب بانکی جدید و تطابق روزانه صندوق', '#/accounting/banks') +
    settingsRow('receipt', 'amber', 'ثبت هزینه / درآمد', 'سند خودکار در دفتر', '#/accounting/ei') +
    settingsRow('chart', 'purple', 'گزارش‌های مالی', 'تراز، سود و زیان، ارزش افزوده', '#/accounting/reports'));
  h += settingsGroup('shield', 'سیستم', 'کاربران، ورود اطلاعات و آموزش', faNum(3) + ' بخش',
    settingsRow('shield', 'red', 'کاربران و دسترسی‌ها', 'حساب کاربری و نقش‌ها', '#/settings/users') +
    settingsRow('upload', 'blue', 'ورود اطلاعات', 'کالاها و مشتریان با CSV یا Excel', '#/settings/import') +
    settingsRow('book', 'purple', 'راهنما و آموزش', 'آموزش بخش‌های سامانه', '#/help'));
  h += settingsGroup('sliders', 'تنظیمات', 'حساب کاربری، فروشگاه، ظاهر و داشبورد', faNum(2) + ' بخش',
    settingsRow('sliders', 'gray', 'همه تنظیمات', 'حساب کاربری، قالب فاکتور، کاربران و انبار', '#/settings') +
    settingsRow('upload', 'green', 'ورود داده از فایل', 'کالاها و مشتریان با CSV یا Excel', '#/settings/import'));
  return h;
}

/* ================= مرکز تنظیمات ================= */
function viewSettingsHub() {
  let h = pageHead('تنظیمات', 'پیکربندی سامانه، فروشگاه و کاربران');
  h += '<h3 class="section-title">دسترسی سریع</h3><div class="quick-chips">';
  [['حساب کاربری من', 'userGear', 'green', '#/settings/profile'], ['امنیت و رمز عبور', 'shield', 'red', '#/settings/security'], ['اطلاعات فروشگاه', 'store', 'blue', '#/settings/shop'], ['ظاهر و واحد پول', 'palette', 'purple', '#/settings/appearance'], ['قالب فاکتور', 'doc', 'green', '#/settings/invoice-template'], ['پلن و اشتراک', 'card', 'purple', '#/settings/plan'], ['کاربران و نقش‌ها', 'users', 'amber', '#/settings/users']].forEach((q) => {
    h += '<a class="qchip tone-' + q[2] + '" href="' + q[3] + '"><span>' + icon(q[1]) + '</span>' + q[0] + '</a>';
  });
  h += '</div>';
  h += settingsGroup('sliders', 'عمومی', 'حساب کاربری، فروشگاه، ظاهر و داشبورد', faNum(4) + ' بخش',
    settingsRow('userGear', 'green', 'حساب کاربری من', '', '#/settings/profile') +
    settingsRow('store', 'blue', 'اطلاعات فروشگاه', '', '#/settings/shop') +
    settingsRow('palette', 'purple', 'ظاهر و واحد پول', '', '#/settings/appearance') +
    settingsRow('grid', 'purple', 'شخصی‌سازی داشبورد', '', '#/settings/dashboard'));
  h += settingsGroup('shield', 'امنیت و رمز عبور', 'رمز ورود و امنیت نشست‌ها', faNum(1) + ' بخش',
    settingsRow('shield', 'red', 'امنیت و رمز عبور', '', '#/settings/security'));
  h += settingsGroup('users', 'کاربران و نقش‌ها', 'کاربران، نقش‌ها و دسترسی‌ها', faNum(1) + ' بخش',
    settingsRow('users', 'amber', 'کاربران و نقش‌ها', '', '#/settings/users'));
  h += settingsGroup('cart', 'فروش و انبار', 'قالب فاکتور و چاپ، تنظیمات انبار', faNum(2) + ' بخش',
    settingsRow('doc', 'green', 'قالب فاکتور', '', '#/settings/invoice-template') +
    settingsRow('box', 'green', 'تنظیمات انبار', 'نقطه سفارش خودکار و پیشنهاد خرید', '#/settings/warehouse'));
  h += settingsGroup('upload', 'داده‌ها و ابزارها', 'ورود داده، پشتیبان‌گیری و پلن', faNum(3) + ' بخش',
    settingsRow('upload', 'green', 'ورود داده از فایل', 'کالاها و مشتریان با CSV یا Excel', '#/settings/import') +
    settingsRow('save', 'green', 'پشتیبان‌گیری و بازیابی', 'خروجی امن اطلاعات و بازیابی', '#/settings/backup') +
    settingsRow('card', 'purple', 'پلن و اشتراک', 'وضعیت پلن فعلی و کاربران', '#/settings/plan'));
  h += settingsGroup('alert', 'منطقه خطر', 'حذف کامل داده‌ها و شروع از صفر', 'هشدار',
    '<div class="danger-zone"><p>با حذف تمام اطلاعات برنامه، همهٔ کالاها، مشتریان، تأمین‌کنندگان، فاکتورها، خریدها، اسناد حسابداری و تنظیمات ذخیره‌شده پاک می‌شود و برنامه کاملاً خام و خالی شروع می‌کند. پیش از حذف، یک نقطهٔ بازگردانی در صفحهٔ «پشتیبان‌گیری» ذخیره می‌شود تا در صورت نیاز بتوانید برگردید.</p><button type="button" class="btn btn-danger wide-btn" data-action="factory-reset">' + icon('trash') + ' حذف تمام اطلاعات برنامه</button></div>');
  return h;
}

/* ================= حساب کاربری من ================= */
function viewProfile() {
  let h = backLink('#/settings', 'تنظیمات / حساب کاربری');
  h += pageHead('حساب کاربری من', 'نام، شماره تماس و ایمیل خودتان را اینجا ویرایش کنید');
  h += '<section class="card profile-head">' + avatarHTML(state.user, 'xl') + '<div><strong>' + esc(state.user.name) + '</strong><small>' + esc(state.shop.name) + '</small></div>' + badge(state.user.role || 'مدیر', 'b-gray') + '</section>';
  h += '<form id="profileForm" class="card form-card">';
  h += '<div class="form-sec"><h3>' + icon('userGear') + ' مشخصات من</h3>';
  h += '<span class="fld-label">آواتار من</span><div class="avatar-grid" id="avatarGrid">';
  AVATARS.forEach((a) => {
    const sel = state.user.avatar === a.id;
    h += '<button type="button" class="avatar-opt' + (sel ? ' selected' : '') + '" data-avatar="' + a.id + '" style="background:' + a.bg + '" title="' + a.label + '"><img src="' + a.img + '" alt="">' + (sel ? '<span class="avatar-check">' + icon('check') + '</span>' : '') + '</button>';
  });
  h += '</div><p class="muted tiny">یکی از گرافیک‌های کشاورزی را انتخاب کنید؛ بعد از «ذخیره مشخصات» در نوار کناری و بالای صفحه هم دیده می‌شود. آواتار انتخاب‌شده: <strong id="avatarName">' + esc((AVATARS.find((a) => a.id === state.user.avatar) || {}).label || '') + '</strong></p></div>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>نام و نام خانوادگی *</span><input id="pr-name" class="inp" required value="' + esc(state.user.name) + '"></label>';
  h += '<label class="fld"><span>نام کاربری (شماره موبایل) *</span><input id="pr-mobile" class="inp" dir="ltr" inputmode="tel" value="' + esc(state.user.mobile || '') + '" placeholder="09xxxxxxxxx"><small class="hint">با همین شماره وارد سامانه می‌شوید؛ اگر عوضش کنید، دفعه بعد باید شماره تازه را بزنید.</small></label>';
  h += '<label class="fld"><span>ایمیل</span><input id="pr-email" class="inp" dir="ltr" type="email" value="' + esc(state.user.email || '') + '" placeholder="اختیاری"></label>';
  h += '</div>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره مشخصات</button><button type="button" class="btn btn-ghost" id="pr-revert">' + icon('refresh') + ' بازگشت به حالت قبل</button></div>';
  h += '</form>';
  h += '<a class="settings-row card-row" href="#/settings/security"><span class="settings-ic tone-red">' + icon('key') + '</span><span class="settings-tx"><strong>امنیت و رمز عبور</strong><small>تغییر رمز ورود و نکات امنیتی نشست‌ها</small></span>' + icon('chevL') + '</a>';
  return h;
}
function bindProfile() {
  const form = $('#profileForm'); if (!form) return;
  let chosen = state.user.avatar;
  $('#avatarGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-avatar]'); if (!btn) return;
    chosen = btn.dataset.avatar;
    $$('#avatarGrid [data-avatar]').forEach((b) => { b.classList.toggle('selected', b === btn); const c = $('.avatar-check', b); if (c) c.remove(); });
    btn.insertAdjacentHTML('beforeend', '<span class="avatar-check">' + icon('check') + '</span>');
    const nm = $('#avatarName'); if (nm) nm.textContent = (AVATARS.find((x) => x.id === chosen) || {}).label || chosen;
  });
  $('#pr-revert').addEventListener('click', () => { render(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#pr-name').value.trim();
    const mobile = toEnDigits($('#pr-mobile').value.trim());
    if (!name) { toast('نام و نام خانوادگی الزامی است', 'error'); return; }
    if (mobile && !/^09\d{9}$/.test(mobile)) { toast('شماره موبایل معتبر وارد کنید', 'error'); return; }
    state.user = Object.assign({}, state.user, { name, mobile, email: $('#pr-email').value.trim(), avatar: chosen });
    if (state.users[0]) Object.assign(state.users[0], { name, mobile });
    saveState();
    toast('مشخصات ذخیره شد');
    render();
  });
}

/* ================= اطلاعات فروشگاه ================= */
function shopFieldsHTML(prefix, shop) {
  let h = '<div class="form-grid">';
  h += '<label class="fld"><span>نام فروشگاه *</span><input id="' + prefix + '-name" class="inp" required value="' + esc(shop.name) + '"></label>';
  h += '<label class="fld"><span>تلفن</span><input id="' + prefix + '-phone" class="inp" dir="ltr" value="' + esc(shop.phone || '') + '" placeholder="021-12345678"></label>';
  h += '<label class="fld"><span>ایمیل</span><input id="' + prefix + '-email" class="inp" dir="ltr" type="email" value="' + esc(shop.email || '') + '"></label>';
  h += '<label class="fld"><span>کد اقتصادی</span><input id="' + prefix + '-econ" class="inp" dir="ltr" value="' + esc(shop.econCode || '') + '"></label>';
  h += '<label class="fld"><span>شناسه ملی</span><input id="' + prefix + '-national" class="inp" dir="ltr" value="' + esc(shop.nationalId || '') + '"></label>';
  h += '</div>';
  h += '<label class="fld"><span>آدرس</span><textarea id="' + prefix + '-address" class="inp" rows="2">' + esc(shop.address || '') + '</textarea></label>';
  return h;
}
function readShopFields(prefix) {
  return {
    name: $('#' + prefix + '-name').value.trim(), phone: $('#' + prefix + '-phone').value.trim(),
    email: $('#' + prefix + '-email').value.trim(), econCode: toEnDigits($('#' + prefix + '-econ').value.trim()),
    nationalId: toEnDigits($('#' + prefix + '-national').value.trim()), address: $('#' + prefix + '-address').value.trim(),
  };
}
function logoUploadHTML(prefix) {
  let h = '<div class="fld"><span>لوگوی فروشگاه</span><div class="logo-upload"><span id="' + prefix + '-logoPreview">' + logoHTML('lg') + '</span>';
  h += '<label class="btn btn-ghost" for="' + prefix + '-logoFile">' + icon('upload') + ' انتخاب لوگو</label><input id="' + prefix + '-logoFile" type="file" accept=".jpg,.jpeg,.png,.webp" hidden></div>';
  h += '<small class="hint">jpg/png/webp حداکثر ۲ مگابایت؛ روی سربرگ فاکتور چاپی نمایش داده می‌شود.</small></div>';
  return h;
}
function bindLogoInput(inputId, previewId) {
  const inp = $('#' + inputId); if (!inp) return;
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { toast('فقط فایل jpg، png یا webp مجاز است', 'error'); return; }
    if (f.size > 2 * 1024 * 1024) { toast('حجم لوگو حداکثر ۲ مگابایت است', 'error'); return; }
    const rd = new FileReader();
    rd.onload = () => {
      // کوچک‌سازی لوگو تا سقف ۴۸۰px روی بوم — وگرنه فایل حجیم حافظه مرورگر را پر می‌کند
      const done = (dataUrl) => {
        ui.pendingLogoData = dataUrl;
        const pv = $('#' + previewId);
        if (pv) pv.innerHTML = '<img class="shop-logo lg" src="' + ui.pendingLogoData + '" alt="لوگو">';
        toast('لوگو انتخاب شد؛ برای ذخیره دکمه ذخیره را بزنید');
      };
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 480;
          const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round((img.width || maxSide) * scale));
          cv.height = Math.max(1, Math.round((img.height || maxSide) * scale));
          const g = cv.getContext('2d');
          g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
          g.drawImage(img, 0, 0, cv.width, cv.height);
          done(cv.toDataURL('image/jpeg', 0.82));
        } catch (err) { void err; done(String(rd.result)); }
      };
      img.onerror = () => done(String(rd.result));
      img.src = String(rd.result);
    };
    rd.readAsDataURL(f);
  });
}
function applyPendingLogo() {
  if (ui.pendingLogoData) { state.shop.logoData = ui.pendingLogoData; ui.pendingLogoData = null; }
}
function viewShopSettings() {
  let h = backLink('#/settings', 'تنظیمات / اطلاعات فروشگاه');
  h += pageHead('اطلاعات فروشگاه', 'این اطلاعات روی سربرگ فاکتور چاپ می‌شود.');
  h += '<form id="shopForm" class="card form-card"><h3>' + icon('store') + ' اطلاعات فروشگاه</h3>';
  h += shopFieldsHTML('shop', state.shop);
  h += logoUploadHTML('shop');
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره اطلاعات فروشگاه</button></div></form>';
  return h;
}
function bindShopSettings() {
  const form = $('#shopForm'); if (!form) return;
  bindLogoInput('shop-logoFile', 'shop-logoPreview');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = readShopFields('shop');
    if (!f.name) { toast('نام فروشگاه الزامی است', 'error'); return; }
    Object.assign(state.shop, f);
    applyPendingLogo();
    saveState();
    toast('اطلاعات فروشگاه ذخیره شد');
    render();
  });
}

/* ================= ظاهر و واحد پول ================= */
function viewAppearance() {
  let h = backLink('#/settings', 'تنظیمات / عمومی');
  h += pageHead('ظاهر و واحد پول', 'تم، واحد پول و شیوه نمایش اعداد');
  h += '<form id="appearanceForm" class="card form-card">';
  h += '<fieldset class="fieldset"><legend>تم برنامه</legend><div class="ap-theme-grid" id="apThemeGrid">';
  APP_THEMES.forEach((t) => {
    const active = (state.appearance.theme || 'light') === t.key;
    h += '<button type="button" class="ap-theme-card' + (active ? ' active' : '') + '" data-theme-key="' + t.key + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
      + '<span class="ap-mock" style="--m1:' + t.bar[0] + ';--m2:' + t.bar[1] + '"><span class="ap-mock-main"></span><span class="ap-mock-side"></span></span>'
      + '<strong>' + t.name + '</strong><small>' + t.sub + '</small>'
      + '<span class="ap-theme-check">' + icon('check') + '</span></button>';
  });
  h += '</div></fieldset>';
  h += '<div class="form-grid">';
  h += '<label class="fld"><span>واحد پول</span><select id="ap-currency" class="inp"><option' + (state.appearance.currency === 'تومان' ? ' selected' : '') + '>تومان</option><option' + (state.appearance.currency === 'ریال' ? ' selected' : '') + '>ریال</option></select></label>';
  h += '<label class="check-row"><input id="ap-digits" type="checkbox"' + (state.appearance.persianDigits !== false ? ' checked' : '') + '> نمایش اعداد فارسی (۱۲۳)</label>';
  h += '</div>';
  h += '<div class="note-box plain" id="ap-preview">پیش‌نمایش: ' + money(820000) + '</div>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره ظاهر</button></div></form>';
  return h;
}
function bindAppearance() {
  const form = $('#appearanceForm'); if (!form) return;
  let selectedTheme = (state.appearance && state.appearance.theme) || 'light';
  const grid = $('#apThemeGrid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-theme-key]');
      if (!card) return;
      selectedTheme = card.dataset.themeKey;
      $$('#apThemeGrid .ap-theme-card').forEach((c) => {
        const on = c === card;
        c.classList.toggle('active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applyTheme(selectedTheme);
    });
  }
  const upd = () => {
    const cur = $('#ap-currency').value;
    const el = $('#ap-preview');
    if (el) el.innerHTML = 'پیش‌نمایش: ' + ($('#ap-digits').checked ? faNum(820000).replace(/٬/g, '٬') : '820,000') + ' ' + cur;
  };
  form.addEventListener('input', upd); upd();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.appearance.theme = selectedTheme || 'light';
    state.appearance.currency = $('#ap-currency').value;
    state.appearance.persianDigits = $('#ap-digits').checked;
    saveState();
    applyTheme();
    toast('ظاهر ذخیره شد');
    render();
  });
}

/* ================= شخصی‌سازی داشبورد ================= */
function viewDashboardCustom() {
  const p = state.dashboardPrefs;
  let h = backLink('#/settings', 'تنظیمات / عمومی');
  h += pageHead('شخصی‌سازی داشبورد', 'بخش‌هایی که در داشبورد می‌بینید را انتخاب کنید.');
  h += '<form id="dashCustomForm" class="card form-card">';
  const items = [
    ['salesKpi', 'شاخص‌های فروش و سود', 'فروش خالص، بهای تمام‌شده، سود ناخالص، حاشیه سود و نرخ برگشت'],
    ['profitChart', 'نمودار فروش ۷ روز اخیر', 'روند فروش روزانه به صورت نمودار میله‌ای'],
    ['customers', 'کارت مشتریان', 'کل مشتریان، جدیدها و طلب از مشتریان'],
    ['purchases', 'کارت خرید و مالی', 'مجموع خرید، تعداد سفارش و بدهی به تأمین‌کنندگان'],
    ['alerts', 'هشدارهای داشبورد', 'موجودی کم، انقضای نزدیک و چک‌های سررسید'],
    ['quick', 'دسترسی سریع', 'میانبرهای فاکتور، کالا، خرید و گزارش'],
    ['farmWidget', 'کارت باغ و بازدیدها', 'باغ‌های فعال، بازدید امروز، پیگیری عقب‌افتاده، فروش حاصل از بازدید و نسخه‌های در انتظار تأیید'],
  ];
  items.forEach((it) => {
    h += '<label class="check-row big"><input type="checkbox" id="dc-' + it[0] + '"' + (p[it[0]] !== false ? ' checked' : '') + '><span><strong>' + it[1] + '</strong><small>' + it[2] + '</small></span></label>';
  });
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره شخصی‌سازی</button></div></form>';
  return h;
}
function bindDashboardCustom() {
  const form = $('#dashCustomForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ['salesKpi', 'profitChart', 'customers', 'purchases', 'alerts', 'quick', 'farmWidget'].forEach((k) => { state.dashboardPrefs[k] = $('#dc-' + k).checked; });
    saveState();
    toast('داشبورد شخصی‌سازی شد');
    location.hash = '#/dashboard';
  });
}

/* ================= امنیت و رمز عبور ================= */
function viewSecurity() {
  let h = backLink('#/settings', 'تنظیمات / امنیت و رمز عبور');
  h += pageHead('امنیت و رمز عبور', 'تغییر رمز ورود و نکات امنیتی نشست‌ها');
  h += '<form id="securityForm" class="card form-card"><h3>' + icon('key') + ' تغییر رمز عبور</h3><div class="form-grid">';
  h += '<label class="fld"><span>رمز عبور فعلی</span><input id="sec-cur" class="inp" type="password" autocomplete="current-password"></label>';
  h += '<label class="fld"><span>رمز عبور جدید *</span><input id="sec-new" class="inp" type="password" required autocomplete="new-password"></label>';
  h += '<label class="fld"><span>تکرار رمز عبور جدید *</span><input id="sec-new2" class="inp" type="password" required autocomplete="new-password"></label>';
  h += '<label class="fld"><span>رمز قفل صفحه (۴ رقم)</span><input id="sec-pin" class="inp" type="password" inputmode="numeric" maxlength="4" autocomplete="off" dir="ltr" placeholder="برای تغییر وارد کنید؛ خالی = بدون تغییر"></label>';
  h += '</div><p class="muted tiny">رمز قوی دست‌کم ۶ نویسه انتخاب کنید.' + (ui.defaultPassWarn ? ' رمز پیش‌فرض ورود شما <strong>۱۲۳۴۵۶</strong> است؛ برای امنیت حتماً عوضش کنید.' : '') + ' رمز قفل صفحه (۴ رقمی) هم از همین فرم تغییر می‌کند؛ یا از کارت «الگوی قفل» زیر الگو بسازید. پس از «خروج / قفل صفحه» با همان رمز/الگو وارد می‌شوید.</p>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('shield') + ' تغییر رمز عبور</button></div></form>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('lock') + ' الگوی قفل صفحه (Pattern)</h3></div><p class="muted small pad">به‌جای رمز عددی می‌توانید قفل صفحه را با کشیدن یک الگو روی شبکه ۳×۳ باز کنید. پس از تنظیم، همان الگو رمز قفل می‌شود و با «خروج / قفل صفحه» از شما خواسته می‌شود.</p><div class="form-actions" style="padding:0 16px 16px"><button type="button" class="btn btn-ghost" id="sec-pattern-btn">' + icon('lock') + ' تنظیم / تغییر الگوی قفل</button></div></section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' نشست‌های فعال</h3></div><ul class="mini-list" id="sessionsList">';
  h += '<li><span class="mini-ic tone-green">' + icon('phone') + '</span><span><strong>این دستگاه (مرورگر جاری)</strong><small>فعال · ورود امروز ' + fmtDate(todayISO()) + '</small></span>' + badge('فعلی', 'b-green') + '</li>';
  h += '<li><span class="mini-ic tone-blue">' + icon('phone') + '</span><span><strong>موبایل مدیر انبار</strong><small>آخرین فعالیت امروز · تهران</small></span><button class="btn btn-ghost btn-sm" data-action="destroy-session">خروج از نشست</button></li>';
  h += '<li><span class="mini-ic tone-purple">' + icon('cart') + '</span><span><strong>رایانه فروشگاه</strong><small>آخرین فعالیت دیروز · کرج</small></span><button class="btn btn-ghost btn-sm" data-action="destroy-session">خروج از نشست</button></li>';
  h += '</ul><p class="muted tiny">خروج از نشست، دسترسی آن دستگاه را فوراً قطع می‌کند.</p></section>';
  return h;
}
function bindSecurity() {
  const pb = $('#sec-pattern-btn'); if (pb) pb.addEventListener('click', openLockPatternSetter);
  const form = $('#securityForm'); if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = $('#sec-cur').value;
    const n1 = $('#sec-new').value, n2 = $('#sec-new2').value;
    const pin = ($('#sec-pin') ? $('#sec-pin').value.trim() : '');
    if (n1) {
      if (state.user.password && !(await verifySecret(cur, state.user.password))) { toast('رمز عبور فعلی درست نیست', 'error'); return; }
      if (n1.length < 6) { toast('رمز عبور جدید دست‌کم ۶ نویسه باشد', 'error'); return; }
      if (n1 !== n2) { toast('تکرار رمز عبور یکسان نیست', 'error'); return; }
    }
    if (pin && !/^\d{4}$/.test(pin)) { toast('رمز قفل صفحه باید دقیقاً ۴ رقم باشد', 'error'); return; }
    if (!n1 && !pin) { toast('چیزی برای تغییر وارد نشده است', 'error'); return; }
    if (n1) state.user.password = await hashSecret(n1);
    if (pin) state.lockPin = await hashSecret(pin);
    saveState();
    toast('تغییرات امنیتی ذخیره شد');
    form.reset();
  });
}

/* ================= کاربران و نقش‌ها ================= */
function viewUsers() {
  const active = state.users.filter((u) => u.active).length;
  let h = pageHead('مدیریت کاربران', faNum(active) + ' کاربر فعال (نامحدود)', '<a class="btn btn-primary" href="#/settings/users/new">' + icon('userPlus') + ' کاربر جدید</a>');
  h += '<div class="list-stack">';
  state.users.forEach((u) => {
    const isMe = state.users[0] && u.id === state.users[0].id;
    h += '<article class="list-card static"><span class="list-ic tone-green">' + icon('user') + '</span><span class="list-main">';
    h += '<span class="list-title">' + esc(u.name) + ' ' + badge(u.role, u.role === 'مدیر' ? 'b-green' : 'b-blue') + ' ' + (u.active ? badge('فعال', 'b-green') : badge('غیرفعال', 'b-red')) + '</span>';
    h += '<span class="list-sub muted" dir="ltr" style="text-align:right">' + esc(u.mobile || 'بدون شماره موبایل') + '</span>';
    h += '<span class="list-sub muted">آخرین ورود: ' + (u.lastLogin ? fmtDate(u.lastLogin) : '—') + (u.access ? ' · دسترسی: ' + esc(u.access.join('، ')) : '') + '</span></span>';
    h += '<span class="user-actions"><button class="btn btn-soft-amber btn-sm" data-action="reset-user-pass" data-id="' + u.id + '">' + icon('key') + ' بازنشانی رمز</button>';
    h += '<button class="btn btn-soft-purple btn-sm" data-action="edit-username" data-id="' + u.id + '">' + icon('pencil') + ' نام کاربری</button>';
    if (!isMe) h += '<button class="btn btn-ghost btn-sm" data-action="toggle-user" data-id="' + u.id + '">' + (u.active ? 'غیرفعال کردن' : 'فعال کردن') + '</button>';
    h += '</span></article>';
  });
  h += '</div>';
  h += '<p class="muted small">نقش‌ها دسترسی هر کاربر به بخش‌های سامانه (فروش، انبار، گزارش‌ها و…) را مشخص می‌کند. مدیر همه دسترسی‌ها را دارد.</p>';
  return h;
}
function viewUserForm() {
  let h = backLink('#/settings/users', 'بازگشت به کاربران');
  h += pageHead('کاربر جدید', 'کاربر با شماره موبایل وارد سامانه می‌شود.');
  h += '<form id="userForm" class="card form-card"><div class="form-grid">';
  h += '<label class="fld"><span>نام و نام خانوادگی *</span><input id="uf-name" class="inp" required></label>';
  h += '<label class="fld"><span>شماره موبایل (نام کاربری) *</span><input id="uf-mobile" class="inp" dir="ltr" inputmode="tel" required placeholder="09xxxxxxxxx"></label>';
  h += '<label class="fld"><span>نقش</span><select id="uf-role" class="inp"><option>فروشنده</option><option>حسابدار</option><option>انباردار</option><option>مدیر</option></select></label>';
  h += '</div>';
  h += '<fieldset class="fieldset"><legend>دسترسی بخش‌ها</legend><div id="uf-access">';
  ['داشبورد', 'فروش', 'کالاها', 'مشتریان', 'خرید', 'گزارش‌ها', 'تنظیمات'].forEach((m, i) => {
    h += '<label class="check-row"><input type="checkbox" value="' + m + '"' + (i < 5 ? ' checked' : '') + '> ' + m + '</label>';
  });
  h += '</div></fieldset>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('userPlus') + ' ساخت کاربر</button></div></form>';
  return h;
}
function bindUserForm() {
  const form = $('#userForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#uf-name').value.trim();
    const mobile = toEnDigits($('#uf-mobile').value.trim());
    if (!name) { toast('نام کاربر الزامی است', 'error'); return; }
    if (!/^09\d{9}$/.test(mobile)) { toast('شماره موبایل معتبر وارد کنید', 'error'); return; }
    if (state.users.some((u) => u.mobile === mobile)) { toast('کاربری با این شماره موبایل وجود دارد', 'error'); return; }
    const access = $$('#uf-access input:checked').map((i) => i.value);
    state.users.push({ id: uid('u'), name, mobile, role: $('#uf-role').value, active: true, lastLogin: null, access });
    saveState();
    toast('کاربر ساخته شد؛ رمز ورود اولیه از بخش بازنشانی رمز ارسال می‌شود');
    location.hash = '#/settings/users';
  });
}

/* ================= قالب فاکتور ================= */
function sampleSaleForTemplate() {
  return {
    number: '—', date: todayISO(), dueDate: addDaysISO(30), status: 'تأییدشده', kind: 'sale',
    customerId: null, _customer: { name: 'مشتری نمونه', mobile: '09123456789' }, vatRate: 10, vatApplies: true,
    discountAmount: 0, shipping: 0,
    items: [
      { name: 'کود مایع', unit: 'لیتر', qty: 2, unitPrice: 250000, allocations: [{ batchNo: 'MF-1405-012', qty: 2 }] },
      { name: 'سم قارچ‌کش', unit: 'لیتر', qty: 1, unitPrice: 320000, allocations: [{ batchNo: 'FG-1405-077', qty: 1 }] },
    ],
  };
}
function viewInvoiceTemplate() {
  const t = state.invoiceTemplate;
  let h = backLink('#/settings', 'تنظیمات');
  h += pageHead('قالب فاکتور', 'شخصی‌سازی فاکتور فروش و پیش‌فاکتور');
  h += '<form id="invoiceTplForm" class="card form-card">';
  h += '<fieldset class="fieldset"><legend>نوع قالب</legend><div class="chip-select" id="tplTypeChips">';
  ['فاکتور فروش', 'پیش‌فاکتور'].forEach((tp) => {
    h += '<button type="button" class="chip' + (t.type === tp ? ' active' : '') + '" data-tpltype="' + tp + '">' + tp + '</button>';
  });
  h += '<input type="hidden" id="tpl-type" value="' + esc(t.type) + '"></div></fieldset>';
  h += '<fieldset class="fieldset"><legend>اطلاعات فروشگاه</legend>' + shopFieldsHTML('tpl', state.shop) + logoUploadHTML('tpl') + '</fieldset>';
  h += '<fieldset class="fieldset"><legend>متن‌ها</legend><div class="form-grid">';
  h += '<label class="fld"><span>متن بالای فاکتور</span><input id="tpl-headerText" class="inp" value="' + esc(t.headerText) + '" placeholder="مثلاً: به نام خدا"></label>';
  h += '<label class="fld"><span>متن پایین فاکتور</span><input id="tpl-footerText" class="inp" value="' + esc(t.footerText) + '" placeholder="مثلاً: با تشکر از خرید شما"></label>';
  h += '<label class="fld"><span>شرایط و مقررات</span><textarea id="tpl-terms" class="inp" rows="2">' + esc(t.terms) + '</textarea></label>';
  h += '</div></fieldset>';
  h += '<fieldset class="fieldset"><legend>تنظیمات نمایش</legend>';
  [['showLogo', 'نمایش لوگو'], ['showBarcode', 'نمایش بارکد فاکتور'], ['showSignature', 'محل امضا'], ['showStamp', 'محل مهر'], ['amountInWords', 'قیمت به حروف']].forEach((c2) => {
    h += '<label class="check-row big"><input type="checkbox" id="tpl-' + c2[0] + '"' + (t[c2[0]] ? ' checked' : '') + '> ' + c2[1] + '</label>';
  });
  h += '</fieldset>';
  h += '<fieldset class="fieldset"><legend>قالب چاپ</legend><div class="form-grid">';
  h += '<label class="fld"><span>اندازه کاغذ</span><select id="tpl-paper" class="inp">' + ['A4', 'A5'].map((s) => '<option' + (t.paper === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>جهت کاغذ</span><select id="tpl-orientation" class="inp">' + ['عمودی', 'افقی'].map((s) => '<option' + (t.orientation === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
  h += '<label class="fld"><span>رنگ اصلی</span><span class="color-row"><input type="color" id="tpl-primary-color" class="color-swatch" value="' + esc(t.primary) + '"><input id="tpl-primary" class="inp" dir="ltr" value="' + esc(t.primary) + '"></span></label>';
  h += '<label class="fld"><span>رنگ فرعی</span><span class="color-row"><input type="color" id="tpl-secondary-color" class="color-swatch" value="' + esc(t.secondary) + '"><input id="tpl-secondary" class="inp" dir="ltr" value="' + esc(t.secondary) + '"></span></label>';
  h += '</div></fieldset>';
  h += '<fieldset class="fieldset"><legend>پیش‌نمایش زنده فاکتور</legend><div class="tpl-preview-frame"><div id="tplPreview"><div id="invpMountTpl" class="invp-mount"></div></div></div></fieldset>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره قالب</button><button type="button" class="btn btn-ghost" id="tplFactory">' + icon('refresh') + ' بازنشانی به پیش‌فرض سامانه</button></div>';
  h += '<div class="dirty-bar" id="tplDirtyBar"><span id="tplDirtyText">همه تغییرات ذخیره شده است</span><span class="dirty-actions"><button type="button" class="btn btn-ghost btn-sm" id="tplRevert">' + icon('refresh') + ' بازگشت به حالت پیش‌فرض</button><button type="submit" class="btn btn-primary btn-sm">' + icon('save') + ' ذخیره تغییرات</button></span></div>';
  h += '</form>';
  h += '<p class="muted tiny center">فاکتور فروش رسمی — چاپ خودکار چندصفحه‌ای A4/A5 با سربرگ ادامه در صفحات بعد</p>';
  return h;
}
function tplFromForm() {
  const colorOk = (v, fb) => (/^#[0-9a-fA-F]{6}$/.test(v || '') ? v : fb);
  return {
    type: $('#tpl-type').value, headerText: $('#tpl-headerText').value, footerText: $('#tpl-footerText').value, terms: $('#tpl-terms').value,
    showLogo: $('#tpl-showLogo').checked, showBarcode: $('#tpl-showBarcode').checked, showSignature: $('#tpl-showSignature').checked,
    showStamp: $('#tpl-showStamp').checked, amountInWords: $('#tpl-amountInWords').checked,
    paper: $('#tpl-paper').value, orientation: $('#tpl-orientation').value,
    primary: colorOk($('#tpl-primary').value, '#16a34a'), secondary: colorOk($('#tpl-secondary').value, '#22c55e'),
  };
}
function bindInvoiceTemplate() {
  const form = $('#invoiceTplForm'); if (!form) return;
  bindLogoInput('tpl-logoFile', 'tpl-logoPreview');
  const savedSnapshot = () => JSON.stringify({ t: state.invoiceTemplate, s: { name: state.shop.name, phone: state.shop.phone, email: state.shop.email, address: state.shop.address, econCode: state.shop.econCode, nationalId: state.shop.nationalId, logo: state.shop.logoData } });
  let saved = savedSnapshot();
  const renderPreview = () => {
    const tpl = tplFromForm();
    const shop = Object.assign({}, readShopFields('tpl'), { logoData: ui.pendingLogoData || state.shop.logoData });
    try { buildInvoiceSheets($('#invpMountTpl'), invoiceDocData(sampleSaleForTemplate(), tpl, shop), tpl, shop, { paper: tpl.paper, orient: tpl.orientation }); } catch (e) { console.error(e); }
    const cur = JSON.stringify({ t: tpl, s: { name: shop.name, phone: shop.phone, email: shop.email, address: shop.address, econCode: shop.econCode, nationalId: shop.nationalId, logo: shop.logoData } });
    const dirty = cur !== saved;
    const txt = $('#tplDirtyText');
    if (txt) txt.textContent = dirty ? 'تغییرات ذخیره نشده' : 'همه تغییرات ذخیره شده است';
    const bar = $('#tplDirtyBar');
    if (bar) bar.classList.toggle('dirty', dirty);
  };
  $('#tplTypeChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tpltype]'); if (!b) return;
    $$('#tplTypeChips .chip').forEach((c2) => c2.classList.toggle('active', c2 === b));
    $('#tpl-type').value = b.dataset.tpltype;
    renderPreview();
  });
  [['tpl-primary', 'tpl-primary-color'], ['tpl-secondary', 'tpl-secondary-color']].forEach((pair) => {
    const hex = $('#' + pair[0]), col = $('#' + pair[1]);
    hex.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(hex.value)) col.value = hex.value; });
    col.addEventListener('input', () => { hex.value = col.value; });
  });
  form.addEventListener('input', renderPreview);
  $('#tplRevert').addEventListener('click', () => { render(); });
  $('#tplFactory').addEventListener('click', async () => {
    const ok = await confirmDialog('بازگشت به پیش‌فرض', 'قالب چاپ به پیش‌فرض سامانه (A4 عمودی، رنگ‌های سبز مرجع) برمی‌گردد. ادامه می‌دهید؟', 'بازنشانی قالب');
    if (!ok) return;
    $('#tpl-type').value = 'فاکتور فروش';
    $$('#tplTypeChips .chip').forEach((c2) => c2.classList.toggle('active', c2.dataset.tpltype === 'فاکتور فروش'));
    $('#tpl-headerText').value = ''; $('#tpl-footerText').value = 'با تشکر از خرید شما'; $('#tpl-terms').value = '';
    $('#tpl-showLogo').checked = true; $('#tpl-showBarcode').checked = true; $('#tpl-showSignature').checked = true; $('#tpl-showStamp').checked = false; $('#tpl-amountInWords').checked = true;
    $('#tpl-paper').value = 'A4'; $('#tpl-orientation').value = 'عمودی';
    $('#tpl-primary').value = '#16a34a'; $('#tpl-primary-color').value = '#16a34a';
    $('#tpl-secondary').value = '#22c55e'; $('#tpl-secondary-color').value = '#22c55e';
    renderPreview();
    toast('پیش‌فرض اعمال شد؛ برای ثبت، «ذخیره قالب» را بزنید');
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const shop = readShopFields('tpl');
    if (!shop.name) { toast('نام فروشگاه الزامی است', 'error'); return; }
    Object.assign(state.shop, shop);
    applyPendingLogo();
    state.invoiceTemplate = tplFromForm();
    saveState();
    saved = savedSnapshot();
    toast('قالب فاکتور ذخیره شد');
    render();
  });
  renderPreview();
}

/* ================= تنظیمات انبار ================= */
function viewWarehouseSettings() {
  const w = state.warehouse;
  let h = backLink('#/settings', 'تنظیمات / فروش و انبار');
  h += pageHead('تنظیمات انبار', 'پارامترهای نقطهٔ سفارش خودکار و پیشنهاد خرید');
  h += '<section class="card formula-card"><h3><span class="settings-ic tone-green">' + icon('box') + '</span> محاسبهٔ نقطهٔ سفارش</h3>';
  h += '<p class="formula">نقطهٔ سفارش = مصرف روزانه × زمان تأمین + موجودی ایمنی</p>';
  h += '<p class="muted small">کالاهایی که در فرم کالا «دستی» شده‌اند از این قاعده مستثنا هستند.</p></section>';
  h += '<form id="warehouseForm" class="card form-card">';
  h += '<label class="fld"><span>پنجرهٔ مصرف (روز)</span><input id="wh-window" class="inp" type="number" min="1" required value="' + w.windowDays + '"><small class="hint">فروش خالص این چند روز مبنای مصرف روزانه است</small></label>';
  h += '<label class="fld"><span>روزهای ایمنی</span><input id="wh-safety" class="inp" type="number" min="0" required value="' + w.safetyDays + '"><small class="hint">موجودی ایمنی = مصرف روزانه × این عدد (روز)</small></label>';
  h += '<label class="fld"><span>دورهٔ پوشش (روز)</span><input id="wh-cover" class="inp" type="number" min="0" required value="' + w.coverDays + '"><small class="hint">تعداد پیشنهادی، مصرف زمان تأمین + این دوره را پوشش می‌دهد</small></label>';
  h += '<label class="fld"><span>زمان تأمین پیش‌فرض (روز)</span><input id="wh-lead" class="inp" type="number" min="0" required value="' + w.defaultLeadDays + '"><small class="hint">وقتی کالا و تأمین‌کننده‌اش زمان تحویل ندارند</small></label>';
  h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('save') + ' ذخیره تنظیمات</button></div>';
  h += '</form>';
  const sug = reorderCalculations().filter((r) => r.suggested > 0);
  h += '<section class="card"><div class="card-head"><h3>' + icon('cart') + ' پیشنهاد خرید فعلی</h3><a class="link-arrow" href="#/reorder">صفحه پیشنهاد خرید ' + icon('chevL') + '</a></div>';
  if (!sug.length) h += '<p class="muted pad">با پارامترهای فعلی، سفارش پیشنهادی بازی وجود ندارد.</p>';
  else {
    h += '<ul class="mini-list">';
    sug.slice(0, 6).forEach((r) => { h += '<li><span class="mini-ic tone-green">' + icon('box') + '</span><span><strong>' + esc(r.product.name) + '</strong><small>پیشنهاد: ' + faNum(r.suggested) + ' ' + esc(r.product.unit) + ' · نقطه سفارش ' + faNum(Math.round(r.point)) + '</small></span></li>'; });
    h += '</ul>';
  }
  h += '</section>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('box') + ' بخش‌های انبار</h3><button type="button" class="btn btn-primary btn-sm" data-action="wh-add">' + icon('plus') + ' افزودن بخش</button></div>';
  {
    const whList = state.warehouses || [];
    const whQty = {};
    (state.products || []).forEach((p2) => (p2.batches || []).forEach((b) => { const wid = batchWarehouseId(b); whQty[wid] = (whQty[wid] || 0) + (b.qty || 0); }));
    if (!whList.length) h += '<p class="muted pad">بخشی تعریف نشده است.</p>';
    else {
      h += '<ul class="mini-list">' + whList.map((w) => '<li><span class="mini-ic tone-green">' + icon('box') + '</span><span><strong>' + esc(w.name) + '</strong><small>موجودی: ' + faNum(whQty[w.id] || 0) + ' واحد</small></span><button type="button" class="icon-btn" data-action="wh-rename" data-id="' + w.id + '" aria-label="تغییر نام">' + icon('pencil') + '</button><button type="button" class="icon-btn danger-ghost" data-action="wh-del" data-id="' + w.id + '" aria-label="حذف بخش">' + icon('trash') + '</button></li>').join('') + '</ul>';
    }
    h += '<p class="muted tiny">بچ‌های هر کالا به یکی از این بخش‌ها اختصاص داده می‌شوند (فروشگاه، انبار، انبار امانی کالا و…). موجودی کل کالا برابر مجموع بخش‌هاست و انتقال بین بخش‌ها از صفحهٔ کالا انجام می‌شود.</p></section>';
  }
  return h;
}
function bindWarehouseSettings() {
  const form = $('#warehouseForm'); if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.warehouse = {
      windowDays: Math.max(1, parseInt($('#wh-window').value, 10) || 30),
      safetyDays: Math.max(0, parseInt($('#wh-safety').value, 10) || 0),
      coverDays: Math.max(0, parseInt($('#wh-cover').value, 10) || 0),
      defaultLeadDays: Math.max(0, parseInt($('#wh-lead').value, 10) || 0),
    };
    saveState();
    toast('تنظیمات انبار ذخیره شد');
    render();
  });
}

/* ================= ورود داده از فایل ================= */
function parseDelimited(text) {
  text = text.replace(/^\ufeff/, '');
  const firstLine = text.split(/\r?\n/)[0] || '';
  const delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
  const rows = [];
  let row = [], cur = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((c) => String(c).trim() !== '')) rows.push(row.map((c) => String(c).trim()));
      row = [];
    } else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); if (row.some((c) => String(c).trim() !== '')) rows.push(row.map((c) => String(c).trim())); }
  return rows;
}
function normalizeHeader(h) { return String(h || '').replace(/\s+/g, '').replace('‌', ''); }
function mapRows(rows, kind) {
  if (!rows.length) return { parsed: [], errors: 0, headers: [] };
  const headers = rows[0].map(normalizeHeader);
  const findIdx = (...names) => {
    for (const n of names) { const i = headers.indexOf(normalizeHeader(n)); if (i >= 0) return i; }
    return -1;
  };
  const parsed = [];
  let errors = 0;
  rows.slice(1).forEach((r) => {
    const get = (i) => (i >= 0 ? (r[i] || '') : '');
    if (kind === 'کالاها') {
      const name = get(findIdx('نام', 'نام کالا', 'کالا', 'name')).trim();
      if (!name) { errors++; return; }
      parsed.push({
        name, code: get(findIdx('کد', 'کد کالا', 'code')).trim(),
        category: get(findIdx('دسته', 'گروه', 'category')).trim() || 'سایر نهاده',
        unit: get(findIdx('واحد', 'unit')).trim() || 'عدد',
        purchasePrice: parseNum(get(findIdx('قیمت خرید', 'قیمت خرید/فروش'))),
        salePrice: parseNum(get(findIdx('قیمت فروش'))),
        qty: parseNum(get(findIdx('موجودی', 'موجودی فعلی', 'تعداد'))),
        minStock: parseNum(get(findIdx('حداقل موجودی', 'حداقل'))),
        batchNo: get(findIdx('بچ', 'شماره بچ', 'سری ساخت')).trim(),
        expiryDate: get(findIdx('انقضاء', 'تاریخ انقضاء', 'expiry')).trim(),
      });
    } else {
      const name = get(findIdx('نام', 'نام مشتری', 'name')).trim();
      const mobile = toEnDigits(get(findIdx('موبایل', 'شماره موبایل', 'تلفن', 'mobile'))).replace(/\s/g, '');
      if (!name || !/^09\d{9}$/.test(mobile)) { errors++; return; }
      parsed.push({
        name, mobile, type: get(findIdx('نوع', 'نوع مشتری')).trim() || 'کشاورز',
        city: get(findIdx('شهر', 'روستا', 'شهر/روستا')).trim(),
        creditLimit: parseNum(get(findIdx('سقف اعتبار', 'اعتبار'))),
        termDays: parseNum(get(findIdx('مهلت تسویه', 'مهلت')) ) || 30,
        nationalId: get(findIdx('کدملی', 'شناسه ملی')).trim(),
      });
    }
  });
  return { parsed, errors, headers };
}
function loadXLSX() {
  return new Promise((resolve, reject) => {
    if (window.XLSX) return resolve(window.XLSX);
    const sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    sc.onload = () => resolve(window.XLSX);
    sc.onerror = () => reject(new Error('بارگذاری کتابخانه Excel ممکن نشد؛ فایل CSV بفرستید'));
    document.head.appendChild(sc);
  });
}
async function handleImportFile(file) {
  try {
    let rows = null;
    if (/\.csv$/i.test(file.name) || file.type.includes('csv') || file.type.includes('text')) {
      rows = parseDelimited(await file.text());
    } else {
      const X = await loadXLSX();
      const wb = X.read(await file.arrayBuffer());
      const ws = wb.Sheets[wb.SheetNames[0]];
      rows = X.utils.sheet_to_json(ws, { header: 1, defval: '' }).map((r) => r.map((c) => String(c)));
    }
    const mapped = mapRows(rows, ui.importKind);
    ui.importParsed = mapped.parsed;
    ui.importErrors = mapped.errors;
    ui.importFileName = file.name;
    toast(mapped.parsed.length ? faNum(mapped.parsed.length) + ' ردیف آماده ورود است' : 'ردیف معتبری در فایل یافت نشد', mapped.parsed.length ? 'success' : 'error');
    render();
  } catch (err) { toast(err.message || 'خطا در خواندن فایل', 'error'); }
}
function importPreviewHTML() {
  const rows = ui.importParsed;
  if (!rows) return '';
  if (!rows.length) return '<section class="card"><p class="muted pad">فایل «' + esc(ui.importFileName) + '» ردیف معتبر نداشت. سربرگ‌ها را با قالب نمونه مقایسه کنید.' + (ui.importErrors ? ' (' + faNum(ui.importErrors) + ' ردیف خطادار)' : '') + '</p></section>';
  let h = '<section class="card"><div class="card-head"><h3>' + icon('check') + ' پیش‌نمایش ورود — ' + faNum(rows.length) + ' ردیف</h3>' + (ui.importErrors ? badge(faNum(ui.importErrors) + ' ردیف خطادار رد شد', 'b-amber') : '') + '</div>';
  h += '<div class="table-wrap"><table class="tbl"><thead><tr>';
  const cols = ui.importKind === 'کالاها' ? ['نام', 'کد', 'دسته', 'واحد', 'قیمت خرید', 'قیمت فروش', 'موجودی'] : ['نام', 'موبایل', 'نوع', 'شهر', 'سقف اعتبار'];
  cols.forEach((c2) => { h += '<th>' + c2 + '</th>'; });
  h += '</tr></thead><tbody>';
  rows.slice(0, 10).forEach((r) => {
    h += '<tr>' + cols.map((c2) => '<td>' + esc(ui.importKind === 'کالاها' ? (c2 === 'قیمت خرید' || c2 === 'قیمت فروش' || c2 === 'موجودی' ? faNum(r[{ 'قیمت خرید': 'purchasePrice', 'قیمت فروش': 'salePrice', 'موجودی': 'qty' }[c2]]) : r[{ 'نام': 'name', 'کد': 'code', 'دسته': 'category', 'واحد': 'unit' }[c2]]) : r[{ 'نام': 'name', 'موبایل': 'mobile', 'نوع': 'type', 'شهر': 'city', 'سقف اعتبار': 'creditLimit' }[c2]]) + '</td>').join('') + '</tr>';
  });
  h += '</tbody></table></div>';
  h += '<div class="form-actions"><button class="btn btn-primary" data-action="confirm-import">' + icon('check') + ' تأیید و ورود ' + faNum(rows.length) + ' ردیف</button><button class="btn btn-ghost" data-action="cancel-import">انصراف</button></div></section>';
  return h;
}
function viewImport() {
  const isProd = ui.importKind === 'کالاها';
  let h = pageHead('ورود داده از فایل', 'کالاها و مشتریان را با فایل CSV یا Excel وارد کنید.');
  h += '<div class="chips">' + ['کالاها', 'مشتریان'].map((k) => '<button type="button" class="chip' + (ui.importKind === k ? ' active' : '') + '" data-action="import-tab" data-value="' + k + '">' + k + '</button>').join('') + '</div>';
  h += '<section class="card pad"><strong>' + (isProd ? 'نام، کد، واحد، قیمت خرید/فروش، موجودی و حداقل موجودی' : 'نام، موبایل، نوع، شهر و سقف اعتبار') + '</strong><p class="muted small">سربرگ‌های پیشنهادی: ' + (isProd ? 'نام، کد، واحد، قیمت خرید، قیمت فروش، موجودی' : 'نام، موبایل، نوع، شهر، سقف اعتبار، مهلت تسویه') + '</p></section>';
  h += '<div class="dropzone" id="dropzone" tabindex="0"><span class="drop-ic">' + icon('doc') + '</span><strong>فایل CSV یا XLSX را اینجا رها کنید</strong><small>یا کلیک کنید و فایل را انتخاب کنید</small><input id="importFile" type="file" accept=".csv,.xlsx,.xls" hidden></div>';
  h += '<button type="button" class="link-arrow btn-link" data-action="download-sample" data-value="' + ui.importKind + '">' + icon('download') + ' دانلود قالب نمونه (' + ui.importKind + ')</button>';
  h += '<div id="importPreview">' + importPreviewHTML() + '</div>';
  return h;
}
function bindImport() {
  const dz = $('#dropzone'); if (!dz) return;
  const inp = $('#importFile');
  dz.addEventListener('click', () => inp.click());
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
  dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('drag'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleImportFile(f); });
  inp.addEventListener('change', () => { if (inp.files[0]) handleImportFile(inp.files[0]); });
}
function downloadSample(kind) {
  if (kind === 'کالاها') {
    downloadCSV('saren-products-sample.csv', [
      ['نام', 'کد', 'دسته', 'واحد', 'قیمت خرید', 'قیمت فروش', 'موجودی', 'حداقل موجودی', 'بچ', 'تاریخ انقضاء'],
      ['کود اوره ۴۶٪', 'KD-100', 'کود', 'کیسه', '1080000', '1380000', '50', '20', 'UR-1405-30', '1406/03/11'],
      ['سم قارچ‌کش', 'SM-100', 'سم', 'لیتر', '230000', '320000', '30', '10', 'FG-1405-150', '1405/06/10'],
      ['بذر گندم رقم سردار', 'BZ-100', 'بذر', 'کیسه', '980000', '1290000', '100', '30', 'WG-1405-40', '1405/12/10'],
    ]);
  } else {
    downloadCSV('saren-customers-sample.csv', [
      ['نام', 'موبایل', 'نوع', 'شهر', 'سقف اعتبار', 'مهلت تسویه'],
      ['علی محمدی', '09123456789', 'کشاورز', 'ورامین', '50000000', '30'],
      ['فروشگاه سم‌فروشی بهار', '09129876543', 'فروشگاه', 'کرج', '150000000', '45'],
    ]);
  }
}

/* ================= پشتیبان‌گیری و بازیابی ================= */
function viewBackup() {
  const last = lastBackupISO();
  const over = backupOverdue();
  let h = backLink('#/settings', 'تنظیمات / پشتیبان‌گیری');
  h += pageHead('پشتیبان‌گیری و بازیابی', 'خروجی کامل و امن از اطلاعات؛ بازیابی در صورت خرابی یا حذف اشتباهی');
  h += '<section class="card"><div class="card-head"><h3>' + icon('save') + ' وضعیت پشتیبان</h3></div><div class="pad">';
  h += sumRow('آخرین پشتیبان‌گیری:', last ? fmtDate(last.slice(0, 10)) : 'هنوز تهیه نشده است');
  h += sumRow('حجم اطلاعات فعلی:', faNum(Math.round(JSON.stringify(state).length / 1024)) + ' کیلوبایت');
  h += '</div></section>';
  if (over) h += '<div class="info-card amber"><span class="info-ic">' + icon('shield') + '</span><div><strong>هشدار: مدت زیادی از آخرین پشتیبان گذشته است</strong><p>اطلاعات برنامه فقط داخل همین مرورگر نگه‌داری می‌شود؛ با خرابی گوشی یا مرورگر ممکن است از دست بروند. همین حالا یک نسخه پشتیبان دانلود و در جای امن نگه دارید.</p></div></div>';
  else h += '<div class="info-card green"><span class="info-ic">' + icon('shield') + '</span><div><strong>پشتیبان به‌روز است</strong><p>آخرین نسخه پشتیبان کمتر از ۷ روز پیش تهیه شده است. پس از ثبت اسناد مهم، باز هم نسخه تازه بگیرید.</p></div></div>';
  h += '<div class="card form-card"><div class="card-head"><h3>' + icon('download') + ' تهیه پشتیبان جدید</h3></div><div class="form-grid">';
  h += '<label class="fld"><span>رمز پشتیبان (اختیاری)</span><input id="bk-pass" class="inp" type="password" autocomplete="new-password" placeholder="خالی = فایل ساده بدون رمز"></label>';
  h += '</div><p class="muted small">با رمز، فایل با AES-256 رمزنگاری می‌شود و بدون رمز قابل خواندن نیست. اگر رمز را فراموش کنید، بازیابی ممکن نخواهد بود.</p>';
  h += '<button type="button" class="btn btn-primary" id="bk-download">' + icon('download') + ' دانلود فایل پشتیبان</button></div>';
  h += '<section class="card form-card"><div class="card-head"><h3>' + icon('upload') + ' بازیابی از فایل پشتیبان</h3></div>';
  h += '<p class="muted small">فایل پشتیبان (.json) را انتخاب کنید. ابتدا صحت فایل و رمز (در صورت رمزدار بودن) بررسی و پیش‌نمایش اطلاعات نشان داده می‌شود؛ بازیابی فقط با تأیید شما انجام می‌شود و پیش از آن، نسخه‌ای از اطلاعات فعلی به‌عنوان نقطه بازگشت نگه داشته می‌شود.</p>';
  h += '<div class="form-grid"><label class="fld" id="bk-pass-row" style="display:none"><span>رمز فایل پشتیبان</span><input id="bk-rpass" class="inp" type="password" autocomplete="off"></label></div>';
  h += '<input type="file" id="bk-file" accept=".json,application/json" hidden>';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn" id="bk-pick">' + icon('upload') + ' انتخاب فایل پشتیبان</button>';
  h += '<button type="button" class="btn btn-danger" id="bk-restore" disabled>بررسی و بازیابی</button></div>';
  h += '<div id="bkPreview"></div></section>';
  if (hasPreRestore()) {
    h += '<section class="card"><div class="card-head"><h3>' + icon('history') + ' نقطه بازگشت پیش از بازیابی</h3></div><div class="pad"><p class="muted small">پیش از آخرین بازیابی، نسخه‌ای از اطلاعات قبلی نگه داشته شده است. اگر بازیابی اشتباه بوده، می‌توانید به همان وضعیت برگردید.</p><button type="button" class="btn" id="bk-prerestore">بازگردانی وضعیت پیش از بازیابی</button></div></section>';
  }
  return h;
}
function bindBackup() {
  const dlBtn = $('#bk-download');
  if (dlBtn) dlBtn.addEventListener('click', async () => {
    const pw = ($('#bk-pass').value || '').trim();
    if (pw && pw.length < 4) { toast('رمز پشتیبان باید حداقل ۴ نویسه باشد', 'error'); return; }
    dlBtn.disabled = true;
    try {
      await downloadBackup(pw);
      toast(pw ? 'پشتیبان رمزدار دانلود شد' : 'فایل پشتیبان دانلود شد');
      render();
    } catch (e) { toast(e.message || 'خطا در تهیه پشتیبان', 'error'); }
    finally { dlBtn.disabled = false; }
  });
  const pickBtn = $('#bk-pick');
  const fileInp = $('#bk-file');
  const restoreBtn = $('#bk-restore');
  const passRow = $('#bk-pass-row');
  const preview = $('#bkPreview');
  let pendingEnv = null;
  let pendingState = null;
  const showPreview = (stObj, env) => {
    const s = backupSummary(stObj);
    let h = '<div class="info-card blue" style="margin-top:12px"><span class="info-ic">' + icon('shield') + '</span><div><strong>محتوای فایل پشتیبان</strong>';
    h += '<p>فروشگاه: ' + esc(s.shop) + ' — تهیه‌شده در ' + fmtDate(String(env.createdAt || '').slice(0, 10)) + ' (' + (env.encrypted ? 'رمزدار' : 'بدون رمز') + ')</p>';
    h += '<p>' + faNum(s.sales) + ' فاکتور فروش · ' + faNum(s.products) + ' کالا · ' + faNum(s.customers) + ' مشتری · ' + faNum(s.journal) + ' سند حسابداری</p>';
    h += '<p><strong>هشدار:</strong> بازیابی، همه اطلاعات فعلی را با این نسخه جایگزین می‌کند (نسخه فعلی به‌عنوان نقطه بازگشت نگه داشته می‌شود).</p></div></div>';
    preview.innerHTML = h;
  };
  if (pickBtn && fileInp) pickBtn.addEventListener('click', () => fileInp.click());
  if (fileInp) fileInp.addEventListener('change', async () => {
    const f = fileInp.files && fileInp.files[0];
    if (!f) return;
    pendingState = null;
    try {
      const text = await f.text();
      let env;
      try { env = JSON.parse(text); } catch (e) { throw new Error('فایل خوانا نیست (محتوای JSON معتبر ندارد)'); }
      validateBackupEnvelope(env);
      pendingEnv = env;
      passRow.style.display = env.encrypted ? '' : 'none';
      restoreBtn.disabled = false;
      restoreBtn.textContent = 'بررسی فایل';
      preview.innerHTML = '';
      if (!env.encrypted) {
        pendingState = (await openBackupObject(env, '')).stateObj;
        showPreview(pendingState, env);
        restoreBtn.textContent = 'بازیابی اطلاعات این فایل';
        toast('فایل پشتیبان سالم است');
      } else {
        preview.innerHTML = '<p class="muted small" style="margin-top:10px">این فایل رمزدار است؛ رمز را وارد کنید و «بررسی فایل» را بزنید.</p>';
      }
    } catch (e) { pendingEnv = null; restoreBtn.disabled = true; toast(e.message, 'error'); }
  });
  if (restoreBtn) restoreBtn.addEventListener('click', async () => {
    if (!pendingEnv) return;
    try {
      if (!pendingState) {
        pendingState = (await openBackupObject(pendingEnv, (($('#bk-rpass') || {}).value || '').trim())).stateObj;
        showPreview(pendingState, pendingEnv);
        restoreBtn.textContent = 'بازیابی اطلاعات این فایل';
        toast('رمز درست است؛ فایل باز شد');
        return;
      }
      const okConfirm = await confirmDialog('جایگزینی اطلاعات فعلی؟', 'همه اطلاعات فعلی برنامه با محتوای این فایل پشتیبان جایگزین می‌شود. پیش از آن، نسخه‌ای از وضعیت فعلی نگه داشته می‌شود تا بتوان برگشت.', 'بازیابی اطلاعات');
      if (!okConfirm) return;
      restoreBackupState(pendingState);
    } catch (e) { toast(e.message, 'error'); }
  });
  const preBtn = $('#bk-prerestore');
  if (preBtn) preBtn.addEventListener('click', async () => {
    const okConfirm = await confirmDialog('بازگردانی وضعیت پیش از بازیابی؟', 'اطلاعات فعلی با نسخه نگه‌داشته‌شده پیش از آخرین بازیابی جایگزین می‌شود.', 'بازگردانی');
    if (okConfirm) restorePreRestoreState();
  });
}

function confirmImport() {
  const rows = ui.importParsed || [];
  if (!rows.length) return;
  let added = 0;
  if (ui.importKind === 'کالاها') {
    rows.forEach((r) => {
      const code = r.code || ('KD-' + (state.counters.product++));
      if (state.products.some((p) => p.code.toLowerCase() === code.toLowerCase())) return;
      const p = { id: uid('k'), code, name: r.name, category: r.category || 'سایر نهاده', unit: r.unit || 'عدد', purchasePrice: r.purchasePrice || 0, salePrice: r.salePrice || 0, minStock: r.minStock || 0, reorderMode: 'خودکار', leadDays: 0, supplierId: '', registrationNo: '', desc: 'ورود از فایل', batches: [] };
      if (r.qty > 0) {
        const exp = parseDateInput(r.expiryDate);
        p.batches.push({ id: uid('B'), batchNo: r.batchNo || ('IMP-' + (state.counters.product++)), qty: r.qty, cost: r.purchasePrice || 0, productionDate: '', expiryDate: exp });
      }
      state.products.push(p); added++;
    });
  } else {
    rows.forEach((r) => {
      if (state.customers.some((c) => c.mobile === r.mobile)) return;
      state.customers.push(Object.assign({ id: uid('c'), createdDate: todayISO(), address: '' }, r)); added++;
    });
  }
  saveState();
  ui.importParsed = null; ui.importErrors = 0;
  toast(faNum(added) + ' ردیف وارد شد');
  location.hash = ui.importKind === 'کالاها' ? '#/products' : '#/customers';
}

/* ================= پلن و اشتراک ================= */
function viewPlan() {
  const activeUsers = state.users.filter((u) => u.active).length;
  let h = pageHead('پلن و اشتراک', 'وضعیت اشتراک سامانه سارن');
  h += '<section class="card plan-card"><div class="plan-head"><span class="settings-ic tone-green">' + icon('crown') + '</span><div><strong>پلن نامحدود</strong><small>فعال برای فروشگاه ' + esc(state.shop.name) + '</small></div>' + badge('فعال', 'b-green') + '</div>';
  h += '<ul class="plan-feats">';
  ['کاربر نامحدود با نقش و دسترسی جدا', 'فاکتور، خرید، انبار بچ‌دار و هشدار انقضاء', 'گزارش‌های مالی کامل: تراز، سود و زیان، گردش نقد و ارزش افزوده', 'قالب چاپ سفارشی فاکتور با لوگو و رنگ برند', 'نقطه سفارش و پیشنهاد خرید خودکار', 'ورود داده از Excel و CSV'].forEach((f) => { h += '<li>' + icon('check') + ' ' + f + '</li>'; });
  h += '</ul>';
  h += '<div class="plan-usage">';
  h += sumRow('کاربران فعال:', faNum(activeUsers) + ' کاربر');
  h += sumRow('کالاها:', faNum(state.products.length) + ' قلم');
  h += sumRow('فاکتورهای ثبت‌شده:', faNum(state.sales.length));
  h += sumRow('حجم داده:', faNum(Math.round(JSON.stringify(state).length / 1024)) + ' کیلوبایت');
  h += '</div>';
  h += '<button class="btn btn-primary" data-action="plan-info">' + icon('card') + ' مدیریت اشتراک</button>';
  h += '<p class="muted tiny">در نسخهٔ تجاری، پرداخت و تمدید اشتراک از درگاه بانکی انجام می‌شود.</p></section>';
  h += '<button class="btn btn-danger wide-btn" data-action="factory-reset">' + icon('refresh') + ' حذف همه داده‌ها و شروع از صفر</button>';
  return h;
}
