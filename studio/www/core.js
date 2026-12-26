'use strict';
/* استوديو البراند — النواة: الدخول، التنقل، الحالة، أدوات مشتركة */

const S = { me: null, cfg: {}, brand: null, insights: null, research: [], content: [], results: [], videos: [], faqs: [], products: [], tab: 'home', ui: {} };
window.S = S;
const TABS = {}, ACT = {}, FORM = {}, CHG = {}, INP = {};
const NAV = [['home', '🏠', 'الرئيسية'], ['brand', '🎨', 'الهوية'], ['research', '🔎', 'البحث'], ['content', '✍️', 'المحتوى'], ['video', '🎬', 'المونتاج'], ['results', '📊', 'النتائج'], ['calendar', '🗓️', 'التقويم'], ['settings', '⚙️', 'الإعدادات']];
const ERR = { taken: 'الاسم ده مستخدم', badlogin: 'الاسم أو الرقم السري غلط', weak: 'الرقم السري قصير', network: 'مفيش إنترنت', toomany: 'محاولات كتير، استنى شوية', authoff: 'Email/Password مش مفعّل في Firebase', other: 'حصل خطأ، حاول تاني' };
const HOURS = 36e5;

/* ---------- أدوات ---------- */
const fmtD = s => s ? new Date(s.length > 10 ? s : s + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' }) : '—';
const fmtDT = ms => ms ? new Date(ms).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—';
const ago = ms => { if (!ms) return 'ما حصلش'; const h = (Date.now() - ms) / HOURS; return h < 1 ? 'من أقل من ساعة' : h < 48 ? `من ${Math.round(h)} ساعة` : `من ${Math.round(h / 24)} يوم`; };
const dbSave = (col, id, data) => api.set(col, id, clean(data));
const stripId = o => { const { id, ...r } = o; return r; };
const uniq = a => [...new Set(a)];
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const sum = a => a.reduce((s, x) => s + x, 0);
const fmtN = n => (n == null || isNaN(n)) ? '—' : Math.abs(n) >= 1000 ? (Math.round(n / 100) / 10).toLocaleString('en-US') + 'K' : (Math.round(n * 10) / 10).toLocaleString('en-US');
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const PLAT = { fb: 'فيسبوك', ig: 'إنستجرام', tt: 'تيك توك' };
const STAT = { idea: 'فكرة', planned: 'مخطط', ready: 'جاهز', filmed: 'اتصوّر', edited: 'اتمنتج', posted: 'اتنشر' };
const STAT_TAG = { idea: '', planned: 'amber', ready: '', filmed: '', edited: 'green', posted: 'green' };
const contentOf = id => S.content.find(c => c.id === id);
const labelIn = (map, k) => map[k] || k;

function dl(blobOrUrl, name) {
  const a = document.createElement('a'); a.href = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const dataURLtoBlob = u => { const [h, d] = u.split(','), m = /:(.*?);/.exec(h)[1], b = atob(d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: m }); };
const fileToDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

/* مؤشّر شغل طويل (بحث / توليد / مونتاج) */
let busyN = 0;
function busy(msg, pct) {
  let b = $('#busy'); if (!b) { b = document.createElement('div'); b.id = 'busy'; document.body.appendChild(b); }
  if (msg === false) { busyN = 0; b.classList.add('hidden'); return; }
  b.classList.remove('hidden'); b.innerHTML = `<div class="busybox"><div class="spin"></div><div>${esc(msg)}</div>${pct != null ? `<div class="bar"><i style="width:${Math.round(pct * 100)}%"></i></div>` : ''}</div>`;
}
async function work(msg, fn) {
  busy(msg);
  try { return await fn(s => busy(s || msg)); }
  catch (e) { console.error(e); toast(e instanceof GEM.GemError || e.message ? e.message : 'حصل خطأ'); return undefined; }
  finally { busy(false); }
}

/* ---------- سياق البراند للـ prompts ---------- */
const DEF_BRAND = () => ({
  name: 'Pet Shop', tagline: '', description: 'محل مستلزمات حيوانات أليفة (كلاب وقطط): أكل جاف ورطب، أدوية حشرات وديدان، إكسسوارات — توصيل داخل القاهرة والجيزة.', story: '', handle: '', location: 'القاهرة والجيزة، مصر',
  goals: { awareness: 25, sales: 35, engagement: 20, education: 20 },
  audience: [{ name: 'أصحاب القطط والكلاب الجدد', age: '20-35', who: 'ناس لسه جايبين حيوان أليف لأول مرة', needs: 'يعرفوا الأكل والعناية الصح', pains: 'خايفين يغلطوا، مش عارفين يثقوا في مين', where: 'فيسبوك وانستجرام وتيك توك', language: 'عامية مصرية' }],
  pillars: [{ name: 'نصايح عناية', desc: 'معلومات بسيطة عن التغذية والصحة', share: 35 }, { name: 'منتجات وعروض', desc: 'عرض المنتجات بقيمتها مش بسعرها بس', share: 30 }, { name: 'حياة الحيوانات (ترفيه)', desc: 'مواقف طريفة وقصص', share: 20 }, { name: 'ثقة وكواليس', desc: 'تجهيز الطلبات، آراء العملاء', share: 15 }],
  voice: { tone: 'ودود، بسيط، خبير من غير تعالي', dialect: 'عامية مصرية بسيطة', persona: 'صاحب محل بيحب الحيوانات وبينصح زي صديق', adjectives: 'دافي، صادق، مرح', do: 'جمل قصيرة\nابدأ بفايدة أو سؤال\nخاطب القارئ بـ«انت»\nاستخدم أمثلة من الحياة اليومية', dont: 'مفيش وعود طبية مضمونة\nمفيش مبالغة أو إعلانات كاذبة\nمفيش لغة رسمية جامدة', vocabulary: 'صحاب، حبيبك، قطتك، كلبك، أكله، دلعه', avoidWords: 'ضمان 100%, علاج نهائي', emojiPolicy: '1-3 إيموجي في البوست (🐾🐱🐶)، من غير زحمة', hashtagPolicy: '5-8 هاشتاجات: اسم البراند + الموضوع + عام', ctaStyle: 'دعوة واحدة واضحة: اطلب واتساب / ادخل التطبيق / اسأل في التعليقات', lengthRules: 'فيسبوك 40-90 كلمة، انستجرام 25-60، تيك توك سطر-سطرين', signature: '' },
  visual: { colors: { primary: '#2EA7C2', secondary: '#FBB92E', accent: '#EF6A2A', bg: '#FFFFFF', text: '#14313A' }, fontHeading: 'Cairo', fontBody: 'Cairo', logo: '', logoPos: 'top-right', radius: 28, imageStyle: 'ألوان مرحة مسطّحة، رسوم بسيطة وصور دافية، خلفيات نظيفة، حيوانات ظاهرة وسعيدة', layoutRules: 'العنوان كبير وواضح، مساحة فاضية حواليه، اللوجو دايمًا في ركن، شريط سفلي بالهاندل', textAlign: 'center', watermark: true },
  competitors: [], ideasText: ''
});
const brandOf = () => { const d = DEF_BRAND(), b = S.brand || {}; return { ...d, ...b, goals: { ...d.goals, ...(b.goals || {}) }, voice: { ...d.voice, ...(b.voice || {}) }, visual: { ...d.visual, ...(b.visual || {}), colors: { ...d.visual.colors, ...((b.visual || {}).colors || {}) } }, audience: (b.audience && b.audience.length) ? b.audience : d.audience, pillars: (b.pillars && b.pillars.length) ? b.pillars : d.pillars, competitors: b.competitors || [] }; };
function brandContext() {
  const b = brandOf(), v = b.voice, vis = b.visual;
  return `## البراند
الاسم: ${b.name}${b.tagline ? ' — ' + b.tagline : ''}
النشاط: ${b.description}
${b.story ? 'القصة: ' + b.story + '\n' : ''}المكان: ${b.location}
أهداف المحتوى (وزن %): توعية ${b.goals.awareness} / مبيعات ${b.goals.sales} / تفاعل ${b.goals.engagement} / تعليم ${b.goals.education}
## الجمهور المستهدف
${b.audience.map((a, i) => `${i + 1}) ${a.name} (${a.age}) — ${a.who}. احتياجه: ${a.needs}. مخاوفه: ${a.pains}. بيتواجد: ${a.where}. لغته: ${a.language}`).join('\n')}
## ركائز المحتوى
${b.pillars.map(p => `- ${p.name} (${p.share}%): ${p.desc}`).join('\n')}
## هوية الكتابة (التزم بيها حرفيًا)
النبرة: ${v.tone}. اللهجة: ${v.dialect}. الشخصية: ${v.persona}. الصفات: ${v.adjectives}.
افعل:\n${lines(v.do).map(x => '- ' + x).join('\n')}
لا تفعل:\n${lines(v.dont).map(x => '- ' + x).join('\n')}
مفردات مفضلة: ${v.vocabulary}. كلمات ممنوعة: ${v.avoidWords}.
الإيموجي: ${v.emojiPolicy}. الهاشتاجات: ${v.hashtagPolicy}. الـCTA: ${v.ctaStyle}. الأطوال: ${v.lengthRules}.${v.signature ? ' الإمضاء: ' + v.signature : ''}
## الهوية البصرية
ألوان: أساسي ${vis.colors.primary}، ثانوي ${vis.colors.secondary}، مميز ${vis.colors.accent}، خلفية ${vis.colors.bg}، نص ${vis.colors.text}. خط: ${vis.fontHeading}. أسلوب الصور: ${vis.imageStyle}. قواعد التصميم: ${vis.layoutRules}.`;
}
function learningContext() {
  const i = S.insights; if (!i) return '';
  const L = (t, a) => a && a.length ? `${t}:\n${a.map(x => '- ' + x).join('\n')}\n` : '';
  return `## دروس مستفادة من نتائج سابقة (طبّقها)\n${L('كرّر', i.doMore)}${L('تجنّب', i.avoid)}${L('قواعد الهوك', i.hookRules)}${L('تجارب جاية', i.nextExperiments)}`;
}
function memoryContext(type) {
  const prev = S.research.filter(r => r.type === type).sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  const titles = uniq(prev.flatMap(r => researchItems(r).map(x => x.title || x.name || x.type || '')).filter(Boolean)).slice(0, 30);
  return titles.length ? `## اللي بحثنا فيه قبل كده (لا تكرره، قدّم جديد أو تطوّر عليه)\n${titles.map(t => '- ' + t).join('\n')}` : '';
}
const researchItems = r => { const d = r.result || {}; return d.trends || d.videos || d.hooks || d.competitors || d.opportunities || d.items || []; };

