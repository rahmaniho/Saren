/* Saren — فاز ۴: صفحه انبار، برگشت از فروش، راهنما و آموزش، قفل صفحه */
'use strict';

Object.assign(ui, {
  helpOpen: '',
  warehouseTab: 'بچ‌ها',
  warehouseSection: '',
  adjustProduct: '',
  adjustBatch: '',
});

/* ================= انبار (موجودی به تفکیک بچ) ================= */
function viewWarehouse() {
  const tab = ui.warehouseTab || 'بچ‌ها';
  const allRows = [];
  state.products.forEach((p) => {
    (p.batches || []).filter((b) => b.qty > 0).forEach((b) => {
      const dExp = b.expiryDate ? daysDiff(todayISO(), b.expiryDate) : null;
      allRows.push({ p, b, dExp, value: b.qty * b.cost, wh: batchWarehouseId(b) });
    });
  });
  const section = (ui.warehouseSection && warehouseList().some((w) => w.id === ui.warehouseSection)) ? ui.warehouseSection : '';
  const rows = section ? allRows.filter((r) => r.wh === section) : allRows.slice();
  rows.sort((a, b2) => {
    if (!section) { const c = warehouseName(a.wh).localeCompare(warehouseName(b2.wh), 'fa'); if (c) return c; }
    return (a.b.expiryDate || '9999').localeCompare(b2.b.expiryDate || '9999');
  });
  const totalValue = rows.reduce((a, r) => a + r.value, 0);
  const expSoon = rows.filter((r) => r.dExp !== null && r.dExp <= 30);
  let h = pageHead('انبار', 'موجودی به تفکیک بچ و بخش انبار (فروشگاه/انبار/امانی)؛ نزدیک‌ترین انقضاء اول دیده می‌شود',
    '<a class="btn btn-ghost" href="#/warehouse-ai">هوش انبار</a><a class="btn btn-primary" href="#/purchases/new">' + icon('plus') + ' ورود کالا</a>');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('box', section ? 'ارزش «' + esc(warehouseName(section)) + '»' : 'ارزش کل موجودی', money(totalValue), 'purple', faNum(state.products.length) + ' کالا · ' + faNum(rows.length) + ' بچ فعال');
  h += statCard('clock', 'انقضاء زیر ۳۰ روز', faNum(expSoon.length) + ' بچ', 'red', expSoon.length ? 'ارزش ' + money(expSoon.reduce((a, r) => a + r.value, 0)) : 'موردی نیست');
  h += statCard('layers', 'کالای ناموجود', faNum(state.products.filter((p) => productStock(p) <= 0).length) + ' قلم', 'amber', 'صفر موجودی');
  h += statCard('cart', 'پیشنهاد خرید باز', faNum(reorderCalculations().filter((r) => r.suggested > 0).length) + ' قلم', 'blue');
  h += '</section>';
  if (tab !== 'رویدادهای اخیر') {
    h += '<div class="chips scroll-chips wh-section-chips">';
    h += '<button type="button" class="chip' + (!section ? ' active' : '') + '" data-action="warehouse-section" data-value="">همه بخش‌ها</button>';
    warehouseList().forEach((w) => {
      const n = allRows.filter((r) => r.wh === w.id).length;
      h += '<button type="button" class="chip' + (section === w.id ? ' active' : '') + '" data-action="warehouse-section" data-value="' + w.id + '">' + esc(w.name) + ' (' + faNum(n) + ')</button>';
    });
    h += '</div>';
  }
  h += '<div class="tabs">';
  [['بچ‌ها', 'layers'], ['رویدادهای اخیر', 'history'], ['دسته‌بندی', 'tag']].forEach((t) => {
    h += '<button type="button" class="tab' + (tab === t[0] ? ' active' : '') + '" data-action="warehouse-tab" data-value="' + t[0] + '">' + icon(t[1]) + ' ' + t[0] + '</button>';
  });
  h += '</div>';
  if (tab === 'بچ‌ها') {
    if (expSoon.length) {
      const riskVal = expSoon.reduce((a, r) => a + r.value, 0);
      h += '<section class="card"><div class="card-head"><h3>' + icon('alert') + ' بچ‌های در آستانه انقضاء</h3>' + badge('ارزش در معرض خطر: ' + money(riskVal), 'b-red') + '</div><ul class="mini-list">';
      expSoon.slice().sort((a, b) => (a.dExp === null ? 9999 : a.dExp) - (b.dExp === null ? 9999 : b.dExp)).slice(0, 5).forEach((r) => {
        h += '<li><a href="#/products/' + r.p.id + '"><span class="mini-ic tone-red">' + icon('alert') + '</span><span><strong>' + esc(r.p.name) + '</strong><small>بچ ' + esc(r.b.batchNo) + ' · ' + esc(warehouseName(r.wh)) + ' · ' + (r.dExp === null ? 'بدون تاریخ انقضاء' : r.dExp < 0 ? 'منقضی شده' : faNum(r.dExp) + ' روز مانده') + ' · موجودی ' + faNum(r.b.qty) + ' ' + esc(r.p.unit) + '</small></span><strong>' + money(r.value) + '</strong></a></li>';
      });
      h += '</ul><p class="muted tiny pad">فروش FEFO خودکار اول همین بچ‌ها را خارج می‌کند؛ برای بچ منقضی فروش سریع یا برگشت به تأمین‌کننده را در نظر بگیرید.</p></section>';
    }
    h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>بچ</th><th>انبار</th><th>موجودی بچ</th><th>بهای واحد</th><th>ارزش بچ</th><th>انقضاء</th><th></th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="8">' + emptyStatePlain(section ? 'در بخش «' + esc(warehouseName(section)) + '» بچ فعالی نیست' : 'بچ فعالی در انبار نیست') + '</td></tr>';
    rows.forEach((r) => {
      const soon = r.dExp !== null && r.dExp <= 30;
      const expired = r.dExp !== null && r.dExp < 0;
      h += '<tr><td><a href="#/products/' + r.p.id + '"><strong>' + esc(r.p.name) + '</strong></a><small class="cell-sub">' + esc(r.p.category) + ' · ' + esc(r.p.code) + '</small></td>' +
        '<td dir="ltr">' + esc(r.b.batchNo) + '</td><td>' + esc(warehouseName(r.wh)) + '</td><td>' + faNum(r.b.qty) + ' ' + esc(r.p.unit) + '</td>' +
        '<td>' + money(r.b.cost) + '</td><td class="num">' + money(r.value) + '</td>' +
        '<td>' + (r.b.expiryDate ? fmtDate(r.b.expiryDate) + ' ' + (expired ? badge('منقضی', 'b-red') : soon ? badge(faNum(r.dExp) + ' روز مانده', 'b-amber') : '') : '—') + '</td>' +
        '<td><a class="btn btn-ghost btn-sm" href="#" data-action="adjust-batch" data-id="' + r.p.id + '" data-batch="' + esc(r.b.batchNo) + '">تعدیل</a></td></tr>';
    });
    h += '</tbody></table></div></section>';
    h += '<form id="batchAdjustForm" class="card form-card"><h3>' + icon('sliders') + ' تعدیل موجودی بچ</h3>';
    h += '<p class="muted small">مقدار مثبت یعنی موجودی بیشتر از دفتر پیدا شده و منفی یعنی کسری/ضایعات. اختلاف با بهای بچ به حساب ۵۹۰۳ (اختلافات موجودی) سند می‌خورد و در «رویدادهای اخیر» ثبت می‌شود.</p>';
    h += '<div class="form-grid">';
    h += '<label class="fld"><span>کالا *</span><select id="ba-product" class="inp">' + state.products.filter((p) => (p.batches || []).length).map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select></label>';
    h += '<label class="fld"><span>بچ *</span><select id="ba-batch" class="inp"></select></label>';
    h += '<label class="fld"><span>مقدار تعدیل (+/−) *</span><input id="ba-delta" class="inp" type="number" step="1" required dir="ltr" placeholder="مثلاً ‎-3 یا 2"></label>';
    h += '<label class="fld"><span>علت تعدیل</span><input id="ba-reason" class="inp" placeholder="شکستگی، کسری شمارش، بار برگشتی…"></label>';
    h += '</div><div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('check') + ' ثبت تعدیل</button></div></form>';
  } else if (tab === 'رویدادهای اخیر') {
    const evs = (state.stockEvents || []).slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 30);
    h += '<section class="card">';
    if (!evs.length) h += '<p class="muted pad">رویدادی ثبت نشده است.</p>';
    else h += '<ul class="mini-list">' + evs.map((e) => {
      const down = e.delta < 0;
      return '<li><a href="#/products/' + e.productId + '"><span class="mini-ic ' + (down ? 'tone-red' : 'tone-green') + '">' + icon(down ? 'trendDown' : 'trend') + '</span><span><strong>' + esc(e.name) + '</strong> ' + badge(e.kind, 'b-gray') + '<small>توسط ' + esc(e.by || '') + ' · ' + fmtDate(e.date) + (e.time ? ' - ' + esc(e.time) : '') + ' · موجودی: ' + faNum(e.before) + ' ← ' + faNum(e.after) + '</small></span><strong class="' + (down ? 'text-danger' : 'text-green') + '">' + (down ? faNum(e.delta) : '+' + faNum(e.delta)) + '</strong></a></li>';
    }).join('') + '</ul>';
    h += '</section>';
  } else {
    const byCat = {};
    if (section) {
      rows.forEach((r) => {
        const c = r.p.category;
        byCat[c] = byCat[c] || { count: 0, value: 0, qty: 0, prods: {} };
        byCat[c].value += r.value; byCat[c].qty += r.b.qty; byCat[c].prods[r.p.id] = 1;
      });
      Object.values(byCat).forEach((v) => { v.count = Object.keys(v.prods).length; });
    } else {
      state.products.forEach((p) => {
        byCat[p.category] = byCat[p.category] || { count: 0, value: 0, qty: 0 };
        byCat[p.category].count += 1;
        byCat[p.category].value += batchCostValue(p);
        byCat[p.category].qty += productStock(p);
      });
    }
    h += '<div class="list-stack">' + Object.entries(byCat).map(([cat, v]) =>
      '<a class="list-card" href="#/products"><span class="list-ic tone-' + categoryTone(cat) + '">' + icon(categoryIcon(cat)) + '</span><span class="list-main"><span class="list-title">' + esc(cat) + '</span><span class="list-sub">' + faNum(v.count) + ' کالا · ' + faNum(v.qty) + ' واحد موجود</span></span><span class="list-side"><strong>' + money(v.value) + '</strong></span>' + icon('chevL') + '</a>').join('') + '</div>';
  }
  return h;
}

