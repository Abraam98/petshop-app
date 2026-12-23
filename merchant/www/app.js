'use strict';
/* مخزني — تطبيق التاجر (مالك + مساعدين) */

const CAT = { dry: 'دراي فود', wet: 'ويت فود', insect: 'أدوية حشرات', worm: 'أدوية ديدان', acc: 'إكسسوارات' };
const PET = { dog: 'كلاب 🐶', cat: 'قطط 🐱', both: 'كلاب وقطط' };
const GOV = { cairo: 'القاهرة', giza: 'الجيزة' };
const STATUS = { new: 'جديد', prepared: 'تم التجهيز', delivered: 'تم التسليم', rejected: 'مرفوض' };
const PAYM = { cod: 'كاش عند الاستلام', vodafone: 'فودافون كاش', instapay: 'إنستا باي', other: 'محفظة أخرى' };
const MAIN = ['orders', 'products', 'stock', 'sales', 'more'];
const SEED_AREAS = {
  cairo: [['مدينة نصر', 'Nasr City'], ['مصر الجديدة', 'Heliopolis'], ['المعادي', 'Maadi'], ['التجمع الخامس', 'Fifth Settlement'], ['الزمالك', 'Zamalek'], ['وسط البلد', 'Downtown'], ['شبرا', 'Shubra'], ['العباسية', 'Abbassia'], ['المقطم', 'Mokattam'], ['عين شمس', 'Ain Shams'], ['المطرية', 'Matariya'], ['حلوان', 'Helwan'], ['الرحاب', 'El Rehab'], ['مدينتي', 'Madinaty'], ['الشروق', 'El Shorouk'], ['حدائق القبة', 'Hadayek El Kobba'], ['السيدة زينب', 'Sayeda Zeinab'], ['الزيتون', 'El Zeitoun']],
  giza: [['الدقي', 'Dokki'], ['المهندسين', 'Mohandessin'], ['العجوزة', 'Agouza'], ['فيصل', 'Faisal'], ['الهرم', 'Haram'], ['6 أكتوبر', '6th of October'], ['الشيخ زايد', 'Sheikh Zayed'], ['إمبابة', 'Imbaba'], ['بولاق الدكرور', 'Bulaq El Dakrour'], ['العمرانية', 'Omraniya'], ['وسط الجيزة', 'Giza Center'], ['حدائق الأهرام', 'Hadayek El Ahram'], ['البدرشين', 'Badrashin']]
};

/* ---------- الحالة ---------- */
const D = { products: [], batches: [], orders: [], zones: [], offers: [], coupons: [], staff: [], reviews: [] };
const loaded = {};
let CFG = { ntfyTopic: '', followDays: 10, expiryDays: 30, lowStock: 5, payCod: true, payVodafone: '', payInstapay: '', payInstapayLink: '', payOtherLabel: '', payOther: '' };
let ME = null, unsubs = [], booting = false, seenNew = null;
const state = { photo: null, editPhoto: undefined, repPeriod: 30, tab: 'orders', q: '', stockFilter: 'all', usagePeriod: 30, salesFilter: 'all', zoneGov: 'cairo', cart: [], ocart: [] };

const money = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US') + ' ج.م';
const fmtDate = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtDT = ms => new Date(ms).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const prod = id => D.products.find(p => p.id === id);
const offer = id => D.offers.find(o => o.id === id);
const batch = id => D.batches.find(b => b.id === id);
const batchesOf = pid => D.batches.filter(b => b.pid === pid);
const isExpired = b => !!b.expiry && b.expiry < today();
const isNear = b => !!b.expiry && !isExpired(b) && diffDays(b.expiry, today()) <= CFG.expiryDays;
const totalQty = pid => batchesOf(pid).reduce((s, b) => s + b.qty, 0);
const availQty = pid => batchesOf(pid).filter(b => !isExpired(b)).reduce((s, b) => s + b.qty, 0);
const fifo = (a, b) => { const x = a.expiry || '9999', y = b.expiry || '9999'; return x < y ? -1 : x > y ? 1 : (a.addedAt || '') < (b.addedAt || '') ? -1 : 1; };
const offerAvail = of => Math.min(...of.items.map(i => Math.floor(availQty(i.pid) / i.qty)));
const lineText = i => `${qf(i.qty)} × ${i.name_ar}${i.kind === 'o' ? ' (عرض)' : ''}`;
const orderSummary = o => o.items.map(lineText).join('، ');
const orderProfit = o => (o.items.reduce((s, i) => s + i.qty * i.price, 0)) - o.items.reduce((s, i) => s + (i.cost || 0), 0) - (o.discount || 0);
const isDone = o => o.status === 'prepared' || o.status === 'delivered';
const gkey = p => normName(p.group || p.name_ar);
const fullName = (g, s) => [g, s].filter(Boolean).join(' ');
const sameProduct = (x, g, sz) => gkey(x) === normName(g) && normName(x.size || '') === normName(sz);
const groupImg = g => { const p = D.products.find(x => gkey(x) === normName(g) && x.img); return p ? p.img : ''; };
const ratingOf = key => { const r = D.reviews.filter(x => x.g === key); return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.stars, 0) / r.length : 0 }; };
const pmatch = (p, q) => ((p.name_ar || '') + ' ' + (p.name_en || '') + ' ' + (p.barcode || '')).toLowerCase().includes(q);
const thumb = p => p.img ? `<img class="thumb" src="${p.img}" data-act="showProd" data-id="${p.id}" alt="">` : '<div class="thumb ph">📦</div>';
const payHtml = o => {
  const m = o.payMethod || 'cod'; if (m === 'cod') return `<div class="muted">💵 ${PAYM.cod}</div>`;
  const st = o.payStatus === 'confirmed' ? '<span class="tag green">وصل التحويل ✔</span>' : o.payStatus === 'failed' ? '<span class="tag red">لم يصل</span>' : '<span class="tag amber">في انتظار التأكيد</span>';
  return `<div class="muted">💳 ${esc(o.payLabel || PAYM[m] || m)} ${st}${o.payRef ? ` · مرجع: <b dir="ltr">${esc(o.payRef)}</b>` : ''}</div>${o.payProof ? `<img class="thumb" style="margin-top:6px" src="${o.payProof}" data-act="showImg" data-id="${o.id}" alt="">` : ''}`;
};

/* ---------- المخزن: خصم واسترجاع ---------- */
function planDeduction(items) {
  const rem = {}; D.batches.forEach(b => { rem[b.id] = b.qty; });
  const out = [];
  for (const it of items) {
    const alloc = [];
    for (const part of it.parts) {
      let need = part.qty * it.qty;
      for (const b of D.batches.filter(x => x.pid === part.pid && !isExpired(x)).sort(fifo)) {
        if (need <= 1e-9) break;
        const t = Math.min(rem[b.id], need);
        if (t > 0) { alloc.push({ bid: b.id, pid: part.pid, qty: t, buy: b.buy, expiry: b.expiry || '' }); rem[b.id] -= t; need -= t; }
      }
      if (need > 1e-9) { const p = prod(part.pid); return { error: `الكمية غير كافية: ${p ? p.name_ar : 'منتج محذوف'} (ينقص ${qf(need)})` }; }
    }
    out.push({ ...it, alloc, cost: alloc.reduce((s, a) => s + a.qty * a.buy, 0) });
  }
  return { items: out };
}
function opsDeduct(bt, items) {
  const agg = {}; items.forEach(i => i.alloc.forEach(a => { agg[a.bid] = (agg[a.bid] || 0) + a.qty; }));
  for (const bid in agg) bt.update('batches', bid, { qty: api.inc(-agg[bid]) });
}
function opsRestore(bt, o) {
  const agg = {};
  o.items.forEach(i => (i.alloc || []).forEach(a => { const g = agg[a.bid] || (agg[a.bid] = { ...a, qty: 0 }); g.qty += a.qty; }));
  for (const bid in agg) {
    const a = agg[bid];
    if (batch(bid)) bt.update('batches', bid, { qty: api.inc(a.qty) });
    else bt.set('batches', bid, { pid: a.pid, qty: a.qty, initQty: a.qty, buy: a.buy, expiry: a.expiry || '', addedAt: today() });
  }
}
let syncT;
function scheduleSync() { clearTimeout(syncT); syncT = setTimeout(syncStock, 900); }
async function syncStock() {
  if (!loaded.products || !loaded.batches) return;
  const bt = api.batch(); let n = 0;
  D.products.forEach(p => { const a = availQty(p.id); if (Math.abs((p.stock || 0) - a) > 1e-9) { bt.update('products', p.id, { stock: a }); n++; } });
  if (n) { try { await bt.commit(); } catch (e) { console.error(e); } }
}

/* ---------- عمليات الطلبات ---------- */
async function prepareOrder(id) {
  const o = D.orders.find(x => x.id === id); if (!o || o.status !== 'new') return;
  const plan = planDeduction(o.items);
  if (plan.error) return toast('⚠️ ' + plan.error);
  const bt = api.batch(); opsDeduct(bt, plan.items);
  bt.update('orders', id, clean({ items: plan.items, status: 'prepared', deducted: true, prepAt: Date.now(), by: ME.name, followDate: addDays(o.date, CFG.followDays) }));
  try { await bt.commit(); toast('✔ تم التجهيز وخصم الكميات من المخزن'); } catch (e) { toast('تعذر الحفظ — تأكد من الإنترنت'); }
}
async function rejectOrder(id, reason) {
  try { await api.update('orders', id, { status: 'rejected', rejectReason: reason || '', by: ME.name, prepAt: Date.now() }); toast('تم رفض الطلب'); } catch (e) { toast('تعذر الحفظ'); }
}
async function deliverOrder(id) {
  try { await api.update('orders', id, { status: 'delivered', deliveredAt: Date.now() }); toast('✔ تم التسليم'); } catch (e) { toast('تعذر الحفظ'); }
}
async function removeOrder(o, restore) {
  const bt = api.batch(); if (restore && o.deducted) opsRestore(bt, o);
  bt.del('orders', o.id);
  try { await bt.commit(); toast(restore && o.deducted ? 'تمت الإزالة وإرجاع الكميات' : 'تمت الإزالة'); } catch (e) { toast('تعذر الحذف'); }
}
async function createManualOrder(v) {
  const items = state.cart.map(c => mkLine(c.kind, c.id, c.qty, c.price));
  const plan = planDeduction(items); if (plan.error) return toast('⚠️ ' + plan.error);
  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0), delivery = num(v.delivery);
  const id = api.newId('orders'), t = Date.now();
  const o = clean({ uid: '', no: orderNo(), name: v.name.trim(), phone: v.phone.trim(), address: v.address.trim(), gov: v.gov || '', gov_ar: GOV[v.gov] || '', area_ar: (v.areaName || '').replace(/\s*\([^)]*\)$/, ''), note: (v.note || '').trim(),
    items: plan.items, subtotal, discount: 0, coupon: '', delivery, total: subtotal + delivery, status: 'prepared', source: 'manual', deducted: true,
    createdAt: t, date: today(), prepAt: t, by: ME.name, followDate: addDays(today(), CFG.followDays), followDone: false, followNote: '' });
  const bt = api.batch(); opsDeduct(bt, plan.items); bt.set('orders', id, o);
  try { await bt.commit(); closeSheet(); state.cart = []; go('sales'); toast('✔ تم حفظ الأوردر وخصم الكميات'); } catch (e) { toast('تعذر الحفظ'); }
}
function mkLine(kind, id, qty, price) {
  if (kind === 'p') { const p = prod(id); return { kind: 'p', id, name_ar: p.name_ar, name_en: p.name_en || '', qty, price, parts: [{ pid: id, qty: 1 }] }; }
  const of = offer(id); return { kind: 'o', id, name_ar: of.name_ar, name_en: of.name_en || '', qty, price, parts: of.items.map(i => ({ pid: i.pid, qty: i.qty })) };
}