/* ---------- الدخول ---------- */
function show(id) { ['auth', 'appRoot'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); }
async function showLogin(msg) {
  show('auth');
  if (!api) { $('#auth').innerHTML = `<div class="auth"><div class="logo">⚙️</div><h1>استوديو البراند</h1><div class="alert red">${esc(window.API_ERROR)}</div></div>`; return; }
  $('#auth').innerHTML = `<div class="auth"><img class="logoimg" src="logo.png" alt=""><h1>استوديو البراند</h1><p class="muted" style="text-align:center">بنفس اسم ورقم سري تطبيق التاجر</p>
    ${msg ? `<div class="alert red">${esc(msg)}</div>` : ''}
    <form class="card" data-form="login"><label>الاسم<input name="name" required autocomplete="username"></label>
      <label>الرقم السري<input name="pass" type="password" required autocomplete="current-password"></label>
      <button class="btn primary" type="submit">دخول</button></form>
    <p class="hint">لسه معندكش حساب؟ اعمله من تطبيق التاجر (حساب المالك أو مساعد)، وبعدين ادخل هنا بنفسه.</p></div>`;
}
FORM.login = async f => { const v = Object.fromEntries(new FormData(f)); try { await api.signIn(userEmail(v.name, 's'), v.pass); } catch (e) { showLogin(ERR[authErrorKey(e)]); } };
let booting = false, unsubs = [];
async function boot(uid) {
  if (booting) return; booting = true;
  try {
    const st = await api.get('staff', uid);
    if (!st || st.active === false) { await api.signOut(); showLogin('الحساب ده مش مسموح له'); return; }
    S.me = { uid, ...st }; startApp();
  } catch (e) { showLogin('تعذر الاتصال بالسيرفر. اتأكد من الإنترنت ومن تحديث قواعد الأمان (دليل الإعداد).'); } finally { booting = false; }
}
let paintQ = 0;
function paint() { if (paintQ) return; paintQ = requestAnimationFrame(() => { paintQ = 0; if (!S.ui.freeze) render(); }); }
function startApp() {
  show('appRoot'); stopApp();
  const col = (name, key) => unsubs.push(api.listen(name, l => { S[key] = l; paint(); }));
  col('studio_research', 'research'); col('studio_content', 'content'); col('studio_results', 'results'); col('studio_videos', 'videos'); col('studio_faq', 'faqs'); col('products', 'products');
  unsubs.push(api.listenDoc('studio', 'config', c => { S.cfg = c || {}; paint(); }));
  unsubs.push(api.listenDoc('studio', 'brand', c => { S.brand = c; paint(); }));
  unsubs.push(api.listenDoc('studio', 'insights', c => { S.insights = c; paint(); }));
  window.onApiError = () => toast('مشكلة صلاحيات — حدّث قواعد Firestore (دليل الإعداد)');
  render(); startTimers();
}
function stopApp() { unsubs.forEach(u => { try { u(); } catch (e) { /* ignore */ } }); unsubs = []; clearInterval(startTimers.t); }

