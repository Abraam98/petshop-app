'use strict';
/* النتائج والتعلم: تسجيل سريع كل ~10 ساعات، ربط بالهوك/الموضوع/المونتاج، إحصاءات، أسئلة متكررة، ملخص تعلّم بالـAI */
const DOW = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const FIELDS = [['views', 'مشاهدات / وصول'], ['avgWatchSec', 'متوسط مدة المشاهدة (ث)'], ['likes', 'لايكات'], ['comments', 'كومنتات'], ['shares', 'مشاركات'], ['saves', 'حفظ'], ['messages', 'رسايل / استفسارات جاتلك']];
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const score = r => (r.views || 0) + 5 * (r.shares || 0) + 3 * (r.saves || 0) + 20 * (r.messages || 0);

/* آخر قراءة لكل (محتوى + منصة) */
function latestResults() {
  const m = {}; S.results.forEach(r => { const k = r.contentId + '|' + r.platform; if (!m[k] || (r.checkedAt || 0) > (m[k].checkedAt || 0)) m[k] = r; }); return Object.values(m);
}
function groupStats(rows, keyFn) {
  const g = {}; rows.forEach(r => { const k = keyFn(r); if (!k) return; (g[k] = g[k] || []).push(r); });
  return Object.entries(g).map(([k, a]) => ({
    k, n: a.length, views: avg(a.map(x => x.views || 0)), watch: avg(a.filter(x => x.avgWatchSec).map(x => x.avgWatchSec)),
    watchPct: avg(a.filter(x => x.avgWatchSec && x.videoLenSec).map(x => x.avgWatchSec / x.videoLenSec * 100)), shares: avg(a.map(x => x.shares || 0)), shareRate: avg(a.filter(x => x.views).map(x => (x.shares || 0) / x.views * 100)),
    msgs: sum(a.map(x => x.messages || 0)), msgsAvg: avg(a.map(x => x.messages || 0)), score: avg(a.map(score))
  })).sort((a, b) => b.score - a.score);
}
function computeStats() {
  const rows = latestResults(); if (!rows.length) return null;
  const vids = rows.filter(r => r.format === 'video');
  const time = {}; rows.forEach(r => { if (!r.postedAt) return; const d = new Date(r.postedAt), k = d.getDay() + '|' + Math.floor(d.getHours() / 3) * 3; (time[k] = time[k] || []).push(score(r)); });
  const slots = Object.entries(time).map(([k, a]) => { const [d, h] = k.split('|').map(Number); return { dow: d, hour: h, n: a.length, score: avg(a) }; }).sort((a, b) => b.score - a.score);
  return {
    n: rows.length, avgViews: avg(rows.map(r => r.views || 0)), avgWatch: avg(vids.filter(r => r.avgWatchSec).map(r => r.avgWatchSec)), avgWatchPct: avg(vids.filter(r => r.avgWatchSec && r.videoLenSec).map(r => r.avgWatchSec / r.videoLenSec * 100)),
    byHook: groupStats(rows, r => r.hookType), byPillar: groupStats(rows, r => r.pillar), byFormat: groupStats(rows, r => r.format), byProduct: groupStats(rows, r => r.productId ? 'فيه منتج' : 'من غير منتج'),
    byPlatform: groupStats(rows, r => PLAT[r.platform] || r.platform), videoShares: groupStats(vids, r => r.pillar).sort((a, b) => b.shareRate - a.shareRate), slots
  };
}
window.computeStats = computeStats;
const bar = (v, max, txt) => `<div class="hbar"><i style="width:${max ? Math.max(3, v / max * 100) : 0}%"></i><span>${txt}</span></div>`;
function statTable(title, rows, valFn, txtFn) {
  if (!rows || !rows.length) return ''; const mx = Math.max(...rows.map(valFn));
  return `<div class="card"><h2>${title}</h2>${rows.slice(0, 7).map(r => `<div class="hrow"><b>${esc(r.k)}</b><small class="muted">${r.n} منشور</small>${bar(valFn(r), mx, txtFn(r))}</div>`).join('')}</div>`;
}

