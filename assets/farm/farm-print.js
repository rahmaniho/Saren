/* ================= SAREN — ماژول باغ: چاپ رسمی A4 و خروجی Excel =================
   اسناد از داده واقعی برنامه ساخته می‌شوند (نه تصویر DOM)؛ چاپ مستقل از تم برنامه است:
   سربرگ سازمانی، جدول‌های استاندارد، شماره صفحات، تصاویر مستندات و محل امضا. */
'use strict';

function farmPrintBase() {
  const here = location.href.split('#')[0];
  return here.endsWith('/') ? here : here.slice(0, here.lastIndexOf('/') + 1);
}
function farmPrintShell(title, bodyHTML) {
  const shop = state.shop || {};
  const logo = farmPrintBase() + 'assets/logo-saren.jpg';
  const css = `
    @page { size: A4; margin: 16mm 14mm 18mm 14mm;
      @top-center { content: "${title}"; font-family: Tahoma; font-size: 9pt; color: #555; }
      @bottom-center { content: "صفحه " counter(page) " از " counter(pages); font-family: Tahoma; font-size: 9pt; color: #555; }
      @bottom-left { content: "سارن — سامانه مدیریت شرکت پخش نهاده‌های کشاورزی"; font-family: Tahoma; font-size: 8pt; color: #777; }
    }
    * { box-sizing: border-box; }
    body { font-family: Tahoma, 'Vazirmatn', sans-serif; direction: rtl; text-align: right; color: #14261e; font-size: 11pt; line-height: 1.9; margin: 0; }
    .fp-head { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid #1e7a52; padding-bottom: 10px; margin-bottom: 14px; }
    .fp-head img { width: 56px; height: 56px; object-fit: contain; }
    .fp-head .fp-shop { font-size: 16pt; font-weight: bold; color: #153f32; }
    .fp-head .fp-sub { font-size: 9.5pt; color: #4c6659; }
    .fp-title { text-align: center; font-size: 15pt; font-weight: bold; margin: 6px 0 2px; color: #153f32; }
    .fp-meta { text-align: center; font-size: 10pt; color: #4c6659; margin-bottom: 12px; }
    h3 { font-size: 12.5pt; color: #1e7a52; border-bottom: 1px solid #cfe3d8; padding-bottom: 4px; margin: 18px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 10.5pt; }
    th, td { border: 1px solid #b9d2c4; padding: 6px 8px; vertical-align: top; }
    th { background: #e7f2ec; color: #153f32; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }
    .fp-kv { width: 100%; }
    .fp-kv th { width: 24%; text-align: right; }
    .fp-note { color: #45584e; font-size: 10pt; }
    .fp-imgs { display: flex; flex-wrap: wrap; gap: 10px; }
    .fp-imgs figure { margin: 0; width: 48%; }
    .fp-imgs img { width: 100%; border: 1px solid #b9d2c4; border-radius: 6px; }
    .fp-imgs figcaption { font-size: 9pt; color: #4c6659; text-align: center; }
    .fp-signs { display: flex; gap: 40px; margin-top: 40px; }
    .fp-sign { flex: 1; text-align: center; }
    .fp-sign .line { border-top: 1px solid #14261e; margin-top: 46px; padding-top: 6px; font-size: 10.5pt; }
    .fp-foot { margin-top: 26px; border-top: 1px solid #cfe3d8; padding-top: 8px; font-size: 9pt; color: #6a7f73; text-align: center; }
  `;
  return '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>' + title + '</title><style>' + css + '</style></head><body>' +
    '<div class="fp-head"><img src="' + logo + '" alt="سارن"><div><div class="fp-shop">' + esc(shop.name || 'سارن') + '</div><div class="fp-sub">شرکت پخش نهاده‌های کشاورزی — سامانه مدیریت باغ و بازدید کارشناسی</div></div></div>' +
    '<div class="fp-title">' + title + '</div>' +
    bodyHTML +
    '<div class="fp-foot">این سند از داده‌های سامانه سارن تولید شده است · تاریخ تهیه: ' + fmtDate(todayISO()) + '</div>' +
    '</body></html>';
}
function farmOpenPrint(title, bodyHTML) {
  const w = window.open('', '_blank');
  if (!w) { toast('پنجره چاپ باز نشد؛ مسدودکننده پنجره‌های بازشو را بررسی کنید', 'error'); return; }
  w.document.open(); w.document.write(farmPrintShell(title, bodyHTML)); w.document.close();
  w.focus();
  setTimeout(() => { try { w.print(); } catch (e) { void e; } }, 450);
}
function fpKv(rows) {
  return '<table class="fp-kv"><tbody>' + rows.filter((r) => r[1] !== undefined && r[1] !== null && r[1] !== '').map((r) =>
    '<tr><th>' + esc(r[0]) + '</th><td>' + r[1] + '</td></tr>').join('') + '</tbody></table>';
}

