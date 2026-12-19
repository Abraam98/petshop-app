'use strict';
/* أدوات مشتركة بين تطبيق التاجر وتطبيق العميل */

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const num = v => { const n = parseFloat(latin(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
const qf = n => (+(+n).toFixed(3)).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
const clean = o => JSON.parse(JSON.stringify(o));           // يشيل undefined قبل الكتابة في Firestore
const orderNo = () => String(Math.floor(Date.now() / 1000) % 100000).padStart(5, '0');
const normName = n => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ');

/* SHA-256 (بدون اعتماد على crypto.subtle) — لتحويل الاسم إلى بريد داخلي ثابت */
function sha256hex(str) {
  const P = []; for (let n = 2; P.length < 64; n++) if (P.every(p => n % p)) P.push(n);
  const fr = x => Math.floor((x - Math.floor(x)) * 4294967296) >>> 0;
  const K = P.map(p => fr(Math.cbrt(p)));
  let H = P.slice(0, 8).map(p => fr(Math.sqrt(p)));
  const m = [...new TextEncoder().encode(str)], l = m.length * 8;
  m.push(0x80); while (m.length % 64 !== 56) m.push(0);
  for (let i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < m.length; o += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = ((m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3]) >>> 0;
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = H.map((v, i) => (v + [a, b, c, d, e, f, g, h][i]) >>> 0);
  }
  return H.map(v => v.toString(16).padStart(8, '0')).join('');
}
/* kind: 'c' عميل — 's' تاجر/مساعد */
const userEmail = (name, kind) => 'u' + sha256hex(normName(name)).slice(0, 40) + '@' + kind + '.makhzani.app';

/* واجهة مشتركة */
const UI = { close: 'إغلاق ✕', cancel: 'إلغاء' };
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.innerHTML = `<div>${esc(msg)}</div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.innerHTML = ''; }, 2800);
}
function openSheet(title, html) {
  $('#sheet').innerHTML = `<div class="panel"><div class="head"><h2>${esc(title)}</h2><button class="btn sm" data-act="closeSheet">${UI.close}</button></div>${html}</div>`;
  $('#sheet').classList.remove('hidden');
}
function closeSheet() { $('#sheet').classList.add('hidden'); $('#sheet').innerHTML = ''; }
function confirmSheet(title, msg, buttons) {
  window.__confirm = buttons.map(b => b.fn);
  openSheet(title, `<p>${msg}</p>` + buttons.map((b, i) => `<button class="btn ${b.cls || ''} block" style="margin-bottom:8px" data-act="confirmPick" data-i="${i}">${esc(b.label)}</button>`).join('')
    + `<button class="btn block" data-act="closeSheet">${UI.cancel}</button>`);
}
function beep() {
  try {
    const A = window.AudioContext || window.webkitAudioContext, c = new A();
    [0, .28, .56, .84].forEach((t, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'square'; o.frequency.value = i % 2 ? 1175 : 880; o.connect(g); g.connect(c.destination);
      g.gain.setValueAtTime(.25, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .25);
      o.start(c.currentTime + t); o.stop(c.currentTime + t + .26);
    });
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]);
  } catch (e) { /* ignore */ }
}
const phoneDigits = p => { let d = latin(p).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '20' + d.slice(1); return d; };
const waLink = (phone, text) => `https://wa.me/${phoneDigits(phone)}?text=${encodeURIComponent(text)}`;

/* رسائل أخطاء تسجيل الدخول */
function authErrorKey(e) {
  const c = (e && e.code) || '';
  if (/email-already-in-use/.test(c)) return 'taken';
  if (/wrong-password|invalid-credential|user-not-found|invalid-login/.test(c)) return 'badlogin';
  if (/weak-password/.test(c)) return 'weak';
  if (/network/.test(c)) return 'network';
  if (/too-many/.test(c)) return 'toomany';
  if (/operation-not-allowed|configuration-not-found/.test(c)) return 'authoff';
  return 'other';
}

/* ---------- إضافات: إضافات الموبايل والصور ---------- */
/* الوصول لإضافات Capacitor الأصلية (كاميرا/باركود/إشعارات) بدون bundler */
const plug = n => {
  try {
    const C = window.Capacitor;
    if (!C || !(C.isNativePlatform ? C.isNativePlatform() : false)) return null;
    plug.c = plug.c || {};
    return (C.Plugins && C.Plugins[n]) || (C.registerPlugin ? (plug.c[n] = plug.c[n] || C.registerPlugin(n)) : null);
  } catch (e) { return null; }
};
/* ضغط صورة لحجم صغير يتخزن في Firestore (بدل Firebase Storage اللي محتاج خطة مدفوعة) */
function compressImage(file, max = 420, q = 0.65) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => {
      const im = new Image(); im.onerror = rej;
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
const starsHtml = (avg, big) => { const r = Math.round(avg * 2) / 2; return `<span class="stars ${big ? 'big' : ''}" aria-label="${avg}">` + [1, 2, 3, 4, 5].map(i => `<i class="${r >= i ? 'f' : r >= i - 0.5 ? 'h' : ''}">★</i>`).join('') + '</span>'; };
const firstName = n => String(n || '').trim().split(/\s+/)[0] || '—';
