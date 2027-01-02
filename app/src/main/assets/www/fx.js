// Efek video dan stiker animasi: pratinjau langsung + hasil render
const FX = (() => {
  const EFFECTS = { none: 'Tanpa efek', zoom: '🔍 Zoom pelan', bw: '⚫ Hitam putih', sepia: '🟤 Jadul', cerah: '🌈 Cerah', vignette: '🎬 Sinema', vhs: '📼 VHS', glitch: '⚡ Glitch', blur: '💧 Blur' };
  const F = { bw: 'hue=s=0', sepia: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131', cerah: 'eq=saturation=1.6:contrast=1.1',
    vignette: 'vignette', vhs: 'noise=alls=22:allf=t,eq=saturation=1.3', glitch: 'rgbashift=rh=10:bh=-10', blur: 'gblur=sigma=8' };
  const ITEMS = ['🔥', '😂', '😍', '✨', '💯', '❤️', '🎉', '👇', '🚀', '😱', 'FOLLOW', 'LIKE 👍', 'VIRAL 🔥', 'SUBSCRIBE'];
  const ANIMS = { pantul: 'Memantul', denyut: 'Berdenyut', goyang: 'Bergoyang', melayang: 'Melayang', putar: 'Berputar' };
  const SPOTS = [[.18, .14], [.82, .14], [.18, .86], [.82, .86], [.5, .1], [.5, .9]];
  let effect = 'none', list = [], active = null;
  const isBadge = (s) => /[A-Z]{3}/.test(s);
  const size = (s) => isBadge(s) ? .42 : .2;
  function draw(text, width) {
    const c = document.createElement('canvas'); c.width = Math.round(width / 2) * 2; c.height = isBadge(text) ? Math.round(width * .14) * 2 : c.width;
    const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (isBadge(text)) {
      const gr = g.createLinearGradient(0, 0, c.width, 0); gr.addColorStop(0, '#f736d2'); gr.addColorStop(1, '#4446f2');
      const r = c.height / 2; g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); g.arc(c.width - r, r, r, -Math.PI / 2, Math.PI / 2); g.fill();
      g.fillStyle = '#fff'; g.font = `bold ${c.height * .5}px sans-serif`;
    } else g.font = `${c.width * .78}px sans-serif`;
    g.fillText(text, c.width / 2, c.height / 2 + c.height * .04, c.width * .88);
    return c.toDataURL('image/png');
  }
  const style = document.createElement('style');
  style.textContent = `
.stk{position:absolute;transform:translate(-50%,-50%);touch-action:none;z-index:3}.stk img{width:100%;display:block;pointer-events:none}
@keyframes zoomin{to{transform:scale(1.25)}}
.fx-bw>video,.fx-bw>#pvBg{filter:grayscale(1)}.fx-sepia>video,.fx-sepia>#pvBg{filter:sepia(.9)}.fx-cerah>video,.fx-cerah>#pvBg{filter:saturate(1.6) contrast(1.1)}.fx-blur>video,.fx-blur>#pvBg{filter:blur(4px)}
.fx-glitch>video,.fx-glitch>#pvBg{filter:drop-shadow(5px 0 #f0f8) drop-shadow(-5px 0 #0ff8)}.fx-zoom>video,.fx-zoom>#pvBg{animation:zoomin 8s linear infinite}
.fx-vignette::after,.fx-vhs::after{content:'';position:absolute;inset:0;pointer-events:none}.fx-vignette::after{box-shadow:inset 0 0 60px 20px #000c}.fx-vhs::after{background:repeating-linear-gradient(#0000 0 2px,#0005 2px 4px)}
@media screen{.preview{order:-1;position:sticky!important;top:0;height:40vh!important;z-index:8;background:#0f1116}.tabs{top:40vh!important}}`;
  document.head.appendChild(style);
  const frame = document.querySelector('#frame');
  const box = document.createElement('div');
  const chip = (label, fn) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = label; b.onclick = () => fn(b); return b; };
  const row = (title) => { const l = document.createElement('label'); l.textContent = title; const d = document.createElement('div'); d.className = 'chips'; box.append(l, d); return d; };
  const fxRow = row('Efek video (langsung terlihat di pratinjau)');
  Object.entries(EFFECTS).forEach(([k, v]) => fxRow.appendChild(chip(v, (b) => {
    frame.classList.remove('fx-' + effect); effect = k; frame.classList.add('fx-' + k);
    [...fxRow.children].forEach(x => x.style.borderColor = x === b ? '#f736d2' : '');
  })));
  const anim = document.createElement('select');
  Object.entries(ANIMS).forEach(([k, v]) => anim.add(new Option('Gerak: ' + v, k)));
  anim.onchange = () => {
    if (!active) return addSticker(ITEMS[0]);
    active.anim = anim.value;
  };
  const select = (s) => { active = s; list.forEach(o => o.el.style.outline = o === s ? '1px dashed #fff' : ''); if (s) anim.value = s.anim; };
  // rumus gerak disamakan dengan hasil render
  (function tick(now) {
    const t = now / 1000, H = frame.clientHeight;
    for (const s of list) s.el.firstChild.style.transform = {
      pantul: `translateY(${-Math.abs(Math.sin(t * 4)) * H * .04}px)`,
      denyut: `scale(${1 + .15 * Math.sin(t * 7)})`,
      goyang: `rotate(${.3 * Math.sin(t * 5)}rad)`,
      melayang: `translateY(${Math.sin(t * 2) * H * .02}px)`,
      putar: `rotate(${t * 2}rad)`,
    }[s.anim];
    requestAnimationFrame(tick);
  })(0);
  const stRow = row('Stiker animasi (maks. 6, geser di pratinjau untuk memindahkan)');
  stRow.before(anim);
  function addSticker(t) {
    if (list.length >= 6) return alert('Maksimal 6 stiker.');
    const [sx, y] = SPOTS[list.length], x = Math.min(1 - size(t) / 2 - .02, Math.max(size(t) / 2 + .02, sx)), s = { t, anim: anim.value, x, y };
    const el = document.createElement('div'); el.className = 'stk';
    const img = new Image(); img.src = draw(t, 300); el.appendChild(img);
    const place = () => { el.style.left = s.x * 100 + '%'; el.style.top = s.y * 100 + '%'; el.style.width = size(t) * 100 + '%'; };
    el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); select(s); };
    el.onpointermove = (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const r = frame.getBoundingClientRect(), clamp = (v) => +Math.min(1, Math.max(0, v)).toFixed(3);
      s.x = clamp((e.clientX - r.left) / r.width); s.y = clamp((e.clientY - r.top) / r.height); place();
    };
    s.el = el; place(); frame.appendChild(el); list.push(s); select(s);
  }
  ITEMS.forEach(t => stRow.appendChild(chip(t, () => addSticker(t))));
  box.appendChild(chip('🗑 Hapus semua stiker', () => { list.forEach(s => s.el.remove()); list = []; active = null; }));
  document.querySelector('#tab-video').prepend(box);
  setTimeout(() => window.dispatchEvent(new Event('resize')), 300);
  return {
    filter: (w, h, fps) => effect === 'zoom' ? `,zoompan=z='min(1+0.0008*on,1.25)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=${w}x${h}:fps=${fps}` : F[effect] ? ',' + F[effect] : '',
    stickers: (w) => list.map(s => ({ anim: s.anim, x: s.x, y: s.y, data: draw(s.t, w * size(s.t)).split(',')[1] })),
    keys: Object.keys(EFFECTS),
  };
})();