/* ۱) گزارش رسمی بازدید باغ */
async function printFarmVisitReport(visitId) {
  const v = findVisit(visitId); if (!v) return;
  const fm = farmOfVisit(v);
  const cust = farmCustomerOfVisit(v);
  const plot = v.plotId ? findPlot(v.plotId) : null;
  const c = v.condition || {};
  const obs = visitObservationsOf(v.id), dias = visitDiagnosesOf(v.id), recs = visitFindingsOf(v.id);
  let imgs = '';
  const medias = visitMediaOf(v.id).slice(0, 8);
  if (medias.length && typeof farmBlobDataURL === 'function') {
    const parts = [];
    for (const m of medias) {
      const url = await farmBlobDataURL(m.id, 720);
      if (url) parts.push('<figure><img src="' + url + '" alt=""><figcaption>' + esc(m.name || 'مستند تصویری بازدید') + '</figcaption></figure>');
    }
    if (parts.length) imgs = '<h3>مستندات تصویری بازدید</h3><div class="fp-imgs">' + parts.join('') + '</div>';
  }
  const body =
    '<div class="fp-meta">شماره گزارش: ' + esc(v.visitNo || '') + ' · تاریخ بازدید: ' + fmtDate(v.date) + (v.time ? ' · ساعت ' + esc(v.time) : '') + '</div>' +
    '<h3>مشخصات مراجعه</h3>' + fpKv([
      ['کشاورز', esc(cust ? cust.name : '')], ['تلفن کشاورز', esc(cust && cust.mobile ? cust.mobile : '—')],
      ['باغ', esc(fm ? fm.name : (v.farmName || '—'))], ['قطعه', esc(plot ? (plot.name || '') : '—')],
      ['منطقه', esc(fm ? farmLocationText(fm) : (v.location || ''))],
      ['محصول مورد بررسی', esc(v.crop || '—')], ['نوع مراجعه', esc(v.visitType || '') + ' · ' + esc(v.visitMode || '')],
      ['کارشناس مسئول', esc(v.expert || '—')], ['وضعیت بازدید', esc(v.visitStatus || '')],
    ]) +
    '<h3>وضعیت باغ</h3>' + fpKv([
      ['مرحله رشد', esc(c.growthStage || v.stage || '—')], ['وضعیت عمومی', esc(c.general || '—')],
      ['آبیاری', esc(c.irrigation || '—')], ['تغذیه', esc(c.nutrition || '—')], ['رشد', esc(c.growth || '—')],
      ['شرایط آب‌وهوا', esc(c.weather || '—')], ['خاک', esc(c.soil || '—')], ['درختان/بوته‌ها', esc(c.trees || '—')],
      ['گل‌دهی/میوه‌دهی', esc(c.flowering || '—')],
    ]) + (c.notes || v.findings ? '<p class="fp-note"><strong>توضیحات کارشناسی:</strong> ' + esc(c.notes || v.findings) + '</p>' : '') +
    (obs.length ? '<h3>مشاهدات</h3><table><thead><tr><th>عنوان</th><th>نوع</th><th>شرح</th><th>قسمت آسیب‌دیده</th><th>شدت/پراکندگی</th><th>نتیجه بررسی</th></tr></thead><tbody>' +
      obs.map((o) => '<tr><td>' + esc(o.title || '') + '</td><td>' + esc(o.type || '') + '</td><td>' + esc(o.description || '') + '</td><td>' + esc(o.part || '—') + '</td><td>' + esc(o.severity || '—') + ' / ' + esc(o.spread || '—') + '</td><td>' + esc(o.result || '—') + '</td></tr>').join('') + '</tbody></table>' : '') +
    (dias.length ? '<h3>تشخیص‌ها</h3><table><thead><tr><th>نام آفت/بیماری</th><th>نوع</th><th>علائم</th><th>اطمینان</th><th>شدت</th><th>وضعیت تأیید</th></tr></thead><tbody>' +
      dias.map((d) => '<tr><td>' + esc(d.name) + '</td><td>' + esc(d.type || '') + '</td><td>' + esc(d.symptoms || '—') + '</td><td>' + (d.confidence ? faNum(d.confidence) + '٪' : '—') + '</td><td>' + esc(d.severity || '—') + '</td><td>' + (d.confirmedByExpert ? 'قطعی — تأیید ' + esc(d.confirmedBy || 'کارشناس') : 'نیازمند تأیید کارشناس') + '</td></tr>').join('') + '</tbody></table>' : '') +
    (recs.length ? '<h3>توصیه‌های کارشناسی</h3><table><thead><tr><th>نوع</th><th>عنوان</th><th>شرح توصیه</th></tr></thead><tbody>' +
      recs.map((r) => '<tr><td>' + esc(r.type || '') + '</td><td>' + esc(r.title || '') + '</td><td>' + esc(r.text || r.description || '') + '</td></tr>').join('') + '</tbody></table>'
      : (v.recommendation ? '<h3>توصیه کارشناسی</h3><p>' + esc(v.recommendation) + '</p>' : '')) +
    '<h3>پیگیری</h3>' + fpKv([
      ['تاریخ مراجعه بعدی', v.nextVisitDate ? fmtDate(v.nextVisitDate) : '—'],
      ['وضعیت پیگیری', esc(farmFollowupStatus(v))],
    ]) + imgs +
    '<div class="fp-signs"><div class="fp-sign"><div>کارشناس مسئول بازدید: ' + esc(v.expert || '') + '</div><div class="line">امضا و مهر کارشناس</div></div>' +
    '<div class="fp-sign"><div>مدیر فنی / مسئول تأیید</div><div class="line">امضا و مهر</div></div></div>';
  farmOpenPrint('گزارش رسمی بازدید باغ', body);
}