/* ---------- الباركود ---------- */
let scanResolve = null;
function manualScan() {
  return new Promise(res => {
    if (scanResolve) scanResolve(null); scanResolve = res;
    openSheet('الباركود', `<form data-form="manualCode"><label>اكتب الباركود أو امسحه بقارئ باركود<input name="code" dir="ltr" inputmode="numeric" required></label><button class="btn primary" type="submit">تأكيد</button></form>`);
    setTimeout(() => { const i = $('[data-form=manualCode] [name=code]'); if (i) i.focus(); }, 60);
  });
}
async function scanCode() {
  const BS = plug('BarcodeScanner');
  if (BS) {
    try {
      const av = await BS.isGoogleBarcodeScannerModuleAvailable();
      if (!av.available) { await BS.installGoogleBarcodeScannerModule(); toast('بيتم تنزيل مكوّن المسح من Google (مرة واحدة). جرّب تاني بعد دقيقة'); return null; }
      const r = await BS.scan(); const b = r.barcodes && r.barcodes[0];
      return b ? (b.rawValue || b.displayValue || null) : null;
    } catch (e) { if (/cancel/i.test(String(e && e.message))) return null; toast('تعذر تشغيل الماسح — اكتب الباركود يدويًا'); }
  }
  return manualScan();
}
const byBarcode = c => D.products.find(p => p.barcode && p.barcode === latin(c).trim());
function fillByBarcode(f, code) {
  const p = byBarcode(code); if (!p) return false;
  f.group.value = p.group || p.name_ar; f.group_en.value = p.group_en || ''; f.size.value = p.size || ''; f.pet.value = p.pet || 'both'; f.category.value = p.category || 'dry'; f.sell.value = p.sell;
  if (p.img && !state.photo) showPrev('#photoPrev', p.img, 'صورة المنتج الحالية');
  toast('تم التعرف على المنتج: ' + p.name_ar); return true;
}
function showPrev(sel, src, label) { const el = $(sel); if (el) el.innerHTML = src ? `<img class="thumb" src="${src}" alt=""><span class="muted">${esc(label || '')}</span>` : ''; }
async function countFlow() {
  const code = await scanCode(); if (!code) return;
  const p = byBarcode(code);
  if (!p) { toast('الباركود ' + code + ' مش مسجّل — اربطه من «تعديل المنتج»'); return; }
  const bs = batchesOf(p.id).filter(b => b.qty > 0 || !isExpired(b)).sort(fifo);
  openSheet('جرد: ' + p.name_ar, `<form data-form="countSave" data-id="${p.id}">
    <p class="muted">الباركود: <span dir="ltr">${esc(p.barcode)}</span> · في النظام: ${qf(totalQty(p.id))}</p>
    ${bs.map(b => `<label>${b.expiry ? 'صلاحية ' + fmtDate(b.expiry) : 'بدون صلاحية'} — شراء ${money(b.buy)} (النظام: ${qf(b.qty)})<input name="b_${b.id}" type="number" inputmode="decimal" min="0" step="any" value="${b.qty}"></label>`).join('') || '<div class="muted">لا توجد دفعات — أضف مخزون من تبويب المنتجات.</div>'}
    <button class="btn primary" type="submit">حفظ الجرد</button>
    <button type="button" class="btn block" style="margin-top:8px" data-act="countNext">حفظ ومسح منتج تاني 📷</button></form>`);
}

/* ---------- إشعار ntfy + إشعارات محلية ---------- */
let ntfyErr = '';
async function ntfy(title, message) {
  ntfyErr = '';
  if (!CFG.ntfyTopic) { ntfyErr = 'no topic'; return false; }
  const url = 'https://ntfy.sh/' + encodeURIComponent(CFG.ntfyTopic) + '?priority=5&tags=bell&title=' + encodeURIComponent(title);
  /* 1) طلب أصلي من الأندرويد (بعيد عن المتصفح الداخلي) */
  try {
    const H = plug('CapacitorHttp');
    if (H && H.request) {
      const r = await H.request({ url, method: 'POST', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, data: message });
      if (r && r.status >= 200 && r.status < 300) return true;
      ntfyErr = 'native HTTP ' + (r && r.status);
    } else ntfyErr = 'no-native';
  } catch (e) { ntfyErr = 'native: ' + String((e && e.message) || e); }
  /* 2) fetch عادي */
  try {
    const r = await fetch(url, { method: 'POST', body: message });
    if (r.ok) return true;
    ntfyErr += ' | HTTP ' + r.status;
  } catch (e) { ntfyErr += ' | fetch: ' + String((e && e.message) || e); }
  /* 3) احتياطي no-cors */
  try { await fetch(url, { method: 'POST', mode: 'no-cors', body: message }); ntfyErr += ' (احتياطي)'; return true; } catch (e2) { ntfyErr += ' | ' + String((e2 && e2.message) || e2); return false; }
}
const LN = () => plug('LocalNotifications');
async function ensurePerm() {
  try {
    const ln = LN();
    if (ln) { const p = await ln.checkPermissions(); if (p.display !== 'granted') await ln.requestPermissions(); }
    else if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
  } catch (e) { /* ignore */ }
}
const followList = () => D.orders.filter(o => isDone(o) && !o.followDone && o.followDate);
const dueFollow = () => followList().filter(o => o.followDate <= today());
async function syncNotifications() {
  try {
    const ln = LN(); if (!ln || !loaded.orders) return;
    const pend = await ln.getPending();
    if (pend.notifications && pend.notifications.length) await ln.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
    const list = []; let k = 1;
    followList().filter(o => o.followDate > today()).slice(0, 60).forEach(o => list.push({ id: k++, title: 'متابعة عميل 🔔', body: `حان وقت متابعة ${o.name} (أوردر #${o.no})`, schedule: { at: new Date(o.followDate + 'T10:00:00'), allowWhileIdle: true } }));
    const due = dueFollow();
    if (due.length && localStorage.getItem('dueNotify') !== today()) {
      list.push({ id: 9999, title: 'متابعة العملاء 🔔', body: `عندك ${due.length} عميل محتاج متابعة`, schedule: { at: new Date(Date.now() + 3000) } });
      localStorage.setItem('dueNotify', today());
    }
    if (list.length) await ln.schedule({ notifications: list });
  } catch (e) { /* ignore */ }
}

/* ---------- تسجيل الدخول ---------- */
const ERR = { taken: 'الاسم ده مستخدم قبل كده', badlogin: 'الاسم أو الرقم السري غلط', weak: 'الرقم السري لازم 6 أحرف/أرقام على الأقل', network: 'مفيش إنترنت', toomany: 'محاولات كتير، استنى شوية', authoff: 'لازم تفعّل Email/Password في Firebase Authentication', other: 'حصل خطأ، حاول تاني' };
function show(id) { ['auth', 'appRoot'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); }
async function showLogin(msg) {
  show('auth');
  if (!api) { $('#auth').innerHTML = `<div class="auth"><div class="logo">⚙️</div><h1>مخزني - التاجر</h1><div class="alert red">${esc(window.API_ERROR)}<br>اتبع «دليل-الإعداد.md» لإدخال بيانات Firebase.</div></div>`; return; }
  let hasOwner = true; try { hasOwner = !!(await api.get('meta', 'owner')); } catch (e) { /* ignore */ }
  $('#auth').innerHTML = `<div class="auth"><img class="logoimg" src="logo.png" alt=""><h1>مخزني - التاجر</h1><p class="muted" style="text-align:center">تسجيل دخول المالك والمساعدين</p>
    ${msg ? `<div class="alert red">${esc(msg)}</div>` : ''}
    <form class="card" data-form="login"><label>الاسم<input name="name" required autocomplete="username"></label>
      <label>الرقم السري<input name="pass" type="password" required autocomplete="current-password"></label>
      <button class="btn primary" type="submit">دخول</button></form>
    ${hasOwner ? '' : `<form class="card" data-form="setup"><h2>أول مرة؟ إنشاء حساب المالك</h2>
      <label>اسمك<input name="name" required></label><label>الرقم السري (6 على الأقل)<input name="pass" type="password" minlength="6" required></label>
      <label>تأكيد الرقم السري<input name="pass2" type="password" minlength="6" required></label>
      <button class="btn primary" type="submit">إنشاء حساب المالك</button>
      <p class="hint">اعمل ده مرة واحدة فقط، قبل ما حد تاني يفتح التطبيق.</p></form>`}</div>`;
}
async function boot(uid) {
  if (booting) return; booting = true;
  try {
    const st = await api.get('staff', uid);
    if (!st || st.active === false) { await api.signOut(); showLogin('الحساب ده مش مسموح له بدخول تطبيق التاجر'); return; }
    ME = { uid, ...st }; startApp();
  } catch (e) { showLogin('تعذر الاتصال بالسيرفر. اتأكد من الإنترنت ومن قواعد الأمان.'); }
  finally { booting = false; }
}

/* ---------- تشغيل التطبيق ---------- */
let paintQ = 0;
function paint() { if (paintQ) return; paintQ = requestAnimationFrame(() => { paintQ = 0; refresh(); }); }
function startApp() {
  show('appRoot'); stopApp();
  const sub = (col, key, extra) => unsubs.push(api.listen(col, l => { D[key] = l; loaded[key] = true; if (extra) extra(l); if (key === 'batches' || key === 'products') scheduleSync(); paint(); }));
  sub('products', 'products'); sub('batches', 'batches'); sub('reviews', 'reviews'); sub('zones', 'zones'); sub('offers', 'offers'); sub('coupons', 'coupons'); sub('staff', 'staff');
  sub('orders', 'orders', list => {
    const nw = list.filter(o => o.status === 'new');
    if (seenNew === null) seenNew = new Set(nw.map(o => o.id));
    else { const fresh = nw.filter(o => !seenNew.has(o.id)); if (fresh.length) { fresh.forEach(o => seenNew.add(o.id)); beep(); toast(`🛎️ طلب جديد من ${fresh[0].name}`); } }
    syncNotifications();
  });
  unsubs.push(api.listenDoc('meta', 'config', c => { if (c) CFG = { ...CFG, ...c }; paint(); }));
  window.onApiError = () => toast('مشكلة صلاحيات/اتصال بالسيرفر');
  go('orders');
}
function stopApp() { unsubs.forEach(u => { try { u(); } catch (e) { /* ignore */ } }); unsubs = []; seenNew = null; Object.keys(loaded).forEach(k => delete loaded[k]); }

/* ---------- مكونات العرض ---------- */
const empty = t => `<div class="empty">${t}</div>`;
const contactBtns = (o, msg) => `<a class="btn sm" href="tel:${esc(latin(o.phone))}">📞 اتصال</a><a class="btn sm" href="${waLink(o.phone, msg || `أهلاً ${o.name} 🌷`)}" target="_blank" rel="noopener">💬 ${msg ? 'بلّغ العميل' : 'واتساب'}</a>`;
const waStatusMsg = o => {
  const items = o.items.map(lineText).join('، ');
  if (o.status === 'prepared') return `أهلاً ${o.name} 🌷\nأوردرك #${o.no} اتجهز وجاي في الطريق ليك 🚚\n${items}\nالإجمالي: ${money(o.total)}`;
  if (o.status === 'delivered') return `شكرًا ${o.name} 🌷\nأوردرك #${o.no} اتسلّم. نتمنى يعجبك، ويسعدنا نسمع رأيك ❤️`;
  if (o.status === 'rejected') return `أهلاً ${o.name} 🌷\nللأسف مقدرناش ننفذ أوردرك #${o.no}${o.rejectReason ? ' (' + o.rejectReason + ')' : ''}. تحب نساعدك في بديل؟`;
  return `أهلاً ${o.name} 🌷\nاستلمنا أوردرك #${o.no}:\n${items}\nالإجمالي: ${money(o.total)}${o.editedAt ? '\n(تم تعديل الأوردر)' : ''}`;
};

