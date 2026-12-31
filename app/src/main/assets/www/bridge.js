// Pengganti preload.js + main.js + render.js untuk Android
const pending = {}; let seq = 0, onProg = () => {}, cancelled = false;
window.__cb = (r) => { const p = pending[r.id]; delete pending[r.id]; if (p) r.ok ? p[0](r.v) : p[1](new Error(r.v)); };
window.__progress = (p) => onProg(p);
const call = (m, a = {}) => new Promise((ok, no) => { const id = ++seq; pending[id] = [ok, no]; Native.call(id, m, JSON.stringify(a)); });
async function nativeFetch(url, o) {
  const r = await call('http', { url: String(url), headers: (o && o.headers) || {} });
  return { status: r.status, ok: r.status >= 200 && r.status < 300, json: async () => JSON.parse(r.body), text: async () => r.body };
}

async function renderVideo(o) {
  cancelled = false;
  const W = o.width, H = o.height, fps = o.fps || 30;
  const dur = Math.max(1, Number(o.duration) || 10);
  const vol = Math.min(5, Math.max(0, Number(o.volume ?? 1)));
  const check = () => { if (cancelled) throw new Error('Dibatalkan'); };
  const get = async (src, stage, name) => {
    if (!src || src.kind === 'none' || !src.value) return null;
    if (src.kind !== 'url') return src.value;
    onProg({ stage, pct: 0 });
    const p = await call('download', { url: src.value, name }); check(); return p;
  };
  const bg = await get(o.bg, 'Mengunduh video latar…', 'bg');
  const audio = await get(o.audio, 'Mengunduh suara…', 'audio');
  const isImg = !!bg && (!!(o.bg && o.bg.isImage) || /\.(jpe?g|png|webp|bmp)$/i.test(bg));
  const bgAudio = !o.muteVideo && !!bg && !isImg && await call('hasAudio', { path: bg });
  const card = o.cardPng ? await call('writePng', { data: o.cardPng }) : null;

  const args = ['-y', '-hide_banner', '-loglevel', 'error'];
  if (bg) args.push(...(isImg ? ['-loop', '1', '-framerate', String(fps)] : ['-stream_loop', '-1']), '-i', bg);
  else args.push('-f', 'lavfi', '-i', `color=c=${(o.bgColor || '#1b1f2a').replace('#', '0x')}:s=${W}x${H}:r=${fps}`);
  let idx = 1, cardIdx = -1, aIdx = -1;
  if (card) { args.push('-loop', '1', '-framerate', String(fps), '-i', card); cardIdx = idx++; }
  if (audio) { args.push('-stream_loop', '-1', '-i', audio); aIdx = idx++; }
  else if (bgAudio) aIdx = 0;
  else { args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'); aIdx = idx++; }

  const chain = [`[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${fps},format=yuv420p${FX.filter(W, H, fps)}[bg]`];
  let cur = '[bg]';
  if (cardIdx >= 0) {
    chain.push(`[${cardIdx}:v]format=rgba,fade=t=in:st=0.3:d=0.7:alpha=1[card]`, `${cur}[card]overlay=(W-w)/2:(H-h)/2:format=auto[vc]`);
    cur = '[vc]';
  }
  let n = 0;
  for (const s of FX.stickers(W)) {
    const png = await call('writePng', { data: s.data, name: 'stk' + n });
    args.push('-loop', '1', '-framerate', String(fps), '-i', png);
    const pre = { goyang: ",rotate=a='0.3*sin(t*5)':c=none:ow=rotw(0.3):oh=roth(0.3)",
      putar: ",rotate=a='t*2':c=none:ow='hypot(iw,ih)':oh=ow",
      denyut: ",scale=w='if(isnan(t),iw,iw*(1+0.15*sin(t*7)))':h=-1:eval=frame" }[s.anim] || '';
    const move = s.anim === 'pantul' ? '-abs(sin(t*4))*H*0.04' : s.anim === 'melayang' ? '+sin(t*2)*H*0.02' : '';
    chain.push(`[${idx++}:v]format=rgba${pre}[s${n}]`, `${cur}[s${n}]overlay=x='${s.x}*W-w/2':y='${s.y}*H-h/2${move}':format=auto[o${n}]`);
    cur = `[o${n}]`; n++;
  }
  chain.push(`${cur}format=yuv420p[v]`);
  const tail = `volume=${vol},alimiter=limit=0.95:level=0,afade=t=out:st=${Math.max(0, dur - 1.5).toFixed(2)}:d=1.5[a]`;
  const fmt = 'aresample=48000,aformat=channel_layouts=stereo';
  if (audio && bgAudio) chain.push(`[0:a]${fmt}[ba]`, `[${aIdx}:a]${fmt}[ma]`, `[ba][ma]amix=inputs=2:duration=longest:dropout_transition=0,volume=2,${tail}`);
  else if (audio || bgAudio) chain.push(`[${aIdx}:a]${fmt},${tail}`);
  else chain.push(`[${aIdx}:a]anull[a]`);

  args.push('-filter_complex', chain.join(';'), '-map', '[v]', '-map', '[a]', '-t', String(dur),
    '-c:v', 'libx264', '-preset', o.fast ? 'ultrafast' : 'veryfast', '-crf', o.fast ? '30' : '21', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'aac', '-b:a', o.fast ? '96k' : '192k', '-ar', '48000', '-movflags', '+faststart', o.outPath);
  check();
  onProg({ stage: 'Merender video…', pct: 0 });
  await call('ffmpeg', { args, duration: dur, out: o.outPath });
}

window.api = {
  pickFile: (type) => call('pick', { type }),
  chooseSavePath: async () => null,
  searchVideo: (o) => Search['search-video'](o),
  searchAudio: (o) => Search['search-audio'](o),
  exportVideo: async (o) => {
    try { await renderVideo(o); return { ok: true, path: o.outPath, url: await call('url', { path: o.outPath }) }; }
    catch (e) { return { ok: false, cancelled, error: e.message }; }
  },
  transcribe: async () => ({ ok: true, cues: [], note: 'Subtitle belum tersedia di versi Android.' }),
  cancelExport: () => { cancelled = true; return call('cancel'); },
  tempPath: () => call('tempPath'),
  saveAs: (src, name) => call('saveAs', { src, name }),
  libInfo: () => call('libInfo'),
  libList: () => call('libList'),
  libSave: (src) => call('libSave', { src }),
  libRename: (path, name) => call('libRename', { path, name }).then(item => ({ ok: true, item }), e => ({ ok: false, error: e.message })),
  libDelete: async (path) => {
    if (!confirm('Hapus video ini secara permanen? (Salinan di Galeri tidak ikut terhapus.)')) return { ok: false, cancelled: true };
    return call('libDelete', { path }).then(() => ({ ok: true }), e => ({ ok: false, error: e.message }));
  },
  openLib: async () => {},
  showInFolder: () => alert('Buka aplikasi Galeri, album "Konten Studio".'),
  openExternal: (url) => call('open', { url }),
  onProgress: (cb) => { onProg = cb; },
};
