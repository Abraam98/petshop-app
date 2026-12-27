'use strict';
/* تبويب البحث: ترندات، فيديوهات ناجحة، جذب الانتباه، منافسين، فرص — كل بحث بيتحفظ ويتحقن في اللي بعده */
const RTYPES = {
  trends: { icon: '🔥', label: 'ترندات حالية' },
  viral: { icon: '🎥', label: 'تحليل فيديوهات ناجحة' },
  hooks: { icon: '🪝', label: 'طرق جذب الانتباه' },
  competitors: { icon: '🕵️', label: 'تحليل المنافسين' },
  opportunities: { icon: '💡', label: 'فرص محتوى جديدة' }
};
const RLABEL = { platform: 'المنصة', why_now: 'ليه دلوقتي', how_to_use: 'إزاي نستخدمه', example_hook: 'مثال هوك', urgency: 'الأولوية', hashtags: 'هاشتاجات', why_it_worked: 'ليه نجح', hook: 'الهوك', structure: 'الهيكل', length_sec: 'المدة (ث)', emotion: 'الإحساس', takeaway: 'الدرس', type: 'النوع', example_ar: 'مثال', why_it_grabs: 'ليه بيجذب', when_to_use: 'إمتى نستخدمه', brand_example: 'مثال لينا', what_they_do: 'بيعملوا إيه', content_types: 'أنواع محتواهم', strengths: 'نقاط قوة', weaknesses: 'نقاط ضعف', gap_for_us: 'فجوة نستغلها', angle: 'الزاوية', audience_need: 'احتياج الجمهور', format: 'الفورمات', platforms: 'المنصات', priority: 'الأولوية', why_it_can_win: 'ليه هينجح', url: 'رابط' };
const SCHEMA = {
  trends: '{"summary":"","trends":[{"title":"","platform":"","why_now":"","how_to_use":"","example_hook":"","urgency":3,"hashtags":["#"]}]}',
  viral: '{"summary":"","patterns":["نمط مشترك"],"videos":[{"title":"","platform":"","url":"","why_it_worked":"","hook":"","structure":["0-3ث: ...","3-10ث: ..."],"length_sec":0,"emotion":"","takeaway":""}]}',
  hooks: '{"summary":"","hooks":[{"type":"","example_ar":"","why_it_grabs":"","when_to_use":"","brand_example":""}]}',
  competitors: '{"summary":"","competitors":[{"name":"","platform":"","what_they_do":"","content_types":[""],"strengths":[""],"weaknesses":[""],"gap_for_us":""}]}',
  opportunities: '{"summary":"","opportunities":[{"title":"","angle":"","audience_need":"","format":"","platforms":["tt","ig","fb"],"priority":3,"example_hook":"","why_it_can_win":""}]}'
};
const RTASK = {
  trends: (b) => `ابحث (بحث جوجل) عن الترندات الحالية في آخر أسبوعين على تيك توك وريلز انستجرام وفيسبوك في مصر والعالم، في مجال الحيوانات الأليفة والمحتوى العام اللي ينفع نربطه بالبراند (أصوات، تحديات، فورمات، مواضيع، مناسبات وفصول جاية). اختار 6-8 ترندات الأنسب للبراند وقل إزاي نستخدم كل واحد.`,
  viral: () => `ابحث عن فيديوهات ناجحة وفيرال حديثة (مصرية وعالمية) في مجال الحيوانات الأليفة ومنتجاتها والعناية بيها. حلّل 6 أمثلة: وصف الفيديو والمنصة واللينك لو لقيته (ولا تخترع لينكات)، ليه نجح، الهوك المستخدم، هيكل الفيديو بالثواني، المدة، والإحساس اللي بيحركه، والدرس اللي ننقله من غير نسخ. وفي patterns اذكر الأنماط المشتركة.`,
  hooks: () => `اشرح أفضل طرق جذب الانتباه في أول 3 ثواني من الفيديوهات القصيرة وأول سطر في البوستات (حسب أحدث الممارسات). اعطِ 8 أنواع هوك مختلفة، ومثال بالعامية المصرية لكل نوع مفصّل على البراند ده.`,
  competitors: (b) => `حلّل منافسينا على السوشيال ميديا في مصر. ${b.competitors.length ? 'المنافسين المعروفين: ' + b.competitors.map(c => c.name + (c.url ? ' (' + c.url + ')' : '')).join('، ') + '. وضيف لو لقيت منافسين تانيين مهمين.' : 'دوّر على أكبر 5-6 صفحات/متاجر مستلزمات حيوانات أليفة في مصر.'} لكل منافس: بيعمل إيه، أنواع المحتوى، نقاط القوة والضعف، وفجوة نقدر نستغلها.`,
  opportunities: (b, focus) => `اقترح 8 فرص محتوى جديدة ومميزة للبراند مبنية على احتياجات جمهورنا وفجوات السوق والمواسم القادمة${b.ideasText ? ' وعلى أفكاري دي: ' + b.ideasText : ''}${focus ? '. ركّز خصوصًا على: ' + focus : ''}. رتّبها بالأولوية.`
};

