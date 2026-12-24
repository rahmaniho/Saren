/* ================= SAREN — ماژول باغ و بازدید کارشناسی: لایه داده =================
   معماری: روی همان State/localStorage سارن (کاملاً آفلاین). تصاویر در IndexedDB (Blob)
   و فقط فراداده‌شان در State ذخیره می‌شود. بازدیدهای قدیمی (state.visits) عیناً حفظ و
   غنی‌سازی می‌شوند تا هیچ داده‌ای از بین نرود. */
'use strict';

/* ---------- ثابت‌ها و فهرست‌های مرجع ---------- */
function faYear(y) { return String(y).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]); } // سال شمسی بدون جداکننده هزارگان (۱۴۰۵، نه ۱٬۴۰۵)
const FARM_CROP_STAGES = ['کاشت/جوانه‌زنی', 'رشد رویشی', 'گل‌دهی', 'تشکیل میوه', 'درشت‌شدن میوه', 'رسیدگی', 'برداشت', 'پس از برداشت/خواب'];
const FARM_VISIT_TYPES = ['بازدید اولیه', 'پیگیری دوره‌ای', 'کنترل آفت و بیماری', 'بازدید تغذیه و کوددهی', 'بازدید قبل از برداشت', 'رسیدگی به شکایت/مشکل', 'سایر'];
const FARM_VISIT_MODES = ['حضوری در باغ', 'پیگیری تلفنی', 'حضوری + تلفنی'];
const FARM_VISIT_STATUSES = ['پیش‌نویس', 'برنامه‌ریزی‌شده', 'در حال انجام', 'انجام‌شده', 'لغوشده'];
const FARM_GENERAL_STATUSES = ['عالی', 'خوب', 'متوسط', 'ضعیف', 'بحرانی'];
const FARM_OBS_TYPES = ['آفت', 'بیماری', 'کمبود عناصر غذایی', 'تنش آبی/خشکی', 'آسیب فیزیکی', 'مشکل خاک', 'مشاهده عمومی', 'سایر'];
const FARM_SEVERITIES = ['کم', 'متوسط', 'زیاد', 'شدید', 'بحرانی'];
const FARM_PARTS = ['برگ', 'ساقه/شاخه', 'تنه', 'ریشه', 'گل', 'میوه', 'جوانه', 'کل بوته/درخت', 'سایر'];
const FARM_REC_TYPES = ['کوددهی', 'سم‌پاشی', 'آبیاری', 'هرس', 'تغذیه محلول‌پاشی', 'اصلاح خاک', 'مدیریت آفات', 'مدیریت بیماری', 'سایر عملیات کشاورزی'];
const FARM_PRIORITIES = ['کم', 'عادی', 'زیاد', 'فوری'];
const FARM_TASK_TYPES = ['کوددهی', 'سم‌پاشی', 'آبیاری', 'هرس', 'برداشت', 'بازدید پیگیری', 'نمونه‌برداری خاک/برگ', 'سایر عملیات'];
const FARM_TASK_STATUSES = ['برنامه‌ریزی‌شده', 'در حال انجام', 'انجام‌شده', 'لغوشده'];
const FARM_RX_STATUSES = ['پیش‌نویس', 'در انتظار تأیید', 'تأییدشده', 'ابلاغ‌شده', 'منقضی‌شده', 'لغوشده'];
const FARM_OWNERSHIP = ['مالک', 'مستأجر', 'بهره‌بردار/شریک', 'حقوقی (شرکت/تعاونی)', 'سایر'];
const FARM_ACT_STATUSES = ['فعال', 'غیرفعال', 'بایگانی‌شده'];
const FARM_IRRIGATIONS = ['غرقابی', 'قطره‌ای', 'بارانی', 'محور مرکزی', 'زیرسطحی', 'دستی/تکمیلی', 'نامشخص'];
const FARM_SOILS = ['شنی', 'لومی', 'رسی', 'لیمونی', 'ماسه‌ای لومی', 'سنگلاخی', 'مخلوط/نامشخص'];
const FARM_WATER_SOURCES = ['چاه', 'قنات', 'رودخانه', 'شبکه آبیاری', 'ذخیره باران', 'ترکیبی', 'سایر'];
const FARM_NOT_BOUGHT_REASONS = ['قیمت بالا', 'موجودی کافی در انبار نبود', 'مشتری انصراف داد', 'کالای جایگزین تهیه کرد', 'نیاز به بررسی مجدد', 'تأخیر در تحویل', 'سایر'];
const FARM_DIAG_TYPES = ['آفت', 'بیماری قارچی', 'بیماری باکتریایی', 'بیماری ویروسی', 'کمبود/سمیت عناصر', 'تنش محیطی (آب/دما)', 'علف هرز', 'سایر'];