/* ================= برگشت از فروش (صفحه مستقل دراور) ================= */
function viewSaleReturns() {
  const list = state.sales.filter((s) => s.kind === 'return').slice().sort((a, b) => b.date.localeCompare(a.date));
  const total = list.reduce((a, s) => a + saleCalc(s).total, 0);
  let h = pageHead('برگشت از فروش', 'مرجوعی کالای فروخته‌شده به انبار؛ موجودی همان بچ‌ها برمی‌گردد و اعتبار مالیاتی اصلاح می‌شود',
    '<a class="btn btn-primary" href="#/sales">فاکتورها</a>');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('undo', 'تعداد برگشت', faNum(list.length) + ' سند', 'red');
  h += statCard('wallet', 'مبلغ برگشتی', money(total), 'amber');
  h += statCard('percent', 'نرخ برگشت دوره', faNum(Math.round(periodStats('thisMonth').returnRate)) + '٪', 'purple', 'نسبت به فروش این ماه');
  h += '</section>';
  h += '<div class="list-stack">';
  if (!list.length) h += emptyState('undo', 'برگشتی ثبت نشده', 'برگشت از فروش از داخل صفحه هر فاکتور انجام می‌شود؛ موجودی به همان بچ‌های فاکتور برمی‌گردد.');
  else h += list.map(saleCardHTML).join('');
  h += '</div>';
  h += '<section class="card"><div class="card-head"><h3>' + icon('doc') + ' نحوه ثبت برگشت</h3></div><p class="muted small pad">از صفحهٔ هر فاکتور فروش، دکمهٔ «ثبت برگشت» مقدار هر قلم را به بچ‌های اصلی برمی‌گرداند، بدهی مشتری و مالیات فروش (۲۱۰۳) را اصلاح می‌کند و در صورت انتخاب مبلغ استرداد، وجه نقد/بانک به مشتری برمی‌گردد.</p></section>';
  return h;
}

