'use strict';
/* تطبيق العميل — Pet Shop (عربي / English) */

const T = {
  ar: {
    app: 'متجر الحيوانات الأليفة', chooseLang: 'اختر اللغة', login: 'تسجيل الدخول', register: 'حساب جديد', name: 'الاسم', phone: 'رقم الموبايل', password: 'الرقم السري', passHint: '6 أحرف أو أرقام على الأقل',
    createAcc: 'إنشاء الحساب', loginBtn: 'دخول', logout: 'تسجيل خروج', haveAcc: 'عندك حساب؟ سجّل دخول', noAcc: 'لسه معندكش حساب؟ أنشئ حساب', nameHint: 'اسمك هو اسم الدخول. لو الاسم مستخدم أضف رقم أو اسمك كامل.',
    err_taken: 'الاسم ده مستخدم، جرّب اسم تاني (مثلاً أضف رقم)', err_badlogin: 'الاسم أو الرقم السري غلط', err_weak: 'الرقم السري لازم 6 أحرف/أرقام على الأقل', err_network: 'مفيش إنترنت', err_toomany: 'محاولات كتير، استنى شوية', err_authoff: 'الخدمة غير مفعّلة، كلّم المتجر', err_other: 'حصل خطأ، حاول تاني', needAll: 'اكمل كل البيانات',
    t_products: 'المنتجات', t_offers: 'العروض', t_cart: 'السلة', t_orders: 'طلباتي', t_account: 'حسابي',
    dog: 'كلاب', cat: 'قطط', c_dry: 'دراي فود', c_wet: 'ويت فود', c_insect: 'أدوية حشرات', c_worm: 'أدوية ديدان', c_acc: 'إكسسوارات',
    search: 'ابحث عن منتج', add: 'أضف للسلة', out: 'نفذ', left: n => `متبقي ${n} فقط`, egp: 'ج.م', noProducts: 'مفيش منتجات في القسم ده دلوقتي', noOffers: 'مفيش عروض دلوقتي', save: n => `وفّر ${n}`, until: 'ينتهي', includes: 'العرض يشمل', soldout: 'العرض غير متاح حاليًا',
    cartEmpty: 'السلة فاضية', subtotal: 'قيمة المنتجات', discount: 'الخصم', delivery: 'التوصيل', total: 'الإجمالي', coupon: 'كود الخصم', couponPh: 'اكتب الكود لو عندك', apply: 'تطبيق', couponOk: 'تم تطبيق الكود ✔', couponBad: 'الكود غير صحيح أو منتهي', couponMin: n => `الكود يتطبق على طلبات من ${n} فما فوق`, couponRemove: 'إزالة',
    gov: 'المحافظة', area: 'المنطقة', chooseGov: 'اختر المحافظة', chooseArea: 'اختر المنطقة', cairo: 'القاهرة', giza: 'الجيزة', address: 'العنوان بالتفصيل', note: 'ملاحظات (اختياري)', placeOrder: 'إتمام الطلب', needArea: 'اختر المحافظة والمنطقة', needFields: 'اكتب الاسم ورقم موبايل صحيح والعنوان', stockShort: 'الكمية المطلوبة غير متاحة', pickAreaFee: 'اختر المنطقة لمعرفة سعر التوصيل', payNote: 'الدفع عند الاستلام',
    placed: 'تم إرسال طلبك ✔ هنراجعه ونأكد معاك', myOrders: 'طلباتي', noOrders: 'لسه معملتش طلبات', order: 'طلب', st_new: 'قيد المراجعة', st_prepared: 'تم التجهيز 🚚', st_delivered: 'تم التسليم ✅', st_rejected: 'مرفوض ❌', reason: 'السبب',
    profile: 'بياناتي', saveBtn: 'حفظ', saved: 'تم الحفظ', language: 'اللغة', loading: 'جاري التحميل…', cfgErr: 'التطبيق لسه متضبطش. كلّم المتجر.',
    pay: 'طريقة الدفع', pay_cod: 'كاش عند الاستلام', pay_vodafone: 'فودافون كاش', pay_instapay: 'إنستا باي', pay_other: 'محفظة أخرى', payTo: 'حوّل على', amountToSend: 'المبلغ المطلوب', copy: 'نسخ', copied: 'تم النسخ ✔', openInsta: 'فتح رابط إنستا باي',
    payRefLbl: 'رقم العملية أو آخر ٤ أرقام من محفظتك', payProofLbl: 'صورة التحويل (اختياري)', needPay: 'اكتب رقم العملية أو ارفع صورة التحويل', ps_pending: 'في انتظار تأكيد التحويل', ps_confirmed: 'تم تأكيد الدفع ✔', ps_failed: 'التحويل لم يصل — كلّم المتجر', ps_cod: 'كاش عند الاستلام',
    rate: 'قيّم', rated: 'عدّل تقييمك', rateTitle: 'قيّم المنتج', yourComment: 'تعليقك (اختياري)', send: 'إرسال', thanks: 'شكرًا على تقييمك ⭐', edited: '✏️ المتجر عدّل الطلب', n_prepared: n => `أوردرك #${n} اتجهز وجاي في الطريق 🚚`, n_delivered: n => `أوردرك #${n} اتسلّم ✅ ممكن تقيّم المنتجات`, n_rejected: n => `للأسف أوردرك #${n} اترفض`, n_edited: n => `المتجر عدّل أوردرك #${n} — راجع التفاصيل`, noReviews: 'لا توجد تقييمات بعد', pickStars: 'اختر عدد النجوم', reviewsTitle: 'تقييمات العملاء', sizeWord: 'الحجم'
  },
  en: {
    app: 'Pet Shop', chooseLang: 'Choose language', login: 'Log in', register: 'Sign up', name: 'Name', phone: 'Mobile number', password: 'Password', passHint: 'At least 6 characters',
    createAcc: 'Create account', loginBtn: 'Log in', logout: 'Log out', haveAcc: 'Have an account? Log in', noAcc: "Don't have an account? Sign up", nameHint: 'Your name is your login. If it is taken, add a number or your full name.',
    err_taken: 'This name is taken, try another (e.g. add a number)', err_badlogin: 'Wrong name or password', err_weak: 'Password must be at least 6 characters', err_network: 'No internet connection', err_toomany: 'Too many attempts, please wait', err_authoff: 'Service is not enabled, contact the shop', err_other: 'Something went wrong, try again', needAll: 'Please fill in all fields',
    t_products: 'Products', t_offers: 'Offers', t_cart: 'Cart', t_orders: 'My orders', t_account: 'Account',
    dog: 'Dogs', cat: 'Cats', c_dry: 'Dry food', c_wet: 'Wet food', c_insect: 'Flea & tick', c_worm: 'Dewormers', c_acc: 'Accessories',
    search: 'Search products', add: 'Add to cart', out: 'Out of stock', left: n => `Only ${n} left`, egp: 'EGP', noProducts: 'No products in this section right now', noOffers: 'No offers right now', save: n => `Save ${n}`, until: 'Ends', includes: 'Bundle includes', soldout: 'Offer unavailable right now',
    cartEmpty: 'Your cart is empty', subtotal: 'Items', discount: 'Discount', delivery: 'Delivery', total: 'Total', coupon: 'Promo code', couponPh: 'Enter code if you have one', apply: 'Apply', couponOk: 'Code applied ✔', couponBad: 'Invalid or expired code', couponMin: n => `Code applies to orders of ${n} or more`, couponRemove: 'Remove',
    gov: 'Governorate', area: 'Area', chooseGov: 'Choose governorate', chooseArea: 'Choose area', cairo: 'Cairo', giza: 'Giza', address: 'Detailed address', note: 'Notes (optional)', placeOrder: 'Place order', needArea: 'Choose governorate and area', needFields: 'Enter your name, a valid mobile number and address', stockShort: 'Requested quantity is not available', pickAreaFee: 'Choose area to see delivery fee', payNote: 'Cash on delivery',
    placed: 'Order sent ✔ We will review and confirm it', myOrders: 'My orders', noOrders: 'No orders yet', order: 'Order', st_new: 'Under review', st_prepared: 'Prepared 🚚', st_delivered: 'Delivered ✅', st_rejected: 'Rejected ❌', reason: 'Reason',
    profile: 'My details', saveBtn: 'Save', saved: 'Saved', language: 'Language', loading: 'Loading…', cfgErr: 'The app is not configured yet. Contact the shop.',
    pay: 'Payment method', pay_cod: 'Cash on delivery', pay_vodafone: 'Vodafone Cash', pay_instapay: 'InstaPay', pay_other: 'Other wallet', payTo: 'Transfer to', amountToSend: 'Amount to send', copy: 'Copy', copied: 'Copied ✔', openInsta: 'Open InstaPay link',
    payRefLbl: 'Transaction number or last 4 digits of your wallet', payProofLbl: 'Transfer screenshot (optional)', needPay: 'Enter the transaction number or upload the transfer screenshot', ps_pending: 'Waiting for transfer confirmation', ps_confirmed: 'Payment confirmed ✔', ps_failed: 'Transfer not received — contact the shop', ps_cod: 'Cash on delivery',
    rate: 'Rate', rated: 'Edit your rating', rateTitle: 'Rate this product', yourComment: 'Your comment (optional)', send: 'Send', thanks: 'Thanks for your rating ⭐', edited: '✏️ Updated by the shop', n_prepared: n => `Order #${n} is prepared and on its way 🚚`, n_delivered: n => `Order #${n} was delivered ✅ You can rate the products`, n_rejected: n => `Sorry, order #${n} was rejected`, n_edited: n => `The shop updated order #${n} — check the details`, noReviews: 'No reviews yet', pickStars: 'Pick a star rating', reviewsTitle: 'Customer reviews', sizeWord: 'Size'
  }
};
const CATS = ['dry', 'wet', 'insect', 'worm', 'acc'];
const ICON = { products: '🛍️', offers: '🏷️', cart: '🛒', orders: '🧾', account: '👤' };
const TABS = ['products', 'offers', 'cart', 'orders', 'account'];