async function runResearch(type, focus, auto) {
  const b = brandOf(), d = new Date().toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' });
  const r = await GEM.askJSON({
    search: true, temperature: 0.6,
    system: `أنت محلل سوشيال ميديا ومحتوى متخصص في السوق المصري ومجال مستلزمات الحيوانات الأليفة. تاريخ النهارده ${d}. استخدم بحث جوجل لمعلومات حديثة وحقيقية. اكتب بالعامية المصرية. ممنوع تخترع أرقام أو لينكات أو أسماء — لو مش متأكد قل ذلك. رد بـ JSON صالح فقط بالشكل المطلوب، من غير أي كلام قبله أو بعده.`,
    prompt: `${brandContext()}\n${learningContext()}\n${memoryContext(type)}\n\n## المهمة\n${RTASK[type](b, focus)}${focus && type !== 'opportunities' ? '\nتركيز إضافي: ' + focus : ''}\n\nرجّع JSON بالشكل ده بالظبط (نفس أسماء الحقول):\n${SCHEMA[type]}`
  });
  const id = api.newId('studio_research');
  const doc = { type, createdAt: Date.now(), focus: focus || '', result: r.data, sources: r.sources.slice(0, 12), by: S.me.name, auto: !!auto, noSearch: !!r.noSearch };
  await dbSave('studio_research', id, doc); return { id, ...doc };
}
async function runAllResearch(auto) {
  if (!GEM.hasKey()) return toast('حط مفتاح Gemini في الإعدادات الأول');
  if (S.ui.researching) return; S.ui.researching = true;
  await dbSave('studio', 'config', { ...stripId(S.cfg), lastResearchAt: Date.now() });   // نحجز الدور قبل البدء
  let ok = 0;
  try {
    for (const t of Object.keys(RTYPES)) {
      busy(`${RTYPES[t].icon} ${RTYPES[t].label}… (${ok + 1}/5)`);
      try { await runResearch(t, '', auto); ok++; } catch (e) { toast(`${RTYPES[t].label}: ${e.message}`); if (e.code === 429 || e.code === 'nokey') break; }
    }
  } finally { busy(false); S.ui.researching = false; }
  toast(ok ? `✔ خلص البحث (${ok}/5) واتحفظ` : 'البحث ما خلصش');
}
window.runAllResearch = runAllResearch;

