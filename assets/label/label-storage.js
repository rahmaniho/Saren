/* ================= SAREN Label Studio — ذخیره‌سازی =================
   قالب‌ها، پرینترها و تاریخچه در IndexedDB (دیتابیس جدا از داده اصلی SAREN)؛
   در صورت نبود/خطای IndexedDB، فال‌بک خودکار به localStorage. کاملاً آفلاین. */
const LabelDB = (() => {
  const DBN = 'saren-label-studio';
  const VER = 1;
  const LSK = 'saren-labels-v1-fallback';
  const HISTORY_CAP = 600;
  let db = null;
  let idbOk = false;
  let readyP = null;
  let mem = null;

  function lsMemLoad() {
    try { mem = JSON.parse(localStorage.getItem(LSK) || 'null'); } catch (e) { mem = null; }
    if (!mem || typeof mem !== 'object') mem = { templates: {}, printers: {}, history: [] };
    if (!mem.templates) mem.templates = {};
    if (!mem.printers) mem.printers = {};
    if (!Array.isArray(mem.history)) mem.history = [];
  }
  function lsMemSave() { try { localStorage.setItem(LSK, JSON.stringify(mem)); } catch (e) { void e; } }

  function openDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(false);
      let rq;
      try { rq = indexedDB.open(DBN, VER); } catch (e) { return resolve(false); }
      rq.onupgradeneeded = () => {
        const d = rq.result;
        ['templates', 'printers', 'history'].forEach((s) => {
          if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
        });
      };
      rq.onsuccess = () => { db = rq.result; idbOk = true; resolve(true); };
      rq.onerror = () => resolve(false);
      rq.onblocked = () => resolve(false);
    });
  }
  function ready() {
    if (!readyP) readyP = openDB().then((ok) => { if (!ok) lsMemLoad(); return ok; });
    return readyP;
  }
  function idbAll(store) {
    return new Promise((resolve) => {
      if (!idbOk || !db) return resolve(null);
      try {
        const tx = db.transaction(store, 'readonly');
        const rq = tx.objectStore(store).getAll();
        rq.onsuccess = () => resolve(rq.result || []);
        rq.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }
  function idbPut(store, obj) {
    return new Promise((resolve) => {
      if (!idbOk || !db) return resolve(false);
      try {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(obj);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }
  function idbDel(store, id) {
    return new Promise((resolve) => {
      if (!idbOk || !db) return resolve(false);
      try {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  async function templatesAll() {
    await ready();
    if (idbOk) { const r = await idbAll('templates'); if (r) return r; }
    lsMemLoad();
    return Object.values(mem.templates || {});
  }
  async function templateSave(t) {
    await ready();
    t.updatedAt = new Date().toISOString();
    if (idbOk && await idbPut('templates', t)) return t;
    lsMemLoad(); mem.templates[t.id] = t; lsMemSave();
    return t;
  }
  async function templateDelete(id) {
    await ready();
    if (idbOk && await idbDel('templates', id)) return true;
    lsMemLoad(); delete mem.templates[id]; lsMemSave();
    return true;
  }
  async function printersAll() {
    await ready();
    if (idbOk) { const r = await idbAll('printers'); if (r) return r; }
    lsMemLoad();
    return Object.values(mem.printers || {});
  }
  async function printerSave(p) {
    await ready();
    if (idbOk && await idbPut('printers', p)) return p;
    lsMemLoad(); mem.printers[p.id] = p; lsMemSave();
    return p;
  }
  async function printerDelete(id) {
    await ready();
    if (idbOk && await idbDel('printers', id)) return true;
    lsMemLoad(); delete mem.printers[id]; lsMemSave();
    return true;
  }
  async function historyAll() {
    await ready();
    let rows = null;
    if (idbOk) rows = await idbAll('history');
    if (!rows) { lsMemLoad(); rows = (mem.history || []).slice(); }
    rows.sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || '')));
    return rows;
  }
  async function historyAdd(entry) {
    await ready();
    if (idbOk && await idbPut('history', entry)) {
      // سقف تاریخچه: حذف قدیمی‌ترین‌ها در صورت عبور از حد
      const all = await idbAll('history');
      if (all && all.length > HISTORY_CAP) {
        all.sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || '')));
        for (const old of all.slice(HISTORY_CAP)) await idbDel('history', old.id);
      }
      return entry;
    }
    lsMemLoad();
    mem.history.push(entry);
    mem.history.sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || '')));
    mem.history = mem.history.slice(0, HISTORY_CAP);
    lsMemSave();
    return entry;
  }
  async function historyUpdate(id, patch) {
    const all = await historyAll();
    const e = all.find((x) => x.id === id);
    if (!e) return null;
    Object.assign(e, patch);
    await ready();
    if (idbOk && await idbPut('history', e)) return e;
    lsMemLoad();
    const i = (mem.history || []).findIndex((x) => x.id === id);
    if (i >= 0) mem.history[i] = e;
    lsMemSave();
    return e;
  }
  async function historyClear() {
    await ready();
    if (idbOk && db) {
      const all = await idbAll('history');
      if (all) for (const h of all) await idbDel('history', h.id);
    }
    lsMemLoad(); mem.history = []; lsMemSave();
    return true;
  }

  /* پرینتر پیش‌فرضِ سیستمی (مرورگر/درایور) اگر چیزی ثبت نشده باشد */
  async function ensureDefaultPrinter() {
    const list = await printersAll();
    const def = list.find((p) => p.isDefault) || list[0];
    if (def) return def;
    const p = {
      id: uid('LP'), name: 'چاپگر پیش‌فرض (درایور سیستم)', connection: 'driver', protocol: 'driver',
      dpi: 203, speed: 4, darkness: 12, gapType: 'gap', gapMm: 2, defaultW: 60, defaultH: 40, host: '', isDefault: true,
      createdAt: new Date().toISOString(),
    };
    await printerSave(p);
    return p;
  }

  return {
    ready, templatesAll, templateSave, templateDelete,
    printersAll, printerSave, printerDelete,
    historyAll, historyAdd, historyUpdate, historyClear,
    ensureDefaultPrinter,
    usingIDB: () => idbOk,
  };
})();