/* ۲) نسخه کارشناسی */
function printFarmPrescription(rxId) {
  const rx = findPrescription(rxId); if (!rx) return;
  const farm = rx.farmId ? findFarm(rx.farmId) : null;
  const visit = rx.visitId ? findVisit(rx.visitId) : null;
  const items = prescriptionItemsOf(rx.id);
  const body =
    '<div class="fp-meta">شماره نسخه: ' + esc(rx.number) + ' · تاریخ صدور: ' + fmtDate(rx.issueDate) + (rx.validUntil ? ' · اعتبار تا: ' + fmtDate(rx.validUntil) : '') + ' · وضعیت: ' + esc(rxEffectiveStatus(rx)) + '</div>' +
    fpKv([
      ['کشاورز', esc(rx.customerName || '')], ['باغ', esc(farm ? farm.name : '—')], ['محصول', esc(rx.cropName || '')],
      ['بازدید مرتبط', visit ? esc(visit.visitNo || '') + ' — ' + fmtDate(visit.date) : '—'],
      ['هدف توصیه', esc(rx.goal || '—')], ['کارشناس صادرکننده', esc(rx.issuedBy || '—')],
    ]) +
    '<h3>اقلام و توصیه‌های نسخه</h3>' +
    (items.length ? '<table><thead><tr><th>ردیف</th><th>کالا / توصیه</th><th>نوع نهاده</th><th>مقدار پیشنهادی</th><th>روش مصرف</th><th>زمان و دفعات مصرف</th><th>هشدار ایمنی</th></tr></thead><tbody>' +
      items.map((i, idx) => {
        const p = i.productId ? findProduct(i.productId) : null;
        return '<tr><td>' + faNum(idx + 1) + '</td><td>' + esc(p ? p.name : (i.productName || 'توصیه بدون کالای تجاری')) + '</td><td>' + esc(i.kind || '') + '</td><td>' + esc((i.qtyRecommended || '') + ' ' + (i.unit || (p ? (p.unit || '') : ''))) + '</td><td>' + esc(i.method || '—') + '</td><td>' + esc([i.timing, i.frequency].filter(Boolean).join(' · ') || '—') + '</td><td>' + esc(i.safetyWarnings || '—') + (i.notes ? '<br>' + esc(i.notes) : '') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p>قلمی در نسخه ثبت نشده است.</p>') +
    (rx.notes ? '<p class="fp-note"><strong>توضیحات و هشدارهای عمومی:</strong> ' + esc(rx.notes) + '</p>' : '') +
    '<p class="fp-note">مصرف هر نهاده باید دقیقاً طبق برچسب رسمی محصول، دُز و فاصله زمانی مجاز آن انجام شود. این نسخه به‌تنهایی موجودی انبار را تغییر نمی‌دهد و مبنای فروش فقط فاکتور تأییدشده است.</p>' +
    '<div class="fp-signs"><div class="fp-sign"><div>کارشناس صادرکننده: ' + esc(rx.issuedBy || '') + '</div><div class="line">امضا</div></div>' +
    '<div class="fp-sign"><div>مسئول تأیید: ' + esc(rx.approvedBy || '') + '</div><div class="line">امضا و مهر</div></div></div>';
  farmOpenPrint('نسخه کارشناسی کشاورزی', body);
}

/* ۳) تاریخچه کامل باغ */
/* ۲-الف) چک‌لیست کاغذی خام بازدید کارشناس: فرم A4 برای تکمیل با خودکار در مزرعه.
   بخش‌های فنی و نسخه در باغ روی کاغذ نوشته می‌شوند؛ تکمیل دیجیتال (ثبت بازدید،
   نسخهٔ نهایی، اتصال به فروش و آرشیو در شناسنامهٔ دیجیتال باغ) در نرم‌افزار انجام
   می‌شود. اگر باغ مشخص باشد، مشخصات پایهٔ آن چاپ می‌شود و بقیهٔ فرم عمداً خالی است. */
function printFarmChecklist(farmId) {
  const f = farmId ? findFarm(farmId) : null;
  const cust = f && f.customerId ? findCustomer(f.customerId) : null;
  const cropsText = f ? Array.from(new Set(farmCropsOfFarm(f.id).map((c) => c.cropName).filter(Boolean))).join('، ') : '';
  const chk = (label) => '<span class="ck-opt"><i class="ck-box"></i>' + esc(label) + '</span>';
  const scaleRow = (label) => '<tr><th>' + label + '</th><td class="ck-scale">' + ['عالی', 'خوب', 'متوسط', 'ضعیف', 'بحرانی'].map(chk).join('') + '</td><td></td></tr>';
  const sev = (opts) => (opts || ['کم', 'متوسط', 'زیاد', 'شدید', 'بحرانی']).map(chk).join('');
  const blankRow = (cells) => '<tr>' + cells.map((c) => '<td>' + c + '</td>').join('') + '</tr>';
  const css = '<style>' +
    '.ck-box{display:inline-block;width:13px;height:13px;border:1.6px solid #33503f;border-radius:3px;vertical-align:-2px;margin-left:5px;background:#fff}' +
    '.ck-opt{display:inline-block;margin:2px 6px 2px 0;font-size:10.5pt;white-space:nowrap}' +
    '.ck-blank{display:inline-block;border-bottom:1.4px dotted #7d9484;min-height:17px;vertical-align:bottom}' +
    '.ck-note{font-size:9.5pt;color:#4c6659;margin:-2px 0 8px}' +
    '.ck-scale td{height:42px}' +
    '.ck-tall td{height:56px}' +
    '.ck-line{border-bottom:1.2px dotted #9db8a8;height:31px}' +
    '.ck-signs-note{font-size:9.5pt;color:#4c6659;text-align:center;margin-top:6px}' +
    '</style>';
  const body =
    '<div class="fp-meta">فرم کاغذی مراجعهٔ کارشناس به باغ — در محل باغ با خودکار تکمیل شود · شماره بازدید در نرم‌افزار: <span class="ck-blank" style="min-width:130px"></span></div>' +
    '<h3>۱) مشخصات مراجعه</h3>' +
    '<table class="fp-kv ck-head"><tbody>' +
    '<tr><th>کشاورز</th><td>' + (cust ? esc(cust.name) : '<span class="ck-blank" style="min-width:220px"></span>') + '</td><th>تلفن همراه</th><td>' + (cust && cust.mobile ? esc(cust.mobile) : '<span class="ck-blank" style="min-width:140px"></span>') + '</td></tr>' +
    '<tr><th>نام باغ</th><td>' + (f ? esc(f.name) + (f.passportCode ? ' <span class="fp-note">(شناسنامه: <span dir="ltr">' + esc(farmEnsurePassportCode(f)) + '</span>)</span>' : '') : '<span class="ck-blank" style="min-width:220px"></span>') + '</td><th>منطقه / آدرس</th><td>' + (f ? esc(farmLocationText(f) || f.address || '') : '<span class="ck-blank" style="min-width:180px"></span>') + '</td></tr>' +
    '<tr><th>قطعه مورد بازدید</th><td><span class="ck-blank" style="min-width:180px"></span></td><th>محصول مورد بررسی</th><td>' + (cropsText ? esc(cropsText) : '<span class="ck-blank" style="min-width:160px"></span>') + '</td></tr>' +
    '<tr><th>نوع مراجعه</th><td colspan="3">' + FARM_VISIT_TYPES.map(chk).join('') + '</td></tr>' +
    '<tr><th>نحوه مراجعه</th><td>' + FARM_VISIT_MODES.map(chk).join('') + '</td><th>کارشناس مسئول</th><td><span class="ck-blank" style="min-width:160px"></span></td></tr>' +
    '<tr><th>تاریخ و ساعت مراجعه</th><td><span class="ck-blank" style="min-width:150px"></span> (شمسی)</td><th>نتیجه مراجعه</th><td>' + ['انجام‌شده', 'در حال انجام', 'پیگیری لازم', 'لغوشده'].map(chk).join('') + '</td></tr>' +
    '</tbody></table>' +
    '<h3>۲) وضعیت باغ هنگام مراجعه</h3>' +
    '<table class="fp-kv"><tbody><tr><th>مرحله رشد محصول</th><td>' + FARM_CROP_STAGES.map(chk).join('') + '</td></tr></tbody></table>' +
    '<table class="ck-scale"><thead><tr><th style="width:20%">موضوع ارزیابی</th><th style="width:44%">ارزیابی کارشناس (یک گزینه را علامت بزنید)</th><th>یادداشت کارشناس در محل</th></tr></thead><tbody>' +
    ['وضعیت عمومی باغ', 'آبیاری و رطوبت خاک', 'تغذیه و رنگ برگ', 'رشد رویشی و سرشاخه‌ها', 'شرایط آب‌وهوا هنگام بازدید', 'وضعیت خاک', 'درختان / بوته‌ها', 'گل‌دهی و تشکیل میوه'].map(scaleRow).join('') +
    '</tbody></table>' +
    '<h3>۳) مشاهدات میدانی</h3>' +
    '<p class="ck-note">نوع مشاهده می‌تواند یکی باشد از: آفت · بیماری · کمبود عناصر غذایی · تنش آبی/خشکی · آسیب فیزیکی · مشکل خاک · مشاهده عمومی · سایر</p>' +
    '<table class="ck-tall"><thead><tr><th style="width:5%">ردیف</th><th style="width:17%">نوع مشاهده</th><th style="width:18%">عنوان مشاهده</th><th>شرح، اندام آسیب‌دیده و گستردگی</th><th style="width:24%">شدت (علامت بزنید)</th></tr></thead><tbody>' +
    [1, 2, 3, 4].map((n) => blankRow([faNum(n), '', '', '', sev()])).join('') +
    '</tbody></table>' +
    '<h3>۴) تشخیص احتمالی در مزرعه</h3>' +
    '<table class="ck-tall"><thead><tr><th style="width:5%">ردیف</th><th style="width:22%">نام آفت / بیماری یا عامل</th><th>علائم مشاهده‌شده</th><th style="width:15%">اندام درگیر</th><th style="width:16%">شدت</th><th style="width:16%">اطمینان کارشناس</th></tr></thead><tbody>' +
    [1, 2, 3].map((n) => blankRow([faNum(n), '', '', '', sev(['کم', 'متوسط', 'زیاد']), sev(['کم', 'متوسط', 'زیاد'])])).join('') +
    '</tbody></table>' +
    '<p class="ck-note">تشخیص روی کاغذ مقدماتی است؛ تشخیص قطعی پس از بررسی کارشناس در نرم‌افزار ثبت و تأیید می‌شود.</p>' +
    '<h3>۵) توصیه‌های اجرایی</h3>' +
    '<p>' + FARM_REC_TYPES.map(chk).join('') + '</p>' +
    '<div class="ck-line"></div><div class="ck-line"></div><div class="ck-line"></div>' +
    '<h3>۶) نسخه کارشناسی در مزرعه</h3>' +
    '<p class="ck-note">هدف نسخه: <span class="ck-blank" style="min-width:330px"></span></p>' +
    '<table class="ck-tall"><thead><tr><th style="width:5%">ردیف</th><th style="width:22%">نام کالا / نهاده</th><th style="width:11%">مقدار</th><th style="width:9%">واحد</th><th>روش مصرف</th><th style="width:17%">زمان و دفعات مصرف</th><th style="width:18%">هشدار ایمنی و فاصله تا برداشت</th></tr></thead><tbody>' +
    [1, 2, 3, 4, 5].map((n) => blankRow([faNum(n), '', '', '', '', '', ''])).join('') +
    '</tbody></table>' +
    '<p class="ck-note">مقدار مصرف هر نهاده دقیقاً طبق برچسب رسمی محصول و ثبت مجاز آن برای محصول میزبان نوشته شود. نسخهٔ نهایی و فروش فقط پس از ثبت و تأیید در نرم‌افزار سارن معتبر است.</p>' +
    '<h3>۷) برنامه پیگیری</h3>' +
    '<table class="fp-kv"><tbody>' +
    '<tr><th>تاریخ پیگیری بعدی (شمسی)</th><td><span class="ck-blank" style="min-width:150px"></span></td><th>مسئول پیگیری</th><td><span class="ck-blank" style="min-width:150px"></span></td></tr>' +
    '<tr><th>اقدام مورد انتظار</th><td colspan="3"><span class="ck-blank" style="min-width:430px"></span></td></tr>' +
    '<tr><th>اولویت پیگیری</th><td colspan="3">' + FARM_PRIORITIES.map(chk).join('') + '</td></tr>' +
    '</tbody></table>' +
    '<h3>۸) مستندات تصویری و یادداشت‌های آزاد</h3>' +
    '<p>' + chk('تصویر با تلفن همراه گرفته شد') + chk('تصویر نیاز به تکمیل/بارگذاری در نرم‌افزار دارد') + ' <span class="fp-note">تعداد و موضوع تصاویر:</span> <span class="ck-blank" style="min-width:230px"></span></p>' +
    '<div class="ck-line"></div><div class="ck-line"></div><div class="ck-line"></div><div class="ck-line"></div>' +
    '<div class="fp-signs"><div class="fp-sign"><div>کارشناس مسئول مراجعه</div><div class="line">نام، امضا و مهر کارشناس</div></div>' +
    '<div class="fp-sign"><div>کشاورز / بهره‌بردار</div><div class="line">نام و امضا</div></div></div>' +
    '<p class="ck-signs-note">راهنمای تکمیل در نرم‌افزار: پس از بازگشت از باغ، همین موارد برای همین باغ در بخش «بازدیدهای میدانی» سارن ثبت شود تا بازدید دیجیتال، نسخهٔ نهایی و سوابق آن در شناسنامهٔ دیجیتال باغ آرشیو شود.</p>';
  farmOpenPrint('چک‌لیست کاغذی بازدید باغ', css + body);
}

function printFarmHistory(farmId) {
  const f = findFarm(farmId); if (!f) return;
  const cust = f.customerId ? findCustomer(f.customerId) : null;
  const plots = farmPlotsOf(f.id);
  const visits = (state.visits || []).filter((v) => v.farmId === f.id).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const rxs = (state.prescriptions || []).filter((r) => r.farmId === f.id).sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''));
  const tasks = farmTasksOfFarm(f.id).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  const linkedSales = (state.sales || []).filter((s) => rxIdsOfFarm(f.id).includes(s.farmPrescriptionId) && s.kind === 'sale' && s.status === 'تأییدشده');
  const salesTotal = linkedSales.reduce((a, s) => { try { return a + saleCalc(s).total; } catch (e) { return a; } }, 0);
  function rxIdsOfFarm(fid) { return (state.prescriptions || []).filter((r) => r.farmId === fid).map((r) => r.id); }
  const body =
    '<div class="fp-meta">تاریخچه کامل باغ از ابتدا تا ' + fmtDate(todayISO()) + '</div>' +
    fpKv([
      ['نام باغ', esc(f.name)], ['کشاورز', esc(cust ? cust.name : '')], ['تلفن', esc(cust && cust.mobile ? cust.mobile : '—')],
      ['مالک/بهره‌بردار', esc(f.ownerName || '')], ['منطقه', esc(farmLocationText(f))], ['آدرس', esc(f.address || '—')],
      ['نوع مالکیت / وضعیت', esc(f.ownership || '') + ' · ' + esc(f.status || '')],
      ['شناسه پرونده', esc(f.code || f.id)], ['تاریخ ثبت پرونده', fmtDate((f.createdAt || '').slice(0, 10))],
    ]) +
    '<h3>قطعات و محصولات</h3>' +
    (plots.length ? '<table><thead><tr><th>قطعه</th><th>مساحت</th><th>آبیاری/خاک/منبع آب</th><th>محصولات قطعه</th></tr></thead><tbody>' +
      plots.map((p) => '<tr><td>' + esc(p.name || 'قطعه') + '</td><td>' + esc(p.area || '—') + '</td><td>' + esc([p.irrigation, p.soilType, p.waterSource].filter(Boolean).join(' · ') || '—') + '</td><td>' +
        farmCropsOfPlot(p.id).map((c) => esc(c.cropName) + (c.variety ? ' (' + esc(c.variety) + ')' : '') + (c.treeCount ? ' — ' + faNum(c.treeCount) + ' درخت' : '') + (c.plantYear ? '، کاشت ' + esc(c.plantYear) : '')).join('<br>') + '</td></tr>').join('') +
      '</tbody></table>' : '<p class="fp-note">قطعه‌ای ثبت نشده است.</p>') +
    '<h3>بازدیدها به ترتیب زمانی (' + faNum(visits.length) + ')</h3>' +
    (visits.length ? '<table><thead><tr><th>تاریخ</th><th>شماره بازدید</th><th>کارشناس</th><th>محصول/مرحله رشد</th><th>خلاصه مشاهدات و توصيه</th><th>وضعیت</th></tr></thead><tbody>' +
      visits.map((v) => '<tr><td>' + fmtDate(v.date) + '</td><td>' + esc(v.visitNo || '') + '</td><td>' + esc(v.expert || '—') + '</td><td>' + esc(v.crop || '—') + (v.stage ? '<br>' + esc(v.stage) : '') + '</td><td>' + esc(((v.condition || {}).notes || v.findings || '') + (v.recommendation ? ' | توصیه: ' + v.recommendation : '')) + '</td><td>' + esc(v.visitStatus || '') + '</td></tr>').join('') +
      '</tbody></table>' : '<p class="fp-note">بازدیدی ثبت نشده است.</p>') +
    '<h3>نسخه‌های کارشناسی (' + faNum(rxs.length) + ')</h3>' +
    (rxs.length ? '<table><thead><tr><th>شماره نسخه</th><th>تاریخ صدور</th><th>هدف</th><th>وضعیت</th></tr></thead><tbody>' +
      rxs.map((r) => '<tr><td>' + esc(r.number) + '</td><td>' + fmtDate(r.issueDate) + '</td><td>' + esc(r.goal || '—') + '</td><td>' + esc(rxEffectiveStatus(r)) + '</td></tr>').join('') + '</tbody></table>' : '<p class="fp-note">نسخه‌ای صادر نشده است.</p>') +
    '<h3>عملیات کشاورزی (' + faNum(tasks.length) + ')</h3>' +
    (tasks.length ? '<table><thead><tr><th>مهلت انجام</th><th>نوع عملیات</th><th>مسئول</th><th>وضعیت</th></tr></thead><tbody>' +
      tasks.map((t) => '<tr><td>' + fmtDate(t.dueDate) + '</td><td>' + esc(t.type) + '</td><td>' + esc(t.assignee || '—') + '</td><td>' + esc(t.status) + '</td></tr>').join('') + '</tbody></table>' : '<p class="fp-note">عملیاتی ثبت نشده است.</p>') +
    '<h3>فروش حاصل از نسخه‌های این باغ</h3>' + fpKv([
      ['تعداد فاکتور تأییدشده متصل', faNum(linkedSales.length)], ['ارزش کل فروش', money(salesTotal)],
    ]);
  farmOpenPrint('تاریخچه کامل باغ', body);
}

/* ۴) گزارش عملکرد کارشناسان و فروش */
function farmPerformanceRows() {
  const perf = {};
  (state.visits || []).filter((v) => v.visitStatus !== 'پیش‌نویس').forEach((v) => {
    const k = v.expert || 'نامشخص';
    perf[k] = perf[k] || { expert: k, visits: 0, followed: 0, overdue: 0, rx: 0, rxValue: 0, boughtValue: 0 };
    perf[k].visits++;
    if (farmFollowupStatus(v) === 'انجام‌شده') perf[k].followed++;
    if (farmIsOverdue(v)) perf[k].overdue++;
  });
  (state.prescriptions || []).forEach((r) => {
    const k = r.issuedBy || 'نامشخص';
    perf[k] = perf[k] || { expert: k, visits: 0, followed: 0, overdue: 0, rx: 0, rxValue: 0, boughtValue: 0 };
    perf[k].rx++;
    const c = prescriptionConversion(r);
    perf[k].rxValue += c.recommendedValue;
    perf[k].boughtValue += c.boughtValue;
  });
  return Object.values(perf).sort((a, b) => b.visits - a.visits);
}
function printFarmPerformance() {
  const f = ui.farmDash || {};
  const s = farmDashboardStats(f);
  const rows = farmPerformanceRows();
  const body =
    '<div class="fp-meta">بازه گزارش: ' + (f.from || f.to ? fmtDate(f.from) + ' تا ' + fmtDate(f.to) : 'همه زمان‌ها') + (f.expert ? ' · کارشناس: ' + esc(f.expert) : '') + (f.crop ? ' · محصول: ' + esc(f.crop) : '') + '</div>' +
    fpKv([
      ['باغ‌های ثبت‌شده', faNum(s.farmsCount)], ['بازدیدها در بازه', faNum(s.visitsInFilter)],
      ['پیگیری عقب‌افتاده', faNum(s.overdueFollowups)], ['نسخه‌های صادرشده', faNum(s.rxIssued)],
      ['فروش حاصل از بازدید', money(s.visitSalesValue)], ['نرخ تبدیل نسخه به فروش', faNum(s.conversionRate) + '٪'],
    ]) +
    '<h3>عملکرد کارشناسان</h3><table><thead><tr><th>کارشناس</th><th>بازدید</th><th>پیگیری موفق</th><th>نرخ موفقیت</th><th>عقب‌افتاده</th><th>نسخه صادره</th><th>ارزش توصیه‌شده</th><th>فروش حاصل از نسخه</th></tr></thead><tbody>' +
    (rows.length ? rows.map((r) => '<tr><td>' + esc(r.expert) + '</td><td>' + faNum(r.visits) + '</td><td>' + faNum(r.followed) + '</td><td>' + faNum(r.visits ? Math.round(r.followed / r.visits * 100) : 0) + '٪</td><td>' + faNum(r.overdue) + '</td><td>' + faNum(r.rx) + '</td><td>' + money(r.rxValue) + '</td><td>' + money(r.boughtValue) + '</td></tr>').join('') : '<tr><td colspan="8">داده‌ای نیست</td></tr>') +
    '</tbody></table>' +
    '<h3>روند ماهانه بازدیدها</h3><table><thead><tr><th>ماه شمسی</th><th>تعداد بازدید</th></tr></thead><tbody>' +
    s.monthly.map((m) => '<tr><td>' + esc(m.label) + '</td><td>' + faNum(m.count) + '</td></tr>').join('') + '</tbody></table>' +
    '<h3>فراوانی آفات و بیماری‌ها</h3><table><thead><tr><th>تشخیص</th><th>تعداد</th></tr></thead><tbody>' +
    (Object.keys(s.byPest).length ? Object.keys(s.byPest).map((k) => '<tr><td>' + esc(k) + '</td><td>' + faNum(s.byPest[k]) + '</td></tr>').join('') : '<tr><td colspan="2">تشخیصی ثبت نشده است</td></tr>') +
    '</tbody></table>' +
    '<div class="fp-signs"><div class="fp-sign"><div>مدیر فروش / مسئول فنی</div><div class="line">امضا و مهر</div></div><div class="fp-sign"><div>تاریخ تهیه گزارش</div><div class="line">' + fmtDate(todayISO()) + '</div></div></div>';
  farmOpenPrint('گزارش عملکرد کارشناسان و فروش حاصل از بازدید', body);
}

/* خروجی Excel واقعی (.xlsx) با ExcelJS؛ در صورت نبود کتابخانه، CSV سازگار با Excel */
function farmLoadExcelJS() {
  return new Promise((resolve) => {
    if (window.ExcelJS) return resolve(true);
    const sc = document.createElement('script');
    sc.src = farmPrintBase() + 'assets/vendor/exceljs.min.js';
    sc.onload = () => resolve(!!window.ExcelJS);
    sc.onerror = () => resolve(false);
    document.head.appendChild(sc);
  });
}
function farmDownloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}
async function farmExportExcel() {
  toast('در حال آماده‌سازی خروجی Excel…');
  const perf = farmPerformanceRows();
  const visits = (state.visits || []).map((v) => {
    const fm = farmOfVisit(v);
    return [v.visitNo || '', v.date ? fmtDate(v.date) : '', v.expert || '', fm ? fm.name : (v.farmName || ''), (farmCustomerOfVisit(v) || {}).name || '', v.crop || '', v.stage || '', v.visitStatus || '', v.visitType || '', farmFollowupStatus(v), v.nextVisitDate ? fmtDate(v.nextVisitDate) : '', (v.condition || {}).notes || v.findings || '', v.recommendation || ''];
  });
  const rxs = (state.prescriptions || []).map((r) => {
    const c = prescriptionConversion(r);
    const fm = r.farmId ? findFarm(r.farmId) : null;
    return [r.number, r.issueDate ? fmtDate(r.issueDate) : '', r.issuedBy || '', fm ? fm.name : '', r.customerName || '', r.cropName || '', rxEffectiveStatus(r), prescriptionItemsOf(r.id).length, c.recommendedValue, c.boughtValue, c.rate, c.linkedSales.length, c.notBought.length];
  });
  const sales = (state.sales || []).filter((s) => s.farmPrescriptionId && s.kind === 'sale').map((s) => {
    const rx = findPrescription(s.farmPrescriptionId);
    let tot = 0; try { tot = saleCalc(s).total; } catch (e) {}
    return [s.number, s.date ? fmtDate(s.date) : '', s.status, (findCustomer(s.customerId) || {}).name || '', rx ? rx.number : '', s.farmVisitId ? ((findVisit(s.farmVisitId) || {}).visitNo || '') : '', tot];
  });
  const ok = await farmLoadExcelJS();
  if (!ok || !window.ExcelJS) {
    const escCsv = (v) => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [['شماره بازدید', 'تاریخ', 'کارشناس', 'باغ', 'کشاورز', 'محصول', 'مرحله رشد', 'وضعیت بازدید', 'نوع مراجعه', 'پیگیری', 'مراجعه بعدی', 'توضیحات', 'توصیه'].join(',')];
    visits.forEach((r) => lines.push(r.map(escCsv).join(',')));
    farmDownloadBlob(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }), 'saren-farm-visits.csv');
    toast('خروجی CSV (سازگار با Excel) دانلود شد');
    return;
  }
  try {
    const wb = new window.ExcelJS.Workbook();
    wb.creator = 'SAREN';
    wb.created = new Date();
    const fillSheet = (name, headers, rows, widths) => {
      const ws = wb.addWorksheet(name || 'Sheet');
      ws.views = [{ state: 'frozen', ySplit: 1 }];
      ws.properties.pageSetUpPr = { fitToPage: true };
      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToWidth: 1, fitToHeight: 0 };
      const hr = ws.addRow(headers);
      hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      hr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E7A52' } };
      hr.alignment = { horizontal: 'center', vertical: 'middle' };
      rows.forEach((r) => ws.addRow(r));
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
      (widths || headers.map(() => 18)).forEach((w, i) => { ws.getColumn(i + 1).width = w; });
      return ws;
    };
    fillSheet('بازدیدها', ['شماره بازدید', 'تاریخ', 'کارشناس', 'باغ', 'کشاورز', 'محصول', 'مرحله رشد', 'وضعیت بازدید', 'نوع مراجعه', 'پیگیری', 'مراجعه بعدی', 'توضیحات کارشناسی', 'توصیه'], visits, [14, 13, 16, 24, 22, 16, 14, 14, 16, 12, 13, 40, 40]);
    fillSheet('عملکرد کارشناسان', ['کارشناس', 'بازدید', 'پیگیری موفق', 'نرخ موفقیت ٪', 'عقب‌افتاده', 'نسخه صادره', 'ارزش توصیه‌شده', 'فروش حاصل از نسخه'], perf.map((r) => [r.expert, r.visits, r.followed, r.visits ? Math.round(r.followed / r.visits * 100) : 0, r.overdue, r.rx, r.rxValue, r.boughtValue]), [22, 12, 14, 14, 12, 13, 18, 20]);
    fillSheet('نسخه‌ها و تبدیل به فروش', ['شماره نسخه', 'تاریخ صدور', 'صادرکننده', 'باغ', 'کشاورز', 'محصول', 'وضعیت', 'تعداد قلم', 'ارزش توصیه‌شده', 'فروش تأییدشده', 'نرخ تبدیل ٪', 'فاکتورهای متصل', 'اقلام خریداری‌نشده'], rxs, [14, 13, 16, 22, 20, 14, 14, 11, 17, 17, 13, 14, 16]);
    fillSheet('فروش از بازدید', ['شماره فاکتور', 'تاریخ', 'وضعیت', 'مشتری', 'نسخه مبدأ', 'بازدید مبدأ', 'مبلغ کل'], sales, [14, 13, 13, 22, 14, 14, 16]);
    const buf = await wb.xlsx.writeBuffer();
    farmDownloadBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'saren-farm-report.xlsx');
    toast('خروجی Excel دانلود شد');
  } catch (err) {
    console.error('FarmExcel', err);
    toast('ساخت فایل Excel ناموفق بود: ' + (err && err.message ? err.message : err), 'error');
  }
}
