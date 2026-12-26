'use strict';
/* التقويم الشهري: توزيع المحتوى حسب أهداف البراند + اقتراح مواعيد من البيانات */
const GOALS = { awareness: 'توعية', sales: 'مبيعات', engagement: 'تفاعل', education: 'تعليم' };
const DEFAULT_SLOTS = [{ dow: 4, hour: 20 }, { dow: 6, hour: 21 }, { dow: 2, hour: 13 }, { dow: 0, hour: 20 }, { dow: 5, hour: 18 }];
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];   // السبت أولًا
const pad2 = n => String(n).padStart(2, '0');
const ym = (d = new Date()) => d.getFullYear() + '-' + pad2(d.getMonth() + 1);
function bestSlots(max = 5) {
  const st = computeStats(), real = st ? st.slots.filter(s => s.n >= 1).slice(0, max) : [];
  const out = real.map(s => ({ ...s, src: 'data' })); DEFAULT_SLOTS.forEach(s => { if (out.length < max && !out.some(o => o.dow === s.dow && o.hour === s.hour)) out.push({ ...s, src: 'default' }); });
  return out;
}
const slotTxt = s => `${DOW[s.dow]} ${pad2(s.hour)}:00${s.src === 'data' ? ' (من بياناتك)' : ' (افتراضي عام)'}`;

TABS.calendar = {
  render() {
    const cm = S.ui.cm || ym(), [Y, M] = cm.split('-').map(Number), first = new Date(Y, M - 1, 1), days = new Date(Y, M, 0).getDate();
    const lead = WEEK_ORDER.indexOf(first.getDay()), items = S.content.filter(c => (c.plannedDate || '').startsWith(cm)), slots = bestSlots();
    const byDay = {}; items.forEach(c => (byDay[c.plannedDate] = byDay[c.plannedDate] || []).push(c));
    const goalCnt = {}; items.forEach(c => { if (c.goal) goalCnt[c.goal] = (goalCnt[c.goal] || 0) + 1; });
    const tgt = brandOf().goals, tsum = sum(Object.values(tgt)) || 1;
    let cells = ''; for (let i = 0; i < lead; i++) cells += '<div class="day empty"></div>';
    for (let d = 1; d <= days; d++) {
      const ds = `${cm}-${pad2(d)}`, list = (byDay[ds] || []).sort((a, b) => (a.plannedTime || '').localeCompare(b.plannedTime || ''));
      cells += `<div class="day ${ds === today() ? 'today' : ''}" data-act="dayAdd" data-d="${ds}"><b>${d}</b>${list.map(c => `<div class="ev ${c.status}" data-act="openFromCal" data-id="${c.id}" title="${esc(ctitle(c))}">${esc(ctitle(c).slice(0, 14))}</div>`).join('')}</div>`;
    }
    return `<div class="card"><div class="line"><button class="btn sm" data-act="cmove" data-n="-1">‹</button><b>${first.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}</b><button class="btn sm" data-act="cmove" data-n="1">›</button></div>
      <div class="cal"><div class="dow">${WEEK_ORDER.map(i => `<span>${DOW[i].slice(0, 3)}</span>`).join('')}</div><div class="grid">${cells}</div></div></div>
      <div class="card"><h2>🤖 خطة الشهر بالـAI</h2><p class="muted">بتوزّع المحتوى على الأيام حسب أهداف البراند والركائز وعدد البوستات في الأسبوع (${S.cfg.postsPerWeek || 5})، وبتاخد في اعتبارها نتايجك والأبحاث الأخيرة.</p>
        <label>تركيز الشهر (اختياري)<input id="planfocus" placeholder="مثال: عروض رمضان، موسم الصيف…"></label>
        <button class="btn primary block" data-act="planMonth">📅 ابنِ خطة ${first.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })}</button>
        ${items.length ? `<button class="btn sm danger" data-act="clearPlan" style="margin-top:8px">امسح المخطط (اللي لسه ما اتنشرش)</button>` : ''}</div>
      <div class="card"><h2>🎯 توزيع الأهداف في الشهر</h2>${Object.entries(GOALS).map(([k, l]) => { const want = Math.round(tgt[k] / tsum * 100), have = items.length ? Math.round((goalCnt[k] || 0) / items.length * 100) : 0; return `<div class="hrow"><b>${l}</b><small class="muted">مطلوب ${want}% · فعلي ${have}%</small>${bar(have, 100, `${goalCnt[k] || 0} منشور`)}</div>`; }).join('')}</div>
      <div class="card"><h2>🕘 مواعيد النشر المقترحة</h2>${slots.map(s => `<div class="line"><b>${slotTxt(s)}</b></div>`).join('')}<p class="muted">${slots.some(s => s.src === 'data') ? 'مبنية على نتايج منشوراتك.' : 'لسه مفيش بيانات كفاية — دي مواعيد عامة، وهتتحسّن مع تسجيل النتايج.'}</p></div>`;
  }
};
ACT.cmove = d => { const [Y, M] = (S.ui.cm || ym()).split('-').map(Number), n = new Date(Y, M - 1 + +d.n, 1); S.ui.cm = ym(n); rerender(); };
ACT.dayAdd = d => { window.newContentSheet({ plannedDate: d.d }); };
ACT.openFromCal = d => { S.tab = 'content'; S.ui = { cid: d.id }; render(); };
ACT.clearPlan = () => confirmSheet('مسح المخطط', 'هيتمسح المحتوى اللي حالته «مخطط/فكرة» في الشهر ده (من غير اللي اتنشر أو اتصوّر).', [{ label: 'امسح', cls: 'danger', fn: async () => { const cm = S.ui.cm || ym(); for (const c of S.content.filter(c => (c.plannedDate || '').startsWith(cm) && ['idea', 'planned'].includes(c.status) && !c.generatedAt)) await api.del('studio_content', c.id); } }]);