/* ================= راهنما و آموزش ================= */
function viewHelp() {
  const sections = [
    {
      id: 'start', icon: 'sparkles', title: 'شروع کار با سارن',
      body: 'پس از ورود، داده نمونهٔ شرکت پخش کود، سم و بذر بارگذاری می‌شود. از بخش «تنظیمات › اطلاعات فروشگاه» نام و لوگوی شرکت خود را بگذارید، در «قالب فاکتور» سربرگ و رنگ چاپ را تنظیم کنید و برای هر کاربر از «کاربران و نقش‌ها» حساب بسازید. در صورت نیاز از «بازنشانی داده‌ها» در انتهای تنظیمات می‌توانید داده نمونه را برگردانید.'
    },
    {
      id: 'shortcuts', icon: 'key', title: 'میانبرهای صفحه‌کلید',
      html: '<p class="muted small">با این میانبرها بدون لمس ماوس بین بخش‌ها می‌روید و فرم‌ها را ثبت می‌کنید؛ میانبرهای ناوبری وقتی فعال‌اند که در جعبه متن تایپ نمی‌کنید و پنجره‌ای باز نیست.</p><ul class="mini-list">' +
        [['Alt + 1', 'داشبورد'], ['Alt + 2', 'فروش و فاکتورها'], ['Alt + 3', 'کالاها و انبار'], ['Alt + 4', 'مشتریان'], ['Alt + 5', 'انبار'], ['Alt + 6', 'چک‌ها'], ['Alt + 7', 'گزارش‌ها'], ['Alt + 8', 'تنظیمات'], ['Ctrl + S', 'ثبت (ذخیره) فرم جاری — مثلاً ذخیره فاکتور یا مشتری بدون ماوس'], ['Ctrl + B', 'جمع‌کردن یا بازکردن منوی کناری (دسکتاپ)؛ برای فضای بیشتر صفحه'], ['Ctrl + K یا /', 'پرش به جست‌وجوی منو و پیدا کردن سریع هر صفحه'], ['Esc', 'بستن پنجره تأیید/ورودی، دراور موبایل یا نتایج جستجو'], ['? (Shift + /)', 'بازکردن همین بخش راهنما']].map((r) => '<li><span class="mini-ic tone-green">' + icon('key') + '</span><span><strong dir="ltr">' + r[0] + '</strong><small>' + esc(r[1]) + '</small></span></li>').join('') +
        '</ul><p class="muted small pad">همهٔ میانبرها در دسکتاپ کاربرد دارند؛ در موبایل نوار پایین و دراور لمسی جایگزین آن‌هاست.</p>',
    },
    {
      id: 'sales', icon: 'doc', title: 'فروش و خروجی انبار (FEFO)',
      body: 'در فاکتور فروش، کالا را با قیمت و تعداد وارد کنید. هنگام تأیید، موجودی به روش FEFO (نزدیک‌ترین انقضاء اول) از بچ‌ها کم و سند حسابداری (دریافتنی/فروش/مالیات/بهای تمام‌شده) خودکار ثبت می‌شود. برای مشتری نسیه‌فروش، سقف اعتبار فروشگاه کنترل و هشدار سررسید در «اقساط» نمایش داده می‌شود. پیش‌فاکتور از همین فرم جدا ثبت می‌شود و بعداً با یک دکمه به فاکتور تبدیل می‌گردد.'
    },
    {
      id: 'stock', icon: 'box', title: 'انبار بچ‌دار کود، سم و بذر',
      body: 'هر کالا بچ و سری ساخت، تاریخ تولید و انقضاء دارد. سم‌ها و بذرها نزدیک انقضاء هشدار می‌گیرند و در فروش همیشه نزدیک‌ترین انقضاء اول خارج می‌شود. «هوش انبار» شش شاخص (گردش، کسری، دقت، ضایعات، سرمایه خوابیده، ارزش) را نشان می‌دهد؛ «انبارگردانی» اختلاف شمارش واقعی با دفتر را با سند ۵۹۰۳ تنظیم می‌کند. نقطه سفارش خودکار از مصرف روزانه و زمان تأمین محاسبه می‌شود و کالاهای «دستی» از قاعده مستثنایند.'
    },
    {
      id: 'purchases', icon: 'truck', title: 'خرید و برگشت از خرید',
      body: 'در ثبت خرید، هر قلم با بچ و تاریخ انقضاء وارد انبار می‌شود و سند خرید (موجودی/مالیات خرید/حمل/پرداختنی) ثبت می‌گردد. شماره فاکتور تأمین‌کننده را برای تطبیق نگه دارید. برگشت از خرید از صفحه همان سفارش انجام می‌شود: موجودی بچ کسر، بدهی تأمین‌کننده و اعتبار مالیاتی خرید تعدیل و استرداد نقدی سند جدا می‌خورد.'
    },
    {
      id: 'money', icon: 'wallet', title: 'دریافت، پرداخت و چک‌ها',
      body: 'دریافت از مشتری و پرداخت به تأمین‌کننده از فاکتور یا پرونده طرف انجام می‌شود. چک دریافتی هنگام ثبت در اسناد دریافتنی (۱۱۰۴) می‌نشیند و عندالوصول وارد صندوق می‌شود؛ چک برگشتی مطالبه را برمی‌گرداند. «مدیریت چک‌ها» فهرست کامل چک‌های دریافتی/پرداختی با وضعیت و سررسید را نشان می‌دهد و وصول/برگشت/ابطال هر چک سند خودکار دارد.'
    },
    {
      id: 'accounting', icon: 'scale', title: 'حسابداری: سند تا ترازنامه',
      body: 'همه عملیات (فروش، خرید، دریافت، هزینه، برگشت) سند دوطرفه در دفتر روزنامه با شماره JV ثبت می‌کنند. درخت حساب‌ها از ۱۱۰۱ تا ۵۹۰۴ است. اگر رویدادی مسیر خودکار ندارد، «ثبت سند دستی» با کنترل تساوی بدهکار و بستانکار استفاده کنید. دفتر حساب‌ها گردش هر حساب را با مانده اول دوره و بازه دلخواه نشان می‌دهد؛ دفتر تفصیلی مانده هر مشتری/تأمین‌کننده را جدا می‌کند. بستن صندوق روزانه کسری/اضافی را سند می‌زند و تراز آزمایشی و ترازنامه (با نشان ماهیت غیرعادی) کنترل توازن دفاترند.'
    },
    {
      id: 'club', icon: 'star', title: 'باشگاه مشتریان و بازدید باغ',
      body: 'در باشگاه، سطوح (پایه/نقره‌ای/طلایی) و قوانین امتیازدهی تعریف کنید؛ امتیاز هر مشتری از خرید و پرداخت نقدی خودش خودکار محاسبه و سطح و تخفیف ویژه‌اش در پرونده مشتری دیده می‌شود. «بازدید باغ» برای کارشناسان فروش است: مشتری، مزرعه، محصول و مرحله رشد، مشاهدات (آفت/بیماری/کمبود) و توصیه کود/سم ثبت می‌شود و مراجعه بعدی در کارت‌های پیگیری قرار می‌گیرد تا هیچ مزرعه‌ای عقب نماند.'
    },
    {
      id: 'reports', icon: 'chart', title: 'گزارش‌ها و خروجی‌ها',
      body: 'گزارش‌های فروش، برگشت و انبار با بازه‌های آماده یا دلخواه ساخته می‌شوند. گزارش‌های مالی شامل تراز آزمایشی، ترازنامه، سود و زیان، گردش نقدینگی، سنی مطالبات لحظه‌ای، مالیات فروش و ارزش افزوده با دکمه سند تهاتر دوره است. خروجی Excel (CSV فارسی) و چاپ/PDF همه گزارش‌ها در دسترس است. ورود داده از «تنظیمات › ورود اطلاعات» با فایل CSV یا Excel انجام می‌شود.'
    },
  ];
  let h = pageHead('راهنما و آموزش', 'راهنمای استفاده از بخش‌های مختلف سامانه');
  const open = ui.helpOpen || 'start';
  sections.forEach((sec) => {
    const isOpen = open === sec.id;
    h += '<section class="card help-sec"><button type="button" class="help-head' + (isOpen ? ' open' : '') + '" data-action="help-toggle" data-value="' + sec.id + '"><span class="mini-ic tone-green">' + icon(sec.icon) + '</span><strong>' + esc(sec.title) + '</strong><span class="help-chev">' + icon(isOpen ? 'chevL' : 'chevR') + '</span></button>' +
      (isOpen ? '<div class="help-body">' + (sec.html || esc(sec.body)) + '</div>' : '') + '</section>';
  });
  return h;
}

