'use strict';
/* تبويب المونتاج: رفع → تفريغ صوت (Gemini) → مشاهد/جمل مهمة → حذف سكوت وتكرار → ضبط صوت → ترجمة + لوجو + لقطات مساعدة → تصدير mp4 */
let VF = null;   // الملف الأصلي
let V = null;    // حالة التحليل
let VOUT = null; // { url, blob, outDur }

const parseT = t => { if (typeof t === 'number') return t; const m = String(t || '').split(':').map(Number); return m.some(isNaN) ? 0 : m.reduce((a, x) => a * 60 + x, 0); };
const ROLE = { hook: ['🪝 هوك', 'amber'], key: ['⭐ جملة مهمة', 'green'], filler: ['حشو', 'red'], repeat: ['إعادة/غلطة', 'red'], offscript: ['خارج السكريبت', 'red'], normal: ['', ''] };

function buildSilenceBlocks(info, silences, tr) {
  const pad = 0.12, D = info.duration; let iv = [], cur = 0;
  silences.forEach(s => { const e = Math.min(D, s.start + pad); if (e - cur > 0.3) iv.push([Math.max(0, cur - pad * 0), e]); cur = Math.max(cur, s.end - pad); });
  if (D - cur > 0.3) iv.push([cur, D]);
  if (!iv.length) iv = [[0, D]];
  const merged = []; iv.forEach(x => { const l = merged[merged.length - 1]; if (l && x[0] - l[1] < 0.05) l[1] = x[1]; else merged.push([...x]); });
  const blocks = merged.map(([s, e], i) => ({ id: i, s, e, text: '', roles: [], broll: null, brollHint: '', keep: true }));
  tr.forEach(t => {
    const mid = (t.start + t.end) / 2; let b = blocks.find(b => mid >= b.s && mid <= b.e);
    if (!b) b = blocks.slice().sort((x, y) => Math.min(Math.abs(mid - x.s), Math.abs(mid - x.e)) - Math.min(Math.abs(mid - y.s), Math.abs(mid - y.e)))[0];
    if (!b) return; b.text += (b.text ? ' ' : '') + (t.text || '').trim(); b.roles.push(t.role || 'normal'); if (t.broll && !b.brollHint) b.brollHint = t.broll;
  });
  blocks.forEach(b => {
    const r = b.roles, bad = r.length && r.every(x => x === 'filler' || r.includes('repeat') && x === 'repeat');
    b.emph = false; b.role = r.includes('hook') ? 'hook' : r.includes('key') ? 'key' : bad ? (r.includes('repeat') ? 'repeat' : 'filler') : 'normal';
    b.emph = b.role === 'key';
    if (bad) b.keep = false; if (!b.text && b.e - b.s < 0.8 && tr.length) b.keep = false;   // نقطة صوت/ضجيج
  });
  return blocks;
}

const BAD_ROLES = ['filler', 'repeat', 'offscript'];
/* وحدات المونتاج = جمل المفرَّغ (مش مجرد فواصل سكوت)، عشان تقدر تشيل جملة غلط أو إعادة */
function buildBlocks(info, silences, tr) {
  if (!tr.length) return buildSilenceBlocks(info, silences, tr);
  const D = info.duration, pad = 0.12, sp = []; let cur = 0;
  silences.forEach(x => { if (x.start - cur > 0.15) sp.push([cur, x.start]); cur = Math.max(cur, x.end); }); if (D - cur > 0.15) sp.push([cur, D]);
  const near = (t, k) => { let best = null, bd = 1e9; sp.forEach(iv => { const d = Math.abs(iv[k] - t); if (d < bd) { bd = d; best = iv[k]; } }); return bd <= 0.5 ? best : null; };
  const list = tr.filter(t => (t.text || '').trim() && t.end > t.start).sort((a, b) => a.start - b.start); let prevE = 0;
  const blocks = list.map((t, i) => {
    let s = near(t.start, 0); s = (s == null ? t.start : s) - 0.05; let e = near(t.end, 1); e = (e == null ? t.end : e) + 0.08;
    s = Math.max(0, prevE, s); e = Math.min(D, e); if (e - s < 0.2) e = Math.min(D, s + 0.2); prevE = e;
    const role = ['hook', 'key', 'filler', 'repeat', 'offscript'].includes(t.role) ? t.role : 'normal';
    return { id: i, s, e, text: String(t.text).trim(), role, emph: role === 'key', broll: null, brollHint: t.broll || '', keep: !BAD_ROLES.includes(role) };
  });
  return blocks;
}
/* الجملة الواحدة بتتقسم عند أي سكوت طويل جواها، فيتشال السكوت برضه */
function rangesOf(b) {
  const out = []; let cur = b.s;
  ((V && V.info.silences) || []).filter(x => x.end > b.s && x.start < b.e).forEach(x => { const e = x.start + 0.12; if (e - cur >= 0.25) out.push([cur, Math.min(e, b.e)]); cur = Math.max(cur, x.end - 0.12); });
  if (b.e - cur >= 0.25 || !out.length) out.push([Math.min(cur, b.e - 0.1), b.e]);
  return out;
}
const rlen = b => sum(rangesOf(b).map(([s, e]) => e - s));