function orderCard(o, mode) {
  const err = o.status === 'new' ? planDeduction(o.items).error : '';
  const stTag = { new: 'amber', prepared: '', delivered: 'green', rejected: 'red' }[o.status];
  return `<div class="card">
    <div class="line"><h3>#${esc(o.no)} · ${esc(o.name)}</h3><span class="tag ${stTag}">${STATUS[o.status]}</span></div>
    <div class="muted">🕒 ${fmtDT(o.createdAt)} ${o.source === 'manual' ? '· يدوي' : ''} ${o.editedAt ? '· ✏️ معدّل' : ''}</div>
    <div class="muted">📞 <a href="tel:${esc(latin(o.phone))}">${esc(o.phone)}</a></div>
    <div class="muted">📍 ${esc([o.gov_ar, o.area_ar].filter(Boolean).join(' - '))} ${esc(o.address)}</div>
    ${payHtml(o)}
    ${o.items.map(i => `<div class="line" style="margin-top:6px"><span>${esc(lineText(i))}</span><span>${money(i.qty * i.price)}</span></div>`).join('')}
    <div class="line muted"><span>التوصيل</span><span>${money(o.delivery)}</span></div>
    ${o.discount ? `<div class="line muted"><span>خصم ${o.coupon ? '(' + esc(o.coupon) + ')' : ''}</span><span>− ${money(o.discount)}</span></div>` : ''}
    ${o.note ? `<div class="muted">📝 ${esc(o.note)}</div>` : ''}
    ${o.rejectReason ? `<div class="muted">سبب الرفض: ${esc(o.rejectReason)}</div>` : ''}
    <div class="line"><b>الإجمالي ${money(o.total)}</b>${isDone(o) ? `<span class="tag green">ربح ${money(orderProfit(o))}</span>` : ''}</div>
    ${err ? `<div class="alert amber" style="margin:8px 0 0">⚠️ ${esc(err)}</div>` : ''}
    <div class="actions">
      ${o.status === 'new' ? `<button class="btn ok" data-act="prepare" data-id="${o.id}">✅ جهّز الأوردر</button><button class="btn" data-act="editOrder" data-id="${o.id}">✏️ تعديل</button><button class="btn danger" data-act="reject" data-id="${o.id}">❌ رفض</button>` : ''}
      ${o.status === 'prepared' ? `<button class="btn sm" data-act="unprepare" data-id="${o.id}">↩️ تعديل (رجوع لجديد)</button>` : ''}
      ${o.payMethod && o.payMethod !== 'cod' && o.payStatus === 'pending' && o.status !== 'rejected' ? `<button class="btn sm ok" data-act="payOk" data-id="${o.id}">✅ وصل التحويل</button><button class="btn sm danger" data-act="payNo" data-id="${o.id}">❌ لم يصل</button>` : ''}
      ${o.status === 'prepared' ? `<button class="btn ok" data-act="deliver" data-id="${o.id}">🚚 تم التسليم</button>` : ''}
      ${o.phone ? contactBtns(o, waStatusMsg(o)) : ''}
      ${mode === 'sales' ? `<button class="btn sm danger" data-act="delOrder" data-id="${o.id}">🗑 إزالة</button>` : ''}
    </div></div>`;
}