const itemTitle = x => x.title || x.name || x.type || '—';
function itemHtml(r, x, i) {
  const rows = Object.entries(x).filter(([k, v]) => !['title', 'name'].includes(k) && v !== '' && v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => {
    const val = Array.isArray(v) ? v.map(esc).join(' • ') : k === 'url' && /^https?:/.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v.slice(0, 50))}</a>` : esc(v);
    return `<div class="kv"><span>${esc(RLABEL[k] || k)}</span><div>${val}</div></div>`;
  }).join('');
  return `<div class="sub"><div class="line"><b>${esc(itemTitle(x))}</b><button class="btn sm" data-act="itemToContent" data-r="${r.id}" data-i="${i}">✍️ حوّل لمحتوى</button></div>${rows}</div>`;
}
TABS.research = {
  render() {
    const f = S.ui.rf || 'all', list = [...S.research].sort((a, b) => b.createdAt - a.createdAt).filter(r => f === 'all' || r.type === f);
    return `<div class="card"><h2>🔎 ابحث دلوقتي</h2>
      <label>تركيز البحث (اختياري)<input id="rfocus" placeholder="مثال: عروض الشتا للقطط، أكل الكلاب الصغيرة…"></label>
      <div class="chips">${Object.entries(RTYPES).map(([k, t]) => `<button class="chip" data-act="runOne" data-t="${k}">${t.icon} ${t.label}</button>`).join('')}</div>
      <button class="btn primary" data-act="runAll" style="margin-top:6px">⚡ شغّل البحث كله (٥ أنواع)</button>
      <button class="btn" data-act="compPaste" style="margin-top:6px">🕵️ حلّل صفحة منافس من فيسبوك (الصق/صوّر)</button>
      <p class="muted">${S.cfg.autoResearch ? `البحث الدوري شغال كل ${S.cfg.researchHours || 10} ساعة — آخر مرة ${ago(S.cfg.lastResearchAt)}` : 'فعّل البحث الدوري من الإعدادات.'} · كل نتيجة بتتحفظ وبتتحقن في الأبحاث الجاية عشان ما يتكررش.</p></div>
      <div class="card"><h2>💡 فكرة من عندك</h2><form data-form="addIdea"><label><textarea name="idea" rows="2" placeholder="اكتب فكرتك…"></textarea></label><div class="row2"><button class="btn" type="submit">احفظ فكرتي</button><button class="btn" type="button" data-act="searchIdea">ابحث في فكرتي 🔎</button></div></form>
        ${brandOf().ideasText ? `<details><summary>أفكاري المحفوظة</summary><div class="muted" style="white-space:pre-wrap">${esc(brandOf().ideasText)}</div></details>` : ''}</div>
      <div class="chips"><button class="chip ${f === 'all' ? 'on' : ''}" data-act="rfilter" data-f="all">الكل (${S.research.length})</button>${Object.entries(RTYPES).map(([k, t]) => `<button class="chip ${f === k ? 'on' : ''}" data-act="rfilter" data-f="${k}">${t.icon} ${S.research.filter(r => r.type === k).length}</button>`).join('')}</div>
      ${list.map(r => `<details class="card"><summary><b>${RTYPES[r.type].icon} ${RTYPES[r.type].label}</b> <span class="muted">· ${r.noSearch ? '⚠️ من غير بحث جوجل · ' : ''}${fmtDT(r.createdAt)}${r.auto ? ' · تلقائي' : ''}${r.focus ? ' · ' + esc(r.focus) : ''}</span></summary>
        <p>${esc((r.result || {}).summary || '')}</p>${((r.result || {}).patterns || []).length ? `<div class="alert green"><b>أنماط مشتركة:</b> ${(r.result.patterns || []).map(esc).join(' • ')}</div>` : ''}
        ${researchItems(r).map((x, i) => itemHtml(r, x, i)).join('')}
        ${(r.sources || []).length ? `<details><summary>المصادر (${r.sources.length})</summary>${r.sources.map(s => `<div class="muted"><a href="${esc(s.uri)}" target="_blank" rel="noopener">${esc(String(s.title).slice(0, 70))}</a></div>`).join('')}</details>` : ''}
        <button class="btn sm danger" data-act="delResearch" data-id="${r.id}" style="margin-top:8px">حذف</button></details>`).join('') || '<div class="empty">لسه مفيش أبحاث. اضغط «شغّل البحث كله».</div>'}`;
  }
};
ACT.rfilter = d => { S.ui.rf = d.f; rerender(); };
ACT.runOne = d => { const focus = ($('#rfocus') || {}).value || ''; return work(`${RTYPES[d.t].icon} ${RTYPES[d.t].label}…`, async () => { await runResearch(d.t, focus.trim()); toast('✔ اتحفظ'); }); };
FORM.addIdea = async f => { const t = f.idea.value.trim(); if (!t) return; const b = brandOf(); await dbSave('studio', 'brand', { ...stripId(b), ideasText: (b.ideasText ? b.ideasText + '\n' : '') + t }); f.reset(); toast('✔ اتضافت لأفكارك'); };
ACT.searchIdea = () => { const f = document.querySelector('[data-form=addIdea]'), t = f.idea.value.trim(); if (!t) return toast('اكتب الفكرة الأول'); return work('💡 بدوّر في فكرتك…', async () => { await runResearch('opportunities', t); toast('✔ اتحفظ في الأبحاث'); }); };
ACT.delResearch = d => confirmSheet('حذف البحث', 'متأكد؟ النتيجة دي هتتمسح.', [{ label: 'احذف', cls: 'danger', fn: () => api.del('studio_research', d.id) }]);
ACT.itemToContent = d => {
  const r = S.research.find(x => x.id === d.r); if (!r) return; const x = researchItems(r)[+d.i] || {};
  window.newContentSheet({ title: itemTitle(x), angle: x.how_to_use || x.angle || x.takeaway || x.brand_example || x.gap_for_us || '', hookIdea: x.example_hook || x.hook || x.example_ar || '', refs: [`${r.id}:${d.i}`] });
};

/* ---------- تحليل منافس من فيسبوك: لصق بوستات أو صور شاشة (بدل دخول فيسبوك الممنوع على الأدوات) ---------- */
ACT.compPaste = () => openSheet('🕵️ حلّل صفحة منافس', `<form data-form="compPaste">
  <p class="muted">فيسبوك بيمنع أي أداة تدخل صفحاته. الحل الأسهل: افتح صفحة المنافس، وانسخ نص آخر بوستات (أو صوّر الشاشة) والصقهم هنا، والـAI يحللهم.</p>
  <label>اسم الصفحة<input name="name" required></label>
  <label>رابط الصفحة (اختياري)<input name="url" dir="ltr" placeholder="https://facebook.com/..."></label>
  <label>نص البوستات (الصق 5–15 بوست، ومعاهم اللايكات والكومنتات والمشاركات لو ظاهرة)<textarea name="posts" rows="6"></textarea></label>
  <label>أو صور شاشة (لحد 6 صور)<input type="file" name="shots" accept="image/*" multiple></label>
  <button class="btn primary block" type="submit">حلّل</button>
  <a class="btn block" style="margin-top:8px;text-align:center" target="_blank" rel="noopener" href="https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=EG&media_type=all" >📢 مكتبة إعلانات ميتا (إعلانات أي صفحة، علنية)</a></form>`);
FORM.compPaste = async f => {
  const name = f.name.value.trim(), url = f.url.value.trim(), posts = f.posts.value.trim(), files = [...f.shots.files].slice(0, 6);
  if (!posts && !files.length) return toast('الصق بوستات أو ارفع صور');
  closeSheet();
  await work(`🕵️ بحلّل ${name}…`, async () => {
    const parts = []; for (const fl of files) { const u = await compressImage(fl, 1280, .8); const [h, d] = u.split(','); parts.push({ inlineData: { mimeType: /:(.*?);/.exec(h)[1], data: d } }); }
    const r = await GEM.askJSON({ json: true, temperature: 0.4, parts,
      system: 'أنت محلل منافسين سوشيال ميديا للسوق المصري. حلّل فقط من المادة المقدّمة (نص/صور) ولا تخترع أرقام أو بوستات. لو معلومة مش ظاهرة قل «مش ظاهر». رد JSON فقط.',
      prompt: `${brandContext()}\nالمنافس: ${name} ${url}\n${posts ? 'بوستات منسوخة:\n' + posts.slice(0, 9000) : 'التحليل من الصور المرفقة.'}\n\nحلّل: بيعملوا إيه، أنواع محتواهم، أنماط الهوك والعناوين عندهم، الفورمات، العروض، نبرة الكتابة، التفاعل الظاهر (أرقام فعلية لو ظاهرة بس)، نقاط القوة والضعف، والفجوة اللي نقدر نستغلها. وكمان قائمة best_posts: أفضل 3 بوستات مع سبب نجاحها.\nرجّع: {"summary":"","patterns":["..."],"competitors":[{"name":"","platform":"fb","what_they_do":"","content_types":[""],"strengths":[""],"weaknesses":[""],"gap_for_us":""}],"best_posts":[{"post":"","why":""}]}` });
    const id = api.newId('studio_research');
    await dbSave('studio_research', id, { type: 'competitors', createdAt: Date.now(), focus: name, result: r.data, sources: [], by: S.me.name, auto: false, manual: true });
  }); toast('✔ اتحفظ في أبحاث المنافسين');
};
