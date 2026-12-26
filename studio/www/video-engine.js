'use strict';
/* محرك المونتاج: ffmpeg.wasm داخل المتصفح (من غير سيرفر).
   - analyze(): يستخرج الصوت (للتفريغ) ويكتشف السكوت.
   - render(): يقص المقاطع، يضبط الصوت، يركّب الترجمة واللوجو واللقطات المساعدة، ويطلّع mp4. */
window.VE = (() => {
  const CORE_BASE = () => window.FFMPEG_BASE || 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
  let ff = null, logs = [], progressCb = null;

  const blobURL = async (url, type) => {
    const r = await fetch(url); if (!r.ok) throw new Error('تحميل محرك المونتاج فشل (' + r.status + ')');
    return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type }));
  };

  async function load(onStatus) {
    if (ff && ff.loaded) return ff;
    onStatus && onStatus('بحمّل محرك المونتاج (أول مرة بياخد دقيقة)…');
    const { FFmpeg } = await import('./vendor/ffmpeg/index.js');
    ff = new FFmpeg();
    ff.on('log', ({ message }) => { logs.push(message); if (logs.length > 4000) logs.shift(); });
    ff.on('progress', ({ progress }) => { if (progressCb && isFinite(progress)) progressCb(Math.max(0, Math.min(1, progress))); });
    await ff.load({ coreURL: await blobURL(CORE_BASE() + '/ffmpeg-core.js', 'text/javascript'), wasmURL: await blobURL(CORE_BASE() + '/ffmpeg-core.wasm', 'application/wasm') });
    return ff;
  }

  const ext = f => ((f.name || 'v.mp4').match(/\.([a-z0-9]{2,4})$/i) || [0, 'mp4'])[1].toLowerCase();
  const tsec = s => { const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(s); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };

  async function probe(name) {
    logs = []; try { await ff.exec(['-hide_banner', '-i', name]); } catch (e) { /* ffmpeg بيرجع 1 بدون output */ }
    const txt = logs.join('\n'), dur = /Duration:\s*(\d+:\d+:\d+(?:\.\d+)?)/.exec(txt);
    const vs = /Video:.*?,\s*(\d{2,5})x(\d{2,5})/.exec(txt);
    let w = vs ? +vs[1] : 0, h = vs ? +vs[2] : 0;
    const rot = /rotate\s*:\s*(-?\d+)/.exec(txt); if (rot && Math.abs(+rot[1]) % 180 === 90) [w, h] = [h, w];
    if (/displaymatrix:\s*rotation of (-?\d+)/.test(txt)) { const r = Math.abs(+/rotation of (-?[\d.]+)/.exec(txt)[1]); if (Math.round(r) % 180 === 90) [w, h] = [h, w]; }
    return { duration: dur ? tsec(dur[1]) : 0, width: w, height: h, hasAudio: /Audio:/.test(txt), hasVideo: !!vs };
  }

  async function analyze(file, { noise = -32, minSilence = 0.45 } = {}, onStatus) {
    await load(onStatus);
    onStatus && onStatus('بقرا الفيديو…');
    const name = 'in.' + ext(file);
    await ff.writeFile(name, new Uint8Array(await file.arrayBuffer()));
    const info = await probe(name);
    if (!info.hasAudio) return { ...info, audio: null, silences: [] };
    onStatus && onStatus('بطلّع الصوت…');
    await ff.exec(['-y', '-i', name, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', '40k', 'a.mp3']);
    const audio = await ff.readFile('a.mp3');
    onStatus && onStatus('بدوّر على فترات السكوت…');
    logs = [];
    await ff.exec(['-i', 'a.mp3', '-af', `silencedetect=noise=${noise}dB:d=${minSilence}`, '-f', 'null', '-']);
    const silences = []; let cur = null;
    for (const l of logs) {
      let m = /silence_start:\s*(-?[\d.]+)/.exec(l); if (m) cur = Math.max(0, +m[1]);
      m = /silence_end:\s*(-?[\d.]+)/.exec(l); if (m && cur !== null) { silences.push({ start: cur, end: +m[1] }); cur = null; }
    }
    if (cur !== null) silences.push({ start: cur, end: info.duration });
    return { ...info, audio, silences, inputName: name };
  }

  /* plan = { keep:[[s,e],...], width, height, frames:[{png:Uint8Array,dur:Number}], hasAudio, loudnorm:true } */
  async function render(file, plan, onProgress, onStatus) {
    await load(onStatus);
    const name = 'in.' + ext(file);
    try { await ff.readFile(name); } catch (e) { await ff.writeFile(name, new Uint8Array(await file.arrayBuffer())); }
    const { keep, width, height, frames, hasAudio } = plan;
    if (!keep.length) throw new Error('مفيش مقاطع للتصدير');
    onStatus && onStatus('بجهّز الطبقات…');
    let list = 'ffconcat version 1.0\n';
    for (let i = 0; i < frames.length; i++) { await ff.writeFile(`ov${i}.png`, frames[i].png); list += `file ov${i}.png\nduration ${Math.max(0.04, frames[i].dur).toFixed(3)}\n`; }
    list += `file ov${frames.length - 1}.png\n`;
    await ff.writeFile('list.txt', list);
    const n = keep.length; let fc = '';
    keep.forEach(([s, e], i) => {
      fc += `[0:v]trim=start=${s.toFixed(3)}:end=${e.toFixed(3)},setpts=PTS-STARTPTS,scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=30[v${i}];`;
      if (hasAudio) fc += `[0:a]atrim=start=${s.toFixed(3)}:end=${e.toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100[a${i}];`;
    });
    fc += keep.map((_, i) => `[v${i}]` + (hasAudio ? `[a${i}]` : '')).join('') + `concat=n=${n}:v=1:a=${hasAudio ? 1 : 0}[vc]` + (hasAudio ? '[ac];' : ';');
    if (hasAudio) fc += `[ac]highpass=f=70,${plan.loudnorm === false ? 'anull' : 'loudnorm=I=-16:TP=-1.5:LRA=11'}[aout];`;
    fc += `[1:v]fps=30,format=rgba[ov];[vc][ov]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`;
    const args = ['-y', '-i', name, '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-filter_complex', fc, '-map', '[vout]'];
    if (hasAudio) args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '128k');
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '27', '-movflags', '+faststart', '-shortest', 'out.mp4');
    progressCb = onProgress; logs = [];
    onStatus && onStatus('بعمل المونتاج… (ممكن ياخد وقت حسب طول الفيديو)');
    const code = await ff.exec(args);
    progressCb = null;
    if (code !== 0) throw new Error('المونتاج فشل: ' + logs.slice(-6).join(' | '));
    const data = await ff.readFile('out.mp4');
    for (let i = 0; i < frames.length; i++) { try { await ff.deleteFile(`ov${i}.png`); } catch (e) { /* ignore */ } }
    return new Blob([data.buffer], { type: 'video/mp4' });
  }

  return { load, analyze, render, probe: async f => { await load(); const nm = 'in.' + ext(f); await ff.writeFile(nm, new Uint8Array(await f.arrayBuffer())); return probe(nm); } };
})();
