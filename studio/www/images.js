'use strict';
/* مصمّم الصور: بيرسم على canvas بهوية البراند (ألوان، خط، لوجو، هاندل). الخلفية ممكن تبقى صورة منتج/صورة مرفوعة/صورة من Gemini */
const IMG_SIZES = { sq: [1080, 1080, 'مربع 1:1'], po: [1080, 1350, 'بورتريه 4:5'], st: [1080, 1920, 'ستوري/ريلز 9:16'] };
const IMG_TPL = { hook: 'كارت هوك (ألوان البراند)', product: 'كارت منتج', photo: 'صورة + عنوان', tip: 'نصيحة', cta: 'دعوة للشراء' };

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function wrapText(c, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
/* يرسم نص متوسّط عربي ويلائم الحجم تلقائيًا. بيرجّع الـ y بعد النص */
function drawFit(c, text, cx, y, maxW, maxH, font, size, color, weight = 900, lh = 1.3) {
  let s = size, ls;
  for (; s >= 24; s -= 4) { c.font = `${weight} ${s}px "${font}", sans-serif`; ls = wrapText(c, text, maxW); if (ls.length * s * lh <= maxH) break; }
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'top'; c.direction = 'rtl';
  ls.forEach((l, i) => c.fillText(l, cx, y + i * s * lh)); return y + ls.length * s * lh;
}
function coverDraw(c, im, x, y, w, h) { const k = Math.max(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); c.restore(); }
function containDraw(c, im, x, y, w, h) { const k = Math.min(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k; c.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }

async function composeImage(o) {
  const b = brandOf(), v = b.visual, col = v.colors, [W, H] = IMG_SIZES[o.size || 'sq'] || IMG_SIZES.sq, R = v.radius || 28;
  await Promise.all([loadFont(v.fontHeading), loadFont(v.fontBody)]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), P = Math.round(W * .07), FH = v.fontHeading, FB = v.fontBody;
  const bg = o.bg ? await loadImg(o.bg).catch(() => null) : null, prod = o.product ? await loadImg(o.product).catch(() => null) : null;
  const tpl = o.template || 'hook', top = o.headline || '', sub = o.sub || '', cta = o.cta || '';
  // خلفية
  if (tpl === 'photo' && bg) {
    coverDraw(c, bg, 0, 0, W, H); const g = c.createLinearGradient(0, H * .35, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  } else {
    const dark = tpl === 'hook' || tpl === 'cta', g = c.createLinearGradient(0, 0, W, H);
    if (dark) { g.addColorStop(0, col.primary); g.addColorStop(1, col.accent); } else { g.addColorStop(0, col.bg); g.addColorStop(1, col.bg); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (bg && dark) { c.globalAlpha = .28; coverDraw(c, bg, 0, 0, W, H); c.globalAlpha = 1; }
    c.fillStyle = dark ? 'rgba(255,255,255,.12)' : col.secondary + '55';   // دوائر زخرفية
    c.beginPath(); c.arc(W * .92, H * .08, W * .28, 0, 7); c.fill(); c.beginPath(); c.arc(W * .05, H * .95, W * .22, 0, 7); c.fill();
  }
  const light = tpl === 'photo' || tpl === 'hook' || tpl === 'cta', tcol = light ? '#fff' : col.text;
  const logoY = Math.round(P * .8);
  // المحتوى
  if (tpl === 'product') {
    let y = drawFit(c, top, W / 2, P + 90, W - 2 * P, H * .2, FH, Math.round(W * .085), col.text) + 24;
    if (sub) y = drawFit(c, sub, W / 2, y, W - 2 * P, H * .1, FB, Math.round(W * .042), col.primary, 700) + 16;
    const ph = H - y - (cta ? 250 : 170), pw = W - 2 * P;
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.14)'; c.shadowBlur = 40; c.shadowOffsetY = 14; rr(c, P, y, pw, ph, R); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = col.secondary; c.lineWidth = 8; rr(c, P, y, pw, ph, R); c.stroke();
    if (prod) containDraw(c, prod, P + 30, y + 30, pw - 60, ph - 60); else { c.font = `900 ${Math.round(W * .2)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col.secondary; c.fillText('🐾', W / 2, y + ph / 2); }
  } else if (tpl === 'tip') {
    c.fillStyle = col.primary; rr(c, P, P + 90, W - 2 * P, H - 2 * P - 220, R); c.fill();
    c.font = `900 ${Math.round(W * .15)}px "${FH}"`; c.fillStyle = col.secondary; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(o.num || '💡', W / 2, P + 130);
    const y = drawFit(c, top, W / 2, P + 130 + W * .2, W - 2 * P - 100, H * .3, FH, Math.round(W * .085), '#fff');
    if (sub) drawFit(c, sub, W / 2, y + 30, W - 2 * P - 120, H * .25, FB, Math.round(W * .048), '#fff', 600, 1.5);
  } else {   // hook / photo / cta
    const bottom = tpl === 'photo', area = H * (bottom ? .34 : .5);
    let y = bottom ? H - P - 180 - area : (H - area) / 2 - 40;
    if (prod && tpl !== 'photo') { const ph = H * .3; containDraw(c, prod, P, H * .1 + 40, W - 2 * P, ph); y = H * .1 + ph + 80; }
    y = drawFit(c, top, W / 2, y, W - 2 * P, area * .62, FH, Math.round(W * (tpl === 'hook' ? .115 : .095)), tcol);
    if (sub) drawFit(c, sub, W / 2, y + 26, W - 2 * P, area * .38, FB, Math.round(W * .046), light ? 'rgba(255,255,255,.92)' : col.primary, 600, 1.45);
  }
  // CTA
  if (cta && tpl !== 'tip') {
    c.font = `900 ${Math.round(W * .05)}px "${FH}"`; const tw = Math.min(W - 2 * P, c.measureText(cta).width + 120), bx = (W - tw) / 2, by = H - P - 165;
    c.fillStyle = col.secondary; rr(c, bx, by, tw, 96, 48); c.fill(); c.fillStyle = '#14313A'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(cta, W / 2, by + 50);
  }
  // الهاندل
  const handle = b.handle || b.name; c.font = `700 ${Math.round(W * .034)}px "${FB}"`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = light ? 'rgba(255,255,255,.9)' : col.primary; c.direction = 'ltr'; c.fillText(handle, W / 2, H - P * .55);
  // اللوجو
  if (v.watermark !== false) {
    try {
      const lg = await loadImg(brandLogoURL()), lh = Math.round(W * .11), lw = lg.width / lg.height * lh, pos = v.logoPos || 'top-right', pad = Math.round(P * .6);
      const lx = /left/.test(pos) ? pad : /center/.test(pos) ? (W - lw) / 2 : W - lw - pad, ly = /bottom/.test(pos) ? H - lh - pad : logoY - 10;
      if (light) { c.fillStyle = 'rgba(255,255,255,.92)'; rr(c, lx - 14, ly - 8, lw + 28, lh + 16, 20); c.fill(); }
      c.drawImage(lg, lx, ly, lw, lh);
    } catch (e) { /* no logo */ }
  }
  return cv;
}
const canvasURL = (cv, q = .86) => cv.toDataURL('image/jpeg', q);
function thumbOf(cv, w = 360) { const k = w / cv.width, t = document.createElement('canvas'); t.width = w; t.height = Math.round(cv.height * k); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', .6); }

/* مرجع المنتج: صورة من منتجات المحل (products.img) */
const productImg = id => { const p = S.products.find(x => x.id === id); return p ? (p.img || p.image || p.photo || '') : ''; };
async function aiBackground(prompt, productURL) {
  const b = brandOf(), refs = [];
  if (productURL && productURL.startsWith('data:')) { const [h, d] = productURL.split(','); refs.push({ mime: /:(.*?);/.exec(h)[1], data: d }); }
  const full = `${prompt}\nأسلوب: ${b.visual.imageStyle}. ألوان البراند: ${b.visual.colors.primary}, ${b.visual.colors.secondary}, ${b.visual.colors.accent}. مفيش أي نص مكتوب داخل الصورة. مساحة فاضية في الصورة للعنوان. ${refs.length ? 'استخدم المنتج المرفق كما هو في المشهد.' : ''}`;
  return GEM.image(full, refs);
}