/* ================= قفل صفحه (خروج) ================= */
/* ================= قفل صفحه: الگوی ۳×۳ + رمز عددی ================= */
function patternPadHTML(p) {
  let dots = '';
  for (let i = 0; i < 9; i++) {
    const x = (16.667 + (i % 3) * 33.333).toFixed(2);
    const y = (16.667 + Math.floor(i / 3) * 33.333).toFixed(2);
    dots += '<span class="lock-dot" data-idx="' + i + '" style="left:' + x + '%;top:' + y + '%"></span>';
  }
  return '<div class="lock-pattern" id="' + p + 'Pattern" role="application" aria-label="شبکه الگوی قفل ۳ در ۳"><svg class="lock-pattern-svg" id="' + p + 'PatternSvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline id="' + p + 'PatternLine" points="" fill="none"/></svg>' + dots + '</div>';
}
function lockFooterHTML() {
  return '<footer class="lock-footer">' +
    '<a class="lock-dev" href="https://karen-soft.ir" target="_blank" rel="noopener noreferrer" aria-label="کارن سافت — karen-soft.ir">' +
      '<img class="lock-dev-logo" src="assets/karen-soft-logo.png" alt="لوگوی کارن سافت" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'https://karen-soft.ir/images/logo-karensoft.png\';}else{this.style.display=\'none\';}">' +
      '<span class="lock-dev-tx"><strong>کارن سافت</strong><small>طراحی و توسعه نرم‌افزار</small></span>' +
      '<span class="lock-dev-url" dir="ltr">karen-soft.ir</span>' +
    '</a></footer>';
}
function bindPatternPad(prefix, onDone) {
  const root = document.getElementById(prefix + 'Pattern');
  if (!root) return null;
  const lineEl = document.getElementById(prefix + 'PatternLine');
  const dots = Array.from(root.querySelectorAll('.lock-dot'));
  const centerOf = (i) => ({ x: 16.667 + (i % 3) * 33.333, y: 16.667 + Math.floor(i / 3) * 33.333 });
  let seq = [];
  let drawing = false;
  function relPt(e) {
    const r = root.getBoundingClientRect();
    if (!r.width || !r.height) return { x: 0, y: 0 };
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  }
  function draw(cur) {
    if (!lineEl) return;
    const pts = seq.map((i) => { const c = centerOf(i); return c.x.toFixed(1) + ',' + c.y.toFixed(1); });
    if (cur) pts.push(cur.x.toFixed(1) + ',' + cur.y.toFixed(1));
    lineEl.setAttribute('points', pts.join(' '));
  }
  function mark() { dots.forEach((d, i) => d.classList.toggle('on', seq.indexOf(i) > -1)); }
  function tryAdd(i) {
    if (seq.indexOf(i) > -1) return;
    if (seq.length) {
      const last = seq[seq.length - 1];
      const ax = last % 3, ay = Math.floor(last / 3), bx = i % 3, by = Math.floor(i / 3);
      const dx = bx - ax, dy = by - ay;
      if ((Math.abs(dx) === 2 && dy === 0) || (Math.abs(dy) === 2 && dx === 0) || (Math.abs(dx) === 2 && Math.abs(dy) === 2)) {
        const mid = ((ay + by) / 2) * 3 + ((ax + bx) / 2);
        if (seq.indexOf(mid) === -1) seq.push(mid);
      }
    }
    seq.push(i);
    mark();
  }
  function nearDot(p) {
    for (let i = 0; i < 9; i++) {
      if (seq.indexOf(i) > -1) continue;
      const c = centerOf(i);
      if (Math.hypot(p.x - c.x, p.y - c.y) <= 15) return i;
    }
    return -1;
  }
  root.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { if (e.pointerId !== undefined) root.setPointerCapture(e.pointerId); } catch (err) { void err; }
    drawing = true;
    seq = [];
    root.classList.remove('error');
    root.classList.add('drawing');
    const p = relPt(e);
    const i = nearDot(p);
    if (i > -1) tryAdd(i);
    draw(p);
  });
  root.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = relPt(e);
    const i = nearDot(p);
    if (i > -1) tryAdd(i);
    draw(p);
  });
  const finish = () => {
    if (!drawing) return;
    drawing = false;
    root.classList.remove('drawing');
    draw(null);
    const done = seq.slice();
    seq = [];
    mark();
    onDone(done, root);
  };
  root.addEventListener('pointerup', finish);
  root.addEventListener('pointercancel', finish);
  return { reset: () => { seq = []; draw(null); mark(); root.classList.remove('error'); } };
}
async function unlockApp(v, stored) {
  if (!isHashedSecret(stored)) { state.lockPin = await hashSecret(v); saveState(); }
  ui.locked = false;
  try { sessionStorage.removeItem('saren-locked'); } catch (e) { void e; }
  toast('خوش برگشتید، ' + ((state.user && state.user.name) || ''));
  render();
}
function openLockPatternSetter() {
  let first = null;
  openModal('<h3>' + icon('lock') + ' تنظیم الگوی قفل</h3>' +
    '<p class="muted small" id="spHint">الگوی دلخواه را روی شبکه بکشید (دست‌کم ۴ نقطه).</p>' +
    patternPadHTML('sp') +
    '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-result="false">انصراف</button></div>');
  bindPatternPad('sp', async (seq, root) => {
    const h = $('#spHint');
    if (seq.length < 4) {
      root.classList.add('error');
      if (h) h.textContent = 'الگو باید دست‌کم ۴ نقطه داشته باشد؛ دوباره بکشید.';
      setTimeout(() => root.classList.remove('error'), 600);
      return;
    }
    const v = seq.map((i) => i + 1).join('');
    if (!first) {
      first = v;
      if (h) h.textContent = 'حالا همان الگو را دوباره بکشید تا تأیید شود.';
      return;
    }
    if (v === first) {
      state.lockPin = await hashSecret(v);
      saveState();
      toast('الگوی قفل تنظیم شد؛ از این پس با همین الگو قفل باز می‌شود');
      closeModal(true);
    } else {
      first = null;
      root.classList.add('error');
      if (h) h.textContent = 'دو الگو یکی نیستند؛ از اول بکشید.';
      setTimeout(() => root.classList.remove('error'), 600);
    }
  });
}
function viewLock() {
  const shopName = (state.shop && state.shop.name) || 'سارن';
  const userName = (state.user && state.user.name) || '';
  return '<div class="lock-screen">' +
    '<div class="lock-bg" aria-hidden="true"></div>' +
    '<div class="lock-main">' +
      '<div class="lock-brand">' +
        '<img class="lock-logo" src="assets/logo-saren.jpg" alt="لوگوی سارن">' +
        '<h1>' + esc(shopName) + '</h1>' +
        '<p>نرم‌افزار حسابداری شرکت پخش نهاده‌های کشاورزی</p>' +
      '</div>' +
      '<section class="lock-card">' +
        '<div class="lock-ic">' + icon('lock') + '</div>' +
        '<h2>صفحه قفل شد</h2>' +
        '<p class="lock-sub">برای ورود دوباره الگو را بکشید' + (userName ? '، ' + esc(userName) : '') + '</p>' +
        '<div id="lockPadWrap">' + patternPadHTML('lp') + '</div>' +
        '<p class="lock-hint" id="lockHint">نقاط را به ترتیب به هم وصل کنید</p>' +
        '<form id="lockForm" hidden>' +
          '<label class="fld"><span>رمز ورود</span><input id="lock-pin" class="inp" type="password" inputmode="numeric" autocomplete="off" placeholder="رمز را وارد کنید"></label>' +
          '<button class="btn btn-primary wide-btn" type="submit">' + icon('key') + ' ورود به سامانه</button>' +
        '</form>' +
        '<button type="button" class="btn btn-ghost btn-sm lock-toggle" id="lockUsePin">ورود با رمز عددی</button>' +
        '<p class="muted tiny lock-default">رمز عددی پیش‌فرض: <b dir="ltr">1234</b> (معادل الگوی ردیف اول از چپ به راست) · از بخش امنیت قابل تغییر است</p>' +
      '</section>' +
      lockFooterHTML() +
    '</div></div>';
}
function bindLock() {
  const hintEl = $('#lockHint');
  const setHint = (t) => { if (hintEl) hintEl.textContent = t; };
  bindPatternPad('lp', async (seq, root) => {
    if (seq.length < 4) {
      root.classList.add('error');
      setHint('الگو باید دست‌کم ۴ نقطه داشته باشد');
      setTimeout(() => root.classList.remove('error'), 600);
      return;
    }
    const v = seq.map((i) => i + 1).join('');
    const stored = String(state.lockPin || '1234');
    if (await verifySecret(v, stored)) { await unlockApp(v, stored); return; }
    root.classList.add('error');
    setHint('الگو اشتباه است؛ دوباره تلاش کنید');
    toast('الگو اشتباه است', 'error');
    setTimeout(() => { root.classList.remove('error'); setHint('نقاط را به ترتیب به هم وصل کنید'); }, 1000);
  });
  const pinBtn = $('#lockUsePin');
  const form = $('#lockForm');
  const padWrap = $('#lockPadWrap');
  if (pinBtn && form) {
    pinBtn.addEventListener('click', () => {
      const showForm = form.hidden;
      form.hidden = !showForm;
      if (padWrap) padWrap.hidden = showForm;
      pinBtn.textContent = showForm ? 'بازگشت به الگو' : 'ورود با رمز عددی';
      setHint(showForm ? 'رمز عددی قفل صفحه را وارد کنید' : 'نقاط را به ترتیب به هم وصل کنید');
      if (showForm) { const inp = $('#lock-pin'); if (inp) inp.focus(); }
    });
  }
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = $('#lock-pin').value.trim();
    const stored = String(state.lockPin || '1234');
    if (await verifySecret(v, stored)) {
      await unlockApp(v, stored);
    } else {
      toast('رمز اشتباه است', 'error');
      const inp = $('#lock-pin'); if (inp) inp.focus();
    }
  });
}

