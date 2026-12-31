'use strict';
/* طبقات المونتاج المتقدمة: أصوات في ثواني محددة، صور بمكان/حجم/وقت، خلفية خلف الفيديو، معاينة */
const FX_POS = { tl: 'أعلى · شمال', tc: 'أعلى · منتصف', tr: 'أعلى · يمين', ml: 'وسط · شمال', mc: 'المنتصف', mr: 'وسط · يمين', bl: 'أسفل · شمال', bc: 'أسفل · منتصف', br: 'أسفل · يمين',
  colR1: 'عمود اليمين · خانة 1 (فوق)', colR2: 'عمود اليمين · خانة 2', colR3: 'عمود اليمين · خانة 3', colL1: 'عمود الشمال · خانة 1 (فوق)', colL2: 'عمود الشمال · خانة 2', colL3: 'عمود الشمال · خانة 3', custom: 'مكان مخصص (x,y)' };
const FX_ANIM = { none: 'بدون', fade: 'ظهور تدريجي', pop: 'بوب (تكبير)', slide: 'انزلاق من الجنب' };
const SFX = { ding: '🔔 دينج', pop: '💥 بوب', whoosh: '🌬️ ووش', tick: '🖱️ نقرة', boom: '🥁 دوم', riser: '📈 رايزر (تصاعدي)' };
const fxNew = () => ({ images: [], audios: [], bg: { type: 'none', color: '#1d889d', img: '', scale: 1, pos: 'center' }, endcard: { on: false, dur: 2.5, line1: '', line2: 'تابعنا واطلب دلوقتي', phone: '' } });
window.fxPortrait = () => V.info.height >= V.info.width || V.fx.bg.type === 'blur';
const fxRef = () => (fxPortrait() ? [720, 1280] : [1280, 720]);
/* مقاس الفيديو جوه الإطار في وضع الخلفية المموهة */
const blurGeom = (W, H) => {
  const sc = +V.fx.bg.scale || 1, land = V.info.width > V.info.height; let bw, bh;
  if (land && H > W) { bw = W; bh = ev2(W * V.info.height / V.info.width); } else { bw = ev2(W * sc); bh = ev2(H * sc); }
  const pos = V.fx.bg.pos, by = bh >= H ? 0 : pos === 'top' ? Math.round(H * .07) : pos === 'bottom' ? Math.round(H - bh - H * .07) : Math.round((H - bh) / 2);
  return { bw, bh, bx: Math.round((W - bw) / 2), by };
};
const EMOJIS = ['🔥', '⭐', '❤️', '🐶', '🐱', '🐾', '🎁', '💥', '✅', '👇', '🚚', '💯'];
/* نص حر / استيكر → صورة PNG بنفس خط وألوان البراند */
async function mkTextImg(im) {
  const v = brandOf().visual, S2 = 1.5, size = +im.size || 64, lines = String(im.text || ' ').split('\n');
  await loadFont(v.fontBody).catch(() => 0); const cv = document.createElement('canvas'), c = cv.getContext('2d'), fnt = `${im.kind === 'emoji' ? 400 : 900} ${size * S2}px "${v.fontBody}", sans-serif`;
  c.font = fnt; const mw = Math.max(...lines.map(l => c.measureText(l).width)), pad = size * (im.box ? .4 : .22) * S2, lh = size * 1.3 * S2;
  cv.width = Math.ceil(mw + pad * 2); cv.height = Math.ceil(lines.length * lh + pad * 2); const c2 = cv.getContext('2d');
  if (im.box) { c2.fillStyle = im.boxColor || v.colors.secondary; rr(c2, 0, 0, cv.width, cv.height, size * .35 * S2); c2.fill(); }
  c2.font = fnt; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.direction = 'rtl'; c2.lineJoin = 'round';
  lines.forEach((l, i) => { const y = pad + lh * (i + .5); if (!im.box && im.kind !== 'emoji') { c2.strokeStyle = '#000'; c2.lineWidth = size * S2 * .16; c2.strokeText(l, cv.width / 2, y); } c2.fillStyle = im.color || '#fff'; c2.fillText(l, cv.width / 2, y); });
  im.src = cv.toDataURL('image/png'); im.w = Math.round(cv.width / S2); im.h = 0; im.ar = cv.height / cv.width;
}
/* كارت النهاية: صورة كاملة بتظهر في آخر 2-3 ثواني */
async function endCardPng(W, H) {
  const E = V.fx.endcard, b = brandOf(), v = b.visual, col = v.colors, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  await Promise.all([loadFont(v.fontHeading), loadFont(v.fontBody)]);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, col.primary); g.addColorStop(1, col.accent); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(W * .9, H * .1, W * .3, 0, 7); c.fill(); c.beginPath(); c.arc(W * .1, H * .9, W * .25, 0, 7); c.fill();
  let y = H * .2;
  try { if (!V.logoImg) throw 0; const lg = await loadImg(V.logoImg), lh = Math.round(Math.min(W, H) * .22), lw = lg.width / lg.height * lh; c.fillStyle = 'rgba(255,255,255,.92)'; rr(c, (W - lw) / 2 - 22, y - 16, lw + 44, lh + 32, 30); c.fill(); c.drawImage(lg, (W - lw) / 2, y, lw, lh); y += lh + 70; } catch (e) { y += 40; }
  c.textAlign = 'center'; c.textBaseline = 'top'; c.direction = 'rtl'; c.fillStyle = '#fff';
  const put = (t, px, fam, wt, color) => { if (!t) return; c.font = `${wt} ${px}px "${fam}", sans-serif`; c.fillStyle = color; let q = px; while (c.measureText(t).width > W * .86 && q > 18) { q -= 2; c.font = `${wt} ${q}px "${fam}", sans-serif`; } c.fillText(t, W / 2, y); y += q * 1.5; };
  put(E.line1 || b.name, Math.round(W * .095), v.fontHeading, 900, '#fff'); put(E.line2, Math.round(W * .055), v.fontBody, 700, col.secondary);
  if (E.phone) { y += 20; c.font = `900 ${Math.round(W * .07)}px "${v.fontBody}", sans-serif`; const t = '📱 واتساب: ' + E.phone, tw = Math.min(W * .9, c.measureText(t).width + 80); c.fillStyle = col.secondary; rr(c, (W - tw) / 2, y, tw, W * .13, W * .065); c.fill(); c.fillStyle = '#14313A'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillText(t, W / 2, y + W * .065); }
  return new Uint8Array(await new Promise(r => cv.toBlob(async bl => r(await bl.arrayBuffer()), 'image/png')));
}
const ev2 = n => Math.max(2, Math.round(n / 2) * 2);

