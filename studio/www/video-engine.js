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
    const n = keep.length; let fc = ''; const W = width, H = height, fx = plan.fx || {};
    const LOOKS = { warm: 'eq=saturation=1.15:contrast=1.05,colorbalance=rs=.06:bs=-.06', vivid: 'eq=saturation=1.4:contrast=1.08', cinema: 'eq=contrast=1.12:saturation=.88,colorbalance=bs=.07:rh=.05', bw: 'hue=s=0,eq=contrast=1.12' };
    const fit = !!(plan.bg && plan.bg.fit), PW = fit ? plan.bg.bw : W, PH = fit ? plan.bg.bh : H, xt = plan.extend || 0;
    let ni = 2; const mi = plan.music ? ni++ : -1, bgi = plan.bg && !plan.bg.blur ? ni++ : -1, imI = (plan.images || []).map(() => ni++), auI = (plan.audios || []).map(() => ni++);
    let total = 0;
    keep.forEach(([s, e, o], i) => {
      o = o || {}; const sp = o.speed || 1, fz = o.freeze || 0, d = (e - s) / sp; total += d + fz;
      let v = `[0:v]trim=start=${s.toFixed(3)}:end=${e.toFixed(3)},setpts=(PTS-STARTPTS)/${sp},scale=${PW}:${PH}:force_original_aspect_ratio=increase,crop=${PW}:${PH},setsar=1,fps=30`;
      if (o.zoom === 'punch') v += `,scale=${Math.round(PW * 1.14 / 2) * 2}:${Math.round(PH * 1.14 / 2) * 2},crop=${PW}:${PH}`;
      else if (o.zoom === 'slow') v += `,scale=w='${PW}*(1+0.12*t/${d.toFixed(3)})':h='${PH}*(1+0.12*t/${d.toFixed(3)})':eval=frame,crop=${PW}:${PH}`;
      const tr1 = o.first !== false, tm = o.trans || fx.trans || ''; let slide = 0;
      if (!tr1 || tm === 'cut') { /* بدون انتقال */ } else if (tm === 'fade') v += `,fade=t=in:st=0:d=0.14,fade=t=out:st=${Math.max(0, d - 0.14).toFixed(3)}:d=0.14`;
      else if (tm === 'flash') v += `,fade=t=in:st=0:d=0.16:color=white`;
      else if (tm === 'zoomin') v += `,scale=w='${PW}*(1+0.28*max(0,1-t/0.25))':h='${PH}*(1+0.28*max(0,1-t/0.25))':eval=frame,crop=${PW}:${PH}`;
      else if (tm === 'shake') v += `,scale=${Math.round(PW * 1.08 / 2) * 2}:${Math.round(PH * 1.08 / 2) * 2},crop=${PW}:${PH}:x='(iw-${PW})/2+14*sin(45*t)*max(0,1-t/0.45)':y='(ih-${PH})/2+14*cos(52*t)*max(0,1-t/0.45)'`;
      else if (tm === 'slideR') slide = 1; else if (tm === 'slideL') slide = -1;
      v += ',setsar=1'; if (fz > 0 && o.last !== false) v += `,tpad=stop_mode=clone:stop_duration=${fz}`;
      if (slide) fc += `${v}[vr${i}];color=c=black:s=${PW}x${PH}:r=30:d=${(d + fz).toFixed(3)}[kb${i}];[kb${i}][vr${i}]overlay=x='${slide < 0 ? '-' : ''}${PW}*max(0,1-t/0.25)':y=0:eof_action=pass,setsar=1[v${i}];`;
      else fc += v + `[v${i}];`;
      if (hasAudio) fc += `[0:a]atrim=start=${s.toFixed(3)}:end=${e.toFixed(3)},asetpts=PTS-STARTPTS${sp !== 1 ? ',atempo=' + sp : ''},aresample=44100${fz > 0 && o.last !== false ? ',apad=pad_dur=' + fz : ''}[a${i}];`;
    });
    total += xt;
    fc += keep.map((_, i) => `[v${i}]` + (hasAudio ? `[a${i}]` : '')).join('') + `concat=n=${n}:v=1:a=${hasAudio ? 1 : 0}[vc00]` + (hasAudio ? '[ac0];' : ';');
    fc += xt ? `[vc00]tpad=stop_mode=clone:stop_duration=${xt}[vc0];` : `[vc00]null[vc0];`;
    if (hasAudio) fc += xt ? `[ac0]apad=pad_dur=${xt}[ac];` : `[ac0]anull[ac];`;
    const vf = []; if (LOOKS[fx.look]) vf.push(LOOKS[fx.look]); if (fx.vignette) vf.push('vignette=PI/5');
    fc += `[vc0]${vf.length ? vf.join(',') : 'null'}[vc];`;
    if (hasAudio) fc += `[ac]highpass=f=70,${plan.loudnorm === false ? 'anull' : 'loudnorm=I=-16:TP=-1.5:LRA=11'}[aout0];`;
    let cur = '[vc]';
    if (plan.bg) {   // خلفية وراء الفيديو (الفيديو بيصغر ويتحط فوقها)
      const g = plan.bg;
      if (g.blur) fc += `${cur}split=2[bsa][bsb];[bsa]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=24:3,setsar=1[bgv];[bsb]scale=${g.bw}:${g.bh},setsar=1[vs];[bgv][vs]overlay=x=${g.bx}:y=${g.by}[vbg];`;
      else fc += `[${bgi}:v]format=yuv420p,setsar=1[bgv];${cur}scale=${g.bw}:${g.bh},setsar=1[vs];[bgv][vs]overlay=x=${g.bx}:y=${g.by}:shortest=1[vbg];`;
      cur = '[vbg]';
    }
    if (fx.bar) { fc += `color=c=${fx.barColor || '0xFBB92E'}:s=${W}x14:d=${total.toFixed(2)},format=rgba[bar];${cur}[bar]overlay=x='-w+w*t/${total.toFixed(3)}':y=${H - 14}:shortest=1[vb];`; cur = '[vb]'; }
    (plan.images || []).forEach((im, k) => {   // صور مضافة: وقت + مكان + حجم + حركة
      const S = im.start, D = im.dur, E = S + D, an = im.anim || 'none'; let f = `[${imI[k]}:v]format=rgba,scale=${im.w}:${im.h}`;
      if (an === 'pop') f += `,scale=w='iw*(0.55+0.45*min(1,t/0.28))':h='ih*(0.55+0.45*min(1,t/0.28))':eval=frame`;
      if (an !== 'none') f += `,fade=t=in:st=0:d=0.25:alpha=1,fade=t=out:st=${Math.max(0, D - 0.25).toFixed(2)}:d=0.25:alpha=1`;
      f += `,setpts=PTS+${S.toFixed(3)}/TB[im${k}];`;
      let xe = `${im.x}`, ye = `${im.y}`;
      if (an === 'pop') { xe = `${im.x}+(${im.w}-w)/2`; ye = `${im.y}+(${im.h}-h)/2`; }
      if (an === 'slide') { const p = `min(1,(t-${S.toFixed(3)})/0.3)`; xe = im.x + im.w / 2 < W / 2 ? `${im.x}-(${im.x}+${im.w})*(1-${p})` : `${im.x}+(${W}-${im.x})*(1-${p})`; }
      fc += f + `${cur}[im${k}]overlay=x='${xe}':y='${ye}':enable='between(t,${S.toFixed(3)},${E.toFixed(3)})':eof_action=pass[vi${k}];`; cur = `[vi${k}]`;
    });
    fc += `[1:v]fps=30,format=rgba[ov];${cur}[ov]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`;
    const mix = [];   // الصوت: الأصلي + موسيقى + مؤثرات في أوقات محددة
    if (hasAudio && plan.music && plan.duck) fc += `;[aout0]asplit=2[am][ads]`;
    if (hasAudio) mix.push(plan.music && plan.duck ? '[am]' : '[aout0]');
    if (plan.music) { const vol = plan.musicVol ?? 0.12; fc += `;[${mi}:a]volume=${hasAudio ? vol : vol * 2},aresample=44100[mu0]`; if (hasAudio && plan.duck) fc += `;[mu0][ads]sidechaincompress=threshold=0.02:ratio=14:attack=15:release=400[mu]`; else fc += `;[mu0]anull[mu]`; mix.push('[mu]'); }
    (plan.audios || []).forEach((a, k) => {
      const ms = Math.round(a.start * 1000);
      fc += `;[${auI[k]}:a]atrim=0:${a.dur.toFixed(2)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.03,afade=t=out:st=${Math.max(0, a.dur - 0.15).toFixed(2)}:d=0.15,volume=${a.vol},aresample=44100,aformat=channel_layouts=stereo,adelay=${ms}:all=1[sx${k}]`; mix.push(`[sx${k}]`);
    });
    if (mix.length === 1) fc += `;${mix[0]}anull[aout]`;
    else if (mix.length > 1) fc += `;${mix.join('')}amix=inputs=${mix.length}:duration=${hasAudio ? 'first' : 'longest'}:normalize=0[aout]`;
    const hasA = mix.length > 0;
    if (plan.music) await ff.writeFile('music.bin', plan.music);
    if (plan.bg && !plan.bg.blur) await ff.writeFile('bg.png', plan.bg.png);
    for (let k = 0; k < (plan.images || []).length; k++) await ff.writeFile(`im${k}.png`, plan.images[k].png);
    for (let k = 0; k < (plan.audios || []).length; k++) await ff.writeFile(`sx${k}.bin`, plan.audios[k].bytes);
    const args = ['-y', '-i', name, '-f', 'concat', '-safe', '0', '-i', 'list.txt'];
    if (plan.music) args.push('-stream_loop', '-1', '-i', 'music.bin');
    if (plan.bg && !plan.bg.blur) args.push('-framerate', '30', '-loop', '1', '-t', (total + 0.5).toFixed(2), '-i', 'bg.png');
    (plan.images || []).forEach((im, k) => args.push('-framerate', '30', '-loop', '1', '-t', (im.dur + 0.3).toFixed(2), '-i', `im${k}.png`));
    (plan.audios || []).forEach((a, k) => args.push('-i', `sx${k}.bin`));
    args.push('-filter_complex', fc, '-map', '[vout]');
    if (hasA) args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '128k');
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '27', '-movflags', '+faststart', '-t', total.toFixed(2), 'out.mp4');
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