/* ---------- التنقل والرسم ---------- */
function renderNav() {
  $('#tabs').innerHTML = NAV.map(([k, ic, lb]) => `<button data-act="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}"><span>${ic}</span>${lb}</button>`).join('');
}
function render() {
  if (!S.me) return;
  const t = TABS[S.tab] || TABS.home; renderNav();
  $('#title').textContent = NAV.find(n => n[0] === S.tab)[2];
  const active = document.activeElement; if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) && active.closest('#view') && !S.ui.force) return;   // ما نقطعش الكتابة
  $('#view').innerHTML = t.render(); if (t.after) t.after();
}
function go(tab) { S.tab = tab; S.ui = {}; window.scrollTo(0, 0); render(); }
ACT.tab = d => go(d.tab);
ACT.closeSheet = () => closeSheet();
ACT.confirmPick = d => { const fn = (window.__confirm || [])[+d.i]; closeSheet(); if (fn) fn(); };
ACT.logout = () => api.signOut();
function rerender() { S.ui.force = true; render(); S.ui.force = false; }

/* ---------- مؤقّتات: بحث دوري + تذكير النتائج ---------- */
const researchDue = () => { const h = +S.cfg.researchHours || 10; return S.cfg.autoResearch && (Date.now() - (S.cfg.lastResearchAt || 0)) >= h * HOURS; };
const postedItems = () => S.content.filter(c => c.status === 'posted');
const lastResultAt = () => Math.max(0, ...S.results.map(r => r.checkedAt || 0));
const resultsDue = () => postedItems().length > 0 && (Date.now() - lastResultAt()) >= 10 * HOURS;
function startTimers() {
  clearInterval(startTimers.t);
  startTimers.t = setInterval(() => {
    if (!S.me || document.hidden) return;
    if (researchDue() && GEM.hasKey() && !S.ui.researching && window.runAllResearch) { toast('⏱️ بدأ البحث الدوري'); runAllResearch(true); }
    paint();
  }, 5 * 60 * 1000);
  setTimeout(() => { if (S.me && researchDue() && GEM.hasKey() && window.runAllResearch) runAllResearch(true); }, 4000);
}

