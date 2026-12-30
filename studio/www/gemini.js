'use strict';
/* عميل Gemini: نص + بحث جوجل + JSON + صور + تفريغ صوت.
   المفتاح بيتحفظ في إعدادات الاستوديو (S.cfg.geminiKey) ويتقري للفريق بس. */
window.GEM = (() => {
  const BASE = () => window.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta';
  const key = () => (window.S && S.cfg && S.cfg.geminiKey) || '';
  const textModel = () => (S.cfg && S.cfg.model) || 'gemini-2.5-flash';
  const imageModel = () => (S.cfg && S.cfg.imageModel) || 'gemini-2.5-flash-image';

  class GemError extends Error { constructor(msg, code) { super(msg); this.code = code; } }
  const friendly = (status, body) => {
    const m = (body && body.error && body.error.message) || '';
    if (status === 400 && /API key/i.test(m)) return 'مفتاح Gemini مش صح — راجع الإعدادات';
    if (status === 403) return 'المفتاح مش مسموح له بالخدمة دي (' + m.slice(0, 80) + ')';
    if (status === 404) return 'الموديل مش موجود — اختاره من الإعدادات (زرار «اكتشف الموديلات»)';
    if (status === 429) return 'Gemini رفض بسبب الحصة (429): ' + (m.replace(/\s+/g, ' ').slice(0, 220) || 'حد الاستخدام') + ' — لو الرسالة بتقول limit: 0 يبقى الموديل ده مفيهوش حصة مجانية لمفتاحك: جرّب موديل تاني من الإعدادات';
    if (status >= 500) return 'سيرفر Gemini مشغول — جرّب تاني';
    return 'خطأ من Gemini: ' + (m.slice(0, 160) || status);
  };

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const FALLBACK = 'gemini-2.5-flash-lite';
  async function once(model, body, signal) {
    let res; const ac = new AbortController(); let timedOut = false; const tm = setTimeout(() => { timedOut = true; ac.abort(); }, 120000);
    if (signal) signal.addEventListener('abort', () => ac.abort());
    try { res = await fetch(`${BASE()}/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key() }, body: JSON.stringify(body), signal: ac.signal }); }
    catch (e) { clearTimeout(tm); throw timedOut ? new GemError('Gemini اتأخر أكتر من دقيقتين', 'timeout') : new GemError('مفيش اتصال بـ Gemini — اتأكد من الإنترنت', 'net'); }
    let j = null; try { j = await res.json(); } catch (e) { /* ignore */ } clearTimeout(tm);
    if (!res.ok) { const err = new GemError(friendly(res.status, j), res.status); const m = /retry in ([\d.]+)s/i.exec((j && j.error && j.error.message) || ''); err.retryAfter = m ? +m[1] : 0; throw err; }
    return j;
  }
  /* بيعيد المحاولة تلقائي لو السيرفر مشغول (500/503) أو الحصة في الدقيقة، وبعدها بيجرّب موديل أخف */
  async function call(model, body, signal) {
    if (!key()) throw new GemError('حط مفتاح Gemini في الإعدادات الأول', 'nokey');
    const say = m => { try { if (typeof busy === 'function') busy(m); } catch (e) { /* ignore */ } };
    const plan = [model, model, model, model !== FALLBACK ? FALLBACK : model], waits = [4, 8, 15, 0];
    let last;
    for (let i = 0; i < plan.length; i++) {
      try { return await once(plan[i], body, signal); }
      catch (e) {
        last = e; const transient = [500, 502, 503, 504, 'net'].includes(e.code), rate = e.code === 429 && e.retryAfter && e.retryAfter <= 40 && i < 2;
        if (e.code === 'timeout' && i >= 1) throw e;
        if (!(transient || rate || e.code === 'timeout') || i === plan.length - 1) throw e;
        const w = rate ? Math.ceil(e.retryAfter) + 1 : waits[i];
        say(`Gemini مشغول — بحاول تاني بعد ${w} ثانية… (${i + 1}/3)`); await sleep(w * 1000);
        if (i === plan.length - 2 && plan[i + 1] !== model) say('بجرّب موديل أخف…');
      }
    }
    throw last;
  }

  const textOf = j => ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || '').join('');
  const sourcesOf = j => {
    const ch = (j.candidates && j.candidates[0] && j.candidates[0].groundingMetadata && j.candidates[0].groundingMetadata.groundingChunks) || [], seen = new Set(), out = [];
    ch.forEach(c => { const w = c.web; if (w && w.uri && !seen.has(w.uri)) { seen.add(w.uri); out.push({ title: w.title || w.uri, uri: w.uri }); } });
    return out;
  };

  /* استخراج JSON من رد نصي (حتى لو فيه ```json أو كلام زيادة) */
  function parseJSON(t) {
    if (!t) return null;
    t = t.replace(/```json|```/gi, '').trim();
    try { return JSON.parse(t); } catch (e) { /* try slice */ }
    const i = t.search(/[{[]/); if (i < 0) return null;
    const open = t[i], close = open === '{' ? '}' : ']'; let depth = 0, inStr = false, esc = false;
    for (let k = i; k < t.length; k++) {
      const c = t[k];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true; else if (c === open) depth++; else if (c === close && --depth === 0) { try { return JSON.parse(t.slice(i, k + 1)); } catch (e) { return null; } }
    }
    return null;
  }

  /* نص عادي أو بحث جوجل. opts: {system, prompt, parts, search, json, temperature, model} */
  async function ask(opts) {
    const parts = [...(opts.parts || []), { text: opts.prompt }];
    const body = { contents: [{ role: 'user', parts }], generationConfig: { temperature: opts.temperature ?? 0.8 } };
    if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
    if (opts.search) body.tools = [{ google_search: {} }];
    else if (opts.json) body.generationConfig.responseMimeType = 'application/json';
    let j, noSearch = false;
    try { j = await call(opts.model || textModel(), body); }
    catch (e) {   // لو بحث جوجل ملوش حصة مجانية، نكمل من غير بحث (من معرفة الموديل)
      if (!(opts.search && e.code === 429)) throw e;
      delete body.tools; noSearch = true; j = await call(opts.model || textModel(), body);
    }
    const text = textOf(j);
    if (!text) { const r = j.candidates && j.candidates[0] && j.candidates[0].finishReason; throw new GemError(r === 'SAFETY' ? 'Gemini رفض الطلب لأسباب أمان — عدّل الصياغة' : 'مفيش رد من Gemini', 'empty'); }
    return { text, sources: sourcesOf(j), noSearch };
  }

  /* يرجّع كائن JSON. لو الرد مش JSON سليم، بنطلب من الموديل يصلّحه من غير بحث. */
  async function askJSON(opts) {
    const r = await ask(opts); let data = parseJSON(r.text);
    if (data == null) {
      const fix = await ask({ system: 'حوّل النص ده إلى JSON صالح فقط، من غير أي شرح.', prompt: r.text, json: true, temperature: 0 });
      data = parseJSON(fix.text);
    }
    if (data == null) throw new GemError('الرد جه بصيغة مش مفهومة — جرّب تاني', 'json');
    return { data, sources: r.sources, text: r.text, noSearch: r.noSearch };
  }

  /* توليد صورة. refs: [{mime,data(base64)}] */
  async function image(prompt, refs = []) {
    const parts = refs.map(r => ({ inlineData: { mimeType: r.mime, data: r.data } })); parts.push({ text: prompt });
    const j = await call(imageModel(), { contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } });
    const ps = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    const im = ps.find(p => p.inlineData || p.inline_data); const d = im && (im.inlineData || im.inline_data);
    if (!d) throw new GemError('الموديل ما رجّعش صورة — ممكن موديل الصور مش متاح في الحصة المجانية', 'noimg');
    return `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`;
  }

  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };

  async function listModels() {
    if (!key()) throw new GemError('حط المفتاح الأول', 'nokey');
    const res = await fetch(`${BASE()}/models?pageSize=200`, { headers: { 'x-goog-api-key': key() } });
    const j = await res.json().catch(() => null); if (!res.ok) throw new GemError(friendly(res.status, j), res.status);
    return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  }
  /* يختار أنسب موديل نص (flash الأحدث) وموديل صور */
  function pickModels(names) {
    const ver = n => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(n); return m ? parseFloat(m[1]) : 0; };
    const bad = /(preview-tts|tts|embedding|thinking-exp|live|audio|robotics|computer|lite)/i;
    const txt = names.filter(n => /flash/.test(n) && !/image/.test(n) && !bad.test(n)).sort((a, b) => ver(b) - ver(a) || a.length - b.length);
    const img = names.filter(n => /image/.test(n) && !/imagen/.test(n)).sort((a, b) => ver(b) - ver(a) || a.length - b.length);
    return { model: txt[0] || '', imageModel: img[0] || '' };
  }

  return { ask, askJSON, image, listModels, pickModels, parseJSON, b64, GemError, hasKey: () => !!key() };
})();