TABS.results = {
  render() {
    const posted = postedItems(), st = computeStats(), ins = S.insights, tab = S.ui.rt || 'log';
    const dueList = posted.map(c => ({ c, last: Math.max(0, ...S.results.filter(r => r.contentId === c.id).map(r => r.checkedAt || 0)) })).sort((a, b) => a.last - b.last);
    let h = `<div class="chips"><button class="chip ${tab === 'log' ? 'on' : ''}" data-act="rtab" data-t="log">📝 تسجيل</button><button class="chip ${tab === 'ins' ? 'on' : ''}" data-act="rtab" data-t="ins">🧠 التعلم</button><button class="chip ${tab === 'faq' ? 'on' : ''}" data-act="rtab" data-t="faq">❓ الأسئلة (${S.faqs.length})</button></div>`;
    if (tab === 'log') {
      h += `${resultsDue() ? '<div class="alert amber">⏰ عدّى 10 ساعات على آخر تحديث — حدّث الأرقام.</div>' : ''}
      <button class="btn primary block" data-act="addResult">➕ سجّل نتيجة جديدة</button>
      <h2 class="sec">منشورات محتاجة تحديث</h2>
      ${dueList.map(({ c, last }) => `<div class="card line"><div><b>${esc(ctitle(c))}</b><div class="muted">${esc((c.platforms || []).map(p => PLAT[p]).join('، '))} · آخر تحديث ${ago(last)}</div></div><button class="btn sm" data-act="addResult" data-c="${c.id}">سجّل</button></div>`).join('') || '<div class="empty">لما تغيّر حالة محتوى إلى «اتنشر» هيظهر هنا.</div>'}
      <h2 class="sec">سجل النتائج (${S.results.length})</h2>
      ${[...S.results].sort((a, b) => b.checkedAt - a.checkedAt).slice(0, 25).map(r => `<div class="card"><div class="line"><b>${esc(r.title || '')}</b><span class="tag">${esc(PLAT[r.platform] || '')}</span></div>
        <div class="muted">${fmtDT(r.checkedAt)} · 🪝 ${esc(r.hookType || '—')} · ${esc(r.pillar || '')}</div>
        <div class="nums">👁️ ${fmtN(r.views)} · ⏱️ ${r.avgWatchSec || 0}ث${r.videoLenSec ? ' (' + pct(r.avgWatchSec, r.videoLenSec) + '%)' : ''} · ↗️ ${fmtN(r.shares)} · 💬 ${fmtN(r.messages)}</div>
        <button class="btn sm danger" data-act="delResult" data-id="${r.id}">حذف</button></div>`).join('')}`;
    } else if (tab === 'ins') {
      if (!st) h += '<div class="empty">سجّل نتايج منشورات الأول عشان تظهر الإحصاءات.</div>';
      else {
        h += `<div class="stats"><div class="stat"><small>منشورات متتبّعة</small><b>${st.n}</b></div><div class="stat"><small>متوسط المشاهدات</small><b>${fmtN(st.avgViews)}</b></div><div class="stat"><small>متوسط المشاهدة</small><b>${st.avgWatch ? st.avgWatch.toFixed(1) + 'ث' : '—'}</b><small>${st.avgWatchPct ? Math.round(st.avgWatchPct) + '% من الفيديو' : ''}</small></div></div>
        ${statTable('🪝 أساليب البداية الأكثر فاعلية', st.byHook, r => r.score, r => `${fmtN(r.views)} مشاهدة · ${r.watchPct ? Math.round(r.watchPct) + '% مشاهدة' : ''}`)}
        ${statTable('⏱️ متوسط مدة المشاهدة حسب الموضوع', st.byPillar.filter(r => r.watch), r => r.watch, r => `${r.watch.toFixed(1)}ث${r.watchPct ? ' (' + Math.round(r.watchPct) + '%)' : ''}`)}
        ${statTable('↗️ أنواع الفيديو الأكثر مشاركة', st.videoShares, r => r.shareRate, r => `${r.shareRate.toFixed(2)}% مشاركات`)}
        ${statTable('💬 المحتوى اللي جاب رسايل', [...st.byPillar].sort((a, b) => b.msgs - a.msgs).filter(r => r.msgs), r => r.msgs, r => `${r.msgs} رسالة`)}
        ${statTable('💬 الهوك اللي جاب رسايل', [...st.byHook].sort((a, b) => b.msgs - a.msgs).filter(r => r.msgs), r => r.msgs, r => `${r.msgs} رسالة`)}
        ${statTable('📦 منتج ولا من غير منتج', st.byProduct, r => r.score, r => `${fmtN(r.views)} مشاهدة · ${r.msgs} رسالة`)}
        ${statTable('🎞️ الفورمات', st.byFormat, r => r.score, r => `${fmtN(r.views)} مشاهدة`)}
        ${statTable('📱 المنصات', st.byPlatform, r => r.score, r => `${fmtN(r.views)} مشاهدة`)}
        <div class="card"><h2>🕘 أفضل مواعيد النشر (من بياناتك)</h2>${st.slots.slice(0, 5).map(s => `<div class="line"><b>${DOW[s.dow]} ${s.hour}:00–${s.hour + 3}:00</b><span class="muted">${s.n} منشور · نقاط ${fmtN(s.score)}</span></div>`).join('')}<p class="muted">كل ما سجّلت منشورات أكتر، الاقتراحات بتبقى أدق.</p></div>`;
      }
      h += `<div class="card"><h2>🧠 ملخص التعلّم</h2>${ins ? `<p>${esc(ins.summary || '')}</p>${[['✅ كرّر', ins.doMore], ['⛔ تجنّب', ins.avoid], ['🪝 قواعد الهوك', ins.hookRules], ['🧪 تجارب جاية', ins.nextExperiments]].map(([t, a]) => (a || []).length ? `<b>${t}</b><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '').join('')}<div class="muted">اتحدّث ${ago(ins.updatedAt)} — وبيتحقن تلقائي في أي توليد جديد.</div>` : '<p class="muted">لسه ما اتعملش. بعد ما تسجّل نتايج اضغط الزرار.</p>'}
        <button class="btn primary block" data-act="learn" ${st ? '' : 'disabled'}>🧠 حلّل النتائج وحدّث التعلّم</button></div>`;
    } else {
      h += `<div class="card"><h2>➕ أضف تعليقات/رسايل العملاء</h2><form data-form="faqAdd"><label><textarea name="txt" rows="5" placeholder="الصق هنا كومنتات أو رسايل العملاء… الـAI هيطلّع الأسئلة ويعدّها"></textarea></label><button class="btn primary block" type="submit">استخرج الأسئلة</button></form></div>
      ${[...S.faqs].sort((a, b) => (b.count || 0) - (a.count || 0)).map(f => `<div class="card line"><div><b>${esc(f.q)}</b>${f.answerIdea ? `<div class="muted">💡 ${esc(f.answerIdea)}</div>` : ''}</div><div><span class="tag amber">×${f.count || 1}</span> <button class="btn sm" data-act="faqToContent" data-id="${f.id}">✍️</button> <button class="btn sm danger" data-act="delFaq" data-id="${f.id}">✕</button></div></div>`).join('') || '<div class="empty">مفيش أسئلة محفوظة.</div>'}`;
    }
    return h;
  }
};
ACT.rtab = d => { S.ui.rt = d.t; rerender(); };
ACT.delResult = d => confirmSheet('حذف النتيجة', 'متأكد؟', [{ label: 'احذف', cls: 'danger', fn: () => api.del('studio_results', d.id) }]);
ACT.delFaq = d => api.del('studio_faq', d.id);
ACT.faqToContent = d => { const f = S.faqs.find(x => x.id === d.id); window.newContentSheet({ title: f.q, angle: 'إجابة سؤال متكرر من العملاء (' + (f.count || 1) + ' مرة). ' + (f.answerIdea || '') }); };

/* ---------- تسجيل نتيجة ---------- */
ACT.addResult = d => {
  const cs = [...S.content].sort((a, b) => (a.status === 'posted' ? 0 : 1) - (b.status === 'posted' ? 0 : 1) || (b.createdAt || 0) - (a.createdAt || 0)), sel = d.c || '';
  openSheet('📊 تسجيل نتيجة', `<form data-form="saveResult"><label>المحتوى<select name="contentId" required data-chg="resPick">${cs.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(ctitle(c))}${c.status === 'posted' ? '' : ' (لسه ما اتنشرش)'}</option>`).join('')}</select></label>
    <div class="row2"><label>المنصة<select name="platform">${Object.entries(PLAT).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label>نوع المنشور<select name="format"><option value="video">فيديو/ريلز</option><option value="image">صورة</option><option value="text">نص</option></select></label></div>
    <div class="row2"><label>وقت النشر<input type="datetime-local" name="postedAt" value="${new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 - 10 * HOURS).toISOString().slice(0, 16)}"></label><label>مدة الفيديو (ث)<input type="number" name="videoLenSec" min="0" inputmode="numeric"></label></div>
    <div class="row2">${FIELDS.map(([k, l]) => `<label>${l}<input type="number" name="${k}" min="0" step="any" inputmode="decimal"></label>`).join('')}</div>
    <label>ملاحظات<input name="notes"></label>
    <label>كومنتات العملاء (اختياري — الـAI يطلّع منها الأسئلة)<textarea name="commentsText" rows="3"></textarea></label>
    <button class="btn primary block" type="submit">حفظ</button></form>`);
  setTimeout(() => CHG.resPick(document.querySelector('[name=contentId]')), 30);
};
CHG.resPick = el => {
  const c = contentOf(el.value), f = el.form; if (!c || !f) return;
  f.platform.value = (c.platforms || ['fb'])[0]; f.format.value = (c.editId || (c.script && (c.platforms || []).some(p => p !== 'fb'))) ? 'video' : (c.images || []).length ? 'image' : 'text';
  const v = S.videos.find(x => x.id === c.editId); if (v && !f.videoLenSec.value) f.videoLenSec.value = Math.round(v.outDur || 0) || '';
  if (c.postedAt) f.postedAt.value = new Date(c.postedAt - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
};
FORM.saveResult = async f => {
  const v = Object.fromEntries(new FormData(f)), c = contentOf(v.contentId), n = k => v[k] === '' || v[k] == null ? 0 : +v[k];
  const id = api.newId('studio_results');
  const doc = { contentId: c.id, title: c.title, platform: v.platform, format: v.format, postedAt: v.postedAt ? new Date(v.postedAt).getTime() : c.postedAt || Date.now(), checkedAt: Date.now(), videoLenSec: n('videoLenSec'), notes: v.notes || '', by: S.me.name,
    hookType: c.hookType || '', hookText: c.hookText || '', pillar: c.pillar || '', productId: c.productId || '', videoId: c.editId || '', scriptHas: !!c.script, imageTpl: uniq((c.imageIdeas || []).map(x => x.template)).join(','), ...Object.fromEntries(FIELDS.map(([k]) => [k, n(k)])) };
  closeSheet(); await work('بحفظ النتيجة…', async () => {
    await dbSave('studio_results', id, doc);
    if (c.status !== 'posted') await api.update('studio_content', c.id, { status: 'posted', postedAt: doc.postedAt });
    if ((v.commentsText || "").trim() && GEM.hasKey()) await extractFaq(v.commentsText, c.id);
  }); toast('✔ اتسجّلت');
};

/* ---------- أسئلة العملاء ---------- */
async function extractFaq(text, contentId) {
  const ex = S.faqs.map((f, i) => `${i}: ${f.q}`).join('\n');
  const r = await GEM.askJSON({ json: true, temperature: 0.2, system: 'أنت محلل رسايل عملاء متجر حيوانات أليفة مصري. رد JSON فقط.',
    prompt: `من التعليقات/الرسايل دي استخرج الأسئلة والاستفسارات المتكررة (مش كل جملة). وحّد الصياغات المتشابهة. الأسئلة الموجودة بالفعل:\n${ex || '(مفيش)'}\n\nالتعليقات:\n${text.slice(0, 8000)}\n\nرجّع: {"items":[{"q":"السؤال بصيغة موحّدة","count":عدد مرات تكراره في النص,"existing":رقم السؤال الموجود لو هو نفسه أو null,"answerIdea":"فكرة محتوى تجاوب عليه"}]}` });
  for (const it of (r.data.items || [])) {
    const old = it.existing != null && S.faqs[+it.existing];
    if (old) await api.update('studio_faq', old.id, { count: (old.count || 1) + (+it.count || 1), lastSeen: Date.now(), contentIds: uniq([...(old.contentIds || []), contentId].filter(Boolean)) });
    else { const id = api.newId('studio_faq'); await dbSave('studio_faq', id, { q: it.q, count: +it.count || 1, answerIdea: it.answerIdea || '', lastSeen: Date.now(), contentIds: contentId ? [contentId] : [] }); }
  }
}
FORM.faqAdd = f => { const t = f.txt.value.trim(); if (!t) return; return work('بستخرج الأسئلة…', async () => { await extractFaq(t, ''); f.reset(); toast('✔ اتضافت'); }); };

/* ---------- ملخص التعلّم ---------- */
ACT.learn = () => work('🧠 بحلّل نتايجك…', async () => {
  const st = computeStats(), rows = latestResults().sort((a, b) => score(b) - score(a));
  const brief = r => { const c = contentOf(r.contentId) || {}; return `«${r.title}» | هوك: ${r.hookText || ''} (${r.hookType || '-'}) | ركيزة: ${r.pillar || '-'} | ${r.format} ${PLAT[r.platform] || ''} | مشاهدات ${r.views} | مشاهدة ${r.avgWatchSec || 0}ث من ${r.videoLenSec || '?'} | مشاركات ${r.shares} | رسايل ${r.messages}${c.script ? ' | فيه سكريبت' : ''}${r.videoId ? ' | متمنتج' : ''}${r.productId ? ' | بمنتج' : ''}`; };
  const slim = a => a.map(x => ({ k: x.k, n: x.n, views: Math.round(x.views), watchPct: Math.round(x.watchPct), shareRate: +x.shareRate.toFixed(2), msgs: x.msgs }));
  const r = await GEM.askJSON({ json: true, temperature: 0.4, system: 'أنت محلل أداء محتوى. لا تستنتج أكتر من اللي تسمح به الأرقام؛ لو العينة صغيرة (أقل من 5 منشورات) قل إن النتيجة مبدئية. اكتب بالمصري. JSON فقط.',
    prompt: `${brandContext()}\n## إحصاءات\nعدد المنشورات ${st.n}، متوسط مشاهدات ${Math.round(st.avgViews)}.\nحسب الهوك: ${JSON.stringify(slim(st.byHook))}\nحسب الركيزة: ${JSON.stringify(slim(st.byPillar))}\nمنتج/من غير: ${JSON.stringify(slim(st.byProduct))}\nأفضل المواعيد: ${JSON.stringify(st.slots.slice(0, 4))}\n## الأفضل\n${rows.slice(0, 5).map(brief).join('\n')}\n## الأضعف\n${rows.slice(-3).map(brief).join('\n')}\n## أكتر أسئلة العملاء\n${[...S.faqs].sort((a, b) => b.count - a.count).slice(0, 6).map(f => f.q + ' ×' + f.count).join('\n')}\n\nرجّع: {"summary":"3 جمل","doMore":["..."],"avoid":["..."],"hookRules":["قاعدة قصيرة لاختيار الهوك"],"nextExperiments":["تجربة محددة نجرّبها الأسبوع الجاي"]}` });
  await dbSave('studio', 'insights', { ...r.data, updatedAt: Date.now(), basedOn: st.n }); toast('✔ اتحدّث التعلّم');
});