/* ---------- أحداث ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (t && ACT[t.dataset.act]) { e.preventDefault(); ACT[t.dataset.act](t.dataset, t); } else if (e.target.id === 'sheet') closeSheet();
});
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (f && FORM[f.dataset.form]) { e.preventDefault(); FORM[f.dataset.form](f); } });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.chg; if (k && CHG[k]) CHG[k](e.target); });
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.inp; if (k && INP[k]) INP[k](e.target); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) paint(); });

/* ---------- الصفحة الرئيسية ---------- */
TABS.home = {
  render() {
    const key = GEM.hasKey(), due = [], nowD = today();
    if (!key) due.push(`<div class="alert amber">🔑 حط مفتاح Gemini الأول عشان البحث والتوليد يشتغلوا. <a href="#" data-act="tab" data-tab="settings"><b>الإعدادات ←</b></a></div>`);
    if (!S.brand || !S.brand.name) due.push(`<div class="alert amber">🎨 كمّل هوية البراند — كل التوليد بيعتمد عليها. <a href="#" data-act="tab" data-tab="brand"><b>الهوية ←</b></a></div>`);
    if (resultsDue()) due.push(`<div class="banner" style="position:static">📊 عدّى أكتر من 10 ساعات على آخر تحديث للنتائج — سجّل نتايج المنشورات <a href="#" data-act="tab" data-tab="results" style="color:#fff;text-decoration:underline">دلوقتي</a></div>`);
    if (S.cfg.autoResearch && researchDue()) due.push(`<div class="alert amber">🔎 وقت البحث الدوري. <button class="btn sm" data-act="runAll">شغّله دلوقتي</button></div>`);
    const upcoming = S.content.filter(c => c.plannedDate && c.plannedDate >= nowD && c.status !== 'posted').sort((a, b) => (a.plannedDate + (a.plannedTime || '')).localeCompare(b.plannedDate + (b.plannedTime || ''))).slice(0, 5);
    const lastR = S.research.reduce((m, r) => Math.max(m, r.createdAt || 0), 0);
    return `${due.join('')}
      <div class="stats"><div class="stat"><small>أبحاث محفوظة</small><b>${S.research.length}</b><small>آخر بحث ${ago(lastR)}</small></div>
        <div class="stat"><small>محتوى</small><b>${S.content.length}</b><small>${postedItems().length} اتنشر</small></div>
        <div class="stat"><small>سجلات نتائج</small><b>${S.results.length}</b><small>آخر تحديث ${ago(lastResultAt())}</small></div>
        <div class="stat"><small>فيديوهات اتمنتجت</small><b>${S.videos.length}</b></div></div>
      <h2 class="sec">الجاي في الخطة</h2>
      ${upcoming.map(c => `<div class="card line"><div><b>${esc(c.title)}</b><div class="muted">🗓️ ${fmtD(c.plannedDate)} ${esc(c.plannedTime || '')} · ${esc((c.platforms || []).map(p => PLAT[p]).join('، '))}</div></div><span class="tag ${STAT_TAG[c.status]}">${STAT[c.status] || ''}</span></div>`).join('') || '<div class="empty">مفيش مواعيد قادمة. اعمل خطة الشهر من «التقويم».</div>'}
      <h2 class="sec">ابدأ من هنا</h2>
      <div class="menu"><button data-act="tab" data-tab="research"><span>🔎</span>ابحث عن ترندات وأفكار</button><button data-act="tab" data-tab="content"><span>✍️</span>اعمل محتوى جديد</button>
        <button data-act="tab" data-tab="video"><span>🎬</span>مونتاج فيديو</button><button data-act="tab" data-tab="results"><span>📊</span>سجّل نتايج</button></div>`;
  }
};
ACT.runAll = () => window.runAllResearch && runAllResearch(false);