ACT.planMonth = () => {
  const cm = S.ui.cm || ym(), [Y, M] = cm.split('-').map(Number), days = new Date(Y, M, 0).getDate(), b = brandOf(), perWeek = +S.cfg.postsPerWeek || 5, focus = ($('#planfocus') || {}).value || '';
  const total = Math.round(perWeek * days / 7), existing = S.content.filter(c => (c.plannedDate || '').startsWith(cm)), st = computeStats();
  return work('📅 بخطط الشهر…', async () => {
    const r = await GEM.askJSON({ json: true, temperature: 0.7,
      system: 'أنت مدير محتوى سوشيال ميديا. وزّع المحتوى بذكاء حسب أهداف البراند، ونوّع الركائز والمنصات والفورمات، ولا تكرّر نفس الفكرة. استخدم المواعيد المقترحة من البيانات. المواسم والمناسبات في مصر لازم تتراعى. JSON فقط.',
      prompt: `${brandContext()}\n${learningContext()}\n${topPerformers()}\n${researchDigest()}\n${S.faqs.length ? '## أسئلة العملاء المتكررة\n' + S.faqs.slice().sort((a, b) => b.count - a.count).slice(0, 6).map(f => '- ' + f.q).join('\n') : ''}\n\n## المطلوب\nخطة شهر ${cm} (${days} يوم): حوالي ${total} منشور (${perWeek} في الأسبوع). وزّعهم على الأهداف بنسب أوزانها (توعية/مبيعات/تفاعل/تعليم) وعلى الركائز بنسبها.\n${focus ? 'تركيز الشهر: ' + focus + '\n' : ''}المواعيد المفضلة (يوم الأسبوع 0=الأحد: الساعة): ${bestSlots().map(s => s.dow + ':' + s.hour).join(' ، ')}. وزّع الأيام وما تحطش أكتر من منشور في اليوم إلا لو لازم.\nمحتوى موجود بالفعل في الشهر (لا تكرره ولا تحط في نفس اليوم): ${existing.map(c => c.plannedDate + ' ' + c.title).join(' | ') || 'مفيش'}\n${st ? '' : 'لسه مفيش بيانات نتائج — اعتبر المواعيد عامة.'}\nرجّع: {"items":[{"date":"YYYY-MM-DD","time":"HH:MM","title":"","pillar":"اسم ركيزة من القائمة","goal":"awareness|sales|engagement|education","platforms":["fb","ig","tt"],"angle":"","hookIdea":"","why":"سبب اختيار الموضوع/الموعد"}]}` });
    const items = (r.data.items || []).filter(x => x.title && new RegExp('^' + cm + '-\\d\\d$').test(x.date || ''));
    if (!items.length) throw new Error('الخطة رجعت فاضية — جرّب تاني');
    const bt = api.batch(); items.forEach(x => { const id = api.newId('studio_content'); bt.set('studio_content', id, clean({ title: x.title, angle: (x.angle || '') + (x.why ? '\n(' + x.why + ')' : ''), hookIdea: x.hookIdea || '', pillar: x.pillar || '', goal: x.goal || '', platforms: (x.platforms || []).filter(p => PLAT[p]).length ? x.platforms.filter(p => PLAT[p]) : ['fb', 'ig', 'tt'], plannedDate: x.date, plannedTime: /^\d\d:\d\d$/.test(x.time || '') ? x.time : '20:00', status: 'planned', createdAt: Date.now(), by: S.me.name, productId: '', refs: [], planned: true })); });
    await bt.commit(); toast(`✔ اتضاف ${items.length} منشور للتقويم`);
  });
};
