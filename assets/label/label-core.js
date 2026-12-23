/* ================= SAREN Label Studio — هسته =================
   ماژول مستقل چاپ برچسب: قالب‌ها با مختصات میلی‌متری، فیلدهای متغیر از داده واقعی SAREN.
   همه مقادیر از state خوانده می‌شوند؛ داده ناموجود هرگز جعل نمی‌شود (رندر خالی/پنهان). */
const LS_MM = 96 / 25.4; // px per mm در 96dpi
const LS_SIZES = [[40, 20], [50, 30], [60, 40], [70, 50], [100, 70], [100, 100], [100, 150]];
const LS_SYMBOLOGIES = ['CODE128', 'CODE39', 'EAN13', 'EAN8'];
const LS_QR_LEVELS = ['L', 'M', 'Q', 'H'];
const LS_TEMPLATE_SCHEMA = 1;

const LS_FIELDS = [
  { key: 'product_name', label: 'نام کالا' },
  { key: 'sku', label: 'کد کالا (SKU)' },
  { key: 'price', label: 'قیمت فروش' },
  { key: 'unit', label: 'واحد شمارش' },
  { key: 'category', label: 'دسته کالا' },
  { key: 'brand_name', label: 'برند / تأمین‌کننده' },
  { key: 'quantity', label: 'موجودی فعلی' },
  { key: 'weight', label: 'وزن' },
  { key: 'batch_number', label: 'شماره بچ' },
  { key: 'production_date', label: 'تاریخ تولید' },
  { key: 'expiry_date', label: 'تاریخ انقضا' },
  { key: 'warehouse_name', label: 'نام انبار' },
  { key: 'shelf_location', label: 'موقعیت قفسه' },
  { key: 'carton_number', label: 'شماره کارتن' },
  { key: 'total_cartons', label: 'تعداد کل کارتن‌ها' },
  { key: 'quantity_in_carton', label: 'تعداد در کارتن' },
  { key: 'sender', label: 'فرستنده' },
  { key: 'receiver', label: 'گیرنده' },
  { key: 'shop_name', label: 'نام فروشگاه' },
  { key: 'registration_no', label: 'شماره ثبت' },
];
function lsFieldLabel(key) {
  const f = LS_FIELDS.find((x) => x.key === key);
  return f ? f.label : key;
}
function lsCloneTemplate(t) { return JSON.parse(JSON.stringify(t)); }
function lsNewTemplate(wMm, hMm, name) {
  return {
    id: uid('LT'), name: name || 'قالب جدید', builtin: false, schemaVersion: LS_TEMPLATE_SCHEMA,
    widthMm: wMm || 60, heightMm: hMm || 40, gapMm: 2, elements: [],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
}
let _lsElSeq = 0;
function lsEl(type, x, y, w, h, extra) {
  const base = { id: 'el' + (++_lsElSeq) + Date.now().toString(36), type, x, y, w, h, z: 1, locked: false, hideIfEmpty: true };
  return Object.assign(base, extra || {});
}

/* دوازده قالب آماده حرفه‌ای: ۶ پایه + ۶ حرفه‌ای (فروشگاهی/قفسه/کشاورزی/انبارگردانی/ارسال/مینی‌مال) */
function lsPresetTemplates() {
  const P = [];
  // ۱) مینیمال کالا — 50×30
  P.push({
    id: 'preset-minimal', builtin: true, key: 'minimal', name: 'مینیمال کالا', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 50, heightMm: 30, gapMm: 2,
    elements: [
      lsEl('field', 2, 2, 46, 6, { field: 'product_name', fontSize: 11, bold: true, align: 'right' }),
      lsEl('field', 2, 9, 46, 4.5, { field: 'sku', fontSize: 9, align: 'right' }),
      lsEl('barcode', 7, 15, 36, 12, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
    ],
  });
  // ۲) قیمت و بارکد — 60×40
  P.push({
    id: 'preset-price', builtin: true, key: 'price', name: 'قیمت و بارکد', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 60, heightMm: 40, gapMm: 2,
    elements: [
      lsEl('field', 2, 2, 56, 7, { field: 'product_name', fontSize: 13, bold: true, align: 'right' }),
      lsEl('field', 2, 10, 56, 10, { field: 'price', fontSize: 20, bold: true, align: 'right' }),
      lsEl('barcode', 10, 22, 40, 15, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
    ],
  });
  // ۳) انبارداری — 70×50
  P.push({
    id: 'preset-warehouse', builtin: true, key: 'warehouse', name: 'انبارداری', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 70, heightMm: 50, gapMm: 3,
    elements: [
      lsEl('field', 2, 2, 48, 7, { field: 'product_name', fontSize: 13, bold: true, align: 'right' }),
      lsEl('qr', 54, 2, 14, 14, { qrLevel: 'M', qrTemplate: '{{sku}}', valueMode: 'code' }),
      lsEl('field', 2, 10, 66, 5, { field: 'sku', fontSize: 10, align: 'right', prefix: 'کد: ' }),
      lsEl('field', 2, 16, 66, 5, { field: 'quantity', fontSize: 10, align: 'right', prefix: 'موجودی: ' }),
      lsEl('field', 2, 22, 66, 5, { field: 'batch_number', fontSize: 10, align: 'right', prefix: 'بچ: ' }),
      lsEl('field', 2, 28, 66, 5, { field: 'shelf_location', fontSize: 10, align: 'right', prefix: 'موقعیت: ' }),
      lsEl('barcode', 15, 35, 40, 12, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
    ],
  });
  // ۴) شناسایی قفسه — 100×70
  P.push({
    id: 'preset-shelf', builtin: true, key: 'shelf', name: 'شناسایی قفسه', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 100, heightMm: 70, gapMm: 3,
    elements: [
      lsEl('box', 2, 2, 96, 96 - 32, {}),
      lsEl('field', 4, 6, 92, 16, { field: 'shelf_location', fontSize: 24, bold: true, align: 'center' }),
      lsEl('field', 4, 25, 92, 9, { field: 'product_name', fontSize: 15, bold: true, align: 'center' }),
      lsEl('field', 4, 36, 92, 6, { field: 'sku', fontSize: 11, align: 'center', prefix: 'کد کالا: ' }),
      lsEl('qr', 38, 44, 24, 24, { qrLevel: 'M', qrTemplate: '{{sku}}', valueMode: 'code' }),
    ],
  });
  // ۵) کارتن و بسته‌بندی — 100×100
  P.push({
    id: 'preset-carton', builtin: true, key: 'carton', name: 'کارتن و بسته‌بندی', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 100, heightMm: 100, gapMm: 3,
    elements: [
      lsEl('field', 4, 3, 74, 10, { field: 'product_name', fontSize: 16, bold: true, align: 'right' }),
      lsEl('qr', 80, 3, 17, 17, { qrLevel: 'M', qrTemplate: '{{sku}}|{{product_name}}', valueMode: 'code' }),
      lsEl('field', 4, 14, 92, 6, { field: 'sku', fontSize: 11, align: 'right', prefix: 'کد کالا: ' }),
      lsEl('field', 4, 22, 92, 10, { field: 'carton_number', fontSize: 18, bold: true, align: 'right', prefix: 'کارتن ' }),
      lsEl('field', 4, 22, 34, 10, { field: 'total_cartons', fontSize: 18, bold: true, align: 'left', prefix: 'از ' }),
      lsEl('field', 4, 33, 92, 6, { field: 'quantity_in_carton', fontSize: 12, align: 'right', prefix: 'تعداد در کارتن: ' }),
      lsEl('field', 4, 40, 92, 6, { field: 'batch_number', fontSize: 12, align: 'right', prefix: 'بچ: ' }),
      lsEl('field', 4, 47, 92, 6, { field: 'weight', fontSize: 12, align: 'right', prefix: 'وزن خالص: ' }),
      lsEl('field', 4, 54, 92, 6, { field: 'sender', fontSize: 10, align: 'right', prefix: 'فرستنده: ' }),
      lsEl('field', 4, 60, 92, 6, { field: 'receiver', fontSize: 10, align: 'right', prefix: 'گیرنده: ' }),
      lsEl('barcode', 15, 69, 70, 24, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
    ],
  });
  // ۶) مشخصات محصول — 60×40
  P.push({
    id: 'preset-specs', builtin: true, key: 'specs', name: 'مشخصات محصول', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 60, heightMm: 40, gapMm: 2,
    elements: [
      lsEl('field', 2, 2, 56, 5, { field: 'brand_name', fontSize: 9, align: 'right' }),
      lsEl('field', 2, 8, 56, 7, { field: 'product_name', fontSize: 13, bold: true, align: 'right' }),
      lsEl('field', 2, 16, 56, 5, { field: 'weight', fontSize: 10, align: 'right', prefix: 'وزن/حجم: ' }),
      lsEl('field', 2, 22, 56, 5, { field: 'production_date', fontSize: 10, align: 'right', prefix: 'تاریخ تولید: ' }),
      lsEl('field', 2, 27.5, 56, 5, { field: 'expiry_date', fontSize: 10, align: 'right', prefix: 'تاریخ انقضا: ' }),
      lsEl('field', 2, 33, 56, 5, { field: 'batch_number', fontSize: 10, align: 'right', prefix: 'بچ: ' }),
    ],
  });
  // ۷) فروشگاهی حرفه‌ای — 60×40 (لوگو + دسته/واحد + قیمت درشت + بارکد)
  P.push({
    id: 'preset-pro-shop', builtin: true, key: 'pro-shop', name: 'فروشگاهی حرفه‌ای', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 60, heightMm: 40, gapMm: 2,
    elements: [
      lsEl('image', 2, 2, 11, 7, {}),
      lsEl('field', 14, 2.8, 44, 5, { field: 'shop_name', fontSize: 10, bold: true, align: 'right' }),
      lsEl('line', 2, 9.8, 56, 0.5, {}),
      lsEl('field', 2, 11.2, 56, 6.5, { field: 'product_name', fontSize: 13, bold: true, align: 'right' }),
      lsEl('field', 32, 18.2, 26, 4.5, { field: 'category', fontSize: 9, align: 'right', prefix: 'دسته: ' }),
      lsEl('field', 2, 18.2, 28, 4.5, { field: 'unit', fontSize: 9, align: 'left', prefix: 'واحد: ' }),
      lsEl('field', 2, 23.2, 56, 9, { field: 'price', fontSize: 20, bold: true, align: 'right' }),
      lsEl('barcode', 14, 33.2, 32, 6, { symbology: 'CODE128', showValue: false, valueMode: 'code' }),
    ],
  });
  // ۸) اتیک قفسه — قیمت بزرگ — 100×70
  P.push({
    id: 'preset-pro-shelfedge', builtin: true, key: 'pro-shelfedge', name: 'اتیک قفسه — قیمت بزرگ', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 100, heightMm: 70, gapMm: 3,
    elements: [
      lsEl('box', 1, 1, 98, 68, { z: 0, borderMm: 0.8 }),
      lsEl('field', 4, 3.5, 92, 6, { field: 'shop_name', fontSize: 11, bold: true, align: 'center' }),
      lsEl('line', 4, 10.5, 92, 0.5, {}),
      lsEl('field', 4, 12.5, 92, 11, { field: 'product_name', fontSize: 18, bold: true, align: 'center' }),
      lsEl('field', 4, 24.5, 92, 6, { field: 'category', fontSize: 11, align: 'center', prefix: 'دسته: ' }),
      lsEl('field', 4, 31.5, 92, 15, { field: 'price', fontSize: 27, bold: true, align: 'center' }),
      lsEl('barcode', 25, 49, 50, 13, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
      lsEl('field', 4, 64, 92, 4.5, { field: 'sku', fontSize: 9, align: 'center', prefix: 'کد: ' }),
    ],
  });
  // ۹) کشاورزی — کنترل انقضا — 70×50 (سموم، بذر و کود: بچ و انقضا برجسته)
  P.push({
    id: 'preset-pro-agro', builtin: true, key: 'pro-agro', name: 'کشاورزی — کنترل انقضا', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 70, heightMm: 50, gapMm: 3,
    elements: [
      lsEl('field', 2, 2, 66, 8, { field: 'product_name', fontSize: 15, bold: true, align: 'right' }),
      lsEl('field', 2, 11, 34, 5.5, { field: 'expiry_date', fontSize: 11, bold: true, align: 'left', prefix: 'انقضا: ' }),
      lsEl('field', 38, 11, 30, 5.5, { field: 'batch_number', fontSize: 10, align: 'right', prefix: 'بچ: ' }),
      lsEl('line', 2, 17.5, 66, 0.5, {}),
      lsEl('field', 2, 19.5, 66, 5, { field: 'brand_name', fontSize: 10, align: 'right', prefix: 'برند/تأمین‌کننده: ' }),
      lsEl('field', 2, 25.5, 66, 5, { field: 'registration_no', fontSize: 10, align: 'right', prefix: 'شماره ثبت: ' }),
      lsEl('field', 2, 31.5, 34, 5, { field: 'category', fontSize: 10, align: 'left', prefix: 'دسته: ' }),
      lsEl('field', 38, 31.5, 30, 5, { field: 'weight', fontSize: 10, align: 'right', prefix: 'وزن: ' }),
      lsEl('barcode', 15, 38.5, 40, 10, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
    ],
  });
  // ۱۰) انبارگردانی و شمارش — 100×70 (موقعیت قفسه درشت + QR داده کامل)
  P.push({
    id: 'preset-pro-stockcount', builtin: true, key: 'pro-stockcount', name: 'انبارگردانی و شمارش', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 100, heightMm: 70, gapMm: 3,
    elements: [
      lsEl('box', 1, 1, 98, 68, { z: 0, borderMm: 0.6 }),
      lsEl('field', 4, 4, 92, 8, { field: 'warehouse_name', fontSize: 15, bold: true, align: 'center', prefix: 'انبار: ' }),
      lsEl('field', 4, 13, 92, 11, { field: 'shelf_location', fontSize: 19, bold: true, align: 'center', prefix: 'موقعیت: ' }),
      lsEl('line', 4, 25.5, 92, 0.5, {}),
      lsEl('field', 4, 27.5, 92, 8, { field: 'product_name', fontSize: 13, bold: true, align: 'center' }),
      lsEl('field', 4, 36.5, 92, 6, { field: 'sku', fontSize: 11, align: 'center', prefix: 'کد کالا: ' }),
      lsEl('field', 4, 43.5, 92, 7, { field: 'quantity', fontSize: 12, bold: true, align: 'center', prefix: 'موجودی دفتر: ' }),
      lsEl('qr', 40, 53, 14, 14, { qrLevel: 'M', qrTemplate: '{{sku}}|{{product_name}}|{{quantity}}', valueMode: 'code' }),
    ],
  });
  // ۱۱) ارسال و تحویل (پکینگ) — 100×150 (گیرنده درشت + کارتن/بچ/وزن + بارکد و QR)
  P.push({
    id: 'preset-pro-ship', builtin: true, key: 'pro-ship', name: 'ارسال و تحویل (پکینگ)', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 100, heightMm: 150, gapMm: 4,
    elements: [
      lsEl('field', 4, 4, 92, 8, { field: 'shop_name', fontSize: 14, bold: true, align: 'right' }),
      lsEl('field', 4, 14, 92, 11, { field: 'receiver', fontSize: 19, bold: true, align: 'right', prefix: 'گیرنده: ' }),
      lsEl('field', 4, 27, 92, 7, { field: 'sender', fontSize: 12, align: 'right', prefix: 'فرستنده: ' }),
      lsEl('line', 4, 36, 92, 0.6, {}),
      lsEl('field', 4, 39, 92, 9, { field: 'product_name', fontSize: 14, bold: true, align: 'right' }),
      lsEl('field', 4, 49, 92, 6, { field: 'sku', fontSize: 11, align: 'right', prefix: 'کد کالا: ' }),
      lsEl('field', 44, 57, 52, 10, { field: 'carton_number', fontSize: 17, bold: true, align: 'right', prefix: 'کارتن ' }),
      lsEl('field', 2, 57, 40, 10, { field: 'total_cartons', fontSize: 17, bold: true, align: 'left', prefix: 'از ' }),
      lsEl('field', 4, 69, 92, 7, { field: 'quantity_in_carton', fontSize: 12, align: 'right', prefix: 'تعداد در کارتن: ' }),
      lsEl('field', 4, 78, 92, 7, { field: 'batch_number', fontSize: 12, align: 'right', prefix: 'بچ: ' }),
      lsEl('field', 4, 87, 92, 7, { field: 'weight', fontSize: 12, align: 'right', prefix: 'وزن خالص: ' }),
      lsEl('barcode', 15, 97, 70, 24, { symbology: 'CODE128', showValue: true, valueMode: 'code' }),
      lsEl('qr', 40, 124, 20, 20, { qrLevel: 'M', qrTemplate: '{{sku}}|{{carton_number}}/{{total_cartons}}', valueMode: 'code' }),
    ],
  });
  // ۱۲) مینی‌مال لوگو‌دار — 50×30 (جمع‌وجور برای رول‌های کوچک)
  P.push({
    id: 'preset-pro-mini', builtin: true, key: 'pro-mini', name: 'مینی‌مال لوگو‌دار', schemaVersion: LS_TEMPLATE_SCHEMA, widthMm: 50, heightMm: 30, gapMm: 2,
    elements: [
      lsEl('image', 2, 2, 9, 6, {}),
      lsEl('field', 12, 2.8, 36, 4.5, { field: 'shop_name', fontSize: 9, bold: true, align: 'right' }),
      lsEl('field', 2, 9, 46, 6, { field: 'product_name', fontSize: 12, bold: true, align: 'right' }),
      lsEl('field', 2, 15.5, 27, 7, { field: 'price', fontSize: 14, bold: true, align: 'right' }),
      lsEl('field', 30, 16.8, 18, 5, { field: 'sku', fontSize: 9, align: 'left', prefix: 'کد: ' }),
      lsEl('barcode', 9, 23.5, 32, 5.5, { symbology: 'CODE128', showValue: false, valueMode: 'code' }),
    ],
  });
  return P;
}

/* ساخت بافت داده یک برچسب از کالای واقعی */
function lsBuildCtx(product, opts) {
  opts = opts || {};
  let batch = null;
  const all = product.batches || [];
  if (opts.batchNo) batch = all.find((b) => b.batchNo === opts.batchNo) || null;
  if (!batch) {
    const avail = all.filter((b) => b.qty > 0).slice().sort((a, b) => (a.expiryDate || '9999-12-31').localeCompare(b.expiryDate || '9999-12-31'));
    batch = avail[0] || all[0] || null;
  }
  return {
    product,
    batch,
    stock: typeof productStock === 'function' ? productStock(product) : 0,
    cartonNumber: opts.cartonNumber || null,
    totalCartons: opts.totalCartons || null,
    qtyInCarton: opts.qtyInCarton || null,
    customer: opts.customerId ? findCustomer(opts.customerId) : null,
  };
}

/* حل مقدار واقعی هر فیلد از بافت داده؛ ناموجود = رشته خالی */
function lsResolveField(key, ctx) {
  const p = ctx && ctx.product;
  if (!p) return '';
  switch (key) {
    case 'product_name': return p.name || '';
    case 'sku': return p.code || '';
    case 'price': return p.salePrice > 0 ? faNum(p.salePrice) + ' تومان' : '';
    case 'unit': return p.unit || '';
    case 'category': return p.category || '';
    case 'brand_name': { const s = p.supplierId ? findSupplier(p.supplierId) : null; return (s && s.name) || p.category || ''; }
    case 'quantity': return faNum(ctx.stock || 0) + (p.unit ? ' ' + p.unit : '');
    case 'weight': return p.weight ? faNum(p.weight) + ' کیلوگرم' : '';
    case 'batch_number': return ctx.batch ? (ctx.batch.batchNo || '') : '';
    case 'production_date': return ctx.batch && ctx.batch.productionDate ? fmtDate(ctx.batch.productionDate) : '';
    case 'expiry_date': return ctx.batch && ctx.batch.expiryDate ? fmtDate(ctx.batch.expiryDate) : '';
    case 'warehouse_name': return (state.warehouse && state.warehouse.name) || '';
    case 'shelf_location': return p.shelf || '';
    case 'carton_number': return ctx.cartonNumber ? faNum(ctx.cartonNumber) : '';
    case 'total_cartons': return ctx.totalCartons ? faNum(ctx.totalCartons) : '';
    case 'quantity_in_carton': return ctx.qtyInCarton ? faNum(ctx.qtyInCarton) + (p.unit ? ' ' + p.unit : '') : '';
    case 'sender': return (state.shop && state.shop.name) || '';
    case 'receiver': return ctx.customer ? (ctx.customer.name || '') : '';
    case 'shop_name': return (state.shop && state.shop.name) || '';
    case 'registration_no': return p.registrationNo || '';
  }
  return '';
}

/* مقدار بارکد: کد کالا یا شناسه داخلی یکتای محصول */
function lsBarcodeValue(product, mode) {
  if (!product) return '';
  if (mode === 'internal') {
    return ('SRN' + String(product.id || '').replace(/[^A-Za-z0-9]/g, '')).slice(0, 20).toUpperCase();
  }
  return String(product.code || '').trim();
}

/* اعتبارسنجی بارکد پیش از چاپ */
function lsValidateBarcode(sym, val) {
  const v = String(val == null ? '' : val).trim();
  if (!v) return { ok: false, msg: 'مقدار بارکد خالی است' };
  if (sym === 'EAN13') {
    const d = v.replace(/\D/g, '');
    return (d.length === 12 || d.length === 13) ? { ok: true, value: d } : { ok: false, msg: 'EAN-13 باید ۱۲ یا ۱۳ رقم باشد (' + v + ')' };
  }
  if (sym === 'EAN8') {
    const d = v.replace(/\D/g, '');
    return (d.length === 7 || d.length === 8) ? { ok: true, value: d } : { ok: false, msg: 'EAN-8 باید ۷ یا ۸ رقم باشد (' + v + ')' };
  }
  if (sym === 'CODE39') {
    return /^[0-9A-Z\-\.\$\/\+\% ]+$/i.test(v) ? { ok: true, value: v.toUpperCase() } : { ok: false, msg: 'CODE39 فقط حروف، ارقام و -.$/+% مجاز است (' + v + ')' };
  }
  return { ok: true, value: v };
}

/* محتوای QR با جایگزینی توکن‌های {{field}} */
function lsQrContent(el, ctx) {
  const tpl = el.qrTemplate || '{{sku}}';
  return tpl.replace(/\{\{(\w+)\}\}/g, (m, key) => {
    if (key === 'barcode') return lsBarcodeValue(ctx.product, el.valueMode || 'code');
    return lsResolveField(key, ctx);
  });
}

/* متن نهایی عنصر متنی/فیلدی */
function lsElementText(el, ctx) {
  if (el.type === 'text') return el.text || '';
  if (el.type === 'field') return (el.prefix || '') + lsResolveField(el.field, ctx);
  return '';
}

/* اندازه برچسب به صورت رشته خوانا */
function lsSizeLabel(tpl) { return faNum(tpl.widthMm) + '×' + faNum(tpl.heightMm); }