function bindWarehouse() {
  const ps = $('#ba-product');
  if (!ps) return;
  const bs = $('#ba-batch');
  function fillBatches() {
    const p = findProduct(ps.value);
    const batches = p ? (p.batches || []) : [];
    const secF = ui.warehouseSection || '';
    const blist = secF ? batches.filter((b) => batchWarehouseId(b) === secF) : batches;
    bs.innerHTML = blist.map((b) => '<option value="' + esc(b.batchNo) + '"' + (ui.adjustBatch === b.batchNo ? ' selected' : '') + '>بچ ' + esc(b.batchNo) + ' — ' + esc(warehouseName(batchWarehouseId(b))) + ' — موجودی ' + faNum(b.qty) + ' ' + esc(p.unit) + ' — انقضاء ' + (b.expiryDate ? fmtDate(b.expiryDate) : '—') + '</option>').join('') || '<option value="">بچ ندارد</option>';
  }
  if (ui.adjustProduct) ps.value = ui.adjustProduct;
  fillBatches();
  ps.addEventListener('change', fillBatches);
  const form = $('#batchAdjustForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const delta = parseInt($('#ba-delta').value, 10);
    if (!delta) { toast('مقدار تعدیل را وارد کنید (مثبت یا منفی)', 'error'); return; }
    const res = adjustBatch(ps.value, bs.value, delta, $('#ba-reason').value.trim());
    if (!res) { toast('بچ انتخاب‌شده یافت نشد', 'error'); return; }
    ui.adjustProduct = ''; ui.adjustBatch = '';
    toast(res.applied === 0 ? 'تغییری ایجاد نشد؛ موجودی این بچ صفر است' : 'تعدیل ثبت شد؛ بچ ' + res.batch.batchNo + ' از ' + faNum(res.before) + ' به ' + faNum(res.after) + ' رسید');
    render();
  });
}
