/* Saren — فاز ۴: صفحه انبار، برگشت از فروش، پشتیبانی/تیکت‌ها، راهنما و آموزش، قفل صفحه */
'use strict';

Object.assign(ui, {
  ticketFilter: 'همه',
  helpOpen: '',
  warehouseTab: 'بچ‌ها',
  adjustProduct: '',
  adjustBatch: '',
});

/* ================= انبار (موجودی به تفکیک بچ) ================= */
function viewWarehouse() {
  const tab = ui.warehouseTab || 'بچ‌ها';
  const rows = [];
  state.products.forEach((p) => {
    (p.batches || []).filter((b) => b.qty > 0).forEach((b) => {
      const dExp = b.expiryDate ? daysDiff(todayISO(), b.expiryDate) : null;
      rows.push({ p, b, dExp, value: b.qty * b.cost });
    });
  });
  rows.sort((a, b2) => (a.b.expiryDate || '9999').localeCompare(b2.b.expiryDate || '9999'));
  const totalValue = rows.reduce((a, r) => a + r.value, 0);
  const expSoon = rows.filter((r) => r.dExp !== null && r.dExp <= 30);
  let h = pageHead('انبار', 'موجودی به تفکیک بچ و سری ساخت؛ نزدیک‌ترین انقضاء اول دیده می‌شود',
    '<a class="btn btn-ghost" href="#/warehouse-ai">هوش انبار</a><a class="btn btn-primary" href="#/purchases/new">' + icon('plus') + ' ورود کالا</a>');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('box', 'ارزش کل موجودی', money(totalValue), 'purple', faNum(state.products.length) + ' کالا · ' + faNum(rows.length) + ' بچ فعال');
  h += statCard('clock', 'انقضاء زیر ۳۰ روز', faNum(expSoon.length) + ' بچ', 'red', expSoon.length ? 'ارزش ' + money(expSoon.reduce((a, r) => a + r.value, 0)) : 'موردی نیست');
  h += statCard('layers', 'کالای ناموجود', faNum(state.products.filter((p) => productStock(p) <= 0).length) + ' قلم', 'amber', 'صفر موجودی');
  h += statCard('cart', 'پیشنهاد خرید باز', faNum(reorderCalculations().filter((r) => r.suggested > 0).length) + ' قلم', 'blue');
  h += '</section>';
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
        h += '<li><a href="#/products/' + r.p.id + '"><span class="mini-ic tone-red">' + icon('alert') + '</span><span><strong>' + esc(r.p.name) + '</strong><small>بچ ' + esc(r.b.batchNo) + ' · ' + (r.dExp === null ? 'بدون تاریخ انقضاء' : r.dExp < 0 ? 'منقضی شده' : faNum(r.dExp) + ' روز مانده') + ' · موجودی ' + faNum(r.b.qty) + ' ' + esc(r.p.unit) + '</small></span><strong>' + money(r.value) + '</strong></a></li>';
      });
      h += '</ul><p class="muted tiny pad">فروش FEFO خودکار اول همین بچ‌ها را خارج می‌کند؛ برای بچ منقضی فروش سریع یا برگشت به تأمین‌کننده را در نظر بگیرید.</p></section>';
    }
    h += '<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>کالا</th><th>بچ</th><th>موجودی بچ</th><th>بهای واحد</th><th>ارزش بچ</th><th>انقضاء</th><th></th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="7">' + emptyStatePlain('بچ فعالی در انبار نیست') + '</td></tr>';
    rows.forEach((r) => {
      const soon = r.dExp !== null && r.dExp <= 30;
      const expired = r.dExp !== null && r.dExp < 0;
      h += '<tr><td><a href="#/products/' + r.p.id + '"><strong>' + esc(r.p.name) + '</strong></a><small class="cell-sub">' + esc(r.p.category) + ' · ' + esc(r.p.code) + '</small></td>' +
        '<td dir="ltr">' + esc(r.b.batchNo) + '</td><td>' + faNum(r.b.qty) + ' ' + esc(r.p.unit) + '</td>' +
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
    state.products.forEach((p) => {
      byCat[p.category] = byCat[p.category] || { count: 0, value: 0, qty: 0 };
      byCat[p.category].count += 1;
      byCat[p.category].value += batchCostValue(p);
      byCat[p.category].qty += productStock(p);
    });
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

/* ================= پشتیبانی و تیکت‌ها ================= */
function ticketBadge(st) {
  const m = { 'باز': 'b-blue', 'در حال بررسی': 'b-amber', 'حل‌شده': 'b-green', 'بسته': 'b-gray' };
  return badge(st, m[st] || 'b-gray');
}
function viewTickets() {
  const filter = ui.ticketFilter || 'همه';
  let list = (state.tickets || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  if (filter !== 'همه') list = list.filter((t) => t.status === filter);
  const counts = { 'همه': (state.tickets || []).length, 'باز': 0, 'در حال بررسی': 0, 'حل‌شده': 0 };
  (state.tickets || []).forEach((t) => { if (counts[t.status] !== undefined) counts[t.status]++; });
  let h = pageHead('پشتیبانی', 'تیکت‌های پشتیبانی و پاسخ کارشناسان',
    '<a class="btn btn-primary" href="#/support/new">' + icon('plus') + ' تیکت جدید</a>');
  h += '<section class="grid-kpi small-kpis">';
  h += statCard('doc', 'همه تیکت‌ها', faNum(counts['همه']), 'blue');
  h += statCard('bell', 'باز', faNum(counts['باز']), 'amber', 'در انتظار پاسخ');
  h += statCard('eye', 'در حال بررسی', faNum(counts['در حال بررسی']), 'purple');
  h += statCard('checkCircle', 'حل‌شده', faNum(counts['حل‌شده']), 'green');
  h += '</section>';
  h += '<div class="chips scroll-chips">' + ['همه', 'باز', 'در حال بررسی', 'حل‌شده', 'بسته'].map((f) =>
    '<button type="button" class="chip' + (filter === f ? ' active' : '') + '" data-action="ticket-filter" data-value="' + f + '">' + f + '</button>').join('') + '</div>';
  h += '<div class="list-stack">';
  if (!list.length) h += emptyState('doc', 'تیکتی در این وضعیت نیست', 'با دکمه «تیکت جدید» اولین درخواست را ثبت کنید؛ پاسخ کارشناسان همین‌جا می‌آید.');
  else h += list.map((t) => {
    const last = t.messages[t.messages.length - 1];
    return '<a class="list-card" href="#/support/' + t.id + '"><span class="list-ic ' + (t.status === 'باز' ? 'tone-amber' : t.status === 'حل‌شده' ? 'tone-green' : 'tone-blue') + '">' + icon('doc') + '</span>' +
      '<span class="list-main"><span class="list-title">' + esc(t.title) + ' ' + ticketBadge(t.status) + '</span>' +
      '<span class="list-sub">تیکت ' + esc(t.number) + ' · ' + esc(t.category) + ' · اولویت ' + esc(t.priority) + '</span>' +
      '<span class="list-sub muted">' + fmtDate(t.date) + ' · آخرین پیام: ' + esc((last || {}).text || '').slice(0, 60) + '…</span></span>' +
      '<span class="list-side"><strong>' + faNum(t.messages.length) + ' پیام</strong></span>' + icon('chevL') + '</a>';
  }).join('');
  h += '</div>';
  return h;
}
function viewTicketNew() {
  let h = backLink('#/support', 'بازگشت به پشتیبانی');
  h += pageHead('ثبت تیکت جدید', 'موضوع را کوتاه بنویسید و شرح کامل را در پیام اول بیاورید.');
  h += '<form id="ticketForm" class="card form-card"><div class="form-grid">';
  h += '<label class="fld grow"><span>موضوع *</span><input id="tk-title" class="inp" required placeholder="مثلاً چاپ فاکتور روی A5 به‌هم‌ریخته است"></label>';
  h += '<label class="fld"><span>دسته</span><select id="tk-cat" class="inp"><option>عمومی</option><option>حسابداری</option><option>انبار و موجودی</option><option>چاپ و فاکتور</option><option>گزارش‌ها</option><option>کاربران و دسترسی</option></select></label>';
  h += '<label class="fld"><span>اولویت</span><select id="tk-pri" class="inp"><option>کم</option><option selected>عادی</option><option>فوری</option></select></label>';
  h += '</div>';
  h += '<label class="fld"><span>شرح پیام *</span><textarea id="tk-text" class="inp" rows="4" required placeholder="مراحل انجام کار و نتیجه‌ای که دیدید را بنویسید…"></textarea></label>';
  h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('send') + ' ارسال تیکت</button></div></form>';
  return h;
}
function bindTicketNew() {
  const f = $('#ticketForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!$('#tk-title').value.trim() || !$('#tk-text').value.trim()) { toast('موضوع و شرح پیام را وارد کنید', 'error'); return; }
    const tk = createTicket({ title: $('#tk-title').value.trim(), category: $('#tk-cat').value, priority: $('#tk-pri').value, text: $('#tk-text').value.trim() });
    toast('تیکت ' + tk.number + ' ثبت شد');
    location.hash = '#/support/' + tk.id; render();
  });
}
function viewTicketDetail(id) {
  const tk = (state.tickets || []).find((t) => t.id === id);
  if (!tk) return emptyState('doc', 'تیکت یافت نشد', 'این تیکت وجود ندارد.');
  let h = backLink('#/support', 'بازگشت به پشتیبانی');
  h += pageHead('تیکت ' + esc(tk.number), esc(tk.title));
  h += '<div class="ticket-meta">' + ticketBadge(tk.status) + badge(tk.category, 'b-gray') + badge('اولویت ' + tk.priority, tk.priority === 'فوری' ? 'b-red' : 'b-amber') + '<span class="muted small">ثبت: ' + fmtDate(tk.date) + '</span></div>';
  h += '<div class="ticket-thread">';
  tk.messages.forEach((m) => {
    const isUser = m.from === 'user';
    h += '<div class="tk-msg ' + (isUser ? 'mine' : 'support') + '"><div class="tk-msg-head">' + icon(isUser ? 'user' : 'shield') + '<strong>' + (isUser ? 'شما' : 'پشتیبانی') + '</strong><small>' + fmtDate(m.date) + '</small></div><p>' + esc(m.text) + '</p></div>';
  });
  h += '</div>';
  if (tk.status === 'بسته') {
    h += '<section class="card"><p class="muted small">این تیکت بسته شده است؛ برای ادامه گفتگو آن را بازگشایی کنید.</p><button type="button" class="btn btn-primary" data-action="ticket-reopen" data-id="' + tk.id + '">' + icon('refresh') + ' بازگشایی تیکت</button></section>';
  }
  if (tk.status !== 'بسته') {
    h += '<form id="ticketReplyForm" class="card form-card" data-id="' + tk.id + '"><label class="fld"><span>پاسخ کارشناسان / تغییر وضعیت</span><textarea id="tk-reply" class="inp" rows="3" placeholder="متن پاسخ را بنویسید…"></textarea></label>';
    h += '<div class="form-grid"><label class="fld"><span>وضعیت جدید</span><select id="tk-status" class="inp"><option>بدون تغییر</option><option>باز</option><option>در حال بررسی</option><option>حل‌شده</option><option>بسته</option></select></label></div>';
    h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('send') + ' ثبت پاسخ</button></div></form>';
  }
  return h;
}
function bindTicketDetail() {
  const f = $('#ticketReplyForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const st = $('#tk-status').value;
    ticketReply(f.dataset.id, $('#tk-reply').value, st === 'بدون تغییر' ? '' : st);
    toast('پاسخ ثبت شد');
    render();
  });
}

/* ================= راهنما و آموزش ================= */
function viewHelp() {
  const sections = [
    {
      id: 'start', icon: 'sparkles', title: 'شروع کار با ساران',
      body: 'پس از ورود، داده نمونهٔ شرکت پخش کود، سم و بذر بارگذاری می‌شود. از بخش «تنظیمات › اطلاعات فروشگاه» نام و لوگوی شرکت خود را بگذارید، در «قالب فاکتور» سربرگ و رنگ چاپ را تنظیم کنید و برای هر کاربر از «کاربران و نقش‌ها» حساب بسازید. در صورت نیاز از «بازنشانی داده‌ها» در انتهای تنظیمات می‌توانید داده نمونه را برگردانید.'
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
  h += '<div class="info-card blue"><span class="info-ic">' + icon('shield') + '</span><div><strong>سؤال فنی دارید؟</strong><p>از بخش «پشتیبانی» تیکت ثبت کنید؛ کارشناسان پاسخ را در همان تیکت می‌نویسند و وضعیت آن (باز/در حال بررسی/حل‌شده) قابل پیگیری است.</p><a href="#/support/new">ثبت تیکت پشتیبانی</a></div></div>';
  const open = ui.helpOpen || 'start';
  sections.forEach((sec) => {
    const isOpen = open === sec.id;
    h += '<section class="card help-sec"><button type="button" class="help-head' + (isOpen ? ' open' : '') + '" data-action="help-toggle" data-value="' + sec.id + '"><span class="mini-ic tone-green">' + icon(sec.icon) + '</span><strong>' + esc(sec.title) + '</strong><span class="help-chev">' + icon(isOpen ? 'chevL' : 'chevR') + '</span></button>' +
      (isOpen ? '<div class="help-body">' + esc(sec.body) + '</div>' : '') + '</section>';
  });
  return h;
}

/* ================= قفل صفحه (خروج) ================= */
function viewLock() {
  return '<div class="lock-wrap"><div class="card lock-card">' +
    '<img class="lock-logo" src="assets/logo-saren.jpg" alt="لوگوی ساران">' +
    '<h2>صفحه قفل شد</h2><p class="muted small">برای ورود دوباره رمز را وارد کنید.<br>رمز پیش‌فرض: <b dir="ltr">1234</b> (از بخش امنیت قابل تغییر است)</p>' +
    '<form id="lockForm"><label class="fld"><span>رمز ورود</span><input id="lock-pin" class="inp" type="password" inputmode="numeric" autocomplete="off" placeholder="رمز را وارد کنید"></label>' +
    '<button class="btn btn-primary wide-btn" type="submit">' + icon('key') + ' ورود به سامانه</button></form>' +
    '<p class="muted tiny">خروج از حساب در منوی کناری (پایین سایدبار) انجام می‌شود.</p>' +
    '</div></div>';
}
function bindLock() {
  const f = $('#lockForm'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#lock-pin').value.trim();
    if (v === String(state.lockPin || '1234')) {
      ui.locked = false;
      try { sessionStorage.removeItem('saren-locked'); } catch (e) { void e; }
      toast('خوش برگشتید، ' + (state.user.name || ''));
      render();
    } else {
      toast('رمز اشتباه است', 'error');
      const inp = $('#lock-pin'); if (inp) inp.focus();
    }
  });
  const inp = $('#lock-pin'); if (inp) inp.focus();
}

function bindWarehouse() {
  const ps = $('#ba-product');
  if (!ps) return;
  const bs = $('#ba-batch');
  function fillBatches() {
    const p = findProduct(ps.value);
    const batches = p ? (p.batches || []) : [];
    bs.innerHTML = batches.map((b) => '<option value="' + esc(b.batchNo) + '"' + (ui.adjustBatch === b.batchNo ? ' selected' : '') + '>بچ ' + esc(b.batchNo) + ' — موجودی ' + faNum(b.qty) + ' ' + esc(p.unit) + ' — انقضاء ' + (b.expiryDate ? fmtDate(b.expiryDate) : '—') + '</option>').join('') || '<option value="">بچ ندارد</option>';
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