/* ---------- التبويبات ---------- */
const tabs = {
  orders: {
    title: 'الطلبات', shell: () => '',
    dyn: () => {
      const nw = D.orders.filter(o => o.status === 'new').sort((a, b) => a.createdAt - b.createdAt);
      const pr = D.orders.filter(o => o.status === 'prepared').sort((a, b) => b.createdAt - a.createdAt);
      return `<h2 class="sec">🆕 طلبات جديدة (${nw.length})</h2>${nw.map(o => orderCard(o)).join('') || empty('مفيش طلبات جديدة دلوقتي')}
        <h2 class="sec">🚚 في انتظار التسليم (${pr.length})</h2>${pr.map(o => orderCard(o)).join('') || empty('—')}`;
    }
  },

  products: {
    title: 'المنتجات',
    shell: () => `<form class="card" data-form="addStock" autocomplete="off">
      <h2>إضافة منتج / دفعة جديدة</h2>
      <label>اسم المنتج الأساسي (عربي)<input name="group" list="glist" required placeholder="مثال: رويال كانين للكلاب"></label>
      <label>English (اختياري)<input name="group_en" dir="ltr"></label>
      <div class="row2"><label>الحجم / الوزن (اختياري)<input name="size" list="slist" placeholder="2 كجم · 5 لتر"></label>
      <label>الباركود<span style="display:flex;gap:6px"><input name="barcode" dir="ltr" inputmode="numeric"><button type="button" class="btn" data-act="scanAdd">📷</button></span></label></div>
      <div class="row2"><label>النوع<select name="pet">${Object.entries(PET).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label>القسم<select name="category">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div>
      <label>صورة المنتج (اختياري)<input type="file" id="photoIn" accept="image/*"></label><div id="photoPrev" class="photo-prev"></div>
      <div class="row2"><label>الكمية<input name="qty" type="number" inputmode="decimal" min="0" step="any" required></label>
      <label>تاريخ الصلاحية<input name="expiry" type="date"></label></div>
      <div class="row2"><label>سعر الشراء<input name="buy" type="number" inputmode="decimal" min="0" step="any" required></label>
      <label>سعر البيع<input name="sell" type="number" inputmode="decimal" min="0" step="any" required></label></div>
      <button class="btn primary" type="submit">حفظ في المخزن</button>
      <p class="hint">كل حجم (2 كجم / 5 لتر…) منتج مستقل بسعره ومخزونه، لكن بيظهروا للعميل تحت نفس الاسم والصورة. اكتب نفس الاسم الأساسي لإضافة حجم جديد (الصورة بتتنسخ تلقائيًا). لو الباركود مسجّل هيتعبّى الباقي لوحده.</p>
      <datalist id="slist">${['250 جم', '500 جم', '1 كجم', '2 كجم', '3 كجم', '5 كجم', '10 كجم', '15 كجم', '20 كجم', '1 لتر', '2 لتر', '3 لتر', '5 لتر'].map(x => `<option value="${x}">`).join('')}</datalist></form>
      <input id="q" type="search" placeholder="🔍 ابحث بالاسم أو الباركود" value="${esc(state.q)}" style="margin:0 0 12px">`,
    dyn: () => {
      const q = state.q.trim().toLowerCase();
      const list = D.products.filter(p => !q || pmatch(p, q)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      return `<datalist id="glist">${[...new Set(D.products.map(p => p.group || p.name_ar))].map(g => `<option value="${esc(g)}">`).join('')}</datalist>` +
        (list.length ? list.map(p => {
          const last = batchesOf(p.id).sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''))[0];
          const exp = batchesOf(p.id).filter(b => b.qty > 0 && b.expiry).sort(fifo)[0], rt = ratingOf(gkey(p));
          return `<div class="card"><div class="pcol">${thumb(p)}<div class="body"><div class="line"><h3>${esc(p.name_ar)}</h3><span class="tag ${totalQty(p.id) <= 0 ? 'red' : ''}">${totalQty(p.id) <= 0 ? 'نفذ' : 'المخزن: ' + qf(totalQty(p.id))}</span></div>
            <div class="muted">${PET[p.pet] || ''} · ${CAT[p.category] || ''} ${p.active === false ? '· <b>مخفي عن العملاء</b>' : ''}</div>
            ${rt.n ? `<div class="muted">${starsHtml(rt.avg)} ${qf(rt.avg)} (${rt.n})</div>` : ''}
            ${p.barcode ? `<div class="muted">▮▮ <span dir="ltr">${esc(p.barcode)}</span></div>` : ''}</div></div>
            <div class="muted" style="margin-top:6px">بيع: ${money(p.sell)} · آخر شراء: ${last ? money(last.buy) : '—'}${last && p.sell ? ` · هامش ${Math.round((p.sell - last.buy) / p.sell * 100)}%` : ''} · أقرب صلاحية: ${exp ? fmtDate(exp.expiry) : '—'}</div>
            <div class="actions"><button class="btn sm" data-act="editProduct" data-id="${p.id}">✏️ تعديل</button>
            ${ME.role === 'owner' ? `<button class="btn sm danger" data-act="delProduct" data-id="${p.id}">🗑 حذف</button>` : ''}</div></div>`;
        }).join('') : empty(D.products.length ? 'لا توجد نتائج' : 'لسه مفيش منتجات. ضيف أول منتج من الفورم اللي فوق 👆'));
    }
  },

  stock: {
    title: 'المخزن',
    shell: () => `<button class="btn block" style="margin-bottom:10px" data-act="countScan">📷 جرد بالباركود</button><input id="q" type="search" placeholder="🔍 ابحث بالاسم أو الباركود" value="${esc(state.q)}" style="margin:0 0 12px">`,
    dyn: () => {
      const ps = D.products, bs = D.batches.filter(b => b.qty > 0);
      const pieces = bs.reduce((s, b) => s + b.qty, 0), costVal = bs.reduce((s, b) => s + b.qty * b.buy, 0);
      const sellVal = bs.reduce((s, b) => s + b.qty * ((prod(b.pid) || {}).sell || 0), 0);
      const exp = bs.filter(isExpired), near = bs.filter(isNear);
      const lowOf = p => totalQty(p.id) <= (p.minStock ?? CFG.lowStock);
      const low = ps.filter(lowOf);
      const q = state.q.trim().toLowerCase(), f = state.stockFilter;
      const shown = ps.filter(p => {
        if (q && !pmatch(p, q)) return false;
        const pb = batchesOf(p.id).filter(b => b.qty > 0);
        if (f === 'low') return lowOf(p); if (f === 'near') return pb.some(isNear); if (f === 'expired') return pb.some(isExpired); return true;
      });
      const chip = (k, l) => `<button class="chip ${f === k ? 'on' : ''}" data-act="stockFilter" data-f="${k}">${l}</button>`;
      return `<div class="stats"><div class="stat"><small>عدد الأصناف</small><b>${ps.filter(p => totalQty(p.id) > 0).length}</b></div>
        <div class="stat"><small>إجمالي القطع</small><b>${qf(pieces)}</b></div>
        <div class="stat"><small>قيمة المخزون (شراء)</small><b>${money(costVal)}</b></div>
        <div class="stat"><small>قيمته (بيع)</small><b>${money(sellVal)}</b></div></div>
        ${exp.length ? `<div class="alert red">⛔ ${exp.length} دفعة منتهية الصلاحية — لن تُباع</div>` : ''}
        ${near.length ? `<div class="alert amber">⏳ ${near.length} دفعة هتنتهي خلال ${CFG.expiryDays} يوم</div>` : ''}
        ${low.length ? `<div class="alert amber">📉 ${low.length} منتج وصل لحد التنبيه أو خلص</div>` : ''}
        <div class="chips">${chip('all', 'الكل')}${chip('low', 'منخفض / نفذ')}${chip('near', 'قارب على الانتهاء')}${chip('expired', 'منتهي')}</div>
        ${shown.length ? shown.map(p => {
          const pb = batchesOf(p.id).filter(b => b.qty > 0).sort(fifo);
          return `<div class="card"><div class="line"><h3>${esc(p.name_ar)}</h3><span class="tag ${lowOf(p) ? 'amber' : 'green'}">${totalQty(p.id) <= 0 ? 'نفذ' : 'الكمية: ' + qf(totalQty(p.id))}</span></div>
            ${pb.map(b => `<div class="batch"><div><b>${qf(b.qty)}</b> قطعة · شراء ${money(b.buy)}<br>
              <span class="tag ${isExpired(b) ? 'red' : isNear(b) ? 'amber' : ''}">${b.expiry ? (isExpired(b) ? 'منتهي ' : 'صلاحية ') + fmtDate(b.expiry) : 'بدون تاريخ صلاحية'}</span>${b.countedAt ? `<span class="muted"> · جرد ${fmtDate(b.countedAt)}</span>` : ''}</div>
              <div class="actions" style="margin:0"><button class="btn sm" data-act="adjBatch" data-id="${b.id}">جرد</button>
              <button class="btn sm danger" data-act="delBatch" data-id="${b.id}">🗑</button></div></div>`).join('') || '<div class="muted">لا توجد كميات حاليًا</div>'}</div>`;
        }).join('') : empty('لا توجد منتجات في هذا العرض')}`;
    }
  },

  sales: {
    title: 'المبيعات',
    shell: () => `<input id="q" type="search" placeholder="🔍 ابحث بالاسم أو رقم التليفون" value="${esc(state.q)}" style="margin:0 0 12px"><button class="fab" data-act="newOrder">＋ أوردر يدوي</button>`,
    dyn: () => {
      const t = today(), done = D.orders.filter(isDone);
      const td = done.filter(o => o.date === t);
      const q = latin(state.q).trim().toLowerCase(), f = state.salesFilter;
      const list = D.orders.filter(o => o.status !== 'new').filter(o => f === 'all' || (f === 'rejected' ? o.status === 'rejected' : isDone(o)))
        .filter(o => !q || o.name.toLowerCase().includes(q) || latin(o.phone).includes(q)).sort((a, b) => b.createdAt - a.createdAt);
      const chip = (k, l) => `<button class="chip ${f === k ? 'on' : ''}" data-act="salesFilter" data-f="${k}">${l}</button>`;
      return `<div class="stats"><div class="stat"><small>أوردرات النهارده</small><b>${td.length}</b></div><div class="stat"><small>مبيعات النهارده</small><b>${money(td.reduce((s, o) => s + o.total, 0))}</b></div></div>
        <div class="chips">${chip('all', 'الكل')}${chip('done', 'المقبولة')}${chip('rejected', 'المرفوضة')}</div>
        ${list.map(o => orderCard(o, 'sales')).join('') || empty('لا توجد أوردرات')}`;
    }
  },

  more: {
    title: 'المزيد', shell: () => '',
    dyn: () => `<div class="menu">
      <button data-act="tab" data-tab="follow"><span>🔔</span>متابعة العملاء${dueFollow().length ? `<i class="badge" style="inset-inline-start:8px;top:8px">${dueFollow().length}</i>` : ''}</button>
      <button data-act="tab" data-tab="usage"><span>📊</span>متابعة السحب</button>
      <button data-act="tab" data-tab="reports"><span>📈</span>التقارير</button>
      <button data-act="tab" data-tab="reviews"><span>⭐</span>تقييمات العملاء</button>
      <button data-act="tab" data-tab="zones"><span>🚚</span>أسعار التوصيل</button>
      <button data-act="tab" data-tab="offers"><span>🏷️</span>العروض والكوبونات</button>
      ${ME.role === 'owner' ? '<button data-act="tab" data-tab="team"><span>👥</span>الفريق</button>' : ''}
      <button data-act="tab" data-tab="settings"><span>⚙️</span>الإعدادات</button></div>`
  },

  follow: {
    title: 'متابعة العملاء', shell: () => '',
    dyn: () => {
      const t = today(), fl = followList().sort((a, b) => a.followDate.localeCompare(b.followDate));
      const due = fl.filter(o => o.followDate <= t), soon = fl.filter(o => o.followDate > t);
      const done = D.orders.filter(o => isDone(o) && o.followDone).sort((a, b) => b.createdAt - a.createdAt).slice(0, 15);
      const card = (o, mode) => {
        const late = diffDays(t, o.followDate);
        return `<div class="card"><div class="line"><h3>${esc(o.name)}</h3><span class="tag ${mode === 'due' ? (late > 0 ? 'red' : 'amber') : mode === 'done' ? 'green' : ''}">${mode === 'due' ? (late > 0 ? `متأخر ${late} يوم` : 'النهارده') : mode === 'done' ? 'تمت' : `بعد ${-late} يوم`}</span></div>
          <div class="muted">أوردر #${esc(o.no)} بتاريخ ${fmtDate(o.date)} · ${esc(orderSummary(o))}</div><div class="muted">📞 ${esc(o.phone)} · ${money(o.total)}</div>
          ${o.followNote ? `<div class="muted">📝 ${esc(o.followNote)}</div>` : ''}
          <div class="actions"><a class="btn sm" href="tel:${esc(latin(o.phone))}">📞 اتصال</a>
          <a class="btn sm" href="${waLink(o.phone, `أهلاً ${o.name} 🌷 بنتابع معاك بخصوص أوردرك. يا ريت تعرفنا رأيك وهل محتاج حاجة تانية؟`)}" target="_blank" rel="noopener">💬 واتساب</a>
          ${mode !== 'done' ? `<button class="btn sm" data-act="doneFollow" data-id="${o.id}">✅ تمت المتابعة</button><button class="btn sm" data-act="snooze" data-id="${o.id}">⏰ بعد ٣ أيام</button>` : ''}</div></div>`;
      };
      return `<p class="muted">التنبيه بيظهر بعد ${CFG.followDays} أيام من تاريخ الأوردر.</p>
        <h2 class="sec">🔔 مستحقة الآن (${due.length})</h2>${due.map(o => card(o, 'due')).join('') || empty('مفيش متابعات مستحقة 🎉')}
        <h2 class="sec">📅 قادمة (${soon.length})</h2>${soon.map(o => card(o, 'soon')).join('') || empty('—')}
        ${done.length ? `<h2 class="sec">✅ تمت مؤخرًا</h2>${done.map(o => card(o, 'done')).join('')}` : ''}`;
    }
  },

  usage: {
    title: 'متابعة السحب', shell: () => '',
    dyn: () => {
      const per = state.usagePeriod, t = today(), since = per ? addDays(t, -per + 1) : '0000-00-00';
      const st = {};
      D.orders.filter(o => isDone(o) && o.date >= since).forEach(o => o.items.forEach(i => (i.alloc || []).forEach(a => {
        const s = st[a.pid] || (st[a.pid] = { pid: a.pid, units: 0, viaOffer: 0, orders: new Set(), last: '', sales: [] });
        s.units += a.qty; if (i.kind === 'o') s.viaOffer += a.qty; s.orders.add(o.id); if (o.date > s.last) s.last = o.date;
        s.sales.push({ date: o.date, name: o.name, qty: a.qty, no: o.no });
      })));
      const rows = Object.values(st).sort((a, b) => b.units - a.units);
      const first = D.orders.length ? D.orders.reduce((m, o) => o.date < m ? o.date : m, t) : t;
      const days = per || Math.max(1, diffDays(t, first) + 1), max = rows.length ? rows[0].units : 1;
      const unsold = D.products.filter(p => !st[p.id]);
      const chip = (v, l) => `<button class="chip ${per === v ? 'on' : ''}" data-act="period" data-v="${v}">${l}</button>`;
      const nm = pid => (prod(pid) || {}).name_ar || 'منتج محذوف';
      return `<div class="chips">${chip(7, '٧ أيام')}${chip(30, '٣٠ يوم')}${chip(90, '٩٠ يوم')}${chip(0, 'الكل')}</div>
        <div class="stats"><div class="stat"><small>إجمالي القطع المسحوبة</small><b>${qf(rows.reduce((s, r) => s + r.units, 0))}</b></div><div class="stat"><small>الأكثر سحبًا</small><b style="font-size:16px">${rows[0] ? esc(nm(rows[0].pid)) : '—'}</b></div></div>
        ${rows.map(r => {
          const p = prod(r.pid), stock = p ? totalQty(r.pid) : null, rate = r.units / days, cover = stock !== null && rate > 0 ? Math.floor(stock / rate) : null;
          return `<div class="card"><div class="line"><h3>${esc(nm(r.pid))}</h3><span class="tag">${qf(r.units)} قطعة</span></div>
            <div class="bar"><i style="width:${Math.max(4, r.units / max * 100)}%"></i></div>
            <div class="muted">في ${r.orders.size} أوردر${r.viaOffer ? ` · منها ${qf(r.viaOffer)} ضمن عروض` : ''} · آخر سحب: ${fmtDate(r.last)}</div>
            <div class="muted">متوسط ${qf(rate * 7)} قطعة/أسبوع · ${stock === null ? 'المنتج محذوف' : `المتبقي ${qf(stock)}${cover !== null ? ` — يكفي حوالي ${cover} يوم` : ''}`}</div>
            ${cover !== null && cover <= 7 && stock > 0 ? '<div class="alert amber" style="margin:8px 0 0">⚠️ هيخلص قريب — فكر تطلب كمية</div>' : ''}
            <details><summary>تفاصيل السحب (${r.sales.length})</summary>${r.sales.sort((a, b) => b.date.localeCompare(a.date)).map(s => `<div class="line muted"><span>#${esc(s.no)} · ${esc(s.name)}</span><span>${qf(s.qty)} · ${fmtDate(s.date)}</span></div>`).join('')}</details></div>`;
        }).join('') || empty('لا توجد مبيعات في هذه الفترة')}
        ${unsold.length ? `<div class="card"><h3>🧊 لم تُسحب في هذه الفترة</h3><div class="muted">${unsold.map(p => esc(p.name_ar)).join('، ')}</div></div>` : ''}`;
    }
  },

  reports: {
    title: 'التقارير', shell: () => '',
    dyn: () => {
      const per = state.repPeriod, t = today(), since = addDays(t, -per + 1);
      const os = D.orders.filter(o => isDone(o) && o.date >= since);
      const sales = os.reduce((s, o) => s + o.total, 0), profit = os.reduce((s, o) => s + orderProfit(o), 0);
      const weekly = per > 31, n = weekly ? Math.ceil(per / 7) : per, bars = Array(n).fill(0);
      os.forEach(o => { const di = diffDays(o.date, since), idx = weekly ? Math.floor(di / 7) : di; if (idx >= 0 && idx < n) bars[idx] += o.total; });
      const mx = Math.max(1, ...bars), lab = i => weekly ? (i % 2 === 0 ? String(+addDays(since, i * 7).slice(8)) : '') : (n <= 7 || i % 5 === 0 ? String(+addDays(since, i).slice(8)) : '');
      const up = {}; os.forEach(o => o.items.forEach(i => (i.alloc || []).forEach(a => { up[a.pid] = (up[a.pid] || 0) + a.qty; })));
      const top = Object.entries(up).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const cu = {}; os.forEach(o => { const k = latin(o.phone) || o.name; const c = cu[k] || (cu[k] = { name: o.name, n: 0, sum: 0 }); c.n++; c.sum += o.total; });
      const tc = Object.values(cu).sort((a, b) => b.sum - a.sum).slice(0, 5);
      const pm = {}; os.forEach(o => { const m = o.payMethod || 'cod', x = pm[m] || (pm[m] = { n: 0, sum: 0, pend: 0 }); x.n++; x.sum += o.total; if (m !== 'cod' && o.payStatus !== 'confirmed') x.pend++; });
      const low = D.products.filter(p => totalQty(p.id) <= (p.minStock ?? CFG.lowStock)).slice(0, 8);
      const chip = (v, l) => `<button class="chip ${per === v ? 'on' : ''}" data-act="repPeriod" data-v="${v}">${l}</button>`;
      const row = (a, b) => `<div class="line" style="margin-top:6px"><span>${a}</span><b>${b}</b></div>`;
      return `<div class="chips">${chip(7, '٧ أيام')}${chip(30, '٣٠ يوم')}${chip(90, '٩٠ يوم')}</div>
        <div class="stats"><div class="stat"><small>عدد الأوردرات</small><b>${os.length}</b></div><div class="stat"><small>المبيعات</small><b>${money(sales)}</b></div>
          <div class="stat"><small>الربح</small><b>${money(profit)}</b></div><div class="stat"><small>متوسط الأوردر</small><b>${money(os.length ? sales / os.length : 0)}</b></div></div>
        <div class="card"><h2>المبيعات ${weekly ? 'أسبوعيًا' : 'يوميًا'}</h2><div class="chart">${bars.map((v, i) => `<div class="col"><i style="height:${Math.max(2, v / mx * 100)}%" title="${money(v)}"></i><small>${lab(i)}</small></div>`).join('')}</div></div>
        <div class="card"><h2>🏆 الأكثر سحبًا</h2>${top.map(([pid, u]) => row(esc((prod(pid) || {}).name_ar || 'منتج محذوف'), qf(u) + ' قطعة')).join('') || '<div class="muted">—</div>'}</div>
        <div class="card"><h2>👑 أفضل العملاء</h2>${tc.map(c => row(esc(c.name) + ` <span class="muted">(${c.n} أوردر)</span>`, money(c.sum))).join('') || '<div class="muted">—</div>'}</div>
        <div class="card"><h2>💳 طرق الدفع</h2>${Object.entries(pm).map(([m, x]) => row(PAYM[m] || m, `${x.n} أوردر · ${money(x.sum)}${x.pend ? ` · ⚠️ ${x.pend} غير مؤكد` : ''}`)).join('') || '<div class="muted">—</div>'}</div>
        <div class="card"><h2>📉 منتجات تحتاج توريد</h2>${low.map(p => row(esc(p.name_ar), qf(totalQty(p.id)))).join('') || '<div class="muted">كله تمام ✔</div>'}</div>`;
    }
  },

  reviews: {
    title: 'تقييمات العملاء', shell: () => '',
    dyn: () => {
      const list = [...D.reviews].sort((a, b) => b.createdAt - a.createdAt);
      return list.map(r => `<div class="card"><div class="line"><h3>${esc((prod(r.pid) || {}).name_ar || 'منتج محذوف')}</h3>${starsHtml(r.stars)}</div>
        <div class="muted">${esc(r.name)} · ${fmtDT(r.createdAt)}</div>${r.comment ? `<p style="margin:8px 0 0">${esc(r.comment)}</p>` : ''}
        <div class="actions"><button class="btn sm danger" data-act="delReview" data-id="${esc(r.id)}">🗑 حذف التقييم</button></div></div>`).join('') || empty('مفيش تقييمات لسه');
    }
  },

  zones: {
    title: 'أسعار التوصيل',
    shell: () => `<form class="card" data-form="addZone" autocomplete="off"><h2>إضافة منطقة</h2>
      <div class="row2"><label>المحافظة<select name="gov">${Object.entries(GOV).map(([k, v]) => `<option value="${k}" ${state.zoneGov === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>سعر التوصيل<input name="fee" type="number" inputmode="decimal" min="0" step="any" required></label></div>
      <div class="row2"><label>المنطقة (عربي)<input name="name_ar" required></label><label>English<input name="name_en" dir="ltr"></label></div>
      <button class="btn primary" type="submit">إضافة</button></form>
      <button class="btn block" style="margin-bottom:12px" data-act="seedZones">⚡ إضافة مناطق القاهرة والجيزة الجاهزة</button>`,
    dyn: () => {
      const chip = k => `<button class="chip ${state.zoneGov === k ? 'on' : ''}" data-act="zoneGov" data-g="${k}">${GOV[k]} (${D.zones.filter(z => z.gov === k).length})</button>`;
      const list = D.zones.filter(z => z.gov === state.zoneGov).sort((a, b) => a.name_ar.localeCompare(b.name_ar, 'ar'));
      return `<div class="chips">${chip('cairo')}${chip('giza')}</div>
        ${list.map(z => `<div class="card"><div class="line"><div><h3 style="margin:0">${esc(z.name_ar)}</h3><span class="muted">${esc(z.name_en || '')}</span></div><b>${money(z.fee)}</b></div>
          <div class="actions"><button class="btn sm" data-act="editZone" data-id="${z.id}">✏️ تعديل السعر</button><button class="btn sm danger" data-act="delZone" data-id="${z.id}">🗑</button></div></div>`).join('') || empty('مفيش مناطق للمحافظة دي')}`;
    }
  },

  offers: {
    title: 'العروض والكوبونات', shell: () => `<div class="row2" style="margin-bottom:12px"><button class="btn" data-act="newOffer">＋ عرض جديد</button><button class="btn" data-act="newCoupon">＋ كوبون خصم</button></div>`,
    dyn: () => `<h2 class="sec">🏷️ العروض (${D.offers.length})</h2>
      ${D.offers.map(of => `<div class="card"><div class="line"><h3>${esc(of.name_ar)}</h3><span class="tag ${of.active === false ? 'red' : 'green'}">${of.active === false ? 'متوقف' : 'شغّال'}</span></div>
        <div class="muted">${of.items.map(i => `${qf(i.qty)}× ${esc(i.name_ar)}`).join(' + ')}</div>
        <div class="line"><b>${money(of.price)}</b><span class="muted">${of.until ? 'حتى ' + fmtDate(of.until) : 'بدون انتهاء'}</span></div>
        <div class="actions"><button class="btn sm" data-act="toggleOffer" data-id="${of.id}">${of.active === false ? 'تشغيل' : 'إيقاف'}</button><button class="btn sm danger" data-act="delOffer" data-id="${of.id}">🗑</button></div></div>`).join('') || empty('مفيش عروض')}
      <h2 class="sec">🎟️ الكوبونات (${D.coupons.length})</h2>
      ${D.coupons.map(c => `<div class="card"><div class="line"><h3 dir="ltr">${esc(c.code || c.id)}</h3><span class="tag ${c.active === false ? 'red' : 'green'}">${c.active === false ? 'متوقف' : 'شغّال'}</span></div>
        <div class="muted">خصم ${c.type === 'percent' ? qf(c.value) + '%' : money(c.value)} · حد أدنى ${money(c.min || 0)} · ${c.until ? 'حتى ' + fmtDate(c.until) : 'بدون انتهاء'}</div>
        <div class="actions"><button class="btn sm" data-act="toggleCoupon" data-id="${esc(c.id)}">${c.active === false ? 'تشغيل' : 'إيقاف'}</button><button class="btn sm danger" data-act="delCoupon" data-id="${esc(c.id)}">🗑</button></div></div>`).join('') || empty('مفيش كوبونات')}`
  },

  team: {
    title: 'الفريق', shell: () => `<form class="card" data-form="addStaff" autocomplete="off"><h2>إضافة مساعد</h2>
      <label>الاسم (هو اسم الدخول)<input name="name" required></label><label>الرقم السري (6 على الأقل)<input name="pass" type="text" minlength="6" required></label>
      <button class="btn primary" type="submit">إضافة المساعد</button>
      <p class="hint">المساعد بيدخل بنفس تطبيق التاجر. هيشوف كل حاجة ما عدا الفريق، وملوش حذف المنتجات.</p></form>`,
    dyn: () => D.staff.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).map(s => `<div class="card"><div class="line"><h3>${esc(s.name)}</h3><span class="tag ${s.role === 'owner' ? 'green' : s.active === false ? 'red' : ''}">${s.role === 'owner' ? 'المالك' : s.active === false ? 'موقوف' : 'مساعد'}</span></div>
      ${s.role !== 'owner' ? `<div class="actions"><button class="btn sm" data-act="toggleStaff" data-id="${s.id}">${s.active === false ? 'إعادة تفعيل' : 'إيقاف الدخول'}</button></div>` : ''}</div>`).join('')
  },

  settings: {
    title: 'الإعدادات', shell: () => '',
    dyn: () => {
      const m = today().slice(0, 7), done = D.orders.filter(isDone), mo = done.filter(o => o.date.startsWith(m));
      const sum = l => ({ n: l.length, sales: l.reduce((s, o) => s + o.total, 0), profit: l.reduce((s, o) => s + orderProfit(o), 0) });
      const a = sum(done), b = sum(mo);
      return `<div class="stats"><div class="stat"><small>أوردرات الشهر</small><b>${b.n}</b></div><div class="stat"><small>مبيعات الشهر</small><b>${money(b.sales)}</b></div>
        <div class="stat"><small>ربح الشهر</small><b>${money(b.profit)}</b></div><div class="stat"><small>إجمالي الربح</small><b>${money(a.profit)}</b></div></div>
        <p class="hint" style="margin-bottom:12px">الربح = البيع − سعر شراء الدفعة − الخصم (بدون التوصيل).</p>
        <div class="card"><h2>🔔 إشعار الأوردر الجديد (صوت)</h2>
          <p class="muted">ثبّت تطبيق <b>ntfy</b> (مجاني من Google Play) واشترك في الموضوع ده:</p>
          <input readonly dir="ltr" value="${esc(CFG.ntfyTopic)}" onclick="this.select()">
          <div class="actions"><button class="btn sm" data-act="copyTopic">نسخ</button><button class="btn sm" data-act="testNtfy">🔊 إرسال إشعار تجريبي</button></div>
          <p class="hint">في ntfy: اضغط + ← الصق الموضوع ← Subscribe. افتح إعدادات الاشتراك واجعل الأولوية عالية عشان الصوت يشتغل حتى والتطبيق مقفول. المساعدين يشتركوا بنفس الموضوع.</p></div>
        <form class="card" data-form="payset"><h2>💳 طرق الدفع للعملاء</h2>
          <label>الدفع كاش عند الاستلام<select name="payCod"><option value="1" ${CFG.payCod !== false ? 'selected' : ''}>متاح</option><option value="0" ${CFG.payCod === false ? 'selected' : ''}>غير متاح</option></select></label>
          <label>رقم فودافون كاش<input name="payVodafone" dir="ltr" inputmode="tel" value="${esc(CFG.payVodafone || '')}" placeholder="01xxxxxxxxx"></label>
          <label>عنوان إنستا باي (مثال: name@instapay)<input name="payInstapay" dir="ltr" value="${esc(CFG.payInstapay || '')}"></label>
          <label>رابط إنستا باي للدفع (اختياري)<input name="payInstapayLink" dir="ltr" value="${esc(CFG.payInstapayLink || '')}" placeholder="https://ipn.eg/..."></label>
          <div class="row2"><label>محفظة أخرى (الاسم)<input name="payOtherLabel" value="${esc(CFG.payOtherLabel || '')}" placeholder="اتصالات كاش"></label><label>رقمها<input name="payOther" dir="ltr" inputmode="tel" value="${esc(CFG.payOther || '')}"></label></div>
          <button class="btn primary" type="submit">حفظ طرق الدفع</button>
          <p class="hint">اترك الخانة فاضية لو مش بتستقبل بالطريقة دي. العميل بيحوّل ويبعتلك رقم العملية أو صورة التحويل، وأنت بتأكد وصول الفلوس من تبويب الطلبات.</p></form>
        <form class="card" data-form="settings"><h2>الإعدادات</h2>
          <label>المتابعة بعد كام يوم من الأوردر<input name="followDays" type="number" min="1" value="${CFG.followDays}"></label>
          <label>تنبيه قبل انتهاء الصلاحية بـ (يوم)<input name="expiryDays" type="number" min="1" value="${CFG.expiryDays}"></label>
          <label>حد التنبيه الافتراضي للكمية<input name="lowStock" type="number" min="0" value="${CFG.lowStock}"></label>
          <button class="btn primary" type="submit">حفظ الإعدادات</button></form>
        <div class="card"><h2>الحساب (${esc(ME.name)})</h2><div class="actions" style="margin-top:0">
          <button class="btn" data-act="exportCsv">⬇️ تصدير الأوردرات CSV</button><button class="btn" data-act="notifPerm">🔔 إذن الإشعارات</button>
          <button class="btn" data-act="chPass">🔑 تغيير الرقم السري</button><button class="btn danger" data-act="logout">تسجيل خروج</button></div></div>`;
    }
  }
};

function render() {
  const t = tabs[state.tab];
  $('#title').textContent = t.title;
  $('#btnBack').classList.toggle('hidden', MAIN.includes(state.tab));
  $('#view').innerHTML = t.shell() + '<div id="dyn"></div>';
  refresh();
  const on = MAIN.includes(state.tab) ? state.tab : 'more';
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === on));
  window.scrollTo(0, 0);
}
function refresh() {
  const d = $('#dyn'); if (d && tabs[state.tab]) d.innerHTML = tabs[state.tab].dyn();
  const n = D.orders.filter(o => o.status === 'new').length, f = dueFollow().length;
  const a = $('#badgeOrders'), b = $('#badgeMore');
  if (a) { a.textContent = n; a.classList.toggle('hidden', !n); }
  if (b) { b.textContent = f; b.classList.toggle('hidden', !f); }
}
function go(tab) { state.tab = tab; state.q = ''; render(); }

/* ---------- نوافذ ---------- */
const optionsHtml = () => `<optgroup label="منتجات">${D.products.filter(p => availQty(p.id) > 0).map(p => `<option value="p:${p.id}" data-price="${p.sell}">${esc(p.name_ar)} (متاح ${qf(availQty(p.id))})</option>`).join('')}</optgroup>
  <optgroup label="عروض">${D.offers.filter(o => o.active !== false && offerAvail(o) > 0).map(o => `<option value="o:${o.id}" data-price="${o.price}">${esc(o.name_ar)} (متاح ${offerAvail(o)})</option>`).join('')}</optgroup>`;
function orderSheet() {
  state.cart = [];
  openSheet('أوردر يدوي', `<form data-form="manualOrder" autocomplete="off">
    <div class="card"><h2>بيانات العميل</h2><label>الاسم<input name="name" required></label><label>رقم التليفون<input name="phone" type="tel" inputmode="tel" required></label>
      <div class="row2"><label>المحافظة<select name="gov" id="mgov"><option value="">—</option>${Object.entries(GOV).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label>المنطقة<select id="marea"><option value="">—</option></select></label></div>
      <label>العنوان<input name="address" required></label></div>
    <div class="card"><h2>المنتجات</h2>
      <label>المنتج / العرض<select id="selProd">${optionsHtml()}</select></label>
      <div class="row2"><label>الكمية<input id="selQty" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>سعر الوحدة<input id="selPrice" type="number" inputmode="decimal" min="0" step="any"></label></div>
      <button type="button" class="btn block" data-act="addLine">＋ إضافة للأوردر</button><div id="cartBox"></div></div>
    <div class="card"><label>سعر التوصيل<input name="delivery" id="delivery" type="number" inputmode="decimal" min="0" step="any" value="0"></label><label>ملاحظات<input name="note"></label></div>
    <button class="btn primary" type="submit">حفظ الأوردر وخصم من المخزن</button></form>`);
  const s = $('#selProd'); if (s && s.selectedOptions[0]) $('#selPrice').value = s.selectedOptions[0].dataset.price;
  renderCart();
}
function renderCart() {
  const box = $('#cartBox'); if (!box) return;
  const sub = state.cart.reduce((s, i) => s + i.qty * i.price, 0), del = num($('#delivery') && $('#delivery').value);
  box.innerHTML = (state.cart.length ? state.cart.map((c, i) => `<div class="cartline"><span>${qf(c.qty)} × ${esc(c.kind === 'p' ? prod(c.id).name_ar : offer(c.id).name_ar)} <span class="muted">(${money(c.price)})</span></span>
    <span><b>${money(c.qty * c.price)}</b> <button type="button" class="btn sm danger" data-act="rmLine" data-i="${i}">✕</button></span></div>`).join('') : '<div class="muted" style="margin-top:8px">لسه مفيش منتجات مضافة</div>')
    + `<div class="totals"><div class="line"><span>المنتجات</span><span>${money(sub)}</span></div><div class="line"><span>التوصيل</span><span>${money(del)}</span></div><div class="line"><b>الإجمالي</b><b>${money(sub + del)}</b></div></div>`;
}
/* ---------- تعديل الأوردر ---------- */
const eItems = () => state.ecart.map(c => ({ ...c.line, qty: c.qty, price: c.price }));
function editOrderSheet(o) {
  state.eid = o.id;
  state.ecart = o.items.map(i => ({ kind: i.kind, id: i.id, qty: i.qty, price: i.price, line: i }));
  openSheet(`تعديل أوردر #${esc(o.no)}`, `<form data-form="editOrder" data-id="${o.id}" autocomplete="off">
    <div class="card"><h2>بيانات العميل</h2><label>الاسم<input name="name" value="${esc(o.name)}" required></label><label>رقم التليفون<input name="phone" type="tel" inputmode="tel" value="${esc(o.phone || '')}" required></label><label>العنوان<input name="address" value="${esc(o.address || '')}"></label></div>
    <div class="card"><h2>المنتجات</h2><div id="eBox"></div>
      <label>إضافة منتج / عرض<select id="selProd">${optionsHtml()}</select></label>
      <div class="row2"><label>الكمية<input id="selQty" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>سعر الوحدة<input id="selPrice" type="number" inputmode="decimal" min="0" step="any"></label></div>
      <button type="button" class="btn block" data-act="eAdd">＋ إضافة للأوردر</button></div>
    <div class="card"><label>سعر التوصيل<input name="delivery" id="edelivery" type="number" inputmode="decimal" min="0" step="any" value="${o.delivery || 0}"></label><label>ملاحظات<input name="note" value="${esc(o.note || '')}"></label></div>
    <button class="btn primary" type="submit">حفظ التعديل</button></form>`);
  const sel = $('#selProd'); if (sel && sel.selectedOptions[0]) $('#selPrice').value = sel.selectedOptions[0].dataset.price;
  renderEdit();
}
function renderEdit() {
  const box = $('#eBox'); if (!box) return;
  const o = D.orders.find(x => x.id === state.eid) || {}, items = eItems();
  const sub = items.reduce((t, i) => t + i.qty * i.price, 0), del = num($('#edelivery') && $('#edelivery').value), disc = Math.min(o.discount || 0, sub);
  const err = items.length ? planDeduction(items).error : '';
  box.innerHTML = (items.length ? items.map((i, k) => `<div class="cartline"><span>${esc(i.name_ar)}${i.kind === 'o' ? ' (عرض)' : ''} <span class="muted">(${money(i.price)})</span></span>
    <span><button type="button" class="btn sm" data-act="eDec" data-i="${k}">−</button> <b>${qf(i.qty)}</b> <button type="button" class="btn sm" data-act="eInc" data-i="${k}">＋</button> <b>${money(i.qty * i.price)}</b> <button type="button" class="btn sm danger" data-act="eRm" data-i="${k}">✕</button></span></div>`).join('') : '<div class="muted">الأوردر فاضي — أضف منتج</div>')
    + (err ? `<div class="alert amber" style="margin:8px 0 0">⚠️ ${esc(err)}</div>` : '')
    + `<div class="totals"><div class="line"><span>المنتجات</span><span>${money(sub)}</span></div>${disc ? `<div class="line"><span>خصم</span><span>− ${money(disc)}</span></div>` : ''}<div class="line"><span>التوصيل</span><span>${money(del)}</span></div><div class="line"><b>الإجمالي</b><b>${money(sub - disc + del)}</b></div></div>`;
}
async function unprepareOrder(o) {
  const bt = api.batch(); if (o.deducted) opsRestore(bt, o);
  const items = o.items.map(i => ({ kind: i.kind, id: i.id, name_ar: i.name_ar, name_en: i.name_en || '', qty: i.qty, price: i.price, parts: i.parts }));
  bt.update('orders', o.id, clean({ items, status: 'new', deducted: false, prepAt: 0, followDate: '' }));
  try { await bt.commit(); toast('رجع الأوردر لجديد وانرجعت الكميات للمخزن'); } catch (e) { toast('تعذر الحفظ'); }
}
function offerSheet() {
  state.ocart = [];
  openSheet('عرض جديد', `<form data-form="saveOffer" autocomplete="off"><div class="card">
    <label>اسم العرض (عربي)<input name="name_ar" required></label><label>English (اختياري)<input name="name_en" dir="ltr"></label>
    <div class="row2"><label>سعر العرض<input name="price" type="number" inputmode="decimal" min="0" step="any" required></label><label>ينتهي في (اختياري)<input name="until" type="date"></label></div></div>
    <div class="card"><h2>محتويات العرض</h2><label>المنتج<select id="oProd">${D.products.map(p => `<option value="${p.id}">${esc(p.name_ar)}</option>`).join('')}</select></label>
    <label>الكمية<input id="oQty" type="number" min="1" step="any" value="1"></label>
    <button type="button" class="btn block" data-act="addOfferItem">＋ إضافة للعرض</button><div id="oBox"></div></div>
    <button class="btn primary" type="submit">حفظ العرض</button></form>`);
  renderOfferItems();
}
function renderOfferItems() {
  const b = $('#oBox'); if (!b) return;
  const normal = state.ocart.reduce((s, i) => s + i.qty * ((prod(i.pid) || {}).sell || 0), 0);
  b.innerHTML = state.ocart.map((i, k) => `<div class="cartline"><span>${qf(i.qty)} × ${esc(i.name_ar)}</span><button type="button" class="btn sm danger" data-act="rmOfferItem" data-i="${k}">✕</button></div>`).join('')
    + (state.ocart.length ? `<p class="hint">مجموع أسعارهم العادية: ${money(normal)}</p>` : '');
}

/* ---------- الإجراءات ---------- */
const actions = {
  tab: d => go(d.tab), back: () => go('more'), closeSheet,
  confirmPick: d => { const f = window.__confirm[+d.i]; closeSheet(); if (f) f(); },
  stockFilter: d => { state.stockFilter = d.f; refresh(); }, salesFilter: d => { state.salesFilter = d.f; refresh(); },
  period: d => { state.usagePeriod = +d.v; refresh(); }, zoneGov: d => { state.zoneGov = d.g; const s = $('[data-form=addZone] [name=gov]'); if (s) s.value = d.g; refresh(); },

  prepare: d => {
    const o = D.orders.find(x => x.id === d.id);
    if (o && o.payMethod && o.payMethod !== 'cod' && o.payStatus === 'pending') {
      confirmSheet('التحويل لسه مش مؤكد', 'العميل اختار الدفع بالتحويل وأنت لسه ما أكدتش وصول الفلوس.', [
        { label: 'وصل التحويل — جهّز الأوردر', cls: 'primary', fn: () => api.update('orders', o.id, { payStatus: 'confirmed', paidAt: Date.now() }).then(() => prepareOrder(o.id)) },
        { label: 'جهّز بدون تأكيد', fn: () => prepareOrder(o.id) }]);
    } else prepareOrder(d.id);
  },
  payOk: d => api.update('orders', d.id, { payStatus: 'confirmed', paidAt: Date.now() }).then(() => toast('✔ تم تأكيد وصول التحويل')).catch(() => toast('تعذر الحفظ')),
  payNo: d => api.update('orders', d.id, { payStatus: 'failed' }).then(() => toast('تم تسجيل: التحويل لم يصل')).catch(() => toast('تعذر الحفظ')),
  showImg: d => { const o = D.orders.find(x => x.id === d.id); if (o && o.payProof) openSheet('إثبات التحويل', `<img class="pimg" src="${o.payProof}" alt="">`); },
  showProd: d => { const p = prod(d.id); if (p && p.img) openSheet(p.name_ar, `<img class="pimg" src="${p.img}" alt="">`); },
  repPeriod: d => { state.repPeriod = +d.v; refresh(); },
  delReview: d => confirmSheet('حذف التقييم', 'متأكد؟', [{ label: 'حذف', cls: 'danger', fn: () => api.del('reviews', d.id) }]),
  scanAdd: async () => { const c = await scanCode(); if (!c) return; const f = $('[data-form=addStock]'); if (!f) return; f.barcode.value = latin(c).trim(); if (!fillByBarcode(f, c)) toast('باركود جديد — كمّل بيانات المنتج'); },
  scanEdit: async () => { const c = await scanCode(); const el = $('[data-form=editProduct] [name=barcode]'); if (c && el) el.value = latin(c).trim(); },
  countScan: countFlow,
  countNext: (d, el) => forms.countSave(el.closest('form'), true),
  rmEditPhoto: () => { state.editPhoto = ''; showPrev('#editPrev', ''); },

  reject: d => { const o = D.orders.find(x => x.id === d.id); openSheet('رفض الطلب', `<p class="muted">#${esc(o.no)} — ${esc(o.name)}</p><form data-form="reject" data-id="${o.id}"><label>سبب الرفض (اختياري)<input name="reason" placeholder="مثال: المنتج غير متاح"></label><button class="btn danger block" type="submit">تأكيد الرفض</button></form>`); },
  deliver: d => deliverOrder(d.id),
  editOrder: d => { const o = D.orders.find(x => x.id === d.id); if (o && o.status === 'new') editOrderSheet(o); else toast('الأوردر مش جديد — استخدم «رجوع لجديد» الأول'); },
  unprepare: d => { const o = D.orders.find(x => x.id === d.id); if (!o) return; confirmSheet('رجوع الأوردر لجديد', `أوردر #${esc(o.no)} هيرجع «جديد» وتترجع الكميات للمخزن، وبعد التعديل جهّزه تاني.`, [{ label: 'رجّعه لجديد', cls: 'primary', fn: () => unprepareOrder(o) }]); },
  eInc: d => { const c = state.ecart[+d.i]; if (c) { c.qty += 1; renderEdit(); } },
  eDec: d => { const c = state.ecart[+d.i]; if (c && c.qty > 1) { c.qty -= 1; renderEdit(); } else toast('للحذف استخدم ✕'); },
  eRm: d => { state.ecart.splice(+d.i, 1); renderEdit(); },
  eAdd: () => {
    const [kind, id] = $('#selProd').value.split(':'), qty = num($('#selQty').value), price = num($('#selPrice').value);
    if (!id || qty <= 0) return toast('اكتب كمية صحيحة');
    const have = kind === 'p' ? availQty(id) : offerAvail(offer(id));
    const already = state.ecart.filter(c => c.kind === kind && c.id === id).reduce((t, c) => t + c.qty, 0);
    if (already + qty > have + 1e-9) return toast(`المتاح ${qf(have)} بس`);
    const ex = state.ecart.find(c => c.kind === kind && c.id === id && c.price === price);
    if (ex) ex.qty += qty; else state.ecart.push({ kind, id, qty, price, line: mkLine(kind, id, qty, price) });
    $('#selQty').value = 1; renderEdit();
  },
  delOrder: d => {
    const o = D.orders.find(x => x.id === d.id);
    const btns = o.deducted ? [{ label: 'إزالة وإرجاع الكميات للمخزن', cls: 'primary', fn: () => removeOrder(o, true) }, { label: 'إزالة بدون إرجاع', cls: 'danger', fn: () => removeOrder(o, false) }] : [{ label: 'إزالة الأوردر', cls: 'danger', fn: () => removeOrder(o, false) }];
    confirmSheet('إزالة الأوردر', `أوردر #${esc(o.no)} للعميل ${esc(o.name)}.${o.deducted ? ' تحب الكميات ترجع للمخزن؟' : ''}`, btns);
  },
  newOrder: orderSheet,
  addLine: () => {
    const [kind, id] = $('#selProd').value.split(':'), qty = num($('#selQty').value), price = num($('#selPrice').value);
    if (!id || qty <= 0) return toast('اكتب كمية صحيحة');
    const have = kind === 'p' ? availQty(id) : offerAvail(offer(id));
    const already = state.cart.filter(c => c.kind === kind && c.id === id).reduce((s, c) => s + c.qty, 0);
    if (already + qty > have + 1e-9) return toast(`المتاح ${qf(have)} بس`);
    const ex = state.cart.find(c => c.kind === kind && c.id === id && c.price === price);
    if (ex) ex.qty += qty; else state.cart.push({ kind, id, qty, price });
    $('#selQty').value = 1; renderCart();
  },
  rmLine: d => { state.cart.splice(+d.i, 1); renderCart(); },

  editProduct: d => {
    const p = prod(d.id); state.editPhoto = undefined;
    openSheet('تعديل المنتج', `<form data-form="editProduct" data-id="${p.id}">
      <label>الاسم الأساسي (عربي)<input name="group" value="${esc(p.group || p.name_ar)}" required></label><label>English<input name="group_en" dir="ltr" value="${esc(p.group_en || '')}"></label>
      <div class="row2"><label>الحجم / الوزن<input name="size" list="slist" value="${esc(p.size || '')}"></label>
      <label>الباركود<span style="display:flex;gap:6px"><input name="barcode" dir="ltr" value="${esc(p.barcode || '')}">${plug('BarcodeScanner') ? '<button type="button" class="btn" data-act="scanEdit">📷</button>' : ''}</span></label></div>
      <div class="row2"><label>النوع<select name="pet">${Object.entries(PET).map(([k, v]) => `<option value="${k}" ${p.pet === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>القسم<select name="category">${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${p.category === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <label>سعر البيع<input name="sell" type="number" inputmode="decimal" step="any" min="0" value="${p.sell}" required></label>
      <label>حد التنبيه للكمية<input name="minStock" type="number" step="any" min="0" value="${p.minStock ?? CFG.lowStock}"></label>
      <label>الظهور للعملاء<select name="active"><option value="1" ${p.active !== false ? 'selected' : ''}>ظاهر</option><option value="0" ${p.active === false ? 'selected' : ''}>مخفي</option></select></label>
      <label>تغيير الصورة<input type="file" id="editPhoto" accept="image/*"></label>
      <div id="editPrev" class="photo-prev">${p.img ? `<img class="thumb" src="${p.img}" alt=""><span class="muted">الصورة الحالية</span>` : ''}</div>
      ${p.img ? '<button type="button" class="btn sm danger" style="margin-bottom:10px" data-act="rmEditPhoto">حذف الصورة</button>' : ''}
      <button class="btn primary" type="submit">حفظ</button></form>`);
  },
  delProduct: d => {
    const p = prod(d.id);
    confirmSheet('حذف المنتج', `هيتم حذف «${esc(p.name_ar)}» وكل دفعاته من المخزن.`, [{ label: 'حذف نهائي', cls: 'danger', fn: async () => {
      const bt = api.batch(); bt.del('products', p.id); batchesOf(p.id).forEach(b => bt.del('batches', b.id));
      try { await bt.commit(); toast('تم الحذف'); } catch (e) { toast('تعذر الحذف'); } } }]);
  },
  adjBatch: d => { const b = batch(d.id); openSheet('جرد الدفعة', `<p class="muted">${esc((prod(b.pid) || {}).name_ar)} — ${b.expiry ? 'صلاحية ' + fmtDate(b.expiry) : 'بدون صلاحية'}</p><form data-form="adjBatch" data-id="${b.id}"><label>الكمية الفعلية الموجودة<input name="qty" type="number" inputmode="decimal" step="any" min="0" value="${b.qty}" required></label><button class="btn primary" type="submit">تحديث الكمية</button></form>`); },
  delBatch: d => { const b = batch(d.id); confirmSheet('حذف الدفعة', `حذف ${qf(b.qty)} قطعة من «${esc((prod(b.pid) || {}).name_ar)}»؟`, [{ label: 'حذف الدفعة', cls: 'danger', fn: () => api.del('batches', b.id).then(() => toast('تم الحذف')).catch(() => toast('تعذر الحذف')) }]); },

  doneFollow: d => { const o = D.orders.find(x => x.id === d.id); openSheet('تمت المتابعة', `<p class="muted">${esc(o.name)} — أوردر #${esc(o.no)}</p><form data-form="doneFollow" data-id="${o.id}"><label>ملاحظة عن رد العميل (اختياري)<input name="note"></label><button class="btn primary" type="submit">تسجيل</button></form>`); },
  snooze: d => api.update('orders', d.id, { followDate: addDays(today(), 3) }).then(() => toast('اتأجلت ٣ أيام')),

  seedZones: () => openSheet('مناطق جاهزة', `<form data-form="seedZones"><p class="muted">هتتضاف مناطق القاهرة والجيزة الشائعة (اللي مش موجودة بس). اكتب سعر توصيل مبدئي وعدّل كل منطقة بعدين.</p>
    <label>سعر التوصيل المبدئي<input name="fee" type="number" inputmode="decimal" min="0" step="any" value="50" required></label><button class="btn primary" type="submit">إضافة</button></form>`),
  editZone: d => { const z = D.zones.find(x => x.id === d.id); openSheet('تعديل سعر التوصيل', `<p>${esc(z.name_ar)}</p><form data-form="editZone" data-id="${z.id}"><label>السعر<input name="fee" type="number" inputmode="decimal" min="0" step="any" value="${z.fee}" required></label><button class="btn primary" type="submit">حفظ</button></form>`); },
  delZone: d => { const z = D.zones.find(x => x.id === d.id); confirmSheet('حذف المنطقة', esc(z.name_ar), [{ label: 'حذف', cls: 'danger', fn: () => api.del('zones', z.id) }]); },

  newOffer: offerSheet,
  addOfferItem: () => {
    const pid = $('#oProd').value, qty = num($('#oQty').value), p = prod(pid); if (!p || qty <= 0) return;
    const ex = state.ocart.find(i => i.pid === pid); if (ex) ex.qty += qty; else state.ocart.push({ pid, qty, name_ar: p.name_ar, name_en: p.name_en || '' });
    renderOfferItems();
  },
  rmOfferItem: d => { state.ocart.splice(+d.i, 1); renderOfferItems(); },
  toggleOffer: d => { const o = offer(d.id); api.update('offers', o.id, { active: o.active === false }); },
  delOffer: d => confirmSheet('حذف العرض', 'متأكد؟', [{ label: 'حذف', cls: 'danger', fn: () => api.del('offers', d.id) }]),
  newCoupon: () => openSheet('كوبون خصم', `<form data-form="saveCoupon" autocomplete="off"><label>الكود (حروف إنجليزي/أرقام)<input name="code" dir="ltr" required style="text-transform:uppercase"></label>
    <div class="row2"><label>النوع<select name="type"><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></label><label>القيمة<input name="value" type="number" inputmode="decimal" min="0" step="any" required></label></div>
    <div class="row2"><label>حد أدنى للطلب<input name="min" type="number" inputmode="decimal" min="0" step="any" value="0"></label><label>ينتهي في<input name="until" type="date"></label></div>
    <button class="btn primary" type="submit">حفظ الكوبون</button></form>`),
  toggleCoupon: d => { const c = D.coupons.find(x => x.id === d.id); api.update('coupons', c.id, { active: c.active === false }); },
  delCoupon: d => confirmSheet('حذف الكوبون', esc(d.id), [{ label: 'حذف', cls: 'danger', fn: () => api.del('coupons', d.id) }]),
  toggleStaff: d => { const s = D.staff.find(x => x.id === d.id); api.update('staff', s.id, { active: s.active === false }); },

  copyTopic: () => { try { navigator.clipboard.writeText(CFG.ntfyTopic); toast('تم النسخ'); } catch (e) { toast('اضغط على الخانة وانسخ يدويًا'); } },
  testNtfy: async () => toast((await ntfy('🔔 تجربة', 'لو سمعت الصوت يبقى الإشعار شغال تمام')) ? 'اتبعت — راجع تطبيق ntfy' + (ntfyErr ? ' [' + ntfyErr + ']' : '') : 'تعذر الإرسال: ' + ntfyErr),
  notifPerm: async () => { await ensurePerm(); await syncNotifications(); toast('تم طلب إذن الإشعارات'); },
  chPass: () => openSheet('تغيير الرقم السري', `<form data-form="chPass"><label>الرقم السري الجديد<input name="pass" type="password" minlength="6" required></label><button class="btn primary" type="submit">حفظ</button></form>`),
  logout: () => confirmSheet('تسجيل خروج', 'تسجيل الخروج من الحساب؟', [{ label: 'خروج', cls: 'danger', fn: () => { stopApp(); ME = null; api.signOut(); } }]),
  exportCsv: () => {
    const rows = [['رقم', 'التاريخ', 'الحالة', 'الاسم', 'التليفون', 'المحافظة', 'المنطقة', 'العنوان', 'المنتجات', 'التوصيل', 'الخصم', 'الإجمالي']];
    D.orders.forEach(o => rows.push([o.no, o.date, STATUS[o.status], o.name, o.phone, o.gov_ar || '', o.area_ar || '', o.address, orderSummary(o), o.delivery, o.discount || 0, o.total]));
    saveFile(`orders-${today()}.csv`, '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
  }
};

/* ---------- الفورمات ---------- */
const forms = {
  login: async f => {
    const v = Object.fromEntries(new FormData(f));
    try { await api.signIn(userEmail(v.name, 's'), v.pass); } catch (e) { showLogin(ERR[authErrorKey(e)]); }
  },
  setup: async f => {
    const v = Object.fromEntries(new FormData(f));
    if (v.pass !== v.pass2) return toast('الرقم السري مش متطابق');
    booting = true;
    try {
      const uid = await api.signUp(userEmail(v.name, 's'), v.pass);
      const bt = api.batch(), t = Date.now();
      const topic = 'makhzani-' + sha256hex(uid + t + Math.random()).slice(0, 14);
      bt.set('staff', uid, { name: v.name.trim(), role: 'owner', active: true, createdAt: t });
      bt.set('meta', 'owner', { uid });
      bt.set('meta', 'config', { ntfyTopic: topic, followDays: 10, expiryDays: 30, lowStock: 5 });
      await bt.commit();
      booting = false; await boot(uid);
    } catch (e) { booting = false; showLogin(ERR[authErrorKey(e)] || 'تعذر الإنشاء'); }
  },
  addStock: async f => {
    const v = Object.fromEntries(new FormData(f)), group = v.group.trim(), size = v.size.trim(), qty = num(v.qty), buy = num(v.buy), sell = num(v.sell), barcode = latin(v.barcode).trim(), genv = v.group_en.trim();
    if (!group || qty <= 0) return toast('اكتب الاسم وكمية أكبر من صفر');
    const p = D.products.find(x => sameProduct(x, group, size));
    const dup = barcode && D.products.find(x => x.barcode === barcode && x !== p); if (dup) return toast(`الباركود ده مسجّل لمنتج «${dup.name_ar}»`);
    const bt = api.batch(), full = fullName(group, size), en = genv ? fullName(genv, size) : ''; let pid;
    if (p) { pid = p.id; bt.update('products', pid, clean({ sell, pet: v.pet, category: v.category, ...(genv ? { group_en: genv, name_en: en } : {}), ...(barcode ? { barcode } : {}), ...(state.photo ? { img: state.photo } : {}) })); }
    else { pid = api.newId('products'); bt.set('products', pid, clean({ group, group_en: genv, size, name_ar: full, name_en: en, barcode, img: state.photo || groupImg(group) || '', pet: v.pet, category: v.category, sell, minStock: CFG.lowStock, active: true, stock: v.expiry && v.expiry < today() ? 0 : qty, createdAt: Date.now() })); }
    bt.set('batches', api.newId('batches'), { pid, qty, initQty: qty, buy, expiry: v.expiry || '', addedAt: today() });
    try { await bt.commit(); state.photo = null; toast(sell < buy ? '✔ تم الحفظ — تنبيه: البيع أقل من الشراء!' : '✔ تم الحفظ في المخزن'); render(); } catch (e) { toast('تعذر الحفظ — الصورة كبيرة أو مفيش إنترنت'); }
  },
  editProduct: async f => {
    const v = Object.fromEntries(new FormData(f)), p = prod(f.dataset.id), group = v.group.trim() || p.group || p.name_ar, size = v.size.trim(), barcode = latin(v.barcode).trim(), genv = v.group_en.trim();
    const dup = barcode && D.products.find(x => x.barcode === barcode && x.id !== p.id); if (dup) return toast(`الباركود ده مسجّل لمنتج «${dup.name_ar}»`);
    const upd = { group, group_en: genv, size, name_ar: fullName(group, size), name_en: genv ? fullName(genv, size) : '', barcode, pet: v.pet, category: v.category, sell: num(v.sell), minStock: num(v.minStock), active: v.active === '1' };
    if (state.editPhoto !== undefined) upd.img = state.editPhoto;
    try { await api.update('products', p.id, upd); closeSheet(); toast('تم التعديل'); } catch (e) { toast('تعذر الحفظ'); }
  },
  payset: async f => {
    const v = Object.fromEntries(new FormData(f));
    try { await api.update('meta', 'config', { payCod: v.payCod === '1', payVodafone: latin(v.payVodafone).trim(), payInstapay: v.payInstapay.trim(), payInstapayLink: v.payInstapayLink.trim(), payOtherLabel: v.payOtherLabel.trim(), payOther: latin(v.payOther).trim() }); toast('تم حفظ طرق الدفع'); } catch (e) { toast('تعذر الحفظ'); }
  },
  countSave: async (f, next) => {
    const bt = api.batch(); let n = 0;
    batchesOf(f.dataset.id).forEach(b => { const el = f.elements['b_' + b.id]; if (!el) return; const q = num(el.value); if (Math.abs(q - b.qty) > 1e-9) n++; bt.update('batches', b.id, { qty: q, countedAt: today() }); });
    try { await bt.commit(); closeSheet(); toast(n ? `✔ تم الجرد وتعديل ${n} دفعة` : '✔ تم الجرد — الكميات مطابقة'); if (next === true) countFlow(); } catch (e) { toast('تعذر الحفظ'); }
  },
  manualCode: f => { const c = new FormData(f).get('code').trim(); closeSheet(); const r = scanResolve; scanResolve = null; if (r) r(c || null); },
  adjBatch: async f => { try { await api.update('batches', f.dataset.id, { qty: num(new FormData(f).get('qty')) }); closeSheet(); toast('تم تحديث الكمية'); } catch (e) { toast('تعذر الحفظ'); } },
  manualOrder: f => {
    if (!state.cart.length) return toast('أضف منتج واحد على الأقل');
    const v = Object.fromEntries(new FormData(f)); const ar = $('#marea'); if (ar && ar.selectedOptions[0] && ar.value) v.areaName = ar.selectedOptions[0].textContent;
    createManualOrder(v);
  },
  editOrder: async f => {
    const o = D.orders.find(x => x.id === f.dataset.id);
    if (!o || o.status !== 'new') { closeSheet(); return toast('حالة الأوردر اتغيّرت — مش ممكن تعدّله'); }
    if (!state.ecart.length) return toast('لازم منتج واحد على الأقل — لو عايز تلغيه استخدم «رفض»');
    const v = Object.fromEntries(new FormData(f)), items = eItems(), subtotal = items.reduce((t, i) => t + i.qty * i.price, 0), delivery = num(v.delivery), discount = Math.min(o.discount || 0, subtotal);
    try {
      await api.update('orders', o.id, clean({ items, subtotal, discount, delivery, total: subtotal - discount + delivery, name: v.name.trim(), phone: v.phone.trim(), address: (v.address || '').trim(), note: (v.note || '').trim(), editedAt: Date.now(), editedBy: ME.name }));
      closeSheet(); toast('✔ تم تعديل الأوردر — ابعت للعميل واتساب بالتعديل');
    } catch (e) { toast('تعذر الحفظ'); }
  },
  reject: f => { closeSheet(); rejectOrder(f.dataset.id, new FormData(f).get('reason').trim()); },
  doneFollow: async f => { try { await api.update('orders', f.dataset.id, { followDone: true, followNote: (new FormData(f).get('note') || '').trim() }); closeSheet(); toast('تم تسجيل المتابعة ✅'); } catch (e) { toast('تعذر الحفظ'); } },
  addZone: async f => { const v = Object.fromEntries(new FormData(f)); try { await api.set('zones', api.newId('zones'), { gov: v.gov, name_ar: v.name_ar.trim(), name_en: v.name_en.trim(), fee: num(v.fee) }); state.zoneGov = v.gov; f.reset(); toast('تمت الإضافة'); refresh(); } catch (e) { toast('تعذر الحفظ'); } },
  seedZones: async f => {
    const fee = num(new FormData(f).get('fee')), bt = api.batch(); let n = 0;
    for (const g in SEED_AREAS) SEED_AREAS[g].forEach(([ar, en]) => { if (!D.zones.some(z => z.gov === g && z.name_ar === ar)) { bt.set('zones', api.newId('zones'), { gov: g, name_ar: ar, name_en: en, fee }); n++; } });
    try { if (n) await bt.commit(); closeSheet(); toast(n ? `تمت إضافة ${n} منطقة` : 'كلها موجودة'); } catch (e) { toast('تعذر الحفظ'); }
  },
  editZone: async f => { try { await api.update('zones', f.dataset.id, { fee: num(new FormData(f).get('fee')) }); closeSheet(); toast('تم التعديل'); } catch (e) { toast('تعذر الحفظ'); } },
  saveOffer: async f => {
    if (!state.ocart.length) return toast('أضف منتجات للعرض');
    const v = Object.fromEntries(new FormData(f));
    try { await api.set('offers', api.newId('offers'), clean({ name_ar: v.name_ar.trim(), name_en: v.name_en.trim(), price: num(v.price), until: v.until || '', active: true, items: state.ocart, createdAt: Date.now() })); closeSheet(); toast('تم حفظ العرض'); } catch (e) { toast('تعذر الحفظ'); }
  },
  saveCoupon: async f => {
    const v = Object.fromEntries(new FormData(f)), code = v.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return toast('الكود لازم حروف إنجليزي أو أرقام');
    try { await api.set('coupons', code, { code, type: v.type, value: num(v.value), min: num(v.min), until: v.until || '', active: true }); closeSheet(); toast('تم حفظ الكوبون'); } catch (e) { toast('تعذر الحفظ'); }
  },
  addStaff: async f => {
    const v = Object.fromEntries(new FormData(f)), name = v.name.trim();
    if (D.staff.some(s => normName(s.name) === normName(name))) return toast('الاسم ده موجود');
    try { const uid = await api.createOther(userEmail(name, 's'), v.pass); await api.set('staff', uid, { name, role: 'staff', active: true, createdAt: Date.now() }); f.reset(); toast('✔ تمت إضافة المساعد'); }
    catch (e) { toast(ERR[authErrorKey(e)] || 'تعذر الإضافة'); }
  },
  settings: async f => { const v = Object.fromEntries(new FormData(f)); try { await api.update('meta', 'config', { followDays: Math.max(1, num(v.followDays)), expiryDays: Math.max(1, num(v.expiryDays)), lowStock: Math.max(0, num(v.lowStock)) }); toast('تم حفظ الإعدادات'); } catch (e) { toast('تعذر الحفظ'); } },
  chPass: async f => { try { await api.changePassword(new FormData(f).get('pass')); closeSheet(); toast('تم تغيير الرقم السري'); } catch (e) { toast('سجّل خروج وادخل تاني ثم أعد المحاولة'); } }
};

async function saveFile(name, text, mime) {
  try {
    const FS = plug('Filesystem'), SH = plug('Share');
    if (FS && SH) { const r = await FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' }); await SH.share({ title: name, url: r.uri }); return; }
    const url = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { toast('تعذر حفظ الملف'); }
}

/* ---------- ربط الأحداث ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (t && actions[t.dataset.act]) { e.preventDefault(); actions[t.dataset.act](t.dataset, t); } else if (e.target.id === 'sheet') closeSheet();
});
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (f && forms[f.dataset.form]) { e.preventDefault(); forms[f.dataset.form](f); } });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { state.q = e.target.value; refresh(); } else if (e.target.id === 'delivery') renderCart(); else if (e.target.id === 'edelivery') renderEdit();
});
document.addEventListener('change', e => {
  if (e.target.id === 'selProd') { const o = e.target.selectedOptions[0]; if (o) $('#selPrice').value = o.dataset.price; }
  else if (e.target.id === 'mgov') {
    $('#marea').innerHTML = '<option value="">—</option>' + D.zones.filter(z => z.gov === e.target.value).map(z => `<option value="${z.id}" data-fee="${z.fee}">${esc(z.name_ar)} (${z.fee})</option>`).join('');
  } else if (e.target.id === 'marea') {
    const o = e.target.selectedOptions[0]; if (o && o.dataset.fee) { $('#delivery').value = o.dataset.fee; renderCart(); }
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'photoIn' || el.id === 'editPhoto') {
    const file = el.files && el.files[0]; if (!file) return;
    try { const url = await compressImage(file, 420, 0.65); if (el.id === 'photoIn') { state.photo = url; showPrev('#photoPrev', url, 'صورة جديدة'); } else { state.editPhoto = url; showPrev('#editPrev', url, 'صورة جديدة'); } }
    catch (x) { toast('تعذر قراءة الصورة'); }
  } else if (el.name === 'group' && el.form && el.form.dataset.form === 'addStock') {
    const p = D.products.find(x => gkey(x) === normName(el.value)), f = el.form;
    if (p) { if (!f.group_en.value) f.group_en.value = p.group_en || ''; f.pet.value = p.pet || 'both'; f.category.value = p.category || 'dry'; if (p.img && !state.photo) showPrev('#photoPrev', p.img, 'صورة المنتج الحالية (هتتنسخ للحجم الجديد)'); }
  } else if (el.name === 'barcode' && el.form && el.form.dataset.form === 'addStock' && el.value.trim()) fillByBarcode(el.form, el.value);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && ME) { refresh(); syncNotifications(); } });

/* ---------- تشغيل ---------- */
if (!api) showLogin();
else api.onAuth(u => { if (!u) { stopApp(); ME = null; showLogin(); } else boot(u.uid); });