/* ---------- حفظ الفيديوهات الجاهزة في المتصفح 24 ساعة عشان تقدر تنزّلها تاني ---------- */
const KEEP_MS = 24 * 3600 * 1000; let VSAVED = null;
const idb = () => new Promise((res, rej) => { const q = indexedDB.open('studio-videos', 1); q.onupgradeneeded = () => q.result.createObjectStore('v', { keyPath: 'id' }); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
const idbDo = async (mode, fn) => { try { const db = await idb(); return await new Promise((res, rej) => { const t = db.transaction('v', mode), r = fn(t.objectStore('v')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); } catch (e) { return null; } };
async function loadSaved() {
  const all = (await idbDo('readonly', st => st.getAll())) || [], now = Date.now();
  for (const v of all) if (now - v.createdAt > KEEP_MS) await idbDo('readwrite', st => st.delete(v.id));
  VSAVED = all.filter(v => now - v.createdAt <= KEEP_MS).sort((a, b) => b.createdAt - a.createdAt);
  if (S.tab === 'video') rerender();
}
const saveLocal = (id, name, blob, outDur) => idbDo('readwrite', st => st.put({ id, name, blob, outDur, createdAt: Date.now() })).then(loadSaved);
ACT.vsDl = d => { const v = (VSAVED || []).find(x => x.id === d.id); if (v) dl(v.blob, v.name); };
ACT.vsDel = async d => { await idbDo('readwrite', st => st.delete(d.id)); await loadSaved(); };
const bsp = b => +(b.speed || 1);
const bfz = b => +(b.freeze || 0);
const keptDur = () => V ? sum(V.blocks.filter(b => b.keep).map(b => rlen(b) / bsp(b) + bfz(b))) : 0;

TABS.video = {
  after() { if (window.fxAfterPaint) fxAfterPaint(); const v = $('#vsrc'); if (v && S.ui.vt) { v.currentTime = S.ui.vt; S.ui.vt = 0; } },
  render() {
    const cs = [...S.content].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), pre = S.vidFor || (V && V.contentId) || '';
    let h = `<div class="card"><h2>🎬 مونتاج تلقائي</h2>
      <label>مربوط بمحتوى (اختياري — بيساعد الـAI يفهم الكلام ويحسّن الربط في التعلم)<select id="vcontent" data-chg="vcontent"><option value="">— بدون —</option>${cs.map(c => `<option value="${c.id}" ${c.id === pre ? 'selected' : ''}>${esc(ctitle(c))}</option>`).join('')}</select></label>
      <label>الفيديو اللي صورته<input type="file" id="vfile" accept="video/*" data-chg="vfile">${VF ? `<span class="muted">📄 ${esc(VF.name)} (${(VF.size / 1048576).toFixed(1)}MB)</span>` : ''}</label>
      <label>📜 السكريبت اللي هتقوله (اختياري — بيساعد يشيل الغلطات والإعادات وأي كلام خارجه)<textarea id="vscript" rows="4" placeholder="الصق السكريبت هنا، أو اتركه فاضي وهياخده من المحتوى المربوط"></textarea></label>
      <label>📝 تفريغ الكلام بتاعي (اختياري — لو كتبت اللي قلته بنفسك، مش هستنى Gemini، هقسّمه جمل على الفيديو بالتقريب وانت تظبط بعدها)<textarea id="vtrans" rows="4" placeholder="اكتب أو الصق كلام الفيديو زي ما قلته، كل جملة في سطر أو بينها نقطة"></textarea></label>
      <div class="row2"><label>حساسية السكوت<select id="vsil"><option value="0.45">عادي (0.45ث)</option><option value="0.3">حاسم (0.3ث)</option><option value="0.8">خفيف (0.8ث)</option></select></label>
      <label>جودة التصدير<select id="vres"><option value="720">720 (أفضل)</option><option value="540">540 (أسرع)</option></select></label></div>
      <button class="btn primary block" data-act="vAnalyze" ${VF ? '' : 'disabled'}>🔍 حلّل الفيديو</button>
      <p class="muted">المونتاج بيتم على جهازك داخل المتصفح (من غير رفع الفيديو لأي سيرفر)، بس الصوت بيروح لـGemini للتفريغ. الأفضل فيديوهات أقل من 3 دقايق.</p></div>`;
    if (V) h += analysisHtml();
    if (VOUT) h += `<div class="card"><h2>✅ الفيديو جاهز</h2><video src="${VOUT.url}" controls playsinline style="width:100%;border-radius:12px;max-height:60vh"></video>
      <p class="muted">المدة بعد المونتاج ${VOUT.outDur.toFixed(1)} ث · اتشال ${Math.max(0, V.info.duration - VOUT.outDur).toFixed(1)} ث</p>
      <button class="btn primary block" data-act="vDownload">⬇️ نزّل الفيديو</button><button class="btn block" data-act="vCover" style="margin-top:8px">🖼️ اعمل صورة غلاف من لقطة في الفيديو</button></div>`;
    if (VSAVED === null) loadSaved();
    if (VSAVED && VSAVED.length) h += `<div class="card"><h2>💾 فيديوهاتك الجاهزة (متاحة 24 ساعة على الجهاز ده)</h2>${VSAVED.map(v => `<div class="line sub"><div><b>${esc(v.name)}</b><div class="muted">${v.outDur ? v.outDur.toFixed(0) + 'ث · ' : ''}${(v.blob.size / 1048576).toFixed(1)}MB · اتعمل ${ago(v.createdAt)} · يتمسح بعد ${Math.max(1, Math.round((KEEP_MS - (Date.now() - v.createdAt)) / 3600000))} ساعة</div></div><div><button class="btn sm primary" data-act="vsDl" data-id="${v.id}">⬇️</button> <button class="btn sm danger" data-act="vsDel" data-id="${v.id}">✕</button></div></div>`).join('')}</div>`;
    const past = [...S.videos].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
    if (past.length) h += `<h2 class="sec">مونتاجات سابقة</h2>${past.map(v => `<div class="card line"><div><b>${esc(v.name || 'فيديو')}</b><div class="muted">${fmtDT(v.createdAt)} · ${v.inDur ? v.inDur.toFixed(0) : '?'}ث ← ${v.outDur ? v.outDur.toFixed(0) : '?'}ث${v.contentId && contentOf(v.contentId) ? ' · 🔗 ' + esc(ctitle(contentOf(v.contentId))) : ''}</div></div></div>`).join('')}`;
    return h;
  }
};
function analysisHtml() {
  const i = V.info, kd = keptDur();
  return `<div class="card"><h2>📋 المشاهد (${V.blocks.length})</h2>
    <div class="stats"><div class="stat"><small>الأصلي</small><b>${i.duration.toFixed(1)}ث</b></div><div class="stat"><small>بعد الحذف</small><b>${kd.toFixed(1)}ث</b></div><div class="stat"><small>اتشال</small><b>${Math.max(0, i.duration - kd).toFixed(1)}ث</b></div></div>
    ${V.summary ? `<div class="alert green">📌 ${esc(V.summary)}</div>` : ''}
    ${V.blocks.some(b => b.text) ? '' : `<div class="alert amber">⚠️ Gemini ما كتبش الكلام، فالقص التلقائي اتعمل على السكوت بس. تقدر: <button class="btn sm" data-act="vRetry">🔁 أعد تفريغ الكلام</button> أو تقص بإيدك من المشغّل اللي تحت (من غير ما يتقص حاجة غير اللي تختاره).</div>`}
    <video id="vsrc" src="${V.srcUrl || (V.srcUrl = URL.createObjectURL(VF))}" controls playsinline style="width:100%;max-height:34vh;border-radius:12px;background:#000"></video>
    <p class="muted">✂️ قص يدوي: شغّل الفيديو ووقّفه عند اللحظة اللي عايز تقص عندها، وبعدين اضغط «قسّم هنا» على المقطع، وشيل علامة ✔ من الجزء اللي مش عايزه. أو عدّل أرقام البداية والنهاية.</p>
    ${V.blocks.map((b, k) => `<div class="sub seg ${b.keep ? '' : 'off'}"><div class="line"><label style="margin:0"><input type="checkbox" ${b.keep ? 'checked' : ''} data-chg="vkeep" data-i="${k}" style="width:auto"> ✔ خلّيه</label>${ROLE[b.role][0] ? `<span class="tag ${ROLE[b.role][1]}">${ROLE[b.role][0]}</span>` : ''}</div>
      <div class="row2"><label>من ثانية<input type="number" step="0.1" min="0" value="${b.s.toFixed(1)}" data-chg="vtime" data-k="s" data-i="${k}"></label><label>إلى ثانية<input type="number" step="0.1" min="0" value="${b.e.toFixed(1)}" data-chg="vtime" data-k="e" data-i="${k}"></label></div>
      <div class="line"><button class="btn sm" data-act="vSeek" data-t="${b.s.toFixed(2)}">▶️ شغّل من هنا</button><button class="btn sm" data-act="vsplit" data-i="${k}">✂️ قسّم هنا</button>${k < V.blocks.length - 1 ? `<button class="btn sm" data-act="vmerge" data-i="${k}">🔗 ادمج مع اللي بعده</button>` : ''}</div>
      <textarea rows="2" data-inp="vtext" data-i="${k}" placeholder="الترجمة…">${esc(b.text)}</textarea><div class="muted">💡 حط نجمة حوالين الكلمة المهمة *كده* عشان تتلوّن</div>
      <div class="row2"><label>🔍 حركة<select data-chg="vfx" data-i="${k}" data-k="zoom">${[['', 'بدون'], ['punch', 'زوم قوي'], ['slow', 'زوم بطيء']].map(([v, l]) => `<option value="${v}" ${(b.zoom || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>⏩ السرعة<select data-chg="vfx" data-i="${k}" data-k="speed">${[[0.75, 'بطيء ×0.75'], [1, 'عادي'], [1.25, 'سريع ×1.25'], [1.5, 'أسرع ×1.5']].map(([v, l]) => `<option value="${v}" ${bsp(b) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <label class="chk" style="margin:4px 0"><input type="checkbox" ${b.emph ? 'checked' : ''} data-chg="vemph" data-i="${k}" style="width:auto"> ⭐ لوّن الجملة كلها بلون البراند</label>
      <label>🧊 تجميد اللقطة بعد الجملة<select data-chg="vfx" data-i="${k}" data-k="freeze">${[[0, 'بدون'], [0.5, 'نص ثانية'], [1, 'ثانية'], [1.5, 'ثانية ونص']].map(([v, l]) => `<option value="${v}" ${bfz(b) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>🎬 الانتقال عند بداية الجملة<select data-chg="vfx" data-i="${k}" data-k="trans">${[['', 'زي الإعداد العام'], ['cut', 'قطع مباشر'], ['fade', 'تلاشي'], ['flash', 'فلاش أبيض'], ['zoomin', 'زوم سريع'], ['shake', 'اهتزاز'], ['slideR', 'انزلاق من اليمين'], ['slideL', 'انزلاق من الشمال']].map(([v, l]) => `<option value="${v}" ${(b.trans || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="line"><button class="btn sm" data-act="fxHere" data-g="audios" data-i="${k}">🎵 صوت هنا</button><button class="btn sm" data-act="fxHere" data-g="images" data-i="${k}">🖼️ صورة هنا</button></div>
      <div class="line"><button class="btn sm" data-act="vbroll" data-i="${k}">🎞️ ${b.broll ? 'لقطة مساعدة ✔' : 'لقطة مساعدة'}</button>${b.brollHint ? `<span class="muted">اقتراح: ${esc(b.brollHint)}</span>` : ''}</div></div>`).join('')}</div>
    <div class="card"><h2>🎛️ الإضافات</h2>
      <label>🖼️ لوجو على الفيديو (اختار الصورة بنفسك — اختياري)<input type="file" accept="image/*" data-chg="vlogo">${V.logoImg ? `<img src="${V.logoImg}" style="max-height:50px;background:#fff;border-radius:8px;display:block;margin-top:4px" alt=""><button class="btn sm danger" data-act="vlogoDel" type="button">شيل اللوجو</button>` : ''}</label>
      ${[['subs', 'ترجمة على الفيديو'], ['hookTitle', 'عنوان الهوك في أول 3 ثواني'], ['loudnorm', 'ضبط مستوى الصوت وتنقيته']].map(([k, l]) => `<label class="chk"><input type="checkbox" data-chg="vopt" data-k="${k}" ${V.opts[k] ? 'checked' : ''} style="width:auto"> ${l}</label>`).join('')}
    </div>
    ${window.fxCard ? fxCard() : ''}
    ${window.fxTplHtml ? fxTplHtml() : ''}
    <div class="card"><h2>✨ مؤثرات بعد التصوير</h2>
      <div class="row2"><label>🎨 ألوان<select data-chg="vopt" data-k="look">${[['', 'بدون'], ['warm', 'دافئ'], ['vivid', 'زاهي'], ['cinema', 'سينمائي'], ['bw', 'أبيض وأسود']].map(([v, l]) => `<option value="${v}" ${V.opts.look === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>🎬 انتقال بين المقاطع<select data-chg="vopt" data-k="trans">${[['', 'قطع عادي'], ['fade', 'تلاشي سريع'], ['flash', 'فلاش أبيض'], ['zoomin', 'زوم سريع'], ['shake', 'اهتزاز'], ['slideR', 'انزلاق من اليمين'], ['slideL', 'انزلاق من الشمال']].map(([v, l]) => `<option value="${v}" ${V.opts.trans === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      ${[['vignette', 'تعتيم الحواف (فينييت)'], ['bar', 'شريط تقدّم بلون البراند']].map(([k, l]) => `<label class="chk"><input type="checkbox" data-chg="vopt" data-k="${k}" ${V.opts[k] ? 'checked' : ''} style="width:auto"> ${l}</label>`).join('')}
      <label>🎵 موسيقى خلفية (ملف صوت اختياري)<input type="file" accept="audio/*" data-chg="vmusic">${V.musicName ? `<span class="muted">${esc(V.musicName)}</span>` : ''}</label>
      ${V.musicName ? `<label>مستوى الموسيقى<input type="range" min="3" max="40" value="${Math.round((V.opts.musicVol || .12) * 100)}" data-chg="vmvol"></label><label class="chk"><input type="checkbox" data-chg="vopt" data-k="duck" ${V.opts.duck ? 'checked' : ''} style="width:auto"> 🔉 اخفض الموسيقى تلقائي وقت الكلام</label>` : ''}
      <p class="muted">المؤثرات بتزوّد وقت التصدير شوية.</p>
      <button class="btn primary block" data-act="vRender" style="margin-top:8px">🎞️ اعمل المونتاج</button></div>`;
}

CHG.vfile = el => { VF = el.files[0] || null; V = null; VOUT = null; S.vidFor = ($('#vcontent') || {}).value || S.vidFor; rerender(); };
INP.vtext = el => { V.blocks[+el.dataset.i].text = el.value; };
CHG.vcontent = el => { S.vidFor = el.value; if (V) V.contentId = el.value; };
CHG.vkeep = el => { V.blocks[+el.dataset.i].keep = el.checked; VOUT = null; rerender(); };
CHG.vlogo = async el => { const f = el.files[0]; if (!f) return; V.logoImg = await fileToPNG(f, 600); V.opts.logo = true; VOUT = null; rerender(); };
ACT.vlogoDel = () => { V.logoImg = ''; V.opts.logo = false; VOUT = null; rerender(); };
CHG.vopt = el => { V.opts[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; };
CHG.vemph = el => { V.blocks[+el.dataset.i].emph = el.checked; VOUT = null; };
CHG.vfx = el => { const b = V.blocks[+el.dataset.i]; b[el.dataset.k] = ['speed', 'freeze'].includes(el.dataset.k) ? +el.value : el.value; VOUT = null; rerender(); };
CHG.vmusic = async el => { const f = el.files[0]; if (!f) { V.music = null; V.musicName = ''; } else { V.music = new Uint8Array(await f.arrayBuffer()); V.musicName = f.name; } rerender(); };
CHG.vmvol = el => { V.opts.musicVol = +el.value / 100; };

/* تقسيم تفريغ كتبه المستخدم على الفيديو: توزيع الجمل على أوقات الكلام بنسبة عدد الحروف، مع التقاط أقرب وقفة */
function alignMine(info, text) {
  let sents = text.split(/\n+|(?<=[.!؟?!…])\s+/).map(x => x.trim()).filter(Boolean); const merged = [];
  sents.forEach(x => { const l = merged[merged.length - 1]; if (l && x.split(/\s+/).length < 2) merged[merged.length - 1] = l + ' ' + x; else merged.push(x); }); sents = merged;
  const iv = buildSilenceBlocks(info, info.silences, []).map(b => [b.s, b.e]), T = sum(iv.map(([s, e]) => e - s)), C = sum(sents.map(x => x.length)) || 1;
  const real = p => { for (const [s, e] of iv) { if (p <= e - s) return s + p; p -= e - s; } return iv[iv.length - 1][1]; };
  const ends = iv.map(x => x[1]), snap = t => { let best = t, bd = 0.6; ends.forEach(x => { if (Math.abs(x - t) < bd) { bd = Math.abs(x - t); best = x; } }); return best; };
  let pos = 0, prev = iv[0][0];
  return sents.map((t, i) => {
    pos += T * t.length / C; let e = i === sents.length - 1 ? iv[iv.length - 1][1] : snap(real(pos)); e = Math.max(e, prev + 0.4);
    const b = { id: i, s: prev, e, text: t, role: 'normal', roles: [], emph: false, broll: null, brollHint: '', keep: true }; prev = e; return b;
  }).filter(b => b.e > b.s);
}
async function transcribeAudio(info, cid, set) {
    let tr = [], summary = '';
    if (info.audio && GEM.hasKey()) {
      set('✍️ Gemini بيحوّل الكلام لنص…');
      const c = cid && contentOf(cid), scriptTxt = (($('#vscript') || {}).value || '').trim() || (c && c.script ? (c.script.scenes || []).map(x => x.voice).join('\n') : ''), vocab = S.products.slice(0, 40).map(p => p.name).join('، ');
      let r = null;
      try { r = await GEM.askJSON({
        json: true, temperature: 0.2,
        parts: [{ inlineData: { mimeType: 'audio/mp3', data: GEM.b64(info.audio) } }],
        system: 'أنت مفرّغ صوت محترف للهجة المصرية. اكتب الكلام كما قيل بالعامية المصرية بحروف عربية سليمة وبعلامات ترقيم، من غير تغيير المعنى. التوقيتات بالثواني من بداية الملف بدقة.',
        prompt: `فرّغ الكلام في الملف الصوتي ده جملة جملة (كل جملة كاملة المعنى، بدون دمج جملتين)، مع start وend بالثواني (أرقام عشرية دقيقة من بداية الملف). اكتب كل شيء قيل بما فيه الغلطات والإعادات. في حقل text ضع الكلمة أو الكلمتين الأهم في كل جملة بين نجمتين هكذا *كلمة* (واحدة أو اتنين بالكتير في الجملة، وللجمل المهمة فقط الكلمات اللي تستحق انتباه).\nحدّد لكل جملة role واحد:\n- hook: الجملة الافتتحية الجاذبة (النسخة النهائية منها).\n- key: جملة مهمة فيها فايدة أو عرض أو سعر أو CTA.\n- repeat: غلطة أو محاولة قبل إعادة، أي جملة/عبارة اتقالت ثم اتقالت تاني بعدها (حتى بصياغة مشابهة) أو بعد كلمات مثل «استنى» و«تاني» و«لا مش كده»؛ علّم المحاولة الأقدم repeat واترك الأخيرة (الصحيحة).\n- filler: حشو أو تردد أو نحنحة أو «استنى/ثانية/آآ» لوحدها.\n- offscript: كلام مش من السكريبت (تعليقات للكاميرا، كلام جانبي) لو فيه سكريبت.\n- normal: غير كده.\nلو الجملة محتاجة لقطة مساعدة تشرح الكلام اكتب وصفها في broll بالمصري.\nالبراند: ${brandOf().name}. أسماء منتجات ممكن تظهر: ${vocab}.${c ? `\nالموضوع: ${c.title}` : ''}${scriptTxt ? `\n\nالسكريبت المكتوب (المرجع لما المفروض يتقال):\n${scriptTxt.slice(0, 3000)}` : ''}\nرجّع JSON: {"summary":"ملخص في جملة","segments":[{"start":0,"end":2.5,"text":"","role":"normal","broll":""}]}`
      });
      } catch (e) { toast('تعذّر تفريغ الكلام (' + e.message + ') — كملت بقص السكوت بس، تقدر تكتب الترجمة بإيدك'); }
      if (r) { tr = (r.data.segments || []).map(s => ({ ...s, start: parseT(s.start), end: parseT(s.end) })); summary = r.data.summary || ''; }
    } else if (info.audio) toast('مفيش مفتاح Gemini — هيتعمل قص السكوت بس من غير ترجمة');
  return { tr, summary };
}
ACT.vAnalyze = async () => {
  if (!VF) return; const cid = $('#vcontent').value, silD = +$('#vsil').value, res = +$('#vres').value;
  await work('🔍 بحلّل الفيديو…', async set => {
    const info = await VE.analyze(VF, { noise: -32, minSilence: silD }, m => set(m));
    if (!info.duration) throw new Error('مقدرتش أقرا الفيديو ده — جرّب mp4 تاني');
    const mine = (($('#vtrans') || {}).value || '').trim();
    const { tr, summary } = mine ? { tr: [], summary: '' } : await transcribeAudio(info, cid, set);
    V = { info, contentId: cid, res, fx: fxNew(), blocks: mine ? alignMine(info, mine) : buildBlocks(info, info.silences, tr), summary, opts: { look: '', trans: '', vignette: false, bar: false, musicVol: .12, subs: tr.length > 0 || !!mine, logo: false, hookTitle: !!(cid && contentOf(cid) && contentOf(cid).hookText), loudnorm: true } };
    VOUT = null; S.vidFor = cid;
  }); rerender();
};

ACT.vRetry = async () => {
  if (!V.info.audio) return toast('مفيش صوت في الفيديو');
  await work('✍️ بعيد تفريغ الكلام…', async set => {
    const { tr, summary } = await transcribeAudio(V.info, V.contentId, set); if (!tr.length) throw new Error('Gemini لسه ما رجّعش نص — جرّب بعد شوية أو قسّم المقاطع بإيدك');
    V.blocks = buildBlocks(V.info, V.info.silences, tr); V.summary = summary; V.opts.subs = true; VOUT = null;
  }); rerender();
};
/* قص يدوي: قسّم مقطع عند الثانية الحالية في المشغّل، أو عدّل البداية/النهاية بالأرقام */
const srcT = () => { const v = $('#vsrc'); return v ? v.currentTime : 0; };
ACT.vsplit = d => {
  const b = V.blocks[+d.i], t = srcT(); if (!(t > b.s + 0.25 && t < b.e - 0.25)) return toast('حرّك المشغّل لثانية جوه المقطع ده الأول (من ' + b.s.toFixed(1) + ' لـ ' + b.e.toFixed(1) + ')');
  const nb = { ...b, id: Date.now(), s: t, text: '', roles: [], broll: null, emph: false, zoom: '', speed: 1, freeze: 0, trans: '' }; b.e = t; V.blocks.splice(+d.i + 1, 0, nb); S.ui.vt = t; VOUT = null; rerender();
};
ACT.vmerge = d => { const i = +d.i, a = V.blocks[i], n = V.blocks[i + 1]; if (!n) return; a.e = n.e; a.text = (a.text + ' ' + n.text).trim(); V.blocks.splice(i + 1, 1); VOUT = null; rerender(); };
CHG.vtime = el => { const b = V.blocks[+el.dataset.i], k = el.dataset.k, v = Math.max(0, Math.min(V.info.duration, +el.value || 0)); if (k === 's' ? v < b.e - 0.2 : v > b.s + 0.2) b[k] = v; VOUT = null; rerender(); };
ACT.vSeek = d => { const v = $('#vsrc'); if (v) { v.currentTime = +d.t; v.play(); } };

/* ---------- لقطات مساعدة ---------- */
ACT.vbroll = d => {
  const b = V.blocks[+d.i], c = V.contentId && contentOf(V.contentId), pr = c && S.products.find(p => p.id === c.productId);
  S.ui.vb = +d.i;
  openSheet('🎞️ لقطة مساعدة', `${b.broll ? `<img src="${b.broll}" style="width:100%;border-radius:10px;margin-bottom:8px" alt="">` : ''}
    <label>وصف (للـAI)<input id="vbp" dir="auto" value="${esc(b.brollHint)}" placeholder="قطة بتاكل بشهية"></label>
    <button class="btn block" data-act="vbAI" style="margin-bottom:8px">🤖 ولّد لقطة بالـAI</button>
    <label class="btn block" style="text-align:center;margin-bottom:8px">📁 ارفع صورة<input type="file" accept="image/*" data-chg="vbUpload" hidden></label>
    ${pr && productImg(pr.id) ? `<button class="btn block" data-act="vbProd" style="margin-bottom:8px">📦 صورة المنتج (${esc(pr.name)})</button>` : ''}
    ${b.broll ? `<button class="btn danger block" data-act="vbClear">شيل اللقطة</button>` : ''}`);
};
const setBroll = u => { V.blocks[S.ui.vb].broll = u; closeSheet(); VOUT = null; rerender(); };
CHG.vbUpload = async el => { if (el.files[0]) setBroll(await compressImage(el.files[0], 1280, .82)); };
ACT.vbProd = () => { const c = contentOf(V.contentId); setBroll(productImg(c.productId)); };
ACT.vbClear = () => setBroll(null);
ACT.vbAI = () => { const p = $('#vbp').value.trim(); if (!p) return toast('اكتب وصف اللقطة'); return work('🤖 بولّد اللقطة…', async () => { const u = await aiBackground(p + '. vertical composition, realistic photo style.', ''); setBroll(u); }); };

/* ---------- طبقة الترجمة والهوية ---------- */
/* النص ممكن فيه *كلمة مهمة* بنجمتين — بتتحوّل لكلمات مع علامة تلوين */
function tokens(text) { const out = []; let hl = false; String(text || '').split('*').forEach((part, i) => { if (i) hl = !hl; part.split(/\s+/).filter(Boolean).forEach(w => out.push({ w, hl })); }); return out; }
const tokStr = a => { let s = '', h = false; a.forEach((t, i) => { if (t.hl !== h) { s += '*'; h = t.hl; } s += (i ? ' ' : '') + t.w; }); return s + (h ? '*' : ''); };
function chunkText(text, n = 5) { const w = tokens(text), out = []; for (let i = 0; i < w.length; i += n) out.push(w.slice(i, i + n)); return out; }
const plain = t => String(t || '').replace(/\*/g, '');
async function drawOverlay(W, H, st, assets) {
  const b = brandOf(), v = b.visual, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  if (st.broll) { coverDraw(c, assets[st.broll], 0, 0, W, H); const g = c.createLinearGradient(0, H * .6, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (st.hook) {
    const bw = W * .86, x = (W - bw) / 2; c.font = `900 ${Math.round(W * .075)}px "${v.fontHeading}"`; const ls = wrapText(c, st.hook, bw - 60).slice(0, 3), lh = W * .1, bh = ls.length * lh + 50, y = H * .13;
    c.fillStyle = v.colors.primary; rr(c, x, y, bw, bh, 28); c.fill(); c.strokeStyle = v.colors.secondary; c.lineWidth = 6; rr(c, x, y, bw, bh, 28); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'top'; c.direction = 'rtl'; ls.forEach((l, i) => c.fillText(l, W / 2, y + 25 + i * lh));
  }
  if (st.cue) {
    const em = !!st.emph, fs = Math.round(W * (em ? .082 : .074)), toks = tokens(st.cue), maxW = W * .86, sp = fs * .28, lh = fs * 1.3;
    c.font = `900 ${fs}px "${v.fontBody}"`; c.direction = 'rtl'; c.textBaseline = 'middle';
    toks.forEach(t => { t.mw = c.measureText(t.w).width; });
    const lines = []; let cur = [], cw = 0;
    toks.forEach(t => { const nw = cw + (cur.length ? sp : 0) + t.mw; if (nw > maxW && cur.length) { lines.push({ t: cur, w: cw }); cur = [t]; cw = t.mw; } else { cur.push(t); cw = nw; } });
    if (cur.length) lines.push({ t: cur, w: cw });
    const y0 = H * .72 - (lines.length * lh) / 2;
    c.lineJoin = 'round'; c.textAlign = 'left';
    lines.forEach((ln, li) => {
      let x = W / 2 + ln.w / 2; const y = y0 + lh * (li + .5);
      ln.t.forEach(t => {
        x -= t.mw; c.lineWidth = fs * .2; c.strokeStyle = '#000'; c.strokeText(t.w, x, y);
        c.fillStyle = (em || t.hl) ? v.colors.secondary : '#fff'; c.fillText(t.w, x, y); x -= sp;
      });
    });
  }
  if (st.logo) {
    try { const lg = await loadImg(st.logo), lh = Math.round(W * .12), lw = lg.width / lg.height * lh, pos = v.logoPos || 'top-right', pad = Math.round(W * .04);
      const lx = /left/.test(pos) ? pad : /center/.test(pos) ? (W - lw) / 2 : W - lw - pad, ly = /bottom/.test(pos) ? H - lh - pad - H * .05 : pad + H * .02;
      c.fillStyle = 'rgba(255,255,255,.9)'; rr(c, lx - 10, ly - 6, lw + 20, lh + 12, 18); c.fill(); c.drawImage(lg, lx, ly, lw, lh); } catch (e) { /* no logo */ }
  }
  return new Promise(r => cv.toBlob(async bl => r(new Uint8Array(await bl.arrayBuffer())), 'image/png'));
}
async function buildFrames(W, H, kept, opts, hookText) {
  const assets = {}; let tot = 0; const cues = [], brolls = [];
  for (const b of kept) {
    const d = rlen(b) / bsp(b), t0 = tot, fr = bfz(b);
    if (opts.subs && b.text.trim()) { const ch = chunkText(b.text), words = sum(ch.map(x => x.length)); let t = t0; ch.forEach(x => { const dd = d * x.length / words; cues.push([t, t + dd, tokStr(x), b.emph]); t += dd; }); }
    if (b.broll) { assets[b.broll] = assets[b.broll] || await loadImg(b.broll); brolls.push([t0, t0 + Math.min(d, 3.2), b.broll]); }
    tot += d + fr;
  }
  const hookOn = opts.hookTitle && hookText ? Math.min(3, tot) : 0;
  const pts = uniq([0, tot, hookOn, ...cues.flatMap(x => [x[0], x[1]]), ...brolls.flatMap(x => [x[0], x[1]])].map(x => +Math.min(tot, x).toFixed(3))).sort((a, b) => a - b);
  const frames = [], cache = {};
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], z = pts[i + 1], m = (a + z) / 2; if (z - a < 0.02) continue;
    const cq = cues.find(x => m >= x[0] && m < x[1]) || [], cue = cq[2] || '', emph = !!cq[3], br = (brolls.find(x => m >= x[0] && m < x[1]) || [])[2] || '', hk = m < hookOn ? hookText : '';
    const key = [cue, emph ? 'E' : '', br ? 'b' + Object.keys(assets).indexOf(br) : '', hk].join('|');
    if (!cache[key]) cache[key] = await drawOverlay(W, H, { cue, emph, broll: br, hook: hk, logo: opts.logo && V.logoImg || '' }, assets);
    const l = frames[frames.length - 1]; if (l && l.key === key) l.dur += z - a; else frames.push({ key, png: cache[key], dur: z - a });
  }
  return { frames, total: tot };
}
ACT.vRender = async () => {
  const kept = V.blocks.filter(b => b.keep); if (!kept.length) return toast('اختار مقطع واحد على الأقل');
  const portrait = window.fxPortrait ? fxPortrait() : V.info.height >= V.info.width, short = V.res, W = portrait ? short : Math.round(short * 16 / 9 / 2) * 2, H = portrait ? Math.round(short * 16 / 9 / 2) * 2 : short;
  const c = V.contentId && contentOf(V.contentId);
  await work('بجهّز الترجمة والهوية…', async set => {
    await Promise.all([loadFont(brandOf().visual.fontHeading), loadFont(brandOf().visual.fontBody)]);
    const { frames, total } = await buildFrames(W, H, kept, V.opts, c && c.hookText);
    set('بجهّز الصور والأصوات والخلفية…'); const L = await fxPlan(W, H);
    const blob = await VE.render(VF, { keep: kept.flatMap(b => { const rs = rangesOf(b); return rs.map(([s, e], k) => [s, e, { zoom: b.zoom || '', speed: bsp(b), first: k === 0, last: k === rs.length - 1, freeze: bfz(b), trans: b.trans || '' }]); }), fx: { look: V.opts.look, trans: V.opts.trans, vignette: V.opts.vignette, bar: V.opts.bar, barColor: '0x' + (brandOf().visual.colors.secondary || '#FBB92E').replace('#', '') }, music: V.music || null, musicVol: V.opts.musicVol, duck: !!V.opts.duck, extend: L.extend || 0, images: L.images, audios: L.audios, bg: L.bg, width: W, height: H, frames, hasAudio: V.info.hasAudio, loudnorm: V.opts.loudnorm }, p => set(`🎞️ بعمل المونتاج… ${Math.round(p * 100)}%`), m => set(m));
    if (VOUT) URL.revokeObjectURL(VOUT.url);
    VOUT = { blob, url: URL.createObjectURL(blob), outDur: total + (L.extend || 0) };
    const id = api.newId('studio_videos');
    await dbSave('studio_videos', id, { name: VF.name, contentId: V.contentId || '', createdAt: Date.now(), inDur: V.info.duration, outDur: total + (L.extend || 0), removedSec: Math.max(0, V.info.duration - total), blocks: V.blocks.length, kept: kept.length, opts: V.opts, brolls: kept.filter(b => b.broll).length, transcript: V.blocks.map(b => plain(b.text)).join(' ').slice(0, 4000), hookText: (c && c.hookText) || '', by: S.me.name });
    if (c) await api.update('studio_content', c.id, { editId: id, status: c.status === 'posted' ? 'posted' : 'edited' });
    V.videoId = id; await saveLocal(id, `${(VF.name || 'video').replace(/\.[^.]+$/, '')}-edited.mp4`, blob, total + (L.extend || 0)); toast('✔ المونتاج خلص وانحفظ 24 ساعة');
  }); rerender();
};
ACT.vDownload = () => dl(VOUT.blob, `${(VF.name || 'video').replace(/\.[^.]+$/, '')}-edited.mp4`);