/* ---------- مؤثرات صوتية مصنّعة (من غير ملفات) ---------- */
function wavBytes(f, sr = 44100) {
  const n = f.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i])) * 32000, true); return new Uint8Array(b);
}
const SFX_LEN = { ding: 1.0, pop: 0.25, whoosh: 0.8, tick: 0.08, boom: 0.7, riser: 1.6 };
const sfxCache = {};
function synth(kind) {
  if (sfxCache[kind]) return sfxCache[kind]; const sr = 44100, L = SFX_LEN[kind], n = Math.round(sr * L), f = new Float32Array(n); let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, p = t / L; let v = 0;
    if (kind === 'ding') v = (Math.sin(2 * Math.PI * 880 * t) + .5 * Math.sin(2 * Math.PI * 1320 * t)) * Math.exp(-t * 5) * .5;
    else if (kind === 'pop') { const fr = 700 * Math.exp(-t * 14) + 120; ph += 2 * Math.PI * fr / sr; v = Math.sin(ph) * Math.exp(-t * 16) * .9; }
    else if (kind === 'whoosh') { const a = Math.sin(Math.PI * p) ** 1.5, k = .02 + .5 * Math.sin(Math.PI * p); lp += k * ((Math.random() * 2 - 1) - lp); v = lp * a * 1.6; }
    else if (kind === 'tick') v = (Math.random() * 2 - 1) * Math.exp(-t * 120) * .7;
    else if (kind === 'boom') { const fr = 90 * Math.exp(-t * 3) + 40; ph += 2 * Math.PI * fr / sr; v = Math.sin(ph) * Math.exp(-t * 5) * .95; }
    else if (kind === 'riser') { const fr = 200 + 1400 * p * p; ph += 2 * Math.PI * fr / sr; lp += .15 * ((Math.random() * 2 - 1) - lp); v = (Math.sin(ph) * .35 + lp * .5) * p; }
    f[i] = v;
  }
  return (sfxCache[kind] = wavBytes(f));
}

/* ---------- الوقت: أين تبدأ كل جملة في الفيديو الجاهز ---------- */
const outTotal = () => keptDur();
function outStartOf(idx) { let t = 0; for (let i = 0; i < idx; i++) if (V.blocks[i].keep) t += rlen(V.blocks[i]) / bsp(V.blocks[i]) + bfz(V.blocks[i]); return t; }
function srcTimeAt(T) {
  let t = 0; for (const b of V.blocks) { if (!b.keep) continue; for (const [s, e] of rangesOf(b)) { const d = (e - s) / bsp(b); if (T < t + d) return s + (T - t) * bsp(b); t += d; } t += bfz(b); }
  const k = V.blocks.filter(b => b.keep).pop(); return k ? k.e - 0.05 : 0;
}

