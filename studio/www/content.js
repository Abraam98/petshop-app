'use strict';
/* تبويب المحتوى: توليد بوستات + هوكس + سكريبت + shot list + صور، وكلها بتتربط بالبحث والهوية */
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const PILLS = () => brandOf().pillars.map(p => p.name);
const ctitle = c => c.title || 'بدون عنوان';

function researchDigest() {
  const parts = [];
  Object.keys(RTYPES).forEach(t => {
    const r = S.research.filter(x => x.type === t).sort((a, b) => b.createdAt - a.createdAt)[0]; if (!r) return;
    const d = r.result || {}, items = researchItems(r).slice(0, 6).map(x => '• ' + Object.values(x).filter(v => typeof v === 'string').join(' | ').slice(0, 260)).join('\n');
    parts.push(`### ${RTYPES[t].label}\n${d.summary || ''}\n${(d.patterns || []).join(' • ')}\n${items}`);
  });
  return parts.length ? `## نتائج بحثنا الأخيرة (استفد منها)\n${parts.join('\n')}`.slice(0, 7000) : '';
}
function topPerformers() {
  const rows = S.results.map(r => ({ r, c: contentOf(r.contentId) })).filter(x => x.c).sort((a, b) => (b.r.views || 0) - (a.r.views || 0)).slice(0, 4);
  return rows.length ? `## أفضل ما نجح عندنا\n${rows.map(({ r, c }) => `- "${ctitle(c)}" هوك: «${c.hookText || ''}» (${c.hookType || ''}) → مشاهدات ${r.views || 0}، رسايل ${r.messages || 0}`).join('\n')}` : '';
}
const GEN_SCHEMA = `{"hooks":[{"type":"سؤال|رقم|صدمة|قصة|مشكلة وحل|فضول|مقارنة","text":"","why":""}],"chosenHook":0,
"posts":{"fb":"نص بوست فيسبوك كامل","ig":"كابشن انستجرام","tt":"كابشن تيك توك قصير"},
"hashtags":["#"],"cta":"دعوة واحدة واضحة",
"shotList":[{"n":1,"shot":"وصف اللقطة","sec":3,"note":"زاوية/إضاءة/حركة"}],
"script":{"totalSec":30,"scenes":[{"n":1,"time":"0-3","visual":"","voice":"الكلام المنطوق بالمصري","onscreen":"نص على الشاشة","broll":"لقطة مساعدة اختيارية"}]},
"images":[{"template":"hook|product|photo|tip|cta","size":"sq|po|st","headline":"عنوان قصير جدًا","sub":"سطر فرعي","cta":"","bgPrompt":"وصف خلفية للصورة بالإنجليزي"}],
"brollIdeas":[""]}`;

