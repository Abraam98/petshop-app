'use strict';
/* تبويب الهوية: براند + جمهور + هوية بصرية + هوية الكتابة والعرض */
const FONTS = ['Cairo', 'Tajawal', 'Almarai', 'Readex Pro', 'IBM Plex Sans Arabic', 'El Messiri', 'Changa', 'Baloo Bhaijaan 2', 'Lemonada', 'Rubik'];
const LOGO_POS = { 'top-right': 'فوق يمين', 'top-left': 'فوق شمال', 'bottom-right': 'تحت يمين', 'bottom-left': 'تحت شمال', 'top-center': 'فوق في النص', 'bottom-center': 'تحت في النص' };
const loadedFonts = new Set();
function loadFont(name) {
  if (!name || loadedFonts.has(name)) return Promise.resolve(); loadedFonts.add(name);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, '+')}:wght@400;700;900&display=swap`; document.head.appendChild(l);
  return (document.fonts && document.fonts.load ? Promise.race([document.fonts.load(`700 24px "${name}"`), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).catch(() => { /* ignore */ });
}
const brandLogoURL = () => brandOf().visual.logo || 'logo.png';
function fileToPNG(file, max = 520) {
  return fileToDataURL(file).then(u => loadImg(u)).then(im => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png'); });
}

/* مسودة الهوية: بنشتغل عليها لحد ما المستخدم يضغط حفظ */
const draft = () => S.bd || (S.bd = JSON.parse(JSON.stringify(brandOf())));
function collectBrand(f) {
  const d = draft(), g = n => (f.elements[n] ? f.elements[n].value : undefined);
  ['name', 'tagline', 'description', 'story', 'handle', 'location', 'ideasText'].forEach(k => { const v = g(k); if (v !== undefined) d[k] = v; });
  ['awareness', 'sales', 'engagement', 'education'].forEach(k => { const v = g('goal_' + k); if (v !== undefined) d.goals[k] = num(v); });
  Object.keys(d.voice).forEach(k => { const v = g('v_' + k); if (v !== undefined) d.voice[k] = v; });
  ['primary', 'secondary', 'accent', 'bg', 'text'].forEach(k => { const v = g('c_' + k); if (v) d.visual.colors[k] = v; });
  ['fontHeading', 'fontBody', 'logoPos', 'imageStyle', 'layoutRules', 'textAlign'].forEach(k => { const v = g('vis_' + k); if (v !== undefined) d.visual[k] = v; });
  const r = g('vis_radius'); if (r !== undefined) d.visual.radius = num(r);
  d.visual.watermark = f.elements.vis_watermark ? f.elements.vis_watermark.checked : d.visual.watermark;
  d.audience = d.audience.map((a, i) => ({ name: g(`a${i}_name`) ?? a.name, age: g(`a${i}_age`) ?? a.age, who: g(`a${i}_who`) ?? a.who, needs: g(`a${i}_needs`) ?? a.needs, pains: g(`a${i}_pains`) ?? a.pains, where: g(`a${i}_where`) ?? a.where, language: g(`a${i}_language`) ?? a.language }));
  d.pillars = d.pillars.map((p, i) => ({ name: g(`p${i}_name`) ?? p.name, desc: g(`p${i}_desc`) ?? p.desc, share: num(g(`p${i}_share`) ?? p.share) }));
  d.competitors = d.competitors.map((c, i) => ({ name: g(`k${i}_name`) ?? c.name, url: g(`k${i}_url`) ?? c.url }));
  return d;
}
const colorField = (k, label, v) => `<label>${label}<span class="colorrow"><input type="color" name="c_${k}" value="${esc(v)}" data-inp="pickColor"><b dir="ltr">${esc(v)}</b></span></label>`;
INP.pickColor = el => { const b = el.nextElementSibling; if (b) b.textContent = el.value.toUpperCase(); const f = el.form; if (f) updatePreview(f); };
function updatePreview(f) {
  const p = $('#brandPrev'); if (!p) return; const g = n => f.elements[n] && f.elements[n].value;
  p.style.setProperty('--bp', g('c_primary')); p.style.setProperty('--bs', g('c_secondary')); p.style.setProperty('--ba', g('c_accent')); p.style.setProperty('--bb', g('c_bg')); p.style.setProperty('--bt', g('c_text'));
  const fh = g('vis_fontHeading'), fb = g('vis_fontBody'); loadFont(fh); loadFont(fb); p.style.setProperty('--fh', `"${fh}"`); p.style.setProperty('--fb', `"${fb}"`);
  p.querySelector('h4').textContent = g('name') || 'اسم البراند'; p.style.setProperty('--rad', (g('vis_radius') || 28) + 'px');
}
INP.prevUpdate = el => el.form && updatePreview(el.form);

TABS.brand = {
  render() {
    const b = draft(), v = b.voice, vis = b.visual, c = vis.colors;
    FONTS.forEach(loadFont);
    const ta = (n, label, val, rows = 2) => `<label>${label}<textarea name="${n}" rows="${rows}">${esc(val)}</textarea></label>`;
    const fontSel = (n, val) => `<select name="${n}" data-inp="prevUpdate">${FONTS.map(f => `<option ${f === val ? 'selected' : ''}>${f}</option>`).join('')}</select>`;
    return `<form data-form="saveBrand" id="brandForm">
      <div class="alert green" style="margin-bottom:10px">اللي هنا بيتحقن تلقائي في كل بحث وتوليد وصور ومونتاج. كل ما تدقّق أكتر، النتايج بتبقى أقرب لصوتك.</div>
      <button type="button" class="btn block" data-act="aiBrand" style="margin-bottom:10px">🪄 املا الناقص بالـ AI من وصف المحل</button>
      <details open class="card"><summary><b>١) البراند</b></summary>
        <label>اسم البراند<input name="name" value="${esc(b.name)}" data-inp="prevUpdate"></label>
        <label>الشعار اللفظي (Tagline)<input name="tagline" value="${esc(b.tagline)}"></label>
        ${ta('description', 'إيه اللي بتعمله؟', b.description, 3)}${ta('story', 'قصة البراند / ليه بدأته', b.story, 3)}
        <div class="row2"><label>الهاندل (@)<input name="handle" dir="ltr" value="${esc(b.handle)}" placeholder="@petshop"></label><label>المكان<input name="location" value="${esc(b.location)}"></label></div>
        <h3>أهداف المحتوى (النسب)</h3><div class="row2"><label>توعية<input name="goal_awareness" type="number" value="${b.goals.awareness}"></label><label>مبيعات<input name="goal_sales" type="number" value="${b.goals.sales}"></label><label>تفاعل<input name="goal_engagement" type="number" value="${b.goals.engagement}"></label><label>تعليم<input name="goal_education" type="number" value="${b.goals.education}"></label></div>
      </details>
      <details class="card"><summary><b>٢) الجمهور المستهدف</b></summary>
        ${b.audience.map((a, i) => `<div class="sub"><div class="line"><b>شريحة ${i + 1}</b><button type="button" class="btn sm danger" data-act="delAud" data-i="${i}">حذف</button></div>
          <div class="row2"><label>الاسم<input name="a${i}_name" value="${esc(a.name)}"></label><label>السن<input name="a${i}_age" value="${esc(a.age)}"></label></div>
          <label>مين هما<input name="a${i}_who" value="${esc(a.who)}"></label><label>احتياجاتهم<input name="a${i}_needs" value="${esc(a.needs)}"></label><label>مخاوفهم/مشاكلهم<input name="a${i}_pains" value="${esc(a.pains)}"></label>
          <div class="row2"><label>بيتواجدوا فين<input name="a${i}_where" value="${esc(a.where)}"></label><label>لغتهم<input name="a${i}_language" value="${esc(a.language)}"></label></div></div>`).join('')}
        <button type="button" class="btn block" data-act="addAud">＋ شريحة جمهور</button>
        <h3 style="margin-top:14px">ركائز المحتوى</h3>
        ${b.pillars.map((p, i) => `<div class="sub"><div class="line"><b>ركيزة ${i + 1}</b><button type="button" class="btn sm danger" data-act="delPil" data-i="${i}">حذف</button></div>
          <div class="row2"><label>الاسم<input name="p${i}_name" value="${esc(p.name)}"></label><label>النسبة %<input name="p${i}_share" type="number" value="${esc(p.share)}"></label></div><label>الوصف<input name="p${i}_desc" value="${esc(p.desc)}"></label></div>`).join('')}
        <button type="button" class="btn block" data-act="addPil">＋ ركيزة</button>
      </details>
      <details class="card"><summary><b>٣) هوية الكتابة (طريقة ثابتة)</b></summary>
        <div class="row2"><label>النبرة<input name="v_tone" value="${esc(v.tone)}"></label><label>اللهجة<input name="v_dialect" value="${esc(v.dialect)}"></label></div>
        <label>شخصية البراند<input name="v_persona" value="${esc(v.persona)}"></label><label>صفات (٣ كلمات)<input name="v_adjectives" value="${esc(v.adjectives)}"></label>
        ${ta('v_do', 'افعل (سطر لكل قاعدة)', v.do, 4)}${ta('v_dont', 'لا تفعل (سطر لكل قاعدة)', v.dont, 4)}
        <label>مفردات مفضلة<input name="v_vocabulary" value="${esc(v.vocabulary)}"></label><label>كلمات ممنوعة<input name="v_avoidWords" value="${esc(v.avoidWords)}"></label>
        <label>الإيموجي<input name="v_emojiPolicy" value="${esc(v.emojiPolicy)}"></label><label>الهاشتاجات<input name="v_hashtagPolicy" value="${esc(v.hashtagPolicy)}"></label>
        <label>أسلوب الـ CTA<input name="v_ctaStyle" value="${esc(v.ctaStyle)}"></label><label>أطوال النصوص<input name="v_lengthRules" value="${esc(v.lengthRules)}"></label><label>إمضاء/ختام ثابت (اختياري)<input name="v_signature" value="${esc(v.signature)}"></label>
      </details>
      <details class="card"><summary><b>٤) الهوية البصرية والعرض</b></summary>
        <div class="row2">${colorField('primary', 'اللون الأساسي', c.primary)}${colorField('secondary', 'الثانوي', c.secondary)}${colorField('accent', 'المميّز (CTA)', c.accent)}${colorField('bg', 'الخلفية', c.bg)}${colorField('text', 'لون النص', c.text)}</div>
        <div class="row2"><label>خط العناوين${fontSel('vis_fontHeading', vis.fontHeading)}</label><label>خط النص${fontSel('vis_fontBody', vis.fontBody)}</label></div>
        <div class="row2"><label>مكان اللوجو<select name="vis_logoPos">${Object.entries(LOGO_POS).map(([k, l]) => `<option value="${k}" ${k === vis.logoPos ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>محاذاة النص<select name="vis_textAlign">${[['center', 'نص'], ['right', 'يمين'], ['left', 'شمال']].map(([k, l]) => `<option value="${k}" ${k === vis.textAlign ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        <label>استدارة الأركان (px)<input name="vis_radius" type="number" value="${esc(vis.radius)}" data-inp="prevUpdate"></label>
        <label><input type="checkbox" name="vis_watermark" ${vis.watermark ? 'checked' : ''} style="width:auto;margin-inline-end:6px"> اللوجو والهاندل على كل صورة/فيديو</label>
        ${ta('vis_imageStyle', 'أسلوب الصور (بيتبعت لمولّد الصور)', vis.imageStyle, 3)}${ta('vis_layoutRules', 'قواعد التصميم والعرض', vis.layoutRules, 3)}
        <div class="photo-prev"><img class="thumb" src="${esc(vis.logo || 'logo.png')}" style="object-fit:contain;background:#fff" alt=""><label class="btn sm" style="margin:0">رفع لوجو<input type="file" accept="image/*" data-chg="brandLogo" hidden></label>${vis.logo ? '<button type="button" class="btn sm" data-act="resetLogo">استخدم اللوجو الافتراضي</button>' : ''}</div>
        <div id="brandPrev" class="bprev" style="--bp:${c.primary};--bs:${c.secondary};--ba:${c.accent};--bb:${c.bg};--bt:${c.text};--fh:'${vis.fontHeading}';--fb:'${vis.fontBody}';--rad:${vis.radius}px"><h4>${esc(b.name)}</h4><p>ده شكل النص والألوان بالهوية دي. اطلب دلوقتي 🐾</p><span>اطلب الآن</span></div>
      </details>
      <details class="card"><summary><b>٥) منافسين وأفكاري</b></summary>
        ${b.competitors.map((k, i) => `<div class="row2" style="align-items:end"><label>منافس<input name="k${i}_name" value="${esc(k.name)}"></label><label>رابط صفحته<input name="k${i}_url" dir="ltr" value="${esc(k.url)}"></label></div><button type="button" class="btn sm danger" data-act="delComp" data-i="${i}" style="margin:-4px 0 8px">حذف</button>`).join('')}
        <button type="button" class="btn block" data-act="addComp">＋ منافس</button>
        ${ta('ideasText', 'أفكاري الخاصة (بتدخل في البحث والتوليد)', b.ideasText || '', 4)}
      </details>
      <button class="btn primary" type="submit" style="position:sticky;bottom:78px;box-shadow:0 4px 14px rgba(0,0,0,.2)">💾 حفظ الهوية</button></form>`;
  }
};
const brandForm = () => $('#brandForm');
const edit = fn => () => { const f = brandForm(); if (f) collectBrand(f); fn(draft()); rerender(); };
ACT.addAud = edit(d => d.audience.push({ name: '', age: '', who: '', needs: '', pains: '', where: '', language: 'عامية مصرية' }));
ACT.delAud = (dd) => edit(d => d.audience.splice(+dd.i, 1))();
ACT.addPil = edit(d => d.pillars.push({ name: '', desc: '', share: 10 }));
ACT.delPil = dd => edit(d => d.pillars.splice(+dd.i, 1))();
ACT.addComp = edit(d => d.competitors.push({ name: '', url: '' }));
ACT.delComp = dd => edit(d => d.competitors.splice(+dd.i, 1))();
ACT.resetLogo = async () => { const f = brandForm(), d = f ? collectBrand(f) : draft(); d.visual.logo = ''; await dbSave('studio', 'brand', d); S.bd = null; toast('✔ رجع اللوجو الافتراضي'); };
CHG.brandLogo = async el => { const f = el.files[0]; if (!f) return; const f2 = brandForm(); if (f2) collectBrand(f2); try { let u = await fileToPNG(f); if (u.length > 700000) u = await fileToPNG(f, 320); const d = draft(); d.visual.logo = u; await dbSave('studio', 'brand', d); S.bd = null; toast('✔ اتحفظ اللوجو الجديد'); } catch (e) { toast('تعذر قراءة الصورة أو حفظها'); } el.value = ''; };
FORM.saveBrand = async f => {
  const d = collectBrand(f); if (!d.name.trim()) return toast('اكتب اسم البراند');
  await dbSave('studio', 'brand', d); S.bd = null; toast('✔ اتحفظت الهوية');
};
ACT.aiBrand = () => work('الـ AI بيكمّل الهوية…', async () => {
  const d = collectBrand(brandForm());
  const r = await GEM.askJSON({ json: true, temperature: 0.7, system: 'أنت استراتيجي براندنج خبير في السوق المصري. اكتب بالعامية المصرية البسيطة.', prompt: `البراند: ${d.name}\nالنشاط: ${d.description}\nالمكان: ${d.location}\nالقصة: ${d.story || '—'}\nارجع JSON فقط بالشكل:\n{"tagline":"","audience":[{"name":"","age":"","who":"","needs":"","pains":"","where":"","language":""}],"pillars":[{"name":"","desc":"","share":0}],"voice":{"tone":"","dialect":"","persona":"","adjectives":"","do":"قواعد مفصولة بسطر جديد","dont":"قواعد مفصولة بسطر جديد","vocabulary":"","avoidWords":"","emojiPolicy":"","hashtagPolicy":"","ctaStyle":"","lengthRules":""},"visual":{"imageStyle":"","layoutRules":""}}\nاعمل 2-3 شرائح جمهور و4 ركائز مجموع نسبهم 100، وقواعد كتابة عملية ومحددة لمحل مستلزمات حيوانات أليفة.` });
  const a = r.data; if (a.tagline && !d.tagline) d.tagline = a.tagline;
  if (Array.isArray(a.audience) && a.audience.length) d.audience = a.audience.map(x => ({ name: x.name || '', age: x.age || '', who: x.who || '', needs: x.needs || '', pains: x.pains || '', where: x.where || '', language: x.language || 'عامية مصرية' }));
  if (Array.isArray(a.pillars) && a.pillars.length) d.pillars = a.pillars.map(x => ({ name: x.name || '', desc: x.desc || '', share: num(x.share) }));
  Object.entries(a.voice || {}).forEach(([k, val]) => { if (k in d.voice && val) d.voice[k] = String(val); });
  Object.entries(a.visual || {}).forEach(([k, val]) => { if (['imageStyle', 'layoutRules'].includes(k) && val) d.visual[k] = String(val); });
  rerender(); toast('اتملت — راجعها واضغط حفظ');
});