/* ---------- مواضع الصور ---------- */
function posOf(im, RW, RH) {
  const w = Math.round(im.w || 260), h = Math.round(im.h || w * (im.ar || 1)), m = 28, top = RH > RW ? 150 : 90, g = 16; let x = m, y = top;
  const col = { l: m, c: (RW - w) / 2, r: RW - w - m }, row = { t: top, m: (RH - h) / 2, b: RH - h - m - 80 }, p = im.pos || 'br';
  if (/^colR(\d)$/.test(p)) { x = col.r; y = top + (+p[4] - 1) * (h + g); }
  else if (/^colL(\d)$/.test(p)) { x = col.l; y = top + (+p[4] - 1) * (h + g); }
  else if (p === 'custom') { x = +im.x || 0; y = +im.y || 0; }
  else { x = col[{ l: 'l', c: 'c', r: 'r' }[p[1]]]; y = row[p[0]]; }
  return { x: Math.round(x), y: Math.round(y), w, h };
}

/* ---------- واجهة البطاقة ---------- */
const nf = (lbl, g, i, k, v, step = 'any') => `<label>${lbl}<input type="number" step="${step}" min="0" inputmode="decimal" value="${v}" data-chg="fxset" data-g="${g}" data-i="${i}" data-k="${k}"></label>`;
const txtCard = (im, i) => `<div class="sub"><div class="line"><b>${im.kind === 'emoji' ? '😀 استيكر' : '✍️ نص'} ${i + 1}</b><button class="btn sm danger" data-act="fxdel" data-g="images" data-i="${i}">حذف</button></div>
    ${im.src ? `<img src="${im.src}" style="max-height:60px;border-radius:8px;display:block;margin:4px 0;background:#8885" alt="">` : ''}
    ${im.kind === 'emoji' ? `<div class="row2"><label>الإيموجي<input value="${esc(im.text)}" data-chg="fxset" data-g="images" data-i="${i}" data-k="text"></label><label>اختار سريع<select data-chg="fxset" data-g="images" data-i="${i}" data-k="text"><option value="">—</option>${EMOJIS.map(e => `<option>${e}</option>`).join('')}</select></label></div>`
      : `<label>النص (سطر جديد = Enter)<textarea rows="2" data-chg="fxset" data-g="images" data-i="${i}" data-k="text">${esc(im.text)}</textarea></label>
      <div class="row2"><label>لون النص<input type="color" value="${im.color || '#ffffff'}" data-chg="fxset" data-g="images" data-i="${i}" data-k="color"></label><label class="chk"><input type="checkbox" ${im.box ? 'checked' : ''} data-chg="fxset" data-g="images" data-i="${i}" data-k="box" style="width:auto"> صندوق ملوّن وراه</label></div>
      ${im.box ? `<label>لون الصندوق<input type="color" value="${im.boxColor || '#FBB92E'}" data-chg="fxset" data-g="images" data-i="${i}" data-k="boxColor"></label>` : ''}`}
    <div class="row2">${nf('الحجم', 'images', i, 'size', im.size || 64, 1)}${nf('تبدأ عند (ث)', 'images', i, 'start', +(im.start || 0).toFixed(2))}</div>
    <div class="row2">${nf('تقعد (ث)', 'images', i, 'dur', +(im.dur || 3).toFixed(2))}<label>المكان<select data-chg="fxset" data-g="images" data-i="${i}" data-k="pos">${Object.entries(FX_POS).map(([k, l]) => `<option value="${k}" ${im.pos === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${im.pos === 'custom' ? `<div class="row2">${nf('x', 'images', i, 'x', im.x || 0, 1)}${nf('y', 'images', i, 'y', im.y || 0, 1)}</div>` : ''}
    <label>الحركة<select data-chg="fxset" data-g="images" data-i="${i}" data-k="anim">${Object.entries(FX_ANIM).map(([k, l]) => `<option value="${k}" ${im.anim === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>`;
window.fxCard = function () {
  const F = V.fx, [RW, RH] = fxRef(), tot = outTotal();
  const imgs = F.images.map((im, i) => im.kind ? txtCard(im, i) : `<div class="sub"><div class="line"><b>🖼️ صورة ${i + 1}</b><button class="btn sm danger" data-act="fxdel" data-g="images" data-i="${i}">حذف</button></div>
    ${im.src ? `<img src="${im.src}" style="max-height:70px;border-radius:8px;display:block;margin:4px 0" alt="">` : '<div class="muted">لسه ما اخترتش صورة</div>'}
    <div class="row2"><label class="btn sm" style="text-align:center">📁 ارفع<input type="file" accept="image/*" data-chg="fxImgFile" data-i="${i}" hidden></label>${V.contentId && contentOf(V.contentId) && contentOf(V.contentId).productId && productImg(contentOf(V.contentId).productId) ? `<button class="btn sm" data-act="fxImgProd" data-i="${i}">📦 المنتج</button>` : '<span></span>'}</div>
    <div class="row2">${nf('تبدأ عند (ث)', 'images', i, 'start', +(im.start || 0).toFixed(2))}${nf('تقعد (ث)', 'images', i, 'dur', +(im.dur || 3).toFixed(2))}</div>
    <label>المكان<select data-chg="fxset" data-g="images" data-i="${i}" data-k="pos">${Object.entries(FX_POS).map(([k, l]) => `<option value="${k}" ${im.pos === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${im.pos === 'custom' ? `<div class="row2">${nf('x (بكسل من الشمال)', 'images', i, 'x', im.x || 0, 1)}${nf('y (بكسل من فوق)', 'images', i, 'y', im.y || 0, 1)}</div>` : ''}
    <div class="row2">${nf('العرض (بكسل)', 'images', i, 'w', im.w || 260, 1)}${nf('الارتفاع (0 = تلقائي)', 'images', i, 'h', im.h || 0, 1)}</div>
    <label>الحركة<select data-chg="fxset" data-g="images" data-i="${i}" data-k="anim">${Object.entries(FX_ANIM).map(([k, l]) => `<option value="${k}" ${im.anim === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>`).join('');
  const auds = F.audios.map((a, i) => `<div class="sub"><div class="line"><b>🎵 صوت ${i + 1}</b><button class="btn sm danger" data-act="fxdel" data-g="audios" data-i="${i}">حذف</button></div>
    <label>النوع<select data-chg="fxset" data-g="audios" data-i="${i}" data-k="kind">${Object.entries(SFX).map(([k, l]) => `<option value="${k}" ${a.kind === k ? 'selected' : ''}>${l}</option>`).join('')}<option value="file" ${a.kind === 'file' ? 'selected' : ''}>📁 ملف من عندي</option></select></label>
    ${a.kind === 'file' ? `<label>الملف<input type="file" accept="audio/*" data-chg="fxAudFile" data-i="${i}">${a.name ? `<span class="muted">${esc(a.name)}</span>` : ''}</label>` : `<button class="btn sm" data-act="fxplay" data-i="${i}">▶️ سماع</button>`}
    <div class="row2">${nf('يبدأ عند (ث)', 'audios', i, 'start', +(a.start || 0).toFixed(2))}${nf('يقعد (ث)', 'audios', i, 'dur', +(a.dur || 1).toFixed(2))}</div>
    <label>مستوى الصوت ${Math.round((a.vol ?? .6) * 100)}%<input type="range" min="5" max="150" value="${Math.round((a.vol ?? .6) * 100)}" data-chg="fxset" data-g="audios" data-i="${i}" data-k="vol100"></label></div>`).join('');
  const bg = F.bg;
  return `<div class="card"><h2>🧩 طبقات متقدمة (صور وأصوات وخلفية)</h2>
    <p class="muted">كل الأوقات بالثواني على <b>الفيديو الجاهز بعد القص</b> (مدته ${tot.toFixed(1)} ث). مقاسات الصور بالبكسل على إطار ${RW}×${RH}.</p>
    <h3>🌄 خلفية خلف الفيديو</h3>
    <div class="row2"><label>النوع<select data-chg="fxbg" data-k="type">${[['none', 'بدون'], ['brand', 'تدرّج ألوان البراند'], ['color', 'لون ثابت'], ['image', 'صورة'], ['blur', 'مموّهة من الفيديو نفسه (للفيديو الأفقي في إطار عمودي)']].map(([k, l]) => `<option value="${k}" ${bg.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>حجم الفيديو<select data-chg="fxbg" data-k="scale">${[[1, '100% (ملء الشاشة)'], [0.9, '90%'], [0.8, '80%'], [0.7, '70%'], [0.6, '60%']].map(([k, l]) => `<option value="${k}" ${+bg.scale === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${+bg.scale < 1 ? `<label>مكان الفيديو<select data-chg="fxbg" data-k="pos">${[['center', 'منتصف'], ['top', 'فوق'], ['bottom', 'تحت']].map(([k, l]) => `<option value="${k}" ${bg.pos === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
    ${bg.type === 'color' ? `<label>اللون<input type="color" value="${bg.color}" data-chg="fxbg" data-k="color"></label>` : ''}
    ${bg.type === 'image' ? `<div class="row2"><label class="btn sm" style="text-align:center">📁 ارفع صورة الخلفية<input type="file" accept="image/*" data-chg="fxBgFile" hidden></label><button class="btn sm" data-act="fxBgAI">🤖 ولّد خلفية</button></div>${bg.img ? `<img src="${bg.img}" style="max-height:60px;border-radius:8px" alt="">` : ''}` : ''}
    ${bg.type === 'blur' ? `<p class="muted">الفيديو الأفقي هيتحط في إطار عمودي 9:16 والخلفية نسخة مموهة منه.</p>` : ''}
    <h3>🏁 كارت النهاية</h3>
    <label class="chk"><input type="checkbox" ${F.endcard.on ? 'checked' : ''} data-chg="fxend" data-k="on" style="width:auto"> أضف كارت في آخر الفيديو (لوجو + جملة + واتساب)</label>
    ${F.endcard.on ? `<div class="row2"><label>الجملة الكبيرة<input value="${esc(F.endcard.line1)}" placeholder="${esc(brandOf().name || '')}" data-chg="fxend" data-k="line1"></label><label>جملة تانية<input value="${esc(F.endcard.line2)}" data-chg="fxend" data-k="line2"></label></div>
    <div class="row2"><label>رقم الواتساب<input dir="ltr" inputmode="tel" value="${esc(F.endcard.phone)}" data-chg="fxend" data-k="phone"></label><label>المدة (ث)<select data-chg="fxend" data-k="dur">${[2, 2.5, 3].map(x => `<option ${+F.endcard.dur === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>` : ''}
    <h3>🖼️ صور ونصوص واستيكرات</h3>${imgs || '<div class="muted">مفيش</div>'}<div class="row2"><button class="btn" data-act="fxadd" data-g="images">➕ صورة</button><button class="btn" data-act="fxadd" data-g="text">✍️ نص حر</button></div><button class="btn block" data-act="fxadd" data-g="emoji" style="margin-top:6px">😀 استيكر / إيموجي</button>
    <h3>🎵 أصوات ومؤثرات</h3>${auds || '<div class="muted">مفيش</div>'}<button class="btn block" data-act="fxadd" data-g="audios">➕ أضف صوت</button>
    <h3>🔍 معاينة تجريبية</h3>
    <label>الثانية ${(+S.ui.fxT || 0).toFixed(1)} من ${tot.toFixed(1)}<input type="range" id="fxT" min="0" max="${Math.max(0.1, tot - 0.05).toFixed(2)}" step="0.05" value="${S.ui.fxT || 0}" data-inp="fxPrev"></label>
    <div class="dzprev"><canvas id="fxcv" width="270" height="480"></canvas></div>
    <p class="muted">المعاينة بتوضح الخلفية وأماكن الصور على لقطة من الفيديو. الترجمة والحركات بتظهر في الفيديو النهائي بس.</p></div>`;
};

/* ---------- تعديل الحالة ---------- */
const itemImgAR = src => loadImg(src).then(im => im.height / im.width).catch(() => 1);
ACT.fxadd = async d => {
  if (d.g === 'text' || d.g === 'emoji') {
    const im = d.g === 'text' ? { kind: 'text', text: 'عرض لفترة محدودة', size: 60, color: '#14313A', box: true, boxColor: brandOf().visual.colors.secondary, pos: 'mc' } : { kind: 'emoji', text: '🔥', size: 140, pos: 'tr' };
    Object.assign(im, { start: S.ui.fxAt || 0, dur: 3, anim: 'pop', ar: 1 }); await mkTextImg(im); V.fx.images.push(im); S.ui.fxAt = 0; VOUT = null; return rerender();
  }
  if (d.g === 'images') V.fx.images.push({ src: '', start: S.ui.fxAt || 0, dur: 3, pos: 'tr', w: 260, h: 0, anim: 'pop', ar: 1 });
  else V.fx.audios.push({ kind: 'ding', start: S.ui.fxAt || 0, dur: SFX_LEN.ding, vol: .6 });
  S.ui.fxAt = 0; VOUT = null; rerender();
};
ACT.fxdel = d => { V.fx[d.g].splice(+d.i, 1); VOUT = null; rerender(); };
CHG.fxset = async el => {
  const it = V.fx[el.dataset.g][+el.dataset.i], k = el.dataset.k;
  if (el.value === '' && el.tagName === 'SELECT' && k === 'text') return;
  if (k === 'vol100') it.vol = +el.value / 100; else if (el.type === 'checkbox') it[k] = el.checked; else if (el.type === 'number') it[k] = +el.value || 0; else it[k] = el.value;
  if (it.kind && ['text', 'size', 'color', 'box', 'boxColor'].includes(k)) await mkTextImg(it);
  if (k === 'kind' && SFX_LEN[el.value]) it.dur = SFX_LEN[el.value];
  VOUT = null; rerender();
};
CHG.fxend = el => { const E = V.fx.endcard, k = el.dataset.k; E[k] = el.type === 'checkbox' ? el.checked : k === 'dur' ? +el.value : el.value; VOUT = null; rerender(); };
CHG.fxbg = async el => { V.fx.bg[el.dataset.k] = el.dataset.k === 'scale' ? +el.value : el.value; VOUT = null; rerender(); };
CHG.fxBgFile = async el => { if (el.files[0]) { V.fx.bg.img = await compressImage(el.files[0], 1440, .85); VOUT = null; rerender(); } };
ACT.fxBgAI = () => work('🤖 بولّد الخلفية…', async () => { V.fx.bg.img = await aiBackground('abstract soft colorful background for a pet shop video, no objects, vertical', ''); VOUT = null; rerender(); });
CHG.fxImgFile = async el => { const f = el.files[0]; if (!f) return; const im = V.fx.images[+el.dataset.i]; im.src = await fileToPNG(f, 900); im.ar = await itemImgAR(im.src); VOUT = null; rerender(); };
ACT.fxImgProd = async d => { const c = contentOf(V.contentId), im = V.fx.images[+d.i]; im.src = productImg(c.productId); im.ar = await itemImgAR(im.src); VOUT = null; rerender(); };
let fxAud = null;
ACT.fxplay = d => { const a = V.fx.audios[+d.i]; if (!SFX_LEN[a.kind]) return; if (fxAud) fxAud.pause(); fxAud = new Audio(URL.createObjectURL(new Blob([synth(a.kind)], { type: 'audio/wav' }))); fxAud.play(); };
CHG.fxAudFile = async el => { const f = el.files[0]; if (!f) return; const a = V.fx.audios[+el.dataset.i]; a.bytes = new Uint8Array(await f.arrayBuffer()); a.name = f.name; if (a.dur < 1.5) a.dur = 3; VOUT = null; rerender(); };
/* أزرار سريعة على كل جملة */
ACT.fxHere = d => { S.ui.fxAt = +outStartOf(+d.i).toFixed(2); ACT.fxadd({ g: d.g }); const it = V.fx[d.g].slice(-1)[0]; if (d.g === 'images') it.dur = Math.max(1.5, +(rlen(V.blocks[+d.i]) / bsp(V.blocks[+d.i])).toFixed(1)); toast(`اتضاف عند ثانية ${it.start} — كمّل ضبطه من «طبقات متقدمة»`); };

/* ---------- معاينة ---------- */
let fxVidEl = null, fxPrevBusy = false;
INP.fxPrev = el => { S.ui.fxT = +el.value; clearTimeout(fxPrev.t); fxPrev.t = setTimeout(fxPrev, 120); };
async function fxPrev() {
  const cv = $('#fxcv'); if (!cv || !VF || fxPrevBusy) return; fxPrevBusy = true;
  try {
    const T = +S.ui.fxT || 0, c = cv.getContext('2d'), W = cv.width, H = cv.height, [RW, RH] = fxRef(), k = W / RW, F = V.fx, g = F.bg, sc = +g.scale;
    c.clearRect(0, 0, W, H); const blurOn = g.type === 'blur'; const bgc = blurOn ? null : await fxBgCanvas(W, H); if (bgc) c.drawImage(bgc, 0, 0); else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
    if (!fxVidEl) { fxVidEl = document.createElement('video'); fxVidEl.muted = true; fxVidEl.src = URL.createObjectURL(VF); await new Promise(r => { fxVidEl.onloadeddata = r; fxVidEl.onerror = r; }); }
    fxVidEl.currentTime = srcTimeAt(T); await new Promise(r => { fxVidEl.onseeked = r; setTimeout(r, 800); });
    const bgm = blurOn ? blurGeom(W, H) : null; if (blurOn) { c.save(); c.filter = 'blur(10px)'; const kz = Math.max(W / (fxVidEl.videoWidth || 1), H / (fxVidEl.videoHeight || 1)); try { c.drawImage(fxVidEl, (W - fxVidEl.videoWidth * kz) / 2, (H - fxVidEl.videoHeight * kz) / 2, fxVidEl.videoWidth * kz, fxVidEl.videoHeight * kz); } catch (e) { /* no frame */ } c.restore(); }
    const bw = bgm ? bgm.bw : W * sc, bh = bgm ? bgm.bh : H * sc, bx = bgm ? bgm.bx : (W - bw) / 2, by = bgm ? bgm.by : sc < 1 ? (g.pos === 'top' ? H * .07 : g.pos === 'bottom' ? H - bh - H * .07 : (H - bh) / 2) : 0;
    c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip(); const vr = fxVidEl.videoWidth / fxVidEl.videoHeight || 9 / 16, kk = Math.max(bw / (fxVidEl.videoWidth || 1), bh / (fxVidEl.videoHeight || 1)); try { c.drawImage(fxVidEl, bx + (bw - fxVidEl.videoWidth * kk) / 2, by + (bh - fxVidEl.videoHeight * kk) / 2, fxVidEl.videoWidth * kk, fxVidEl.videoHeight * kk); } catch (e) { /* no frame */ } c.restore();
    for (const im of F.images) {
      if (!im.src) continue; const on = T >= im.start && T <= im.start + im.dur, p = posOf(im, RW, RH), el = await loadImg(im.src).catch(() => null); if (!el) continue;
      c.globalAlpha = on ? 1 : .28; c.drawImage(el, p.x * k, p.y * k, p.w * k, p.h * k); c.globalAlpha = 1; c.strokeStyle = on ? '#FBB92E' : 'rgba(255,255,255,.5)'; c.setLineDash(on ? [] : [4, 3]); c.strokeRect(p.x * k, p.y * k, p.w * k, p.h * k); c.setLineDash([]);
    }
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(W * .08, H * .69, W * .84, 3);   // موضع الترجمة
  } finally { fxPrevBusy = false; }
}
const fxBgCanvas = async (W, H) => {
  const g = V.fx.bg; if (g.type === 'none' && +g.scale >= 1) return null; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), col = brandOf().visual.colors;
  if (g.type === 'image' && g.img) { const im = await loadImg(g.img); coverDraw(c, im, 0, 0, W, H); }
  else if (g.type === 'color') { c.fillStyle = g.color; c.fillRect(0, 0, W, H); }
  else { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, col.primary); gr.addColorStop(1, col.accent); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(W * .9, H * .1, W * .3, 0, 7); c.fill(); c.beginPath(); c.arc(W * .1, H * .9, W * .25, 0, 7); c.fill(); }
  return cv;
};
window.fxAfterPaint = () => { if (S.tab === 'video' && V && $('#fxcv')) fxPrev(); };

/* ---------- خطة التصدير ---------- */
const pngOf = async (src, w, h) => { const im = await loadImg(src), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); return new Uint8Array(await new Promise(r => cv.toBlob(async b => r(await b.arrayBuffer()), 'image/png'))); };
window.fxPlan = async function (W, H) {
  const F = V.fx, [RW] = fxRef(), f = W / RW, tot = outTotal(), out = { images: [], audios: [], bg: null, extend: 0 };
  for (const im of F.images) {
    if (!im.src) continue; const p = posOf(im, RW, fxRef()[1]), start = Math.max(0, +im.start || 0), dur = Math.min(+im.dur || 3, tot - start); if (dur <= 0.1) continue;
    const w = ev2(p.w * f), h = ev2(p.h * f); out.images.push({ png: await pngOf(im.src, w, h), start, dur, x: Math.round(p.x * f), y: Math.round(p.y * f), w, h, anim: im.anim || 'none' });
  }
  for (const a of F.audios) {
    const start = Math.max(0, +a.start || 0), bytes = a.kind === 'file' ? a.bytes : synth(a.kind); if (!bytes) continue; const dur = Math.min(+a.dur || 1, Math.max(0.2, tot - start)); out.audios.push({ bytes, start, dur, vol: a.vol ?? .6 });
  }
  const g = F.bg, sc = +g.scale;
  const E = F.endcard; if (E.on) { const ext = +E.dur || 2.5; out.extend = ext; out.images.push({ png: await endCardPng(W, H), start: tot, dur: ext, x: 0, y: 0, w: W, h: H, anim: 'fade' }); }
  if (g.type === 'blur') out.bg = { blur: true, fit: true, ...blurGeom(W, H) };
  else if (g.type !== 'none' || sc < 1) {
    const cv = await fxBgCanvas(W, H), bw = ev2(W * sc), bh = ev2(H * sc), by = sc < 1 ? (g.pos === 'top' ? Math.round(H * .07) : g.pos === 'bottom' ? Math.round(H - bh - H * .07) : Math.round((H - bh) / 2)) : 0;
    out.bg = { png: new Uint8Array(await new Promise(r => cv.toBlob(async b => r(await b.arrayBuffer()), 'image/png'))), bw, bh, bx: Math.round((W - bw) / 2), by: Math.max(0, by) };
  }
  return out;
};


/* ---------- قوالب المونتاج المحفوظة ---------- */
const TPL_OPTS = ['look', 'trans', 'vignette', 'bar', 'subs', 'hookTitle', 'loudnorm', 'musicVol', 'duck'];
window.fxTplHtml = () => {
  if (S.tpls === undefined) { S.tpls = []; api.get('studio', 'templates').then(d => { S.tpls = (d && d.list) || []; if (S.tab === 'video') rerender(); }).catch(() => { }); }
  return `<div class="card"><h2>💾 قوالب المونتاج</h2><p class="muted">احفظ إعدادات المؤثرات والنصوص وكارت النهاية والخلفية باسم، وطبّقها على أي فيديو بضغطة (مش بتحفظ الصور والأصوات والموسيقى المرفوعة).</p>
    ${(S.tpls || []).map((t, i) => `<div class="line sub"><b>${esc(t.name)}</b><div><button class="btn sm primary" data-act="tplApply" data-i="${i}">تطبيق</button> <button class="btn sm danger" data-act="tplDel" data-i="${i}">✕</button></div></div>`).join('') || '<div class="muted">مفيش قوالب لسه</div>'}
    <div class="row2"><label>اسم القالب<input id="tplname" placeholder="مثلاً: عروض الأسبوع"></label><button class="btn primary" data-act="tplSave" style="align-self:end">💾 احفظ الإعدادات الحالية</button></div></div>`;
};
ACT.tplSave = async () => {
  const name = ($('#tplname').value || '').trim(); if (!name) return toast('اكتب اسم للقالب');
  const o = {}; TPL_OPTS.forEach(k => { if (V.opts[k] !== undefined) o[k] = V.opts[k]; });
  const { img, ...bg } = V.fx.bg, items = V.fx.images.filter(i => i.kind).map(({ src, ...r }) => r);
  const t = { name, opts: o, bg, endcard: V.fx.endcard, items }; S.tpls = [...(S.tpls || []).filter(x => x.name !== name), t];
  await dbSave('studio', 'templates', { list: S.tpls }); toast('✔ اتحفظ القالب'); rerender();
};
ACT.tplApply = async d => {
  const t = S.tpls[+d.i]; if (!t) return; Object.assign(V.opts, t.opts || {}); Object.assign(V.fx.bg, t.bg || {}); V.fx.endcard = { ...V.fx.endcard, ...(t.endcard || {}) };
  const items = (t.items || []).map(x => ({ ...x })); for (const it of items) await mkTextImg(it);
  V.fx.images = V.fx.images.filter(i => !i.kind).concat(items); VOUT = null; toast('✔ اتطبق القالب «' + t.name + '»'); rerender();
};
ACT.tplDel = async d => { S.tpls.splice(+d.i, 1); await dbSave('studio', 'templates', { list: S.tpls }); rerender(); };

/* ---------- صورة الغلاف من لقطة في الفيديو ---------- */
let coverCv = null, coverVid = null;
ACT.vCover = async () => {
  const c = V.contentId && contentOf(V.contentId); S.ui.cv = { t: 0, cid: c ? c.id : '' };
  coverVid = document.createElement('video'); coverVid.muted = true; coverVid.src = VOUT.url;
  openSheet('🖼️ صورة غلاف', `<form data-form="coverGo" id="cvf"><label>اللقطة: ثانية <span id="cvT">${(VOUT.outDur * .35).toFixed(1)}</span> من ${VOUT.outDur.toFixed(1)}<input type="range" id="cvr" min="0" max="${Math.max(0.1, VOUT.outDur - 0.1).toFixed(2)}" step="0.1" value="${(VOUT.outDur * .35).toFixed(1)}" data-inp="cvRedraw"></label>
    <label>العنوان<input name="headline" data-inp="cvRedraw" value="${esc((c && (c.hookText || c.title)) || '')}"></label>
    <div class="row2"><label>سطر فرعي<input name="sub" data-inp="cvRedraw"></label><label>المقاس<select name="size" data-chg="cvRedraw">${Object.entries(IMG_SIZES).map(([k, v]) => `<option value="${k}" ${k === 'st' ? 'selected' : ''}>${v[2]}</option>`).join('')}</select></label></div>
    <div class="dzprev"><canvas id="cvcv"></canvas></div>
    <button class="btn block" type="button" data-act="cvDl">⬇️ نزّل الصورة</button>${c ? '<button class="btn primary block" type="submit" style="margin-top:6px">💾 احفظها مع المحتوى</button>' : ''}</form>`);
  setTimeout(cvDraw, 100);
};
let cvTm = 0;
async function cvDraw() {
  const f = $('#cvf'); if (!f || !coverVid) return; const t = +$('#cvr').value; $('#cvT').textContent = t.toFixed(1);
  coverVid.currentTime = t; await new Promise(r => { coverVid.onseeked = r; setTimeout(r, 1200); });
  const tmp = document.createElement('canvas'); tmp.width = coverVid.videoWidth || 720; tmp.height = coverVid.videoHeight || 1280; tmp.getContext('2d').drawImage(coverVid, 0, 0, tmp.width, tmp.height);
  const cv = await composeImage({ template: 'photo', size: f.size.value, headline: f.headline.value, sub: f.sub.value, logo: V.logoImg || '', bg: tmp.toDataURL('image/jpeg', .9) });
  coverCv = cv; const view = $('#cvcv'); if (!view) return; view.width = cv.width / 3; view.height = cv.height / 3; view.getContext('2d').drawImage(cv, 0, 0, view.width, view.height);
}
CHG.cvRedraw = () => cvDraw(); INP.cvRedraw = () => { clearTimeout(cvTm); cvTm = setTimeout(cvDraw, 300); };
ACT.cvDl = () => { if (coverCv) dl(canvasURL(coverCv), 'cover.jpg'); };
FORM.coverGo = async () => {
  if (!coverCv) return; const c = contentOf(S.ui.cv.cid), id = api.newId('studio_assets');
  await work('بحفظ الغلاف…', async () => {
    const full = canvasURL(coverCv), thumb = thumbOf(coverCv); await dbSave('studio_assets', id, { contentId: c.id, data: full, createdAt: Date.now() });
    const imgs = [...(c.images || []), { id, thumb }].slice(-8); await api.update('studio_content', c.id, { images: imgs, thumbs: imgs.map(i => i.thumb) });
  }); closeSheet(); toast('✔ اتحفظ الغلاف');
};