async function genContent(c, only) {
  const b = brandOf(), prod = S.products.find(p => p.id === c.productId);
  const r = await GEM.askJSON({
    temperature: 0.85,
    system: 'أنت كاتب محتوى سوشيال ميديا ومخرج فيديوهات قصيرة محترف للسوق المصري. التزم بهوية الكتابة حرفيًا ولا تخالف قواعد «لا تفعل». ممنوع وعود طبية أو أرقام مخترعة أو خصومات مش موجودة. رد JSON صالح فقط.',
    prompt: `${brandContext()}\n${learningContext()}\n${topPerformers()}\n${researchDigest()}\n\n## الموضوع المطلوب\nالعنوان: ${c.title}\nالزاوية/الفكرة: ${c.angle || '—'}\nالركيزة: ${c.pillar || '—'}\nالمنصات: ${(c.platforms || []).map(p => PLAT[p]).join('، ')}\n${prod ? `المنتج: ${prod.name}${prod.size ? ' — ' + prod.size : ''}${prod.price ? ' — السعر ' + prod.price + ' ج' : ''}\n` : 'من غير منتج محدد (محتوى عام).\n'}${c.hookIdea ? 'فكرة هوك مقترحة: ' + c.hookIdea + '\n' : ''}${c.notes ? 'ملاحظات: ' + c.notes + '\n' : ''}\n${only === 'hookall' ? `## المطلوب: الهوك المعتمد بقى «${c.hookText}» (${c.hookType || ''}). أعد كتابة posts (فيسبوك وانستجرام وتيك توك) والسكريبت وshotList بحيث يبدأوا بالهوك ده حرفيًا أو بنسخة قريبة جدًا منه، مع الحفاظ على نفس الموضوع والمعلومات والـCTA (${c.cta || ''}). رجّع posts وscript وshotList بس.` : only === 'script' ? `## المطلوب: اكتب السكريبت وshotList فقط (script, shotList, brollIdeas). استخدم الهوك ده كأول مشهد حرفيًا: «${c.hookText}»` : `## المطلوب\n1) 5 هوكس بأنواع مختلفة مبنية على نتائج البحث، واختر الأنسب للموضوع والجمهور (chosenHook = رقمه من 0).\n2) بوست فيسبوك + كابشن انستجرام + كابشن تيك توك (كلها تبدأ بالهوك المختار أو نسخة منه وتلتزم أطوال الهوية).\n3) هاشتاجات + CTA واحد.\n4) shotList للتصوير.\n5) سكريبت فيديو ${(c.platforms || []).includes('tt') ? 'قصير 20-40 ثانية' : '30-45 ثانية'}: أول 3 ثواني = الهوك، بعدين فايدة/قصة، وآخره CTA. كل مشهد فيه الكلام والصورة والنص على الشاشة.\n6) 3 أفكار صور للبوست (تنوّع القوالب)${prod ? ' واستخدم قالب product لواحدة منها' : ''}.\n7) أفكار لقطات مساعدة (b-roll).`}\n\nرجّع JSON بالشكل ده (الحقول المطلوبة بس):\n${GEN_SCHEMA}`
  });
  return r.data;
}
function mergeGen(c, g, only) {
  const u = {};
  if (only === 'hookall') { if (g.posts) u.posts = { fb: g.posts.fb || '', ig: g.posts.ig || '', tt: g.posts.tt || '' }; }
  else if (only !== 'script') {
    if (g.hooks) { u.hooks = g.hooks; const h = g.hooks[+g.chosenHook || 0] || g.hooks[0]; if (h) { u.hookText = h.text; u.hookType = h.type; } }
    if (g.posts) u.posts = { fb: g.posts.fb || '', ig: g.posts.ig || '', tt: g.posts.tt || '' };
    if (g.hashtags) u.hashtags = g.hashtags; if (g.cta) u.cta = g.cta;
    if (g.images) u.imageIdeas = g.images;
  }
  if (g.shotList) u.shotList = g.shotList; if (g.script) u.script = g.script; if (g.brollIdeas) u.brollIdeas = g.brollIdeas;
  u.generatedAt = Date.now(); if (c.status === 'idea') u.status = 'ready';
  return u;
}