/* ---------- شناسه دستگاه و فیلدهای سیستمی مشترک ---------- */
function farmDeviceId() {
  try {
    let d = localStorage.getItem('saren-device-id');
    if (!d) { d = 'dev-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('saren-device-id', d); }
    return d;
  } catch (e) { return 'dev-local'; }
}
function farmCurrentUserName() {
  const u = (state && state.user) || {};
  return u.name || ((state && state.users || []).find((x) => x && x.id === u.id) || {}).name || 'کاربر سارن';
}
function farmCurrentRole() {
  const u = (state && state.user) || {};
  if (u.role) return u.role;
  const found = ((state && state.users) || []).find((x) => x && (x.id === u.id || (u.mobile && x.mobile === u.mobile)));
  return (found && found.role) || 'مدیر';
}
function farmStamp(rec, isNew) {
  const now = new Date().toISOString();
  const me = farmCurrentUserName();
  if (isNew || !rec.createdAt) { rec.createdAt = rec.createdAt || now; rec.createdBy = rec.createdBy || me; }
  rec.updatedAt = now; rec.updatedBy = me;
  if (rec.deletedAt === undefined) rec.deletedAt = null;
  if (!rec.version) rec.version = 1;
  if (!rec.deviceId) rec.deviceId = farmDeviceId();
  if (!rec.syncStatus) rec.syncStatus = 'local';
  return rec;
}
function farmTouch(rec) { rec.updatedAt = new Date().toISOString(); rec.updatedBy = farmCurrentUserName(); rec.version = (+rec.version || 1) + 1; return rec; }

/* ---------- مجوزها (بخش ۱۲): مدیر کامل، کارشناس عملیاتی، بازاریاب مشاهده/فروش ---------- */
function farmPerms() {
  const role = farmCurrentRole();
  const s = (state && state.farmSettings) || {};
  const isManager = role === 'مدیر' || role === 'admin' || role === 'manager';
  const isExpert = role === 'کارشناس' || role === 'expert';
  const isMarketer = role === 'بازاریاب' || role === 'marketer';
  return {
    role,
    isManager, isExpert, isMarketer,
    canManageFarms: isManager || isExpert,
    canCreateVisit: isManager || isExpert,
    canEditVisits: isManager || isExpert,
    canCatalog: isManager || isExpert,
    canPrescribe: isManager || isExpert,
    canApprove: isManager || (isExpert && s.allowExpertSelfApprove === true),
    canSellFromRx: isManager || isExpert || isMarketer,
    canRecordNotBought: isManager || isExpert || isMarketer,
    canSettings: isManager,
    readOnly: isMarketer,
  };
}
function farmGuard(ok, msg) {
  if (!ok) { toast(msg || 'دسترسی کافی ندارید', 'error'); return false; }
  return true;
}

/* ---------- مقداردهی و مهاجرت داده‌های قدیمی (فاز ۲) ---------- */
function ensureFarmState() {
  if (!state || typeof state !== 'object') return;
  const cols = ['farms', 'farmPlots', 'farmCrops', 'visitObservations', 'visitMedia', 'visitDiagnoses',
    'prescriptions', 'prescriptionItems', 'farmTasks', 'visitFindings', 'visitFollowups', 'farmLocations', 'visitAuditLogs'];
  cols.forEach((k) => { if (!Array.isArray(state[k])) state[k] = []; });
  if (!Array.isArray(state.visits)) state.visits = [];
  if (!Array.isArray(state.pestCatalog)) state.pestCatalog = farmSeedPestCatalog();
  state.farmSettings = Object.assign({ requireApproval: true, allowExpertSelfApprove: false, defaultRxValidityDays: 30, notifyOverdue: true }, (state.farmSettings && typeof state.farmSettings === 'object') ? state.farmSettings : {});
  if (!state.counters || typeof state.counters !== 'object') state.counters = {};
  if (!state.counters.visit) state.counters.visit = 1001;
  if (!state.counters.rx) state.counters.rx = 1001;
  if (!state.counters.farm) state.counters.farm = 1001;
  migrateLegacyVisits();
  (state.farms || []).forEach((f) => farmEnsurePassportCode(f)); // شناسنامه دیجیتال باغ
}
function migrateLegacyVisits() {
  if (!state || +state.farmSchema >= 1) return;
  state.visits.forEach((v, idx) => {
    if (!v || typeof v !== 'object') return;
    if (!v.visitNo) v.visitNo = 'VST-' + (1000 + idx + 1);
    if (!v.visitStatus) v.visitStatus = 'انجام‌شده';
    if (!v.visitType) v.visitType = 'بازدید اولیه';
    if (!v.visitMode) v.visitMode = 'حضوری در باغ';
    if (!v.time) v.time = '';
    if (!v.condition || typeof v.condition !== 'object') {
      v.condition = { growthStage: v.stage || '', general: '', irrigation: '', nutrition: '', growth: '', weather: '', soil: '', trees: '', flowering: '', notes: '' };
    }
    if (!v.farmId) {
      const farm = findOrCreateLegacyFarm(v);
      if (farm) { v.farmId = farm.id; if (!v.location) v.location = farm.locationText || ''; }
    }
    if (!v.legacyMigrated) {
      v.legacyMigrated = true;
      if (v.findings && !(state.visitObservations || []).some((o) => o.visitId === v.id)) {
        state.visitObservations.push(farmStamp({ id: uid('OBS'), visitId: v.id, type: 'مشاهده عمومی', title: 'مشاهده ثبت‌شده در نسخه قبلی', description: v.findings, part: '', severity: '', spread: '', result: '' }, true));
      }
      if (v.nextVisitDate && !(state.visitFollowups || []).some((f) => f.visitId === v.id)) {
        state.visitFollowups.push(farmStamp({ id: uid('FUP'), visitId: v.id, farmId: v.farmId || '', nextDate: v.nextVisitDate, expectedAction: v.recommendation || '', followBy: v.expert || '', priority: 'عادی', status: v.status === 'پیگیری‌شده' ? 'انجام‌شده' : 'باز', notes: '' }, true));
      }
    }
    farmStamp(v, false);
  });
  // ادامه شماره بازدیدها بعد از موارد مهاجرت‌شده تا شماره تکراری ساخته نشود
  if (state.visits.length) state.counters.visit = Math.max(+state.counters.visit || 1001, 1001 + state.visits.length);
  state.farmSchema = 1;
}
function findOrCreateLegacyFarm(v) {
  const custId = v.customerId || '';
  const name = (v.farmName || '').trim();
  let farm = state.farms.find((f) => !f.deletedAt && f.customerId === custId && ((f.name || '') === name) && name);
  if (farm) return farm;
  const cust = custId ? findCustomer(custId) : null;
  farm = farmStamp({
    id: uid('FRM'), code: 'FRM-' + (state.counters.farm++), customerId: custId,
    name: name || ((cust ? cust.name : 'باغ') + ' — باغ ثبت‌شده از بازدید قدیمی'),
    ownerName: cust ? cust.name : '', province: '', city: '', region: v.location || '',
    address: v.location || '', area: '', ownership: 'مالک', status: 'فعال', notes: 'این پرونده از بازدیدهای نسخه قبلی به‌صورت خودکار ساخته شده است؛ برای تکمیل اطلاعات، باغ را ویرایش کنید.',
    lat: '', lng: '', migratedFromLegacy: true,
  }, true);
  state.farms.push(farm);
  return farm;
}

/* ---------- بانک مرجع آفات و بیماری‌ها (داده مرجع، جدا از داده واقعی کاربر) ---------- */
function farmSeedPestCatalog() {
  const rows = [
    ['شته‌ها', 'آفت', 'اغلب محصولات باغی و زراعی', 'پیچیدگی و زردی برگ، ترشح عسلک', 'برگ و سرشاخه', 'هوای گرم و خشک و کود ازته زیاد', 'پایش منظم، حذف شاخه آلوده، دشمنان طبیعی', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['کنه تارعنکبوتی', 'آفت', 'درختان میوه، انگور، صیفی‌جات', 'نقاط ریز زرد روی برگ و تار ظریف زیر برگ', 'برگ', 'هوای گرم و خشک، غبار روی برگ', 'شست‌وشوی برگ، پرهیز از سم‌پاشی بی‌رویه علیه حشرات مفید', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['سفیدک پودری', 'بیماری قارچی', 'انگور، غلات، درختان میوه', 'پوشش سفید آردی روی برگ و میوه', 'برگ، میوه، ساقه', 'رطوبت بالا و تهویه ضعیف سایه‌انداز', 'هرس و تهویه تاج، حذف بقایای آلوده', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['آتشک (سوختگی باکتریایی)', 'بیماری باکتریایی', 'درختان خانواده گل‌سرخیان (سیب، گلابی، به)', 'سیاه‌شدن و سوختن سرشاخه و گل، ترشح باکتریایی', 'گل، شاخه، میوه', 'هوای گرم و مرطوب هنگام گل‌دهی', 'هرس شاخه آلوده با فاصله و ضدعفونی ابزار', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['پوسیدگی ریشه و طوقه (فیتوفتورا)', 'بیماری قارچی', 'مرکبات، پسته و اغلب درختان میوه', 'زردی و ضعف عمومی، پوسیدگی پوست طوقه', 'ریشه و طوقه', 'زهکشی ضعیف و آبیاری سنگین دور تنه', 'بهبود زهکشی، آبیاری دور از طوقه', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['کرم سیب (کرم میوه خوار)', 'آفت', 'سیب، گلابی و میوه‌های دانه‌دار', 'سوراخ ورود لارو در میوه و کرم در مغز میوه', 'میوه', 'عدم جمع‌آوری میوه‌های ریخته', 'تله فرمونی، جمع‌آوری میوه آلوده', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['مینوز برگ', 'آفت', 'مرکبات و درختان میوه', 'تونل‌های مارپیچی روشن روی برگ', 'برگ', 'شرایط گرم و رشد رویشی زیاد', 'حفظ حشرات مفید، پرهیز از مصرف بی‌رویه', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
    ['لکه سیاه سیب (اسکب)', 'بیماری قارچی', 'سیب و گلابی', 'لکه‌های تیره مخملی روی برگ و میوه', 'برگ و میوه', 'بارندگی بهار و خیس‌ماندن شاخ و برگ', 'جمع‌آوری برگ‌های ریخته، تهویه تاج درخت', 'طبق برچسب رسمی محصول مجاز روی میزبان'],
  ];
  return rows.map((r) => farmStamp({
    id: uid('PST'), name: r[0], type: r[1], hostCrop: r[2], symptoms: r[3], part: r[4],
    spreadConditions: r[5], prevention: r[6], control: r[7], relatedProductsNote: 'انتخاب سم/کود فقط بر اساس برچسب رسمی محصول و ثبت مجاز آن برای محصول میزبان انجام شود.',
    notes: 'رکورد مرجع آموزشی — پیش از هر اقدام، تشخیص را با شرایط واقعی باغ تطبیق دهید.', sources: 'منابع ترویجی سازمان حفظ نباتات', refImages: [],
  }, true));
}
function findPest(id) { return (state.pestCatalog || []).find((p) => p.id === id); }
function upsertPest(data, id) {
  if (!farmGuard(farmPerms().canCatalog, 'فقط مدیر و کارشناس می‌توانند بانک آفات را ویرایش کنند')) return null;
  if (id) {
    const p = findPest(id); if (!p) return null;
    Object.assign(p, data); farmTouch(p);
  } else {
    var p2 = farmStamp(Object.assign({ id: uid('PST'), refImages: [] }, data), true);
    state.pestCatalog.unshift(p2);
  }
  saveState(); return id ? findPest(id) : p2;
}

/* ---------- ثبت رویداد حسابرسی ---------- */
function farmAudit(entityType, entityId, action, detail) {
  try {
    state.visitAuditLogs.unshift(farmStamp({ id: uid('AUD'), entityType, entityId, action, detail: detail || '', userName: farmCurrentUserName(), at: new Date().toISOString() }, true));
    if (state.visitAuditLogs.length > 2000) state.visitAuditLogs = state.visitAuditLogs.slice(0, 2000);
  } catch (e) { void e; }
}

/* ---------- یابنده‌ها و روابط ---------- */
const findFarm = (id) => (state.farms || []).find((f) => f.id === id && !f.deletedAt);
const findPlot = (id) => (state.farmPlots || []).find((p) => p.id === id && !p.deletedAt);
const farmPlotsOf = (farmId) => (state.farmPlots || []).filter((p) => p.farmId === farmId && !p.deletedAt);
const farmCropsOfPlot = (plotId) => (state.farmCrops || []).filter((c) => c.plotId === plotId && !c.deletedAt);
const farmCropsOfFarm = (farmId) => { const ids = farmPlotsOf(farmId).map((p) => p.id); return (state.farmCrops || []).filter((c) => ids.includes(c.plotId) && !c.deletedAt); };
const customerFarms = (custId) => (state.farms || []).filter((f) => f.customerId === custId && !f.deletedAt);
const findVisit = (id) => (state.visits || []).find((v) => v.id === id);
const visitObservationsOf = (visitId) => (state.visitObservations || []).filter((o) => o.visitId === visitId && !o.deletedAt);
const visitDiagnosesOf = (visitId) => (state.visitDiagnoses || []).filter((d) => d.visitId === visitId && !d.deletedAt);
const visitMediaOf = (visitId) => (state.visitMedia || []).filter((m) => m.visitId === visitId && !m.deletedAt);
const visitFindingsOf = (visitId) => (state.visitFindings || []).filter((f) => f.visitId === visitId && !f.deletedAt);
const visitFollowupsOf = (visitId) => (state.visitFollowups || []).filter((f) => f.visitId === visitId && !f.deletedAt).sort((a, b) => String(b.nextDate || '').localeCompare(String(a.nextDate || '')));
const findPrescription = (id) => (state.prescriptions || []).find((p) => p.id === id);
const prescriptionItemsOf = (rxId) => (state.prescriptionItems || []).filter((i) => i.prescriptionId === rxId && !i.deletedAt);
const prescriptionsOfVisit = (visitId) => (state.prescriptions || []).filter((p) => p.visitId === visitId);
const farmTasksOfFarm = (farmId) => (state.farmTasks || []).filter((t) => t.farmId === farmId && !t.deletedAt);
function farmOfVisit(v) { return v && v.farmId ? findFarm(v.farmId) : null; }
function farmCustomerOfVisit(v) { if (!v) return null; const f = farmOfVisit(v); return (f && f.customerId ? findCustomer(f.customerId) : null) || (v.customerId ? findCustomer(v.customerId) : null); }
function farmDisplayName(f) { return f ? (f.name || 'باغ بدون نام') : 'باغ'; }
function farmLocationText(f) {
  if (!f) return '';
  return [f.province, f.city, f.region].filter(Boolean).join('، ') || f.address || '';
}
function farmFollowupStatus(v) {
  const f = (visitFollowupsOf(v.id).find((x) => x.status === 'باز') || visitFollowupsOf(v.id)[0]);
  if (f) return f.status;
  return v.status === 'پیگیری‌شده' ? 'انجام‌شده' : 'باز';
}
function farmIsOverdue(v) {
  return farmFollowupStatus(v) === 'باز' && v.nextVisitDate && v.nextVisitDate < todayISO() && v.visitStatus !== 'لغوشده' && v.visitStatus !== 'پیش‌نویس';
}

/* ---------- باغ‌ها و قطعات و محصولات (فاز ۲) ---------- */
function syncFarmLocation(farm) {
  const lat = parseFloat(farm.lat), lng = parseFloat(farm.lng);
  state.farmLocations = (state.farmLocations || []).filter((l) => l.farmId !== farm.id);
  if (isFinite(lat) && isFinite(lng) && (lat || lng)) {
    state.farmLocations.push(farmStamp({ id: uid('LOC'), farmId: farm.id, lat: String(lat), lng: String(lng), source: farm._locSource || 'manual', label: farmLocationText(farm) || farm.name, addressText: farm.address || '' }, true));
  }
}
function upsertFarm(data, plotsData, farmId) {
  if (!farmGuard(farmPerms().canManageFarms, 'فقط مدیر و کارشناس می‌توانند باغ ثبت یا ویرایش کنند')) return null;
  let farm;
  if (farmId) {
    farm = findFarm(farmId); if (!farm) { toast('باغ یافت نشد', 'error'); return null; }
    Object.assign(farm, data); farmTouch(farm);
  } else {
    farm = farmStamp(Object.assign({ id: uid('FRM'), code: 'FRM-' + (state.counters.farm++), status: 'فعال' }, data, { createdVia: 'farm-form' }), true);
    state.farms.unshift(farm);
    farmEnsurePassportCode(farm);
  }
  syncFarmLocation(farm);
  if (Array.isArray(plotsData)) {
    const keepPlotIds = new Set();
    plotsData.forEach((pd) => {
      let plot;
      if (pd.id && findPlot(pd.id)) { plot = findPlot(pd.id); Object.assign(plot, pd.fields); farmTouch(plot); }
      else { plot = farmStamp(Object.assign({ id: uid('PLT'), farmId: farm.id }, pd.fields), true); state.farmPlots.push(plot); }
      keepPlotIds.add(plot.id);
      // محصولات این قطعه: جایگزینی کامل با فهرست فرم (حذف نرم موارد حذف‌شده)
      const keepCropIds = new Set();
      (pd.crops || []).forEach((cd) => {
        if (cd.id && (state.farmCrops || []).find((c) => c.id === cd.id)) {
          const c = state.farmCrops.find((x) => x.id === cd.id);
          Object.assign(c, cd.fields); farmTouch(c); keepCropIds.add(c.id);
        } else {
          const c = farmStamp(Object.assign({ id: uid('CRP'), plotId: plot.id, farmId: farm.id }, cd.fields), true);
          state.farmCrops.push(c); keepCropIds.add(c.id);
        }
      });
      (state.farmCrops || []).filter((c) => c.plotId === plot.id && !keepCropIds.has(c.id)).forEach((c) => { c.deletedAt = new Date().toISOString(); farmTouch(c); });
    });
    // قطعاتی که از فرم حذف شده‌اند: اگر بازدید دارند فقط بایگانی نرم، وگرنه حذف نرم
    farmPlotsOf(farm.id).filter((p) => !keepPlotIds.has(p.id)).forEach((p) => {
      p.deletedAt = new Date().toISOString(); farmTouch(p);
      (state.farmCrops || []).filter((c) => c.plotId === p.id).forEach((c) => { c.deletedAt = p.deletedAt; });
    });
  }
  farmAudit('farm', farm.id, farmId ? 'ویرایش باغ' : 'ثبت باغ', farm.name);
  saveState();
  return farm;
}
function archiveFarm(id) {
  if (!farmGuard(farmPerms().canManageFarms, 'دسترسی ندارید')) return false;
  const f = findFarm(id); if (!f) return false;
  f.status = 'بایگانی‌شده'; farmTouch(f); farmAudit('farm', id, 'بایگانی باغ', f.name); saveState();
  return true;
}
function farmTotalArea(f) {
  const plots = farmPlotsOf(f.id);
  const sum = plots.reduce((a, p) => a + (parseFloat(p.area) || 0), 0);
  return sum || (parseFloat(f.area) || 0);
}
/* ---------- شناسنامه دیجیتال باغ: کد یکتای پرونده و تاریخچه تجمیعی ----------
   هر باغ از لحظهٔ ثبت، شناسنامهٔ دائمی دارد؛ با هر بازدید، مشاهده، تشخیص، توصیه،
   نسخه، عملیات و فروش، تاریخچهٔ آن در همین پرونده کامل‌تر می‌شود. تایم‌لاین از روی
   رکوردهای واقعی مشتق می‌شود تا منبع دادهٔ موازی و مغایر ایجاد نشود. */
function farmEnsurePassportCode(f) {
  if (!f) return '';
  if (!f.passportCode) {
    const m = String(f.code || '').match(/\d+/);
    const n = m ? m[0] : (state.counters.farm++);
    f.passportCode = 'SAREN-FARM-' + n;
    f.passportSince = (f.createdAt || new Date().toISOString()).slice(0, 10);
  }
  return f.passportCode;
}
const farmVisitsOf = (farmId) => (state.visits || []).filter((v) => v.farmId === farmId).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
const FARM_HEALTH_SCORES = { 'عالی': 100, 'خوب': 80, 'متوسط': 60, 'ضعیف': 35, 'بحرانی': 15 };
function farmVisitHealth(v) { const g = v && v.condition && v.condition.general; return (g && FARM_HEALTH_SCORES[g] != null) ? FARM_HEALTH_SCORES[g] : null; }
function farmPassportSales(farmId) {
  const rxIds = new Set((state.prescriptions || []).filter((r) => r.farmId === farmId).map((r) => r.id));
  return (state.sales || []).filter((s) => s.kind === 'sale' && s.farmPrescriptionId && rxIds.has(s.farmPrescriptionId));
}
function farmSaleTotalSafe(s) { try { return saleCalc(s).total || 0; } catch (e) { return 0; } }
function farmPassportStats(farmId) {
  const visits = farmVisitsOf(farmId);
  const vIds = new Set(visits.map((v) => v.id));
  const inV = (arr) => (arr || []).filter((r) => vIds.has(r.visitId) && !r.deletedAt);
  const observations = inV(state.visitObservations), diagnoses = inV(state.visitDiagnoses), recommendations = inV(state.visitFindings);
  const rxs = (state.prescriptions || []).filter((r) => r.farmId === farmId);
  const rxApproved = rxs.filter((r) => ['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(r)));
  const prescribed = {};
  rxApproved.forEach((r) => prescriptionItemsOf(r.id).forEach((it) => {
    const p = it.productId ? findProduct(it.productId) : null;
    const name = (p && p.name) || it.name || it.title || 'قلم متنی';
    prescribed[name] = prescribed[name] || { name, qty: 0, unit: (p && p.unit) || it.unit || '' };
    prescribed[name].qty += (+it.qtyRecommended || 0);
  }));
  const tasks = farmTasksOfFarm(farmId);
  const tasksByType = {};
  tasks.forEach((t) => { const k = t.type || 'سایر عملیات'; tasksByType[k] = tasksByType[k] || { type: k, total: 0, done: 0 }; tasksByType[k].total++; if (t.status === 'انجام‌شده') tasksByType[k].done++; });
  const followups = (state.visitFollowups || []).filter((x) => x.farmId === farmId && !x.deletedAt);
  const sales = farmPassportSales(farmId);
  const confirmedSales = sales.filter((s) => s.status === 'تأییدشده');
  let convSum = 0, convN = 0;
  rxs.forEach((r) => { const c = prescriptionConversion(r); if (c.recommendedValue > 0) { convSum += c.rate; convN++; } });
  const byDiag = {}, byObsType = {};
  diagnoses.forEach((d) => { const k = d.name || 'نامشخص'; byDiag[k] = (byDiag[k] || 0) + 1; });
  observations.forEach((o) => { const k = o.type || 'مشاهده عمومی'; byObsType[k] = (byObsType[k] || 0) + 1; });
  const media = (state.visitMedia || []).filter((m) => vIds.has(m.visitId) && !m.deletedAt);
  const f = findFarm(farmId);
  const since = (f && (f.passportSince || (f.createdAt || '').slice(0, 10))) || '';
  const ageDays = since ? Math.max(0, Math.round((new Date(todayISO() + 'T12:00:00') - new Date(since + 'T12:00:00')) / 86400000)) : 0;
  const scored = visits.map((v) => ({ v, score: farmVisitHealth(v) })).filter((x) => x.score != null);
  return {
    visits, observations, diagnoses, recommendations, rxs, rxApproved,
    prescribedList: Object.values(prescribed),
    tasks, tasksByType: Object.values(tasksByType),
    tasksDone: tasks.filter((t) => t.status === 'انجام‌شده').length,
    tasksOverdue: tasks.filter(farmTaskOverdue).length,
    followupsOpen: followups.filter((x) => x.status === 'باز').length,
    sales, confirmedSales, salesValue: confirmedSales.reduce((a, s) => a + farmSaleTotalSafe(s), 0),
    conversionRate: convN ? Math.round(convSum / convN) : 0,
    byDiag, byObsType, media,
    experts: Array.from(new Set(visits.map((v) => v.expert).filter(Boolean))),
    firstVisit: visits[0] || null, lastVisit: visits[visits.length - 1] || null,
    overdueVisits: visits.filter(farmIsOverdue).length,
    passportAgeDays: ageDays,
    healthFirst: scored.length ? scored[0] : null, healthLast: scored.length ? scored[scored.length - 1] : null,
  };
}
function farmTimeline(farmId) {
  const evs = [];
  const f = findFarm(farmId);
  const push = (date, group, kind, title, detail, href, ic, tone) => { if (date) evs.push({ date: String(date).slice(0, 10), group, kind, title, detail: detail || '', href: href || '', icon: ic, tone }); };
  if (f) push((f.createdAt || '').slice(0, 10), 'visit', 'ثبت پرونده', 'ایجاد باغ و صدور شناسنامه دیجیتال', 'کد یکتا: ' + farmEnsurePassportCode(f), '#/farms/' + f.id, 'shield', 'reg');
  farmVisitsOf(farmId).forEach((v) => {
    const cond = v.condition || {};
    push(v.date, 'visit', 'بازدید', (v.visitNo || 'بازدید') + ' — ' + (v.visitType || 'بازدید') + (v.crop ? ' · ' + v.crop : ''), [v.expert, cond.growthStage ? 'مرحله رشد: ' + cond.growthStage : '', cond.general ? 'وضعیت عمومی: ' + cond.general : '', v.visitStatus || ''].filter(Boolean).join(' · '), '#/visits/' + v.id, 'sprout', 'visit');
    visitObservationsOf(v.id).forEach((o) => push(v.date, 'visit', 'مشاهده', (o.type || 'مشاهده') + ' — ' + (o.title || ''), [o.severity ? 'شدت: ' + o.severity : '', o.part || '', (o.description || '').slice(0, 160)].filter(Boolean).join(' · '), '#/visits/' + v.id, 'leaf', 'obs'));
    visitDiagnosesOf(v.id).forEach((d) => push(v.date, 'visit', 'تشخیص', 'تشخیص: ' + (d.name || ''), [d.type, d.severity ? 'شدت: ' + d.severity : '', d.confidence ? 'اطمینان: ' + d.confidence : ''].filter(Boolean).join(' · '), '#/visits/' + v.id, 'flask', 'diag'));
    visitFindingsOf(v.id).forEach((r) => push(v.date, 'visit', 'توصیه', r.type || 'توصیه کارشناسی', (r.text || r.description || '').slice(0, 160), '#/visits/' + v.id, 'doc', 'rec'));
    visitFollowupsOf(v.id).forEach((fu) => push(fu.nextDate, 'visit', 'پیگیری', 'پیگیری برنامه‌ریزی‌شده' + (fu.expectedAction ? ' — ' + fu.expectedAction : ''), [fu.followBy, fu.priority ? 'اولویت: ' + fu.priority : '', 'وضعیت: ' + (fu.status || '')].filter(Boolean).join(' · '), '#/visits/' + v.id, 'clock', 'follow'));
  });
  (state.prescriptions || []).filter((r) => r.farmId === farmId).forEach((r) => push(r.issueDate || (r.createdAt || '').slice(0, 10), 'rx', 'نسخه', 'نسخه کارشناسی ' + r.number, 'وضعیت: ' + rxEffectiveStatus(r) + (r.cropName ? ' · ' + r.cropName : ''), '#/prescriptions/' + r.id, 'receipt', 'rx'));
  farmTasksOfFarm(farmId).forEach((t) => push(t.dueDate || (t.createdAt || '').slice(0, 10), 'task', 'عملیات', t.type + ' — ' + (t.status || ''), [t.assignee, farmTaskOverdue(t) ? 'عقب‌افتاده' : '', (t.notes || '').slice(0, 120)].filter(Boolean).join(' · '), '#/farm/tasks', 'check', 'task'));
  farmPassportSales(farmId).forEach((s) => push(s.date, 'sale', 'فروش', 'فروش ' + s.number, 'مبلغ: ' + faNum(Math.round(farmSaleTotalSafe(s))) + ' · ' + (s.status || ''), '#/sales/' + s.id, 'cart', 'sale'));
  evs.sort((a, b) => b.date.localeCompare(a.date));
  return evs;
}


/* ---------- بازدیدها (فاز ۳): ایجاد/ویرایش همراه مشاهدات، تشخیص‌ها، توصیه‌ها، پیگیری ---------- */
function newVisitNumber() { return 'VST-' + (state.counters.visit++); }
function upsertVisit(data, extra, visitId) {
  const perms = farmPerms();
  let v;
  if (visitId) {
    v = findVisit(visitId); if (!v) { toast('بازدید یافت نشد', 'error'); return null; }
    if (!farmGuard(perms.canEditVisits, 'فقط مدیر و کارشناس می‌توانند بازدید را ویرایش کنند')) return null;
    Object.assign(v, data); farmTouch(v);
  } else {
    if (!farmGuard(perms.canCreateVisit, 'فقط مدیر و کارشناس می‌توانند بازدید ثبت کنند')) return null;
    v = farmStamp(Object.assign({ id: uid('V'), visitNo: newVisitNumber(), status: 'باز' }, data), true);
    state.visits.unshift(v);
  }
  // جایگزینی مشاهدات / تشخیص‌ها / توصیه‌ها با مقادیر فرم
  const replaceRows = (collection, rows) => {
    state[collection] = (state[collection] || []).filter((r) => r.visitId !== v.id);
    (rows || []).forEach((r) => { if (r && (r.title || r.description || r.name || r.text)) state[collection].push(farmStamp(Object.assign({ id: uid(collection === 'visitObservations' ? 'OBS' : collection === 'visitDiagnoses' ? 'DIA' : 'REC'), visitId: v.id }, r), true)); });
  };
  if (extra) {
    if (extra.observations) replaceRows('visitObservations', extra.observations);
    if (extra.diagnoses) replaceRows('visitDiagnoses', extra.diagnoses);
    if (extra.recommendations) replaceRows('visitFindings', extra.recommendations);
    if (extra.followup) {
      const fu = extra.followup;
      const open = (state.visitFollowups || []).find((f) => f.visitId === v.id && f.status === 'باز');
      const rec = farmStamp(Object.assign({ id: uid('FUP'), visitId: v.id, farmId: v.farmId || '' }, fu), !open);
      if (open) { Object.assign(open, fu); farmTouch(open); }
      else state.visitFollowups.unshift(rec);
      v.nextVisitDate = fu.nextDate || '';
      if (fu.status) v.status = fu.status === 'انجام‌شده' ? 'پیگیری‌شده' : 'باز';
    }
  }
  // سازگاری با فیلدهای قدیمی نمایش (خلاصه متنی)
  v.crop = v.crop || ''; v.stage = (v.condition && v.condition.growthStage) || v.stage || '';
  farmAudit('visit', v.id, visitId ? 'ویرایش بازدید ' + v.visitNo : 'ثبت بازدید ' + v.visitNo, (farmOfVisit(v) || {}).name || '');
  saveState();
  return v;
}
function setVisitFollowed(visitId) {
  const v = findVisit(visitId); if (!v) return;
  v.status = 'پیگیری‌شده';
  (state.visitFollowups || []).filter((f) => f.visitId === v.id && f.status === 'باز').forEach((f) => { f.status = 'انجام‌شده'; farmTouch(f); });
  farmTouch(v); saveState();
}

/* ---------- نسخه‌های کارشناسی (فاز ۵ و ۶) ---------- */
function newRxNumber() { return 'RX-' + (state.counters.rx++); }
function rxEffectiveStatus(rx) {
  if (!rx) return '';
  if ((rx.status === 'تأییدشده' || rx.status === 'ابلاغ‌شده') && rx.validUntil && rx.validUntil < todayISO()) return 'منقضی‌شده';
  return rx.status;
}
function rxItemsWithProduct(rxId) {
  return prescriptionItemsOf(rxId).map((i) => Object.assign({}, i, { product: i.productId ? findProduct(i.productId) : null }));
}
function upsertPrescription(data, items, rxId) {
  const perms = farmPerms();
  let rx;
  if (rxId) {
    rx = findPrescription(rxId); if (!rx) { toast('نسخه یافت نشد', 'error'); return null; }
    if (['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(rx))) { toast('نسخه تأییدشده بدون ثبت تاریخچه و مجوز قابل ویرایش نیست؛ نسخه جدید بسازید یا آن را لغو کنید.', 'error'); return null; }
    if (!farmGuard(perms.canPrescribe || perms.canApprove, 'دسترسی ندارید')) return null;
    Object.assign(rx, data); farmTouch(rx);
  } else {
    if (!farmGuard(perms.canPrescribe, 'فقط مدیر و کارشناس می‌توانند نسخه صادر کنند')) return null;
    rx = farmStamp(Object.assign({ id: uid('RX'), number: newRxNumber(), status: 'پیش‌نویس', saleIds: [], issuedBy: farmCurrentUserName() }, data), true);
    state.prescriptions.unshift(rx);
  }
  if (Array.isArray(items)) {
    const keep = new Set();
    items.forEach((it) => {
      const fields = Object.assign({}, it);
      delete fields.id;
      if (it.id && (state.prescriptionItems || []).find((x) => x.id === it.id)) {
        const cur = state.prescriptionItems.find((x) => x.id === it.id);
        if (!['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(rx))) { Object.assign(cur, fields); farmTouch(cur); }
        keep.add(it.id);
      } else {
        const rec = farmStamp(Object.assign({ id: uid('RXI'), prescriptionId: rx.id, outcome: '' }, fields), true);
        state.prescriptionItems.push(rec); keep.add(rec.id);
      }
    });
    if (!['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(rx))) {
      (state.prescriptionItems || []).filter((i) => i.prescriptionId === rx.id && !keep.has(i.id)).forEach((i) => { i.deletedAt = new Date().toISOString(); farmTouch(i); });
    }
  }
  farmAudit('prescription', rx.id, rxId ? 'ویرایش نسخه ' + rx.number : 'صدور نسخه ' + rx.number, '');
  saveState();
  return rx;
}
function setPrescriptionStatus(rxId, next, opts) {
  opts = opts || {};
  const rx = findPrescription(rxId); if (!rx) return null;
  const perms = farmPerms();
  const flow = { 'پیش‌نویس': ['در انتظار تأیید', 'لغوشده'], 'در انتظار تأیید': ['تأییدشده', 'پیش‌نویس', 'لغوشده'], 'تأییدشده': ['ابلاغ‌شده', 'لغوشده'], 'ابلاغ‌شده': ['لغوشده'], 'منقضی‌شده': ['لغوشده'], 'لغوشده': [] };
  const cur = rxEffectiveStatus(rx);
  if (!(flow[cur] || []).includes(next)) { toast('انتقال وضعیت «' + cur + '» به «' + next + '» مجاز نیست', 'error'); return null; }
  if (next === 'در انتظار تأیید' && !perms.canPrescribe) { toast('فقط صادرکننده/کارشناس می‌تواند نسخه را برای تأیید بفرستد', 'error'); return null; }
  if (next === 'تأییدشده' && !perms.canApprove) { toast('تأیید نسخه نیازمند نقش مدیر است (یا فعال‌بودن «تأیید توسط کارشناس» در تنظیمات کشاورزی)', 'error'); return null; }
  rx.status = next;
  if (next === 'تأییدشده') { rx.approvedBy = farmCurrentUserName(); rx.approvedAt = new Date().toISOString(); if (!rx.validUntil && (state.farmSettings || {}).defaultRxValidityDays) rx.validUntil = addDaysISO(+state.farmSettings.defaultRxValidityDays); }
  if (next === 'ابلاغ‌شده') { rx.issuedAt = new Date().toISOString(); rx.issuedTo = opts.issuedTo || rx.issuedBy; }
  if (next === 'لغوشده') rx.cancelReason = opts.reason || '';
  farmTouch(rx);
  farmAudit('prescription', rx.id, 'تغییر وضعیت نسخه ' + rx.number + ' به «' + next + '»', opts.reason || '');
  saveState();
  return rx;
}
function clonePrescriptionAsDraft(rxId) {
  const src = findPrescription(rxId); if (!src) return null;
  const copy = Object.assign({}, src);
  delete copy.id; delete copy.number; delete copy.createdAt; delete copy.updatedAt;
  copy.status = 'پیش‌نویس'; copy.saleIds = []; copy.prevPrescriptionId = src.id; copy.approvedBy = ''; copy.approvedAt = ''; copy.issuedAt = '';
  const rx = farmStamp(Object.assign({ id: uid('RX'), number: newRxNumber(), issuedBy: farmCurrentUserName() }, copy), true);
  state.prescriptions.unshift(rx);
  prescriptionItemsOf(src.id).forEach((i) => {
    const c = Object.assign({}, i); delete c.id; delete c.createdAt; delete c.updatedAt;
    state.prescriptionItems.push(farmStamp(Object.assign({ id: uid('RXI'), prescriptionId: rx.id, outcome: '' }, c), true));
  });
  farmAudit('prescription', rx.id, 'ساخت نسخه جدید از روی ' + src.number, '');
  saveState();
  return rx;
}
/* اتصال نسخه به فروش: از createSale مرکزی سارن استفاده می‌شود؛ موجودی فقط با فروش تأییدشده کم می‌شود */
function createProformaFromPrescription(rxId, selections) {
  const rx = findPrescription(rxId); if (!rx) return null;
  if (!farmGuard(farmPerms().canSellFromRx, 'دسترسی فروش ندارید')) return null;
  const st = rxEffectiveStatus(rx);
  if (!['تأییدشده', 'ابلاغ‌شده'].includes(st)) { toast('برای فروش، نسخه باید تأییدشده باشد', 'error'); return null; }
  const farm = findFarm(rx.farmId || '');
  const visit = rx.visitId ? findVisit(rx.visitId) : null;
  const customerId = rx.customerId || (farm && farm.customerId) || (visit && visit.customerId) || '';
  if (!customerId) { toast('مشتری مرتبط با نسخه یافت نشد', 'error'); return null; }
  const items = [];
  (selections || []).forEach((sel) => {
    const it = (state.prescriptionItems || []).find((x) => x.id === sel.itemId);
    if (!it || !it.productId) return;
    const p = findProduct(it.productId); if (!p) return;
    const qty = Math.max(1, Math.round(+sel.qty || +it.qtyRecommended || 1));
    items.push({ productId: p.id, name: p.name, unit: p.unit, qty, unitPrice: +p.salePrice || 0, _rxItemId: it.id });
  });
  if (!items.length) { toast('حداقل یک قلم کالای واقعی انتخاب کنید', 'error'); return null; }
  if (items.some((i) => !(i.unitPrice > 0))) { toast('برای یکی از اقلام قیمت فروش ثبت نشده است؛ قیمت کالا را در کالاها تکمیل کنید', 'error'); return null; }
  const cleanItems = items.map((i) => ({ productId: i.productId, name: i.name, unit: i.unit, qty: i.qty, unitPrice: i.unitPrice }));
  const sale = createSale({
    customerId, date: todayISO(), items: cleanItems,
    note: 'پیش‌فاکتور حاصل از نسخه کارشناسی ' + rx.number + (rx.visitId ? ' (بازدید ' + ((findVisit(rx.visitId) || {}).visitNo || '') + ')' : ''),
    farmPrescriptionId: rx.id, farmVisitId: rx.visitId || '',
  }, false);
  rx.saleIds = Array.from(new Set([].concat(rx.saleIds || [], [sale.id])));
  items.forEach((i) => {
    const rec = (state.prescriptionItems || []).find((x) => x.id === i._rxItemId);
    if (rec) { rec.outcome = 'پیش‌فاکتور صادر شد'; rec.outcomeSaleId = sale.id; farmTouch(rec); }
  });
  farmTouch(rx);
  farmAudit('prescription', rx.id, 'ایجاد پیش‌فاکتور ' + sale.number + ' از نسخه', '');
  saveState();
  return sale;
}
function linkSaleToPrescription(sale) {
  if (!sale || !sale.farmPrescriptionId) return;
  const rx = findPrescription(sale.farmPrescriptionId);
  if (!rx) return;
  rx.saleIds = Array.from(new Set([].concat(rx.saleIds || [], [sale.id])));
  farmTouch(rx);
  farmAudit('prescription', rx.id, 'اتصال فروش ' + sale.number + ' به نسخه', '');
  if (sale.farmVisitId) farmAudit('visit', sale.farmVisitId, 'ثبت فروش ' + sale.number + ' حاصل از نسخه ' + rx.number, '');
}
function markItemNotBought(itemId, reason) {
  const it = (state.prescriptionItems || []).find((x) => x.id === itemId);
  if (!it) return false;
  if (!farmGuard(farmPerms().canRecordNotBought, 'دسترسی ندارید')) return false;
  it.outcome = 'خریداری نشد'; it.notBoughtReason = reason || 'سایر'; it.notBoughtBy = farmCurrentUserName(); it.notBoughtAt = new Date().toISOString();
  farmTouch(it); saveState();
  return true;
}
function prescriptionConversion(rx) {
  const items = prescriptionItemsOf(rx.id).filter((i) => i.productId);
  const linkedSales = (state.sales || []).filter((s) => s.farmPrescriptionId === rx.id && s.kind === 'sale');
  const confirmed = linkedSales.filter((s) => s.status === 'تأییدشده');
  let boughtQtyValue = 0, proformaValue = 0;
  confirmed.forEach((s) => (s.items || []).forEach((i) => { boughtQtyValue += (+i.qty || 0) * (+i.unitPrice || 0); }));
  linkedSales.filter((s) => s.status === 'پیش‌فاکتور').forEach((s) => (s.items || []).forEach((i) => { proformaValue += (+i.qty || 0) * (+i.unitPrice || 0); }));
  const recommendedValue = items.reduce((a, i) => { const p = findProduct(i.productId); return a + (+i.qtyRecommended || 0) * (+((p && p.salePrice) || 0)); }, 0);
  const notBought = items.filter((i) => i.outcome === 'خریداری نشد');
  return {
    linkedSales, confirmedSales: confirmed, recommendedValue, boughtValue: boughtQtyValue, proformaValue,
    rate: recommendedValue ? Math.round(boughtQtyValue / recommendedValue * 100) : 0,
    itemsCount: items.length, boughtItems: items.filter((i) => i.outcome !== 'خریداری نشد').length, notBought,
  };
}

/* ---------- عملیات کشاورزی و تقویم (فاز ۷) ---------- */
function upsertTask(data, taskId) {
  if (!farmGuard(farmPerms().canManageFarms, 'فقط مدیر و کارشناس می‌توانند عملیات ثبت کنند')) return null;
  let t;
  if (taskId) { t = (state.farmTasks || []).find((x) => x.id === taskId); if (!t) return null; Object.assign(t, data); farmTouch(t); }
  else { t = farmStamp(Object.assign({ id: uid('TSK'), status: 'برنامه‌ریزی‌شده' }, data), true); state.farmTasks.unshift(t); }
  farmAudit('task', t.id, taskId ? 'ویرایش عملیات' : 'ثبت عملیات ' + t.type, '');
  saveState(); return t;
}
function setTaskStatus(taskId, status) {
  const t = (state.farmTasks || []).find((x) => x.id === taskId); if (!t) return null;
  if (!farmGuard(farmPerms().canManageFarms, 'دسترسی ندارید')) return null;
  t.status = status; farmTouch(t); farmAudit('task', t.id, 'وضعیت عملیات ← ' + status, ''); saveState(); return t;
}
function farmTaskOverdue(t) { return t && t.status !== 'انجام‌شده' && t.status !== 'لغوشده' && t.dueDate && t.dueDate < todayISO(); }

/* ---------- داشبورد و آمار واقعی (فاز ۸) ---------- */
function farmAllVisitsFiltered(f) {
  f = f || {};
  const from = f.from || '', to = f.to || '';
  return (state.visits || []).filter((v) => {
    if (v.visitStatus === 'پیش‌نویس' && !f.includeDrafts) return false;
    if (from && v.date < from) return false;
    if (to && v.date > to) return false;
    if (f.expert && (v.expert || '') !== f.expert) return false;
    if (f.crop) {
      const farm = farmOfVisit(v);
      const cropStr = [v.crop].concat(farmCropsOfFarm(farm ? farm.id : '').map((c) => c.cropName)).join(' ');
      if (cropStr.indexOf(f.crop) === -1) return false;
    }
    return true;
  });
}
function farmDashboardStats(f) {
  f = f || {};
  const t = todayISO();
  const allVisits = (state.visits || []).filter((v) => v.visitStatus !== 'پیش‌نویس');
  const visits = farmAllVisitsFiltered(f);
  const farms = (state.farms || []).filter((x) => !x.deletedAt);
  const fa = jalaliParts(t), weekStart = addDaysISO(-((new Date(t + 'T12:00:00').getDay() + 1) % 7));
  const inJMonth = (iso) => { if (!iso) return false; const p = jalaliParts(iso); return p.jy === fa.jy && p.jm === fa.jm; };
  const rxAll = state.prescriptions || [];
  const linkedSales = (state.sales || []).filter((s) => s.farmPrescriptionId && s.kind === 'sale');
  const confirmedLinked = linkedSales.filter((s) => s.status === 'تأییدشده');
  const visitSalesValue = confirmedLinked.reduce((a, s) => { try { return a + saleCalc(s).total; } catch (e) { return a; } }, 0);
  let convSum = 0, convN = 0;
  rxAll.forEach((rx) => { const c = prescriptionConversion(rx); if (c.recommendedValue > 0) { convSum += c.rate; convN++; } });
  const byExpert = {};
  visits.forEach((v) => { const k = v.expert || 'نامشخص'; byExpert[k] = (byExpert[k] || 0) + 1; });
  const byCrop = {};
  farms.forEach((fm) => farmCropsOfFarm(fm.id).forEach((c) => { const k = c.cropName || 'نامشخص'; byCrop[k] = (byCrop[k] || 0) + (+c.area || 0); }));
  visits.forEach((v) => { if (v.crop) byCrop[v.crop] = (byCrop[v.crop] || 0) + 0; });
  const byPest = {};
  (state.visitDiagnoses || []).forEach((d) => { if (!d.deletedAt) byPest[d.name] = (byPest[d.name] || 0) + 1; });
  const monthly = [];
  for (let i = 5; i >= 0; i--) {
    const anchor = addDaysISO(-i * 30);
    const p = jalaliParts(anchor);
    const label = MONTH_NAMES_J[p.jm - 1] + ' ' + faYear(p.jy);
    const count = allVisits.filter((v) => { const q = jalaliParts(v.date); return q.jy === p.jy && q.jm === p.jm; }).length;
    monthly.push({ label, count });
  }
  return {
    farmersWithFarm: new Set(farms.map((x) => x.customerId).filter(Boolean)).size,
    farmsCount: farms.filter((x) => x.status !== 'بایگانی‌شده').length,
    totalArea: farms.reduce((a, x) => a + farmTotalArea(x), 0),
    todayVisits: allVisits.filter((v) => v.date === t).length,
    weekVisits: allVisits.filter((v) => v.date >= weekStart && v.date <= t).length,
    monthVisits: allVisits.filter((v) => inJMonth(v.date)).length,
    overdueFollowups: allVisits.filter(farmIsOverdue).length,
    rxIssued: rxAll.filter((r) => ['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(r))).length,
    rxPending: rxAll.filter((r) => rxEffectiveStatus(r) === 'در انتظار تأیید').length,
    openFollowups: allVisits.filter((v) => farmFollowupStatus(v) === 'باز' && v.visitStatus !== 'لغوشده').length,
    attentionFarms: farms.filter((fm) => (state.visits || []).some((v) => v.farmId === fm.id && farmIsOverdue(v))).length,
    visitSalesValue, visitSalesCount: confirmedLinked.length, proformaCount: linkedSales.filter((s) => s.status === 'پیش‌فاکتور').length,
    conversionRate: convN ? Math.round(convSum / convN) : 0,
    byExpert, byCrop, byPest, monthly,
    visitsInFilter: visits.length,
  };
}
function farmExpertsList() {
  const s = new Set();
  (state.visits || []).forEach((v) => { if (v.expert) s.add(v.expert); });
  (state.users || []).forEach((u) => { if (u && u.name) s.add(u.name); });
  if (state.user && state.user.name) s.add(state.user.name);
  (state.farmTasks || []).forEach((t) => { if (t.assignee) s.add(t.assignee); });
  return Array.from(s).sort();
}
function farmCropsNamesList() {
  const s = new Set();
  (state.farmCrops || []).forEach((c) => { if (c.cropName) s.add(c.cropName); });
  (state.visits || []).forEach((v) => { if (v.crop) s.add(v.crop); });
  return Array.from(s).sort();
}

/* ---------- تصاویر بازدید: IndexedDB (Blob) + فراداده در State (فاز ۳) ---------- */
const FarmMediaDB = (() => {
  const DBN = 'saren-farm-media', VER = 1;
  let db = null, readyP = null;
  function ready() {
    if (!readyP) readyP = new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(false);
      let rq; try { rq = indexedDB.open(DBN, VER); } catch (e) { return resolve(false); }
      rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('media')) d.createObjectStore('media', { keyPath: 'id' }); };
      rq.onsuccess = () => { db = rq.result; resolve(true); };
      rq.onerror = () => resolve(false);
    });
    return readyP;
  }
  function txPut(rec) { return new Promise((resolve) => { try { const tx = db.transaction('media', 'readwrite'); tx.objectStore('media').put(rec); tx.oncomplete = () => resolve(true); tx.onerror = () => resolve(false); } catch (e) { resolve(false); } }); }
  function txGet(id) { return new Promise((resolve) => { try { const rq = db.transaction('media', 'readonly').objectStore('media').get(id); rq.onsuccess = () => resolve(rq.result || null); rq.onerror = () => resolve(null); } catch (e) { resolve(null); } }); }
  function txDel(id) { return new Promise((resolve) => { try { const tx = db.transaction('media', 'readwrite'); tx.objectStore('media').delete(id); tx.oncomplete = () => resolve(true); tx.onerror = () => resolve(false); } catch (e) { resolve(false); } }); }
  return {
    async putBlob(id, blob) { const ok = await ready(); if (!ok || !db) return false; return txPut({ id, blob, at: Date.now() }); },
    async getBlob(id) { const ok = await ready(); if (!ok || !db) return null; const r = await txGet(id); return r && r.blob ? r.blob : null; },
    async deleteBlob(id) { const ok = await ready(); if (!ok || !db) return false; return txDel(id); },
    available() { return typeof indexedDB !== 'undefined'; },
  };
})();
function farmDownscaleImage(file, maxSide) {
  maxSide = maxSide || 1000;
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        cv.toBlob((b) => resolve(b), 'image/jpeg', 0.78);
      } catch (e) { URL.revokeObjectURL(url); resolve(file); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}
async function farmStoreVisitImage(visitId, file, observationId) {
  if (!FarmMediaDB.available()) { toast('IndexedDB در این مرورگر در دسترس نیست؛ تصویر ذخیره نشد', 'error'); return null; }
  const blob = await farmDownscaleImage(file, 1000);
  const id = uid('MED');
  const ok = await FarmMediaDB.putBlob(id, blob);
  if (!ok) { toast('ذخیره تصویر ناموفق بود', 'error'); return null; }
  const meta = farmStamp({ id, visitId, observationId: observationId || '', name: file.name || 'تصویر بازدید', size: blob.size || 0, type: blob.type || 'image/jpeg' }, true);
  state.visitMedia.push(meta); saveState();
  return meta;
}
async function farmBlobDataURL(mediaId, maxSide) {
  const blob = await FarmMediaDB.getBlob(mediaId);
  if (!blob) return '';
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, (maxSide || 720) / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(cv.toDataURL('image/jpeg', 0.8));
      } catch (e) { URL.revokeObjectURL(url); resolve(''); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
    img.src = url;
  });
}
async function hydrateFarmMedia(scope) {
  const root = scope || document;
  const imgs = root.querySelectorAll ? root.querySelectorAll('img[data-farm-media]') : [];
  for (const img of imgs) {
    const id = img.getAttribute('data-farm-media');
    if (!id || img.dataset.hydrated) continue;
    img.dataset.hydrated = '1';
    const blob = await FarmMediaDB.getBlob(id);
    if (blob) img.src = URL.createObjectURL(blob);
    else img.alt = 'تصویر در دستگاه موجود نیست';
  }
}
function farmDeleteMedia(mediaId) {
  const m = (state.visitMedia || []).find((x) => x.id === mediaId); if (!m) return;
  m.deletedAt = new Date().toISOString(); farmTouch(m); saveState();
  FarmMediaDB.deleteBlob(mediaId);
}

/* ---------- همگام‌سازی چنددستگاهی آفلاین (بسته تبادل داده) ----------
   نسخه اول کاملاً آفلاین می‌ماند؛ «بسته همگام‌سازی» خروجی JSON از همه مجموعه‌های باغ
   (همراه تصاویر فشرده) است و روی دستگاه دیگر با ادغام امن وارد می‌شود:
   - رکورد جدید اضافه، رکورد هم‌نسخه/قدیمی‌تر رد، رکورد جدیدتر جایگزین می‌شود (بر اساس updatedAt)
   - نسخه کارشناسی تأییدشده با وضعیت متفاوت هرگز بازنویسی نمی‌شود (تعارض اعلام می‌شود)
   - هیچ رکوردی با ادغام حذف نمی‌شود مگر حذف نرمِ جدیدترِ واردشده اعمال شود
   همه رکوردها از قبل فیلدهای syncStatus/version/deviceId دارند و آماده سینک سروری آینده‌اند. */
const FARM_SYNC_COLS = ['farms', 'farmPlots', 'farmCrops', 'visits', 'visitObservations', 'visitMedia', 'visitDiagnoses', 'visitFindings', 'prescriptions', 'prescriptionItems', 'farmTasks', 'visitFollowups', 'farmLocations', 'pestCatalog'];
async function farmSyncBuildPackage() {
  const data = {};
  FARM_SYNC_COLS.forEach((c) => { data[c] = JSON.parse(JSON.stringify(state[c] || [])); });
  const mediaBlobs = {};
  for (const m of (state.visitMedia || [])) {
    if (m.deletedAt) continue;
    try { const url = await farmBlobDataURL(m.id, 640); if (url) mediaBlobs[m.id] = url; } catch (e) { void e; }
  }
  return {
    app: 'saren-farm-sync', version: 1, exportedAt: new Date().toISOString(),
    exportedBy: farmCurrentUserName(), deviceId: farmDeviceId(),
    settings: JSON.parse(JSON.stringify(state.farmSettings || {})),
    counters: JSON.parse(JSON.stringify(state.counters || {})),
    data, mediaBlobs,
  };
}
function farmSyncClassify(col, inc) {
  const local = (state[col] || []).find((r) => r.id === inc.id);
  if (!local) return 'added';
  if (col === 'prescriptions' && ['تأییدشده', 'ابلاغ‌شده'].includes(rxEffectiveStatus(local)) && inc.status !== local.status) return 'conflict';
  const incT = String(inc.updatedAt || ''), locT = String(local.updatedAt || '');
  return incT >= locT ? 'updated' : 'skipped';
}
function farmSyncPreview(pkg) {
  const cols = {};
  const totals = { added: 0, updated: 0, skipped: 0, conflicts: 0 };
  FARM_SYNC_COLS.forEach((col) => {
    const rows = (pkg.data && pkg.data[col]) || [];
    const c = { added: 0, updated: 0, skipped: 0, conflicts: 0 };
    rows.forEach((rec) => { const k0 = farmSyncClassify(col, rec); const k = k0 === 'conflict' ? 'conflicts' : k0; c[k]++; totals[k]++; });
    cols[col] = c;
  });
  return { cols, totals, mediaCount: Object.keys(pkg.mediaBlobs || {}).length, exportedAt: pkg.exportedAt, exportedBy: pkg.exportedBy || '' };
}
function farmDataURLToBlob(d) {
  const m = String(d).match(/^data:([^;]+);base64,(.*)$/);
  if (!m) return null;
  const bin = atob(m[2]);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: m[1] });
}
async function farmSyncApply(pkg) {
  if (!pkg || pkg.app !== 'saren-farm-sync' || !pkg.data) throw new Error('فایل همگام‌سازی معتبر نیست');
  const summary = { added: 0, updated: 0, skipped: 0, conflicts: 0, media: 0 };
  // نگاشت بانک آفات بر اساس نام (شناسه‌ها بین دستگاه‌ها متفاوت‌اند)
  const pestIdMap = {};
  (pkg.data.pestCatalog || []).forEach((inc) => {
    const byId = (state.pestCatalog || []).find((p) => p.id === inc.id);
    const byName = !byId && (state.pestCatalog || []).find((p) => p.name === inc.name);
    if (byId) pestIdMap[inc.id] = byId.id;
    else if (byName) pestIdMap[inc.id] = byName.id;
  });
  const clone = (r) => JSON.parse(JSON.stringify(r));
  FARM_SYNC_COLS.forEach((col) => {
    const rows = pkg.data[col] || [];
    rows.forEach((incRaw) => {
      const inc = clone(incRaw);
      const kind = farmSyncClassify(col, inc);
      if (kind === 'conflict' || kind === 'skipped') { summary[kind === 'conflict' ? 'conflicts' : 'skipped']++; return; }
      if (col === 'visitDiagnoses' && inc.catalogId && pestIdMap[inc.catalogId]) inc.catalogId = pestIdMap[inc.catalogId];
      if (col === 'visits') {
        if (!inc.visitStatus) inc.visitStatus = 'انجام‌شده';
        if (!inc.condition || typeof inc.condition !== 'object') inc.condition = { growthStage: inc.stage || '', general: '', irrigation: '', nutrition: '', growth: '', weather: '', soil: '', trees: '', flowering: '', notes: '' };
      }
      farmStamp(inc, false);
      const idx = (state[col] || []).findIndex((r) => r.id === inc.id);
      // رکورد بانک آفات با نام یکسان روی این دستگاه: به‌جای درج تکراری، همان رکورد به‌روز شود
      if (col === 'pestCatalog' && idx === -1) {
        const byName = (state.pestCatalog || []).find((p) => p.name === inc.name);
        if (byName) { Object.assign(byName, inc, { id: byName.id }); farmTouch(byName); summary.updated++; return; }
      }
      if (idx === -1) { state[col].push(inc); summary.added++; }
      else { state[col][idx] = inc; summary.updated++; }
    });
  });
  // تصاویر همراه بسته
  const blobs = pkg.mediaBlobs || {};
  for (const mid of Object.keys(blobs)) {
    const b = farmDataURLToBlob(blobs[mid]);
    if (b) { const ok = await FarmMediaDB.putBlob(mid, b); if (ok) summary.media++; }
  }
  // جلوگیری از تصادم شماره‌ها در دستگاه مقصد
  const scanMax = (re, vals) => vals.reduce((mx, v) => { const m = String(v || '').match(re); return m ? Math.max(mx, +m[1]) : mx; }, 0);
  state.counters.visit = Math.max(+state.counters.visit || 1001, scanMax(/VST-(\d+)/, (state.visits || []).map((v) => v.visitNo)) + 1, 1001);
  state.counters.rx = Math.max(+state.counters.rx || 1001, scanMax(/RX-(\d+)/, (state.prescriptions || []).map((r) => r.number)) + 1, 1001);
  state.counters.farm = Math.max(+state.counters.farm || 1001, scanMax(/FRM-(\d+)/, (state.farms || []).map((f) => f.code)) + 1, 1001);
  farmAudit('sync', 'package', 'ادغام بسته همگام‌سازی', 'افزوده: ' + summary.added + ' · به‌روزشده: ' + summary.updated + ' · ردشده: ' + summary.skipped + ' · تعارض: ' + summary.conflicts + ' · تصویر: ' + summary.media);
  saveState();
  return summary;
}