/* ---------- الإعدادات ---------- */
TABS.settings = {
  render() {
    const c = S.cfg;
    return `<form class="card" data-form="saveCfg"><h2>🔑 Gemini</h2>
      <p class="muted">اعمل مفتاح مجاني من <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> وحطه هنا. بيتخزن للفريق بس.</p>
      <label>مفتاح Gemini API<input name="geminiKey" type="password" dir="ltr" value="${esc(c.geminiKey || '')}" autocomplete="off"></label>
      <div class="row2"><label>موديل النص<input name="model" dir="ltr" value="${esc(c.model || '')}" placeholder="gemini-2.5-flash"></label><label>موديل الصور<input name="imageModel" dir="ltr" value="${esc(c.imageModel || '')}" placeholder="gemini-2.5-flash-image"></label></div>
      <button type="button" class="btn block" data-act="detectModels" style="margin-bottom:8px">🔍 اكتشف الموديلات المتاحة لمفتاحي</button>
      <h2>⏱️ البحث الدوري</h2>
      <label><input type="checkbox" name="autoResearch" ${c.autoResearch ? 'checked' : ''} style="width:auto;margin-inline-end:6px"> شغّل البحث تلقائي كل مدة (طول ما المنصة مفتوحة)</label>
      <div class="row2"><label>كل كام ساعة<input name="researchHours" type="number" min="1" step="1" value="${esc(c.researchHours || 10)}"></label><label>بوستات في الأسبوع (للخطة)<input name="postsPerWeek" type="number" min="1" max="21" value="${esc(c.postsPerWeek || 5)}"></label></div>
      <button class="btn primary" type="submit">حفظ</button></form>
      <div class="card"><h2>🧪 اختبار</h2><button class="btn block" data-act="testGemini">جرّب الاتصال بـ Gemini</button></div>
      <div class="card"><h2>💾 نسخة احتياطية</h2><button class="btn block" data-act="exportAll">نزّل كل البيانات (JSON)</button></div>
      <div class="card"><div class="line"><span>👤 ${esc(S.me.name || '')}</span><button class="btn sm danger" data-act="logout">خروج</button></div></div>`;
  }
};
FORM.saveCfg = async f => {
  const fd = new FormData(f), v = Object.fromEntries(fd);
  const cfg = { ...stripId(S.cfg), geminiKey: v.geminiKey.trim(), model: v.model.trim(), imageModel: v.imageModel.trim(), autoResearch: f.autoResearch.checked, researchHours: num(v.researchHours) || 10, postsPerWeek: num(v.postsPerWeek) || 5 };
  await dbSave('studio', 'config', cfg); toast('✔ اتحفظ');
};
ACT.detectModels = () => work('بدوّر على الموديلات…', async () => {
  const f = document.querySelector('[data-form=saveCfg]'); const k = f.geminiKey.value.trim(); if (!k) return toast('حط المفتاح الأول');
  S.cfg = { ...S.cfg, geminiKey: k };
  const names = await GEM.listModels(), p = GEM.pickModels(names);
  if (p.model) f.model.value = p.model; if (p.imageModel) f.imageModel.value = p.imageModel;
  toast(`لقيت ${names.length} موديل — اخترت ${p.model || '؟'} ${p.imageModel ? '+ ' + p.imageModel : '(مفيش موديل صور)'} — اضغط حفظ`);
});
ACT.testGemini = () => work('بجرّب Gemini…', async () => { const r = await GEM.ask({ prompt: 'قل: تمام، الاتصال شغال — في جملة واحدة بالمصري.', temperature: 0.2 }); toast('✔ ' + r.text.trim().slice(0, 80)); });
ACT.exportAll = () => {
  const data = { exportedAt: new Date().toISOString(), brand: S.brand, insights: S.insights, research: S.research, content: S.content, results: S.results, videos: S.videos, faqs: S.faqs };
  dl(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), `studio-backup-${today()}.json`);
};

/* ---------- تشغيل ---------- */
if (!api) showLogin();
else api.onAuth(u => { if (!u) { stopApp(); S.me = null; showLogin(); } else boot(u.uid); });