let lang = (() => { try { return localStorage.getItem('lang'); } catch (e) { return null; } })();
const t = (k, ...a) => { const v = (T[lang] || T.ar)[k]; return typeof v === 'function' ? v(...a) : (v ?? k); };
const nm = o => (lang === 'en' && o.name_en) ? o.name_en : o.name_ar;
const zn = z => (lang === 'en' && z.name_en) ? z.name_en : z.name_ar;
const money = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US') + ' ' + t('egp');
const fmtDT = ms => new Date(ms).toLocaleString(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtD = s => s ? new Date(s + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const D = { products: [], offers: [], zones: [], orders: [], reviews: [], cfg: null };
let ME = null, profile = null, unsubs = [], booting = false;
const state = { sel: {}, pay: 'cod', payProof: '', rv: null, tab: 'products', pet: 'dog', cat: 'dry', q: '', cart: [], coupon: null, gov: '', areaId: '', f: { name: '', phone: '', address: '', note: '', payRef: '' }, authMode: 'login' };
try { state.cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch (e) { state.cart = []; }
const saveCart = () => { try { localStorage.setItem('cart', JSON.stringify(state.cart)); } catch (e) { /* ignore */ } };

const prod = id => D.products.find(p => p.id === id);
const offer = id => D.offers.find(o => o.id === id);
const offerValid = o => o.active !== false && (!o.until || o.until >= today());
const offerAvail = o => Math.min(...o.items.map(i => { const p = prod(i.pid); return p && p.active !== false ? Math.floor((p.stock || 0) / i.qty) : 0; }));
const stockOf = p => Math.max(0, p.stock || 0);
const gkey = p => normName(p.group || p.name_ar);
const gname = p => (lang === 'en' && p.group_en) ? p.group_en : (p.group || p.name_ar);
const sizeLabel = sz => { if (!sz) return ''; if (lang !== 'en') return sz; return latin(sz).replace(/كيلو ?جرام|كيلوجرام|كيلو|كجم/g, 'kg').replace(/جرام|جم/g, 'g').replace(/مللي|مل/g, 'ml').replace(/لتر/g, 'L').replace(/قطعة|حبة/g, 'pc'); };
const ratingOf = k => { const r = D.reviews.filter(x => x.g === k); return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.stars, 0) / r.length : 0 }; };
function groupsOf(list) {
  const m = new Map(); list.forEach(p => { const k = gkey(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
  const num0 = x => parseFloat(latin(x.size || '')) || 0;
  return [...m.entries()].map(([k, ps]) => ({ k, ps: ps.sort((a, b) => num0(a) - num0(b) || (a.size || '').localeCompare(b.size || '')) }));
}
const payMethods = () => { const c = D.cfg || {}, m = []; if (c.payCod !== false) m.push('cod'); if (c.payVodafone) m.push('vodafone'); if (c.payInstapay || c.payInstapayLink) m.push('instapay'); if (c.payOther) m.push('other'); return m.length ? m : ['cod']; };
const payLabel = m => m === 'other' ? ((D.cfg && D.cfg.payOtherLabel) || t('pay_other')) : t('pay_' + m);
const payNumber = m => { const c = D.cfg || {}; return m === 'vodafone' ? c.payVodafone : m === 'instapay' ? c.payInstapay : m === 'other' ? c.payOther : ''; };

function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = t('app'); UI.close = lang === 'en' ? 'Close ✕' : 'إغلاق ✕'; UI.cancel = lang === 'en' ? 'Cancel' : 'إلغاء';
  const b = $('#langBtn'); if (b) b.textContent = lang === 'en' ? 'عربي' : 'EN';
}
function setLang(l) { lang = l; try { localStorage.setItem('lang', l); } catch (e) { /* ignore */ } applyLang(); }
function show(id) { ['auth', 'appRoot'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); }

/* ---------- السلة ---------- */
function cartLines() {
  const out = [];
  state.cart.forEach(c => {
    if (c.k === 'p') { const p = prod(c.id); if (p && p.active !== false) out.push({ k: 'p', id: c.id, qty: c.qty, item: p, price: p.sell, avail: stockOf(p), parts: [{ pid: p.id, qty: 1 }] }); }
    else { const o = offer(c.id); if (o && offerValid(o)) out.push({ k: 'o', id: c.id, qty: c.qty, item: o, price: o.price, avail: offerAvail(o), parts: o.items.map(i => ({ pid: i.pid, qty: i.qty })) }); }
  });
  return out;
}
function normalizeCart() {
  if (!D.products.length) return;
  const lines = cartLines(), next = [];
  lines.forEach(l => { const q = Math.min(l.qty, l.avail); if (q > 0) next.push({ k: l.k, id: l.id, qty: q }); });
  if (JSON.stringify(next) !== JSON.stringify(state.cart)) { state.cart = next; saveCart(); }
}
const cartCount = () => state.cart.reduce((s, c) => s + c.qty, 0);
const qtyIn = (k, id) => (state.cart.find(c => c.k === k && c.id === id) || {}).qty || 0;
function setQty(k, id, q) {
  const i = state.cart.findIndex(c => c.k === k && c.id === id);
  const max = k === 'p' ? stockOf(prod(id)) : offerAvail(offer(id));
  q = Math.min(q, max);
  if (q <= 0) { if (i >= 0) state.cart.splice(i, 1); } else if (i >= 0) state.cart[i].qty = q; else state.cart.push({ k, id, qty: q });
  saveCart(); refresh();
}
function couponDiscount(sub) {
  const c = state.coupon; if (!c || sub < (c.min || 0)) return 0;
  return c.type === 'percent' ? Math.round(sub * c.value) / 100 : Math.min(c.value, sub);
}
const zoneNow = () => D.zones.find(z => z.id === state.areaId);
function totals() {
  const lines = cartLines(), sub = lines.reduce((s, l) => s + l.qty * l.price, 0), disc = couponDiscount(sub), z = zoneNow();
  return { lines, sub, disc, fee: z ? z.fee : null, total: Math.max(0, sub - disc) + (z ? z.fee : 0) };
}

async function applyCoupon() {
  const code = ($('#couponIn').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!code) return;
  try {
    const c = await api.get('coupons', code), sub = totals().sub;
    if (!c || c.active === false || (c.until && c.until < today())) { state.coupon = null; refresh(); return toast(t('couponBad')); }
    if (sub < (c.min || 0)) { state.coupon = null; refresh(); return toast(t('couponMin', money(c.min))); }
    state.coupon = c; refresh(); toast(t('couponOk'));
  } catch (e) { toast(t('couponBad')); }
}

async function placeOrder() {
  const T0 = totals(), f = state.f, z = zoneNow();
  if (!T0.lines.length) return toast(t('cartEmpty'));
  if (!f.name.trim() || latin(f.phone).replace(/\D/g, '').length < 10 || !f.address.trim()) return toast(t('needFields'));
  if (!state.gov || !z) return toast(t('needArea'));
  if (T0.lines.some(l => l.qty > l.avail)) return toast(t('stockShort'));
  if (!payMethods().includes(state.pay)) state.pay = payMethods()[0];
  if (state.pay !== 'cod' && !f.payRef.trim() && !state.payProof) return toast(t('needPay'));
  const btn = $('#placeBtn'); if (btn) btn.disabled = true;
  const id = api.newId('orders');
  const o = clean({ uid: ME.uid, no: orderNo(), name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim(), note: f.note.trim(),
    gov: state.gov, gov_ar: state.gov === 'cairo' ? 'القاهرة' : 'الجيزة', area_id: z.id, area_ar: z.name_ar, area_en: z.name_en || '',
    items: T0.lines.map(l => ({ kind: l.k, id: l.id, name_ar: l.item.name_ar, name_en: l.item.name_en || '', qty: l.qty, price: l.price, parts: l.parts })),
    subtotal: T0.sub, discount: T0.disc, coupon: T0.disc ? state.coupon.code : '', delivery: z.fee, total: T0.total,
    status: 'new', source: 'app', deducted: false, payMethod: state.pay, payStatus: state.pay === 'cod' ? 'cod' : 'pending', payRef: state.pay === 'cod' ? '' : f.payRef.trim(), payProof: state.pay === 'cod' ? '' : state.payProof, payLabel: payLabel(state.pay), createdAt: Date.now(), date: today(), lang, followDone: false, followDate: '', followNote: '' });
  try {
    await api.set('orders', id, o);
    api.set('customers', ME.uid, { name: o.name, phone: o.phone, address: o.address, createdAt: (profile && profile.createdAt) || Date.now() }).catch(() => {});
    profile = { ...profile, name: o.name, phone: o.phone, address: o.address };
    state.cart = []; state.coupon = null; state.f.note = ''; state.f.payRef = ''; state.payProof = ''; state.pay = 'cod'; saveCart();
    notifyShop(o);
    go('orders'); toast(t('placed'));
  } catch (e) { toast(t('err_network')); if (btn) btn.disabled = false; }
}
async function notifyShop(o) {
  const topic = D.cfg && D.cfg.ntfyTopic; if (!topic) return;
  const title = '🛎️ طلب جديد #' + o.no;
  const message = `${o.name} — ${o.gov_ar} ${o.area_ar}\n${o.items.map(i => `${i.qty}× ${i.name_ar}`).join('، ')}\nالإجمالي ${o.total} ج.م`;
  const url = 'https://ntfy.sh/' + encodeURIComponent(topic) + '?priority=5&tags=shopping_cart&title=' + encodeURIComponent(title);
  try {
    const H = plug('CapacitorHttp');
    if (H && H.request) { const r = await H.request({ url, method: 'POST', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, data: message }); if (r && r.status >= 200 && r.status < 300) return; }
  } catch (e) { /* next */ }
  try { const r = await fetch(url, { method: 'POST', body: message }); if (r.ok) return; } catch (e) { /* next */ }
  try { await fetch(url, { method: 'POST', mode: 'no-cors', body: message }); } catch (e) { /* ignore */ }
}

/* ---------- الدخول ---------- */
function showAuth(msg) {
  show('auth'); if (!lang) return langPicker();
  if (!api) { $('#auth').innerHTML = `<div class="auth"><img class="logoimg" src="logo.png" alt=""><h1>${t('app')}</h1><div class="alert red">${t('cfgErr')}</div></div>`; return; }
  const reg = state.authMode === 'register';
  $('#auth').innerHTML = `<div class="auth"><div style="text-align:end"><button class="chip" data-act="toggleLang">${lang === 'en' ? 'عربي' : 'EN'}</button></div>
    <img class="logoimg" src="logo.png" alt=""><h1>${t('app')}</h1>
    ${msg ? `<div class="alert red">${esc(msg)}</div>` : ''}
    <form class="card" data-form="${reg ? 'register' : 'login'}" autocomplete="on"><h2>${reg ? t('register') : t('login')}</h2>
      <label>${t('name')}<input name="name" required autocomplete="username"></label>
      ${reg ? `<label>${t('phone')}<input name="phone" type="tel" inputmode="tel" required autocomplete="tel"></label>` : ''}
      <label>${t('password')}<input name="pass" type="password" minlength="${reg ? 6 : 1}" required autocomplete="${reg ? 'new-password' : 'current-password'}"></label>
      ${reg ? `<p class="hint">${t('passHint')}<br>${t('nameHint')}</p>` : ''}
      <button class="btn primary" type="submit">${reg ? t('createAcc') : t('loginBtn')}</button></form>
    <button class="btn block" data-act="authMode">${reg ? t('haveAcc') : t('noAcc')}</button></div>`;
}
function langPicker() {
  $('#auth').innerHTML = `<div class="auth"><img class="logoimg" src="logo.png" alt=""><h1>Pet Shop · متجر الحيوانات</h1><p class="muted" style="text-align:center">اختر اللغة · Choose language</p>
    <button class="btn primary" style="margin-bottom:10px;padding:18px" data-act="pickLang" data-l="ar">العربية</button><button class="btn primary" style="padding:18px" data-act="pickLang" data-l="en">English</button></div>`;
}
async function boot(uid) {
  if (booting) return; booting = true;
  try {
    ME = { uid }; profile = await api.get('customers', uid);
    if (!profile) { profile = { name: '', phone: '', address: '', createdAt: Date.now() }; await api.set('customers', uid, profile); }
    state.f = { name: profile.name || '', phone: profile.phone || '', address: profile.address || '', note: '', payRef: '' };
    startApp();
  } catch (e) { showAuth(t('err_network')); } finally { booting = false; }
}
function startApp() {
  show('appRoot'); stopApp(); applyLang();
  const sub = (col, key) => unsubs.push(api.listen(col, l => { D[key] = l; if (key === 'products') normalizeCart(); refresh(); }));
  sub('products', 'products'); sub('offers', 'offers'); sub('zones', 'zones'); sub('reviews', 'reviews');
  unsubs.push(api.listen('orders', l => { D.orders = l; checkOrderChanges(l); refresh(); }, { where: ['uid', ME.uid] }));
  ensureNotifPerm();
  unsubs.push(api.listenDoc('meta', 'config', c => { D.cfg = c; }));
  window.onApiError = () => toast(t('err_network'));
  go('products');
}
/* ---------- إشعارات تغيّر حالة الطلب (محلية) ---------- */
async function ensureNotifPerm() {
  try { const ln = plug('LocalNotifications'); if (ln) { const p = await ln.checkPermissions(); if (p.display !== 'granted') await ln.requestPermissions(); } } catch (e) { /* ignore */ }
}
async function notifyLocal(title, body) {
  toast(body);
  try { const ln = plug('LocalNotifications'); if (ln) await ln.schedule({ notifications: [{ id: Math.floor(Math.random() * 2e9), title, body, schedule: { at: new Date(Date.now() + 400) } }] }); } catch (e) { /* ignore */ }
}
function checkOrderChanges(list) {
  if (!ME) return;
  const key = 'seen_' + ME.uid; let seen = null;
  try { seen = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { /* ignore */ }
  const next = {}, msgs = [];
  list.forEach(o => {
    const sig = o.status + '|' + (o.editedAt || 0); next[o.id] = sig;
    const prev = seen && seen[o.id]; if (prev === undefined || prev === null || prev === sig) return;
    const [ps, pe] = prev.split('|');
    if (o.status !== ps && T.ar['n_' + o.status]) msgs.push(t('n_' + o.status, o.no)); else if (+pe !== (o.editedAt || 0)) msgs.push(t('n_edited', o.no));
  });
  try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) { /* ignore */ }
  msgs.forEach(m => notifyLocal(t('app'), m));
}
function stopApp() { unsubs.forEach(u => { try { u(); } catch (e) { /* ignore */ } }); unsubs = []; D.products = []; D.offers = []; D.zones = []; D.orders = []; D.reviews = []; }

/* ---------- الشاشات ---------- */
const empty = s => `<div class="empty">${s}</div>`;
function stepper(k, id) {
  const q = qtyIn(k, id);
  return q ? `<span class="stepper"><button data-act="dec" data-k="${k}" data-id="${id}">−</button><b>${q}</b><button data-act="inc" data-k="${k}" data-id="${id}">+</button></span>` : `<button class="btn sm" data-act="inc" data-k="${k}" data-id="${id}">🛒 ${t('add')}</button>`;
}
const screens = {
  products: {
    shell: () => `<div class="seg"><button data-act="pet" data-v="dog" class="${state.pet === 'dog' ? 'on' : ''}">🐶 ${t('dog')}</button><button data-act="pet" data-v="cat" class="${state.pet === 'cat' ? 'on' : ''}">🐱 ${t('cat')}</button></div>
      <div class="chips">${CATS.map(c => `<button class="chip ${state.cat === c ? 'on' : ''}" data-act="cat" data-v="${c}">${t('c_' + c)}</button>`).join('')}</div>
      <input id="q" type="search" placeholder="🔍 ${t('search')}" value="${esc(state.q)}" style="margin:0 0 12px">`,
    dyn: () => {
      const q = state.q.trim().toLowerCase();
      const list = D.products.filter(p => p.active !== false && (p.pet === state.pet || p.pet === 'both') && p.category === state.cat && (!q || ((p.name_ar || '') + ' ' + (p.name_en || '') + ' ' + (p.group_en || '')).toLowerCase().includes(q)));
      const gs = groupsOf(list).sort((a, b) => (b.ps.some(p => stockOf(p) > 0)) - (a.ps.some(p => stockOf(p) > 0)) || gname(a.ps[0]).localeCompare(gname(b.ps[0])));
      return gs.map(({ k, ps }) => {
        const sel = ps.find(p => p.id === state.sel[k]) || ps.find(p => stockOf(p) > 0) || ps[0], img = (sel.img ? sel : ps.find(p => p.img) || sel).img, rt = ratingOf(k), st = stockOf(sel);
        return `<div class="card pcard"><div class="pcol">${img ? `<img class="thumb lg" src="${img}" data-act="showImg" data-id="${sel.id}" alt="">` : '<div class="thumb lg ph">🐾</div>'}
          <div class="body"><div class="name">${esc(gname(sel))}</div>
          ${rt.n ? `<a href="#" data-act="reviews" data-k="${esc(k)}">${starsHtml(rt.avg)} <span class="muted">${qf(rt.avg)} (${rt.n})</span></a>` : ''}
          ${ps.length > 1 || sel.size ? `<div class="chips" style="margin:6px 0 0">${ps.map(p => `<button class="chip ${p.id === sel.id ? 'on' : ''}" ${stockOf(p) <= 0 ? 'disabled' : ''} data-act="selSize" data-k="${esc(k)}" data-id="${p.id}">${esc(sizeLabel(p.size) || '—')}</button>`).join('')}</div>` : ''}
          <div class="price" style="margin-top:6px">${money(sel.sell)}</div></div></div>
          <div class="line" style="margin-top:10px">${st > 0 ? (st <= 5 ? `<span class="tag amber">${t('left', st)}</span>` : '<span></span>') : `<span class="tag red">${t('out')}</span>`}${st > 0 ? stepper('p', sel.id) : ''}</div></div>`;
      }).join('') || empty(t('noProducts'));
    }
  },
  offers: {
    shell: () => '',
    dyn: () => {
      const list = D.offers.filter(offerValid).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      return list.map(o => {
        const normal = o.items.reduce((s, i) => s + i.qty * ((prod(i.pid) || {}).sell || 0), 0), av = offerAvail(o);
        return `<div class="card"><div class="line"><h3>${esc(nm(o))}</h3>${normal > o.price ? `<span class="tag green">${t('save', money(normal - o.price))}</span>` : ''}</div>
          <div class="muted">${t('includes')}: ${o.items.map(i => `${qf(i.qty)}× ${esc(nm(i))}`).join(' + ')}</div>
          <div class="line" style="margin-top:8px"><span><b class="price">${money(o.price)}</b> ${normal > o.price ? `<span class="old">${money(normal)}</span>` : ''}</span>${o.until ? `<span class="muted">${t('until')} ${fmtD(o.until)}</span>` : ''}</div>
          <div class="line" style="margin-top:10px">${av > 0 ? '<span></span>' + stepper('o', o.id) : `<span class="tag red">${t('soldout')}</span>`}</div></div>`;
      }).join('') || empty(t('noOffers'));
    }
  },
  cart: {
    shell: () => {
      const govs = ['cairo', 'giza'], zs = D.zones.filter(z => z.gov === state.gov).sort((a, b) => zn(a).localeCompare(zn(b)));
      return `<div id="cartDyn"></div><div class="card"><h2>${t('gov')} / ${t('area')}</h2>
        <div class="row2"><label>${t('gov')}<select id="gov"><option value="">${t('chooseGov')}</option>${govs.map(g => `<option value="${g}" ${state.gov === g ? 'selected' : ''}>${t(g)}</option>`).join('')}</select></label>
        <label>${t('area')}<select id="area"><option value="">${t('chooseArea')}</option>${zs.map(z => `<option value="${z.id}" ${state.areaId === z.id ? 'selected' : ''}>${esc(zn(z))}</option>`).join('')}</select></label></div>
        <label>${t('name')}<input data-f="name" value="${esc(state.f.name)}"></label><label>${t('phone')}<input data-f="phone" type="tel" inputmode="tel" value="${esc(state.f.phone)}"></label>
        <label>${t('address')}<input data-f="address" value="${esc(state.f.address)}"></label><label>${t('note')}<input data-f="note" value="${esc(state.f.note)}"></label></div>
        ${(() => { const ms = payMethods(), m = ms.includes(state.pay) ? state.pay : ms[0], num2 = payNumber(m), c = D.cfg || {};
          return `<div class="card"><h2>${t('pay')}</h2><div class="chips" style="flex-wrap:wrap">${ms.map(x => `<button class="chip ${m === x ? 'on' : ''}" data-act="payMethod" data-v="${x}">${esc(payLabel(x))}</button>`).join('')}</div>
          ${m !== 'cod' ? `<div class="paybox">${t('amountToSend')}: <b id="payAmt"></b><br>${t('payTo')} ${esc(payLabel(m))}: <b>${esc(num2 || '')}</b> ${num2 ? `<button type="button" class="btn sm" data-act="copyPay" data-v="${esc(num2)}">${t('copy')}</button>` : ''}
            ${m === 'instapay' && c.payInstapayLink ? `<div style="margin-top:8px"><a class="btn sm" href="${esc(c.payInstapayLink)}" target="_blank" rel="noopener">${t('openInsta')}</a></div>` : ''}</div>
            <label>${t('payRefLbl')}<input data-f="payRef" value="${esc(state.f.payRef)}"></label>
            <label>${t('payProofLbl')}<input type="file" id="proofIn" accept="image/*"></label><div class="photo-prev">${state.payProof ? `<img class="thumb" src="${state.payProof}" alt="">` : ''}</div>` : ''}</div>`; })()}
        <button class="btn primary" id="placeBtn" data-act="place">${t('placeOrder')}</button>`;
    },
    dyn: () => {
      const T0 = totals();
      if (!T0.lines.length) return empty(t('cartEmpty'));
      return `<div class="card">${T0.lines.map(l => `<div class="cartline"><div><b>${esc(nm(l.item))}</b>${l.k === 'o' ? ' 🏷️' : ''}<div class="muted">${money(l.price)}</div></div>
          <div style="text-align:end"><span class="stepper"><button data-act="dec" data-k="${l.k}" data-id="${l.id}">−</button><b>${l.qty}</b><button data-act="inc" data-k="${l.k}" data-id="${l.id}">+</button></span><div class="muted">${money(l.qty * l.price)}</div></div></div>`).join('')}
        <label style="margin-top:12px">${t('coupon')}<span style="display:flex;gap:8px"><input id="couponIn" dir="ltr" placeholder="${t('couponPh')}" value="${state.coupon ? esc(state.coupon.code) : ''}" style="text-transform:uppercase"><button class="btn" data-act="coupon">${t('apply')}</button></span></label>
        ${state.coupon ? (T0.disc ? `<div class="alert green">${t('couponOk')} <a href="#" data-act="rmCoupon">${t('couponRemove')}</a></div>` : `<div class="alert amber">${t('couponMin', money(state.coupon.min))}</div>`) : ''}
        <div class="totals"><div class="line"><span>${t('subtotal')}</span><span>${money(T0.sub)}</span></div>
          ${T0.disc ? `<div class="line"><span>${t('discount')}</span><span>− ${money(T0.disc)}</span></div>` : ''}
          <div class="line"><span>${t('delivery')}</span><span>${T0.fee === null ? `<span class="muted">${t('pickAreaFee')}</span>` : money(T0.fee)}</span></div>
          <div class="line"><b>${t('total')}</b><b>${money(T0.total)}</b></div></div></div>`;
    }
  },
  orders: {
    shell: () => '',
    dyn: () => {
      const list = [...D.orders].sort((a, b) => b.createdAt - a.createdAt), tag = { new: 'amber', prepared: '', delivered: 'green', rejected: 'red' };
      return list.map(o => `<div class="card"><div class="line"><h3>${t('order')} #${esc(o.no)}</h3><span class="tag ${tag[o.status]}">${t('st_' + o.status)}</span></div>
        <div class="muted">🕒 ${fmtDT(o.createdAt)}${o.editedAt ? ' · ' + t('edited') : ''}</div>
        ${o.items.map(i => `<div class="line muted" style="color:var(--ink)"><span>${qf(i.qty)} × ${esc(nm(i))}</span><span>${money(i.qty * i.price)}</span></div>`).join('')}
        <div class="line muted"><span>${t('delivery')}</span><span>${money(o.delivery)}</span></div>
        ${o.discount ? `<div class="line muted"><span>${t('discount')}</span><span>− ${money(o.discount)}</span></div>` : ''}
        <div class="line"><b>${t('total')}</b><b class="price">${money(o.total)}</b></div>
        <div class="muted" style="margin-top:6px">${(o.payMethod || 'cod') === 'cod' ? '💵 ' + t('pay_cod') : '💳 ' + esc(o.payLabel || t('pay_' + o.payMethod)) + ' — ' + t('ps_' + (o.payStatus || 'pending'))}</div>
        ${o.status === 'delivered' ? o.items.filter(i => i.kind === 'p' && prod(i.id)).map(i => `<button class="btn sm" style="margin:8px 6px 0 0" data-act="rate" data-o="${o.id}" data-p="${i.id}">⭐ ${t(D.reviews.some(r => r.id === ME.uid + '_' + i.id) ? 'rated' : 'rate')} — ${esc(nm(i))}</button>`).join('') : ''}
        ${o.status === 'rejected' && o.rejectReason ? `<div class="alert red" style="margin-top:8px">${t('reason')}: ${esc(o.rejectReason)}</div>` : ''}</div>`).join('') || empty(t('noOrders'));
    }
  },
  account: {
    shell: () => '',
    dyn: () => `<form class="card" data-form="profile"><h2>${t('profile')}</h2>
      <label>${t('name')}<input name="name" value="${esc((profile && profile.name) || '')}" required></label>
      <label>${t('phone')}<input name="phone" type="tel" value="${esc((profile && profile.phone) || '')}"></label>
      <label>${t('address')}<input name="address" value="${esc((profile && profile.address) || '')}"></label>
      <button class="btn primary" type="submit">${t('saveBtn')}</button></form>
      <button class="btn danger block" data-act="logout">${t('logout')}</button>`
  }
};

function render(keep) {
  const s = screens[state.tab];
  $('#title').textContent = t('t_' + state.tab);
  $('#view').innerHTML = s.shell() + (state.tab === 'cart' ? '' : '<div id="dyn"></div>');
  $('#tabs').innerHTML = TABS.map(k => `<button data-act="tab" data-tab="${k}" class="${state.tab === k ? 'on' : ''}"><span>${ICON[k]}</span>${t('t_' + k)}${k === 'cart' ? `<i class="badge ${cartCount() ? '' : 'hidden'}" id="cartBadge">${cartCount()}</i>` : ''}</button>`).join('');
  refresh(); if (!keep) window.scrollTo(0, 0);
}
function refresh() {
  const s = screens[state.tab]; if (!s || !ME) return;
  const target = state.tab === 'cart' ? $('#cartDyn') : $('#dyn');
  if (target) target.innerHTML = s.dyn();
  const pa = $('#payAmt'); if (pa) pa.textContent = money(totals().total);
  const b = $('#cartBadge'); if (b) { b.textContent = cartCount(); b.classList.toggle('hidden', !cartCount()); }
}
function go(tab) { state.tab = tab; state.q = ''; render(); }

/* ---------- الأحداث ---------- */
const actions = {
  closeSheet, confirmPick: d => { const f = window.__confirm[+d.i]; closeSheet(); if (f) f(); },
  tab: d => go(d.tab),
  toggleLang: () => { setLang(lang === 'en' ? 'ar' : 'en'); if (ME) render(); else showAuth(); },
  pickLang: d => { setLang(d.l); showAuth(); },
  authMode: () => { state.authMode = state.authMode === 'login' ? 'register' : 'login'; showAuth(); },
  pet: d => { state.pet = d.v; render(); }, cat: d => { state.cat = d.v; render(); },
  selSize: d => { state.sel[d.k] = d.id; refresh(); },
  payMethod: d => { state.pay = d.v; render(true); },
  copyPay: d => { try { navigator.clipboard.writeText(d.v); toast(t('copied')); } catch (e) { toast(d.v); } },
  showImg: d => { const p = prod(d.id); const im = p && (p.img || (D.products.find(x => gkey(x) === gkey(p) && x.img) || {}).img); if (im) openSheet(gname(p), `<img class="pimg" src="${im}" alt="">`); },
  reviews: d => {
    const list = D.reviews.filter(r => r.g === d.k).sort((a, b) => b.createdAt - a.createdAt), p = D.products.find(x => gkey(x) === d.k), rt = ratingOf(d.k);
    openSheet(t('reviewsTitle'), `<div style="text-align:center"><b>${p ? esc(gname(p)) : ''}</b><div>${starsHtml(rt.avg, true)}</div><div class="muted">${qf(rt.avg)} (${rt.n})</div></div>
      ${list.map(r => `<div class="card" style="margin-top:10px"><div class="line"><b>${esc(r.name)}</b>${starsHtml(r.stars)}</div><div class="muted">${fmtDT(r.createdAt)}</div>${r.comment ? `<p style="margin:6px 0 0">${esc(r.comment)}</p>` : ''}</div>`).join('') || empty(t('noReviews'))}`);
  },
  rate: d => {
    const p = prod(d.p), mine = D.reviews.find(r => r.id === ME.uid + '_' + d.p); state.rv = { o: d.o, p: d.p, stars: mine ? mine.stars : 0 };
    openSheet(t('rateTitle'), `<form data-form="review"><p style="text-align:center"><b>${esc(nm(p))}</b></p>
      <div class="rate-pick">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="star" data-n="${n}" class="${state.rv.stars >= n ? 'on' : ''}">★</button>`).join('')}</div>
      <label>${t('yourComment')}<textarea name="comment" rows="3">${esc(mine ? mine.comment || '' : '')}</textarea></label><button class="btn primary" type="submit">${t('send')}</button></form>`);
  },
  star: d => { state.rv.stars = +d.n; document.querySelectorAll('.rate-pick button').forEach(b => b.classList.toggle('on', +b.dataset.n <= state.rv.stars)); },
  inc: d => setQty(d.k, d.id, qtyIn(d.k, d.id) + 1), dec: d => setQty(d.k, d.id, qtyIn(d.k, d.id) - 1),
  coupon: applyCoupon, rmCoupon: () => { state.coupon = null; refresh(); },
  place: placeOrder,
  logout: () => confirmSheet(t('logout'), '', [{ label: t('logout'), cls: 'danger', fn: () => { stopApp(); ME = null; api.signOut(); } }])
};
const forms = {
  login: async f => {
    const v = Object.fromEntries(new FormData(f));
    try { await api.signIn(userEmail(v.name, 'c'), v.pass); } catch (e) { showAuth(t('err_' + authErrorKey(e))); }
  },
  register: async f => {
    const v = Object.fromEntries(new FormData(f)); if (!v.name.trim() || !v.phone.trim()) return toast(t('needAll'));
    booting = true;
    try {
      const uid = await api.signUp(userEmail(v.name, 'c'), v.pass);
      await api.set('customers', uid, { name: v.name.trim(), phone: v.phone.trim(), address: '', createdAt: Date.now() });
      booting = false; await boot(uid);
    } catch (e) { booting = false; showAuth(t('err_' + authErrorKey(e))); }
  },
  review: async f => {
    const r = state.rv, p = r && prod(r.p); if (!r || !p) return; if (!r.stars) return toast(t('pickStars'));
    const doc = { pid: r.p, g: gkey(p), uid: ME.uid, name: firstName((profile && profile.name) || state.f.name), stars: r.stars, comment: new FormData(f).get('comment').trim(), orderId: r.o, createdAt: Date.now() };
    try { await api.set('reviews', ME.uid + '_' + r.p, doc); closeSheet(); toast(t('thanks')); } catch (e) { toast(t('err_network')); }
  },
  profile: async f => {
    const v = Object.fromEntries(new FormData(f));
    try { await api.set('customers', ME.uid, { name: v.name.trim(), phone: v.phone.trim(), address: v.address.trim(), createdAt: (profile && profile.createdAt) || Date.now() }); profile = { ...profile, ...v }; state.f = { ...state.f, name: v.name.trim(), phone: v.phone.trim(), address: v.address.trim() }; toast(t('saved')); } catch (e) { toast(t('err_network')); }
  }
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a && actions[a.dataset.act]) { e.preventDefault(); actions[a.dataset.act](a.dataset, a); } else if (e.target.id === 'sheet') closeSheet();
});
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (f && forms[f.dataset.form]) { e.preventDefault(); forms[f.dataset.form](f); } });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { state.q = e.target.value; refresh(); } else if (e.target.dataset && e.target.dataset.f) state.f[e.target.dataset.f] = e.target.value;
});
document.addEventListener('change', async e => {
  if (e.target.id === 'proofIn') {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    try { state.payProof = await compressImage(file, 900, 0.6); render(true); } catch (x) { toast(t('err_other')); }
    return;
  }
  if (e.target.id === 'gov') {
    state.gov = e.target.value; state.areaId = '';
    $('#area').innerHTML = `<option value="">${t('chooseArea')}</option>` + D.zones.filter(z => z.gov === state.gov).sort((a, b) => zn(a).localeCompare(zn(b))).map(z => `<option value="${z.id}">${esc(zn(z))}</option>`).join('');
    refresh();
  } else if (e.target.id === 'area') { state.areaId = e.target.value; refresh(); }
});

/* ---------- تشغيل ---------- */
applyLang();
if (!api) showAuth();
else api.onAuth(u => { if (!u) { stopApp(); ME = null; showAuth(); } else boot(u.uid); });