/* ---------- قائمة المحتوى ---------- */
TABS.content = {
  render() {
    if (S.ui.cid && contentOf(S.ui.cid)) return detailHtml(contentOf(S.ui.cid));
    const f = S.ui.cf || 'all', list = [...S.content].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).filter(c => f === 'all' || c.status === f);
    return `<button class="btn primary block" data-act="newContent">➕ محتوى جديد</button>
      <div class="chips" style="margin-top:10px"><button class="chip ${f === 'all' ? 'on' : ''}" data-act="cfilter" data-f="all">الكل (${S.content.length})</button>${Object.entries(STAT).map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-act="cfilter" data-f="${k}">${l} ${S.content.filter(c => c.status === k).length}</button>`).join('')}</div>
      ${list.map(c => `<div class="card clickable" data-act="openContent" data-id="${c.id}"><div class="line"><b>${esc(ctitle(c))}</b><span class="tag ${STAT_TAG[c.status]}">${STAT[c.status] || ''}</span></div>
        <div class="muted">${esc(c.pillar || '')} · ${esc((c.platforms || []).map(p => PLAT[p]).join('، '))}${c.plannedDate ? ' · 🗓️ ' + fmtD(c.plannedDate) + ' ' + esc(c.plannedTime || '') : ''}</div>
        ${c.hookText ? `<div class="hookline">🪝 ${esc(c.hookText)}</div>` : ''}${(c.thumbs || []).length ? `<div class="thumbs">${c.thumbs.slice(0, 4).map(t => `<img src="${t}" alt="">`).join('')}</div>` : ''}</div>`).join('') || '<div class="empty">مفيش محتوى لسه. اضغط «محتوى جديد» أو حوّل نتيجة بحث لمحتوى.</div>'}`;
  }
};
ACT.cfilter = d => { S.ui.cf = d.f; rerender(); };
ACT.openContent = d => { S.ui = { cid: d.id }; window.scrollTo(0, 0); rerender(); };
ACT.backContent = () => { S.ui = {}; rerender(); };

/* ---------- محتوى جديد ---------- */
window.newContentSheet = function (pre = {}) {
  if (S.tab !== 'content') { S.tab = 'content'; S.ui = {}; render(); }
  const prods = [...S.products].sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  S.ui.pre = pre;
  openSheet('محتوى جديد', `<form data-form="newContent">
    <label>العنوان / الموضوع<input name="title" required value="${esc(pre.title || '')}" placeholder="مثال: إزاي تختار أكل قطتك الصغيرة"></label>
    <label>الزاوية أو الفكرة<textarea name="angle" rows="2">${esc(pre.angle || '')}</textarea></label>
    <label>فكرة هوك (اختياري)<input name="hookIdea" value="${esc(pre.hookIdea || '')}"></label>
    <div class="row2"><label>الركيزة<select name="pillar">${PILLS().map(p => `<option>${esc(p)}</option>`).join('')}</select></label>
      <label>منتج (اختياري)<select name="productId"><option value="">— من غير منتج —</option>${prods.map(p => `<option value="${p.id}">${esc(p.name)}${p.size ? ' · ' + esc(p.size) : ''}</option>`).join('')}</select></label></div>
    <div class="chips">${Object.entries(PLAT).map(([k, l]) => `<label class="chip on2"><input type="checkbox" name="pl_${k}" checked style="width:auto"> ${l}</label>`).join('')}</div>
    <div class="row2"><label>تاريخ النشر<input name="plannedDate" type="date" value="${esc(pre.plannedDate || '')}"></label><label>الساعة<input name="plannedTime" type="time"></label></div>
    <button class="btn primary block" type="submit" style="margin-bottom:8px">✨ احفظ وولّد المحتوى</button>
    <button class="btn block" type="button" data-act="saveIdeaOnly">احفظ كفكرة بس</button></form>`);
};
ACT.newContent = () => window.newContentSheet({});
function readNew(f) {
  const v = Object.fromEntries(new FormData(f));
  return { title: v.title.trim(), angle: v.angle.trim(), hookIdea: (v.hookIdea || '').trim(), pillar: v.pillar, productId: v.productId || '', platforms: Object.keys(PLAT).filter(k => v['pl_' + k]), plannedDate: v.plannedDate || '', plannedTime: v.plannedTime || '', refs: (S.ui.pre || {}).refs || [], createdAt: Date.now(), by: S.me.name, status: 'idea' };
}
async function createAndGen(f, gen) {
  const c = readNew(f); if (!c.title) return; c.id = api.newId('studio_content'); if (c.plannedDate) c.status = 'planned';
  closeSheet(); S.ui = { cid: c.id }; await dbSave('studio_content', c.id, stripId(c)); S.content = [...S.content.filter(x => x.id !== c.id), c];
  if (gen) await work('✨ بكتب المحتوى بهوية البراند…', async () => { const g = await genContent(c); await api.update('studio_content', c.id, clean(mergeGen(c, g))); toast('✔ المحتوى جاهز'); });
  rerender();
}
FORM.newContent = f => createAndGen(f, true);
ACT.saveIdeaOnly = () => createAndGen(document.querySelector('[data-form=newContent]'), false);

/* ---------- تفاصيل محتوى ---------- */
const ta = (c, path, label, rows = 5) => `<label>${label} <button type="button" class="btn sm" data-act="copyF" data-f="${path}">نسخ</button><textarea rows="${rows}" data-chg="cfield" data-f="${path}">${esc(getPath(c, path) || '')}</textarea></label>`;
function detailHtml(c) {
  const sc = (c.script && c.script.scenes) || [], pr = S.products.find(p => p.id === c.productId), hooks = c.hooks || [];
  return `<button class="btn sm" data-act="backContent">→ رجوع</button>
  <div class="card"><div class="line"><h2 style="margin:0">${esc(ctitle(c))}</h2><button class="btn sm danger" data-act="delContent" data-id="${c.id}">حذف</button></div>
    <div class="muted">${esc(c.pillar || '')} · ${esc((c.platforms || []).map(p => PLAT[p]).join('، '))}${pr ? ' · 📦 ' + esc(pr.name) : ''}</div>
    ${c.angle ? `<p>${esc(c.angle)}</p>` : ''}
    <div class="row2"><label>الحالة<select data-chg="cstatus">${Object.entries(STAT).map(([k, l]) => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>تاريخ النشر<input type="date" data-chg="cfield" data-f="plannedDate" value="${esc(c.plannedDate || '')}"></label></div>
    <label>ساعة النشر<input type="time" data-chg="cfield" data-f="plannedTime" value="${esc(c.plannedTime || '')}"></label>
    <div class="row2"><button class="btn primary" data-act="genContent" data-id="${c.id}">${c.generatedAt ? '🔄 ولّد من جديد' : '✨ ولّد المحتوى'}</button>
      <button class="btn" data-act="toVideo" data-id="${c.id}">🎬 مونتاج الفيديو</button></div></div>
  ${hooks.length ? `<div class="card"><h2>🪝 الهوك</h2>${hooks.map((h, i) => `<div class="hookopt ${h.text === c.hookText ? 'on' : ''}" data-act="pickHook" data-i="${i}" data-id="${c.id}"><b>${esc(h.text)}</b><div class="muted">${esc(h.type || '')} — ${esc(h.why || '')}</div></div>`).join('')}
    <p class="muted">اختيار هوك لوحده ما بيغيّرش البوستات ولا السكريبت. اضغط الزرار تحت عشان يتبني عليه.</p><button class="btn primary block" data-act="applyHook" data-id="${c.id}">🔄 طبّق الهوك على البوستات والسكريبت</button></div>` : ''}
  ${c.posts ? `<div class="card"><h2>📝 البوستات</h2>${(c.platforms || []).includes('fb') || true ? ta(c, 'posts.fb', '📘 فيسبوك', 7) : ''}${ta(c, 'posts.ig', '📸 كابشن انستجرام', 5)}${ta(c, 'posts.tt', '🎵 كابشن تيك توك', 3)}
    <label>#️⃣ هاشتاجات <button type="button" class="btn sm" data-act="copyF" data-f="hashtags">نسخ</button><input data-chg="cfield" data-f="hashtags" data-t="tags" value="${esc((c.hashtags || []).join(' '))}"></label>
    <label>📣 CTA<input data-chg="cfield" data-f="cta" value="${esc(c.cta || '')}"></label></div>` : ''}
  ${sc.length ? `<div class="card"><div class="line"><h2 style="margin:0">🎬 السكريبت (${esc((c.script || {}).totalSec || '')} ث)</h2><button class="btn sm" data-act="genScript" data-id="${c.id}">أعد كتابة السكريبت</button></div>
    ${sc.map(s => `<div class="sub scene"><b>مشهد ${esc(s.n)} · ${esc(s.time || '')}ث</b><div class="kv"><span>🎙️</span><div>${esc(s.voice || '')}</div></div><div class="kv"><span>👁️</span><div>${esc(s.visual || '')}</div></div>${s.onscreen ? `<div class="kv"><span>🔤</span><div>${esc(s.onscreen)}</div></div>` : ''}${s.broll ? `<div class="kv"><span>🎞️</span><div>${esc(s.broll)}</div></div>` : ''}</div>`).join('')}
    <button class="btn sm" data-act="copyScript" data-id="${c.id}">نسخ السكريبت</button></div>` : ''}
  ${(c.shotList || []).length ? `<div class="card"><h2>📋 Shot list للتصوير</h2>${c.shotList.map(s => `<div class="sub"><b>${esc(s.n)}.</b> ${esc(s.shot)} <span class="muted">· ${esc(s.sec || '')}ث · ${esc(s.note || '')}</span></div>`).join('')}
    ${(c.brollIdeas || []).length ? `<div class="muted">🎞️ لقطات مساعدة: ${c.brollIdeas.map(esc).join(' • ')}</div>` : ''}</div>` : ''}
  <div class="card"><h2>🖼️ الصور</h2>
    <div class="thumbs big">${(c.images || []).map((im, i) => `<div class="imgcell"><img src="${im.thumb}" data-act="showAsset" data-id="${im.id}" alt=""><div class="row2"><button class="btn sm" data-act="dlAsset" data-id="${im.id}">تحميل</button><button class="btn sm danger" data-act="delAsset" data-cid="${c.id}" data-i="${i}">حذف</button></div></div>`).join('') || '<div class="empty">لسه مفيش صور</div>'}</div>
    ${(c.imageIdeas || []).length ? `<div class="chips">${c.imageIdeas.map((x, i) => `<button class="chip" data-act="designIdea" data-id="${c.id}" data-i="${i}">🎨 ${esc(String(x.headline || x.template).slice(0, 24))}</button>`).join('')}</div>` : ''}
    <button class="btn block" data-act="designNew" data-id="${c.id}">➕ صمّم صورة</button></div>`;
}
CHG.cfield = async el => {
  const c = contentOf(S.ui.cid); if (!c) return; let v = el.value;
  if (el.dataset.t === 'tags') v = v.split(/\s+/).filter(Boolean).map(t => t.startsWith('#') ? t : '#' + t);
  await api.update('studio_content', c.id, { [el.dataset.f]: v }); toast('✔');
};
CHG.cstatus = async el => { const c = contentOf(S.ui.cid), u = { status: el.value }; if (el.value === 'posted' && !c.postedAt) u.postedAt = Date.now(); await api.update('studio_content', c.id, u); toast(el.value === 'posted' ? '✔ اتحدد إنه اتنشر — سجّل نتايجه من تبويب النتائج' : '✔'); };
ACT.pickHook = async d => { const c = contentOf(d.id), h = c.hooks[+d.i]; await api.update('studio_content', c.id, { hookText: h.text, hookType: h.type }); };
ACT.copyF = d => { const c = contentOf(S.ui.cid), v = getPath(c, d.f); navigator.clipboard.writeText(Array.isArray(v) ? v.join(' ') : v || '').then(() => toast('✔ اتنسخ')); };
ACT.copyScript = d => { const c = contentOf(d.id); navigator.clipboard.writeText(((c.script || {}).scenes || []).map(s => `مشهد ${s.n} (${s.time}ث)\nكلام: ${s.voice}\nصورة: ${s.visual}\nعلى الشاشة: ${s.onscreen || ''}`).join('\n\n')).then(() => toast('✔ اتنسخ')); };
ACT.genContent = d => { const c = contentOf(d.id); return work('✨ بكتب المحتوى بهوية البراند…', async () => { const g = await genContent(c); await api.update('studio_content', c.id, clean(mergeGen(c, g))); toast('✔ اتولّد'); }); };
ACT.applyHook = d => { const c = contentOf(d.id); return work('🔄 بعدّل البوستات والسكريبت على الهوك…', async () => { const g = await genContent(c, 'hookall'); await api.update('studio_content', c.id, clean(mergeGen(c, g, 'hookall'))); toast('✔ اتحدّثوا على الهوك الجديد'); }); };
ACT.genScript = d => { const c = contentOf(d.id); return work('🎬 بكتب السكريبت على الهوك المختار…', async () => { const g = await genContent(c, 'script'); await api.update('studio_content', c.id, clean(mergeGen(c, g, 'script'))); toast('✔ اتحدّث السكريبت'); }); };
ACT.delContent = d => confirmSheet('حذف المحتوى', 'هيتمسح المحتوى وصوره، ونتايجه المسجّلة هتفضل بس من غير ربط.', [{ label: 'احذف', cls: 'danger', fn: async () => { const c = contentOf(d.id); for (const im of (c.images || [])) api.del('studio_assets', im.id).catch(() => { }); await api.del('studio_content', d.id); S.ui = {}; } }]);
ACT.toVideo = d => { S.vidFor = d.id; go('video'); };

/* ---------- تصميم الصور ---------- */
let designCv = null;
function designSheet(c, idea = {}) {
  const pr = S.products.find(p => p.id === c.productId), brand = brandOf();
  S.ui.dz = { cid: c.id, bg: null, logo: '', prod: pr && productImg(pr.id) || '' }; S.ui.freeze = false;
  openSheet('🎨 تصميم صورة', `<form data-form="designGo" id="dzf">
    <div class="row2"><label>القالب<select name="template" data-chg="dzRedraw">${Object.entries(IMG_TPL).map(([k, l]) => `<option value="${k}" ${idea.template === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>المقاس<select name="size" data-chg="dzRedraw">${Object.entries(IMG_SIZES).map(([k, v]) => `<option value="${k}" ${(idea.size || 'sq') === k ? 'selected' : ''}>${v[2]}</option>`).join('')}</select></label></div>
    <label>العنوان<input name="headline" data-inp="dzRedraw" value="${esc(idea.headline || c.hookText || c.title)}"></label>
    <label>سطر فرعي<input name="sub" data-inp="dzRedraw" value="${esc(idea.sub || '')}"></label>
    <label>زرار / CTA<input name="cta" data-inp="dzRedraw" value="${esc(idea.cta || '')}"></label>
    <label>خلفية AI (وصف بالإنجليزي)<input name="bgPrompt" dir="ltr" value="${esc(idea.bgPrompt || '')}" placeholder="a happy cat next to a bowl of food, soft light"></label>
    <div class="row2"><button class="btn" type="button" data-act="dzAI">🤖 ولّد خلفية بالـAI</button>
      <label class="btn" style="text-align:center">📁 ارفع صورة<input type="file" accept="image/*" data-chg="dzUpload" hidden></label></div>
    ${pr ? `<label><input type="checkbox" name="useProd" checked data-chg="dzRedraw" style="width:auto"> استخدم صورة المنتج (${esc(pr.name)})</label>` : ''}
    <label class="btn" style="text-align:center">🖼️ اختار لوجو لوضعه على الصورة (اختياري)<input type="file" accept="image/*" data-chg="dzLogo" hidden></label>
    <div class="dzprev"><canvas id="dzcv"></canvas></div>
    <button class="btn primary block" type="submit">💾 احفظ الصورة</button></form>`);
  setTimeout(dzDraw, 50);
}
let dzT = 0;
async function dzDraw() {
  const f = $('#dzf'); if (!f) return; const d = S.ui.dz;
  const cv = await composeImage({ template: f.template.value, size: f.size.value, headline: f.headline.value, sub: f.sub.value, cta: f.cta.value, bg: d.bg, logo: d.logo, product: (!f.useProd || f.useProd.checked) ? d.prod : '' });
  designCv = cv; const view = $('#dzcv'); if (!view) return; view.width = cv.width / 3; view.height = cv.height / 3; view.getContext('2d').drawImage(cv, 0, 0, view.width, view.height);
}
CHG.dzLogo = async el => { const f = el.files[0]; S.ui.dz.logo = f ? await fileToPNG(f, 600) : ''; dzDraw(); };
CHG.dzRedraw = () => dzDraw(); INP.dzRedraw = () => { clearTimeout(dzT); dzT = setTimeout(dzDraw, 250); };
CHG.dzUpload = async el => { const f = el.files[0]; if (!f) return; S.ui.dz.bg = await compressImage(f, 1400, .85); dzDraw(); };
ACT.dzAI = () => { const f = $('#dzf'), p = f.bgPrompt.value.trim(); if (!p) return toast('اكتب وصف الخلفية'); return work('🤖 بولّد الصورة…', async () => { S.ui.dz.bg = await aiBackground(p, S.ui.dz.prod); await dzDraw(); }); };
FORM.designGo = async () => {
  if (!designCv) return; const d = S.ui.dz, c = contentOf(d.cid), id = api.newId('studio_assets');
  await work('بحفظ الصورة…', async () => {
    const full = canvasURL(designCv), thumb = thumbOf(designCv);
    await dbSave('studio_assets', id, { contentId: c.id, data: full, createdAt: Date.now() });
    const imgs = [...(c.images || []), { id, thumb }].slice(-8); await api.update('studio_content', c.id, { images: imgs, thumbs: imgs.map(i => i.thumb) });
  }); closeSheet(); toast('✔ اتحفظت الصورة');
};
ACT.designNew = d => designSheet(contentOf(d.id));
ACT.designIdea = d => { const c = contentOf(d.id); designSheet(c, c.imageIdeas[+d.i]); };
async function assetURL(id) { const a = await api.get('studio_assets', id); return a && a.data; }
ACT.showAsset = async d => { const u = await assetURL(d.id); if (u) openSheet('الصورة', `<img src="${u}" style="width:100%;border-radius:12px" alt="">`); };
ACT.dlAsset = async d => { const u = await assetURL(d.id); if (u) dl(u, `post-${d.id.slice(0, 6)}.jpg`); };
ACT.delAsset = async d => { const c = contentOf(d.cid), im = c.images[+d.i]; const imgs = c.images.filter((_, i) => i !== +d.i); await api.update('studio_content', c.id, { images: imgs, thumbs: imgs.map(i => i.thumb) }); api.del('studio_assets', im.id).catch(() => { }); };
