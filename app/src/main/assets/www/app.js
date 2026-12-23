const $ = (s) => document.querySelector(s);
const PRESETS = [
  { id: 'v1080', name: 'Vertikal 9:16 — YouTube Shorts, Reels IG/FB, TikTok (1080×1920)', w: 1080, h: 1920, orient: 'portrait' },
  { id: 'v720', name: 'Vertikal 9:16 ringan, seperti contoh (720×1280)', w: 720, h: 1280, orient: 'portrait' },
  { id: 'yt1080', name: 'YouTube Full HD 16:9 (1920×1080)', w: 1920, h: 1080, orient: 'landscape' },
  { id: 'yt720', name: 'YouTube / Facebook HD 16:9 (1280×720)', w: 1280, h: 720, orient: 'landscape' },
  { id: 'p45', name: 'Feed Instagram & Facebook 4:5 (1080×1350)', w: 1080, h: 1350, orient: 'portrait' },
  { id: 'sq', name: 'Feed Instagram & Facebook 1:1 (1080×1080)', w: 1080, h: 1080, orient: 'square' },
];

// ---------- state (disimpan otomatis) ----------
const saved = JSON.parse(localStorage.getItem('ks_state') || '{}');
const state = Object.assign({
  text: '', font: 'Arial, sans-serif', align: 'left', textColor: '#000000', cardColor: '#ffffff',
  cardOpacity: 100, cardWidth: 86, cardGap: 3,
  subOn: false, subOffset: 0, muteVideo: false, subColor: '#ffffff', subStroke: '#000000', subFont: 'Arial, sans-serif', subPos: 'bottom', subSize: 56, subLang: 'id', subModel: 'base',
  preset: 'v1080', duration: 15, fps: 30, autoDur: true, volume: 100, bgColor: '#1b1f2a',
}, saved);
let bg = { kind: 'none', value: '', preview: '', label: '', isImage: false };       // kind: none | file | url
let audio = { kind: 'none', value: '', label: '', dur: null };
let keys = JSON.parse(localStorage.getItem('ks_keys') || '{}');
if (!Array.isArray(state.blocks) || state.blocks.length !== 3) {
  state.blocks = [{ on: true, text: saved.text || '' }, { on: false, text: '' }, { on: false, text: '' }];
}
const FONTS = [['Arial', 'Arial, sans-serif'], ['Segoe UI', "'Segoe UI', sans-serif"], ['Georgia', 'Georgia, serif'], ['Times New Roman', "'Times New Roman', serif"],
  ['Impact', 'Impact, sans-serif'], ['Courier New', "'Courier New', monospace"], ['Verdana', 'Verdana, sans-serif'], ['Tahoma', 'Tahoma, sans-serif'],
  ['Trebuchet MS', "'Trebuchet MS', sans-serif"], ['Comic Sans MS', "'Comic Sans MS', cursive"]];
state.blocks.forEach(b => {   // isi gaya tiap kolom (dan pindahkan pengaturan lama bila ada)
  if (b.color === undefined) b.color = saved.textColor || '#000000';
  if (b.bg === undefined) b.bg = saved.cardColor || '#ffffff';
  if (b.font === undefined) b.font = saved.font || FONTS[0][1];
  if (b.size === undefined) b.size = 0;
  if (b.bold === undefined) b.bold = !!saved.bold;
  if (b.italic === undefined) b.italic = false;
  if (b.underline === undefined) b.underline = false;
  if (b.case === undefined) b.case = 'none';
  if (b.align === undefined) b.align = saved.align || 'left';
  if (!Array.isArray(b.runs)) b.runs = b.text ? [{ t: b.text }] : [];
  if ((b.case && b.case !== 'none') || b.runs.some(r => r.k)) {    // versi lama: huruf besar/kecil hanya di pratinjau -> ubah tulisannya langsung
    let before = '';
    b.runs = b.runs.map(r => { const n = { ...r, t: applyCaseCtx(r.t, r.k ?? b.case, before) }; before += r.t; delete n.k; return n; });
    b.text = b.runs.map(r => r.t).join('');
  }
  b.case = 'none';
  if (b.outline === undefined) b.outline = '';
});
const activeBlocks = () => state.blocks.filter(b => b.on && b.text.trim());
const allText = () => activeBlocks().map(b => b.text).join(' ');
const persist = () => localStorage.setItem('ks_state', JSON.stringify(state));
const preset = () => PRESETS.find(p => p.id === state.preset) || PRESETS[0];

// ---------- tab ----------
function activateTab(name) {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('active', x.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
  const lib = name === 'hasil';
  $('#stage').classList.toggle('hide', lib); $('#pvBar').classList.toggle('hide', lib); $('#libStage').classList.toggle('hide', !lib);
  if (name === 'teks') refitEditors();
  if (lib) loadLib(); else fitFrame();
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => activateTab(b.dataset.tab));

// ---------- kartu teks ----------
function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function wrapText(ctx, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    if (!para.trim()) { out.push(''); continue; }
    let line = '';
    for (const word of para.split(/\s+/)) {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}
function applyCase(t, mode) {
  switch (mode) {
    case 'lower': return t.toLowerCase();
    case 'upper': return t.toUpperCase();
    case 'title': return t.toLowerCase().replace(/(^|[\s\-(\["\u201c\u2018])(\p{L})/gu, (m, p, c) => p + c.toUpperCase());
    case 'sentence': return t.toLowerCase().replace(/(^|[.!?\u2026]\s+|\n)(\p{L})/gu, (m, p, c) => p + c.toUpperCase());
    case 'toggle': return Array.from(t).map(ch => (ch === ch.toLowerCase() ? ch.toUpperCase() : ch.toLowerCase())).join('');
    default: return t;
  }
}
function applyCaseCtx(t, mode, before) {
  if (!mode || mode === 'none' || !t) return t;
  if (mode === 'lower' || mode === 'upper' || mode === 'toggle') return applyCase(t, mode);
  const pre = before.slice(-40);
  return applyCase(pre + t, mode).slice(pre.length);
}
function buildCard(W, H) {
  const s = state, scale = W / 1080;
  const blocks = activeBlocks();
  if (!blocks.length) return null;
  const cardW = Math.round(W * s.cardWidth / 100);
  const pad = Math.round(cardW * 0.05);
  const gap = Math.round(W * s.cardGap / 100);
  const maxH = Math.round(H * 0.9);
  const avail = cardW - pad * 2;
  const auto = Math.round(W * 0.06);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');

  // gaya tiap potongan teks = gaya kolom, ditimpa gaya khusus bagian yang ditandai
  const prep = blocks.map(b => {
    const arr = b.runs.map(r => {
      return { t: r.t, o: r.o ?? b.outline, c: r.c ?? b.color, f: r.f ?? b.font, s: r.s ? r.s * scale : (b.size > 0 ? b.size * scale : auto), b: r.b ?? b.bold, i: r.i ?? b.italic, u: r.u ?? b.underline };
    }).filter(r => r.t);
    while (arr.length && !arr[0].t.trim()) arr.shift();          // buang spasi/baris kosong di awal & akhir
    if (arr.length) arr[0].t = arr[0].t.replace(/^\s+/, '');
    while (arr.length && !arr[arr.length - 1].t.trim()) arr.pop();
    if (arr.length) arr[arr.length - 1].t = arr[arr.length - 1].t.replace(/\s+$/, '');
    return arr;
  });
  const fontOf = (st) => `${st.i ? 'italic ' : ''}${st.b ? 'bold ' : ''}${st.size}px ${st.f}`;
  const metrics = {};
  const metric = (st) => { const f = fontOf(st); if (!metrics[f]) { ctx.font = f; const m = ctx.measureText('Mg'); metrics[f] = { asc: m.fontBoundingBoxAscent || st.size * 0.9, desc: m.fontBoundingBoxDescent || st.size * 0.25 }; } return metrics[f]; };

  const layout = (k) => {
    const cards = blocks.map((b, bi) => {
      const baseSize = Math.max(10, Math.round((b.size > 0 ? b.size * scale : auto) * k));
      const pieces = [];
      for (const r of prep[bi]) {
        const st = { c: r.c, o: r.o, f: r.f, b: r.b, i: r.i, u: r.u, size: Math.max(10, Math.round(r.s * k)) };
        for (const m of r.t.matchAll(/\n|[^\S\n]+|[^\s]+/g)) pieces.push({ tok: m[0], type: m[0] === '\n' ? 'nl' : (/^\s/.test(m[0]) ? 'sp' : 'w'), st });
      }
      const lines = []; let line = { items: [], w: 0 }, group = [], gw = 0;
      const endLine = () => { while (line.items.length && line.items[line.items.length - 1].type === 'sp') line.w -= line.items.pop().w; lines.push(line); line = { items: [], w: 0 }; };
      const flush = () => { if (!group.length) return; if (line.items.length && line.w + gw > avail) endLine(); group.forEach(p => line.items.push(p)); line.w += gw; group = []; gw = 0; };
      for (const p of pieces) {
        ctx.font = fontOf(p.st); p.w = ctx.measureText(p.tok).width;
        if (p.type === 'w') { group.push(p); gw += p.w; }
        else if (p.type === 'sp') { flush(); if (line.items.length) { line.items.push(p); line.w += p.w; } }
        else { flush(); endLine(); }
      }
      flush(); endLine();
      lines.forEach(ln => {
        const sizes = ln.items.map(p => p.st.size); const mx = sizes.length ? Math.max(...sizes) : baseSize;
        ln.lh = Math.round(mx * 1.3);
        ln.asc = ln.items.length ? Math.max(...ln.items.map(p => metric(p.st).asc)) : mx * 0.9;
        ln.desc = ln.items.length ? Math.max(...ln.items.map(p => metric(p.st).desc)) : mx * 0.25;
      });
      return { b, lines, h: lines.reduce((t, l) => t + l.lh, 0) + pad * 2 };
    });
    return { cards, total: cards.reduce((t, k2) => t + k2.h, 0) + gap * (cards.length - 1) };
  };
  let k = 1, m = layout(k);
  while (k > 0.2 && m.total > maxH) { k -= 0.02; m = layout(k); }
  c.width = cardW; c.height = Math.max(1, m.total);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let y = 0;
  m.cards.forEach(card => {
    const b = card.b;
    ctx.fillStyle = hexToRgba(b.bg, s.cardOpacity / 100);
    ctx.beginPath(); ctx.roundRect(0, y, cardW, card.h, Math.round(cardW * 0.03)); ctx.fill();
    let ty = y + pad;
    card.lines.forEach(ln => {
      let x = b.align === 'center' ? (cardW - ln.w) / 2 : b.align === 'right' ? cardW - pad - ln.w : pad;
      const base0 = ty + (ln.lh - (ln.asc + ln.desc)) / 2 + ln.asc;
      ln.items.forEach(p => {
        ctx.font = fontOf(p.st);
        if (p.st.o && p.type === 'w') { ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, p.st.size * 0.16); ctx.strokeStyle = p.st.o; ctx.strokeText(p.tok, x, base0); ctx.restore(); }
        ctx.fillStyle = p.st.c; ctx.fillText(p.tok, x, base0);
        if (p.st.u) { ctx.strokeStyle = p.st.c; ctx.lineWidth = Math.max(1, Math.round(p.st.size * 0.06)); const uy = base0 + p.st.size * 0.12; ctx.beginPath(); ctx.moveTo(x, uy); ctx.lineTo(x + p.w, uy); ctx.stroke(); }
        x += p.w;
      });
      ty += ln.lh;
    });
    y += card.h + gap;
  });
  return c;
}

function buildSubPng(text, W) {
  const s = state, size = Math.max(14, Math.round(s.subSize * W / 1080));
  const stroke = Math.max(2, Math.round(size * 0.16)), maxW = Math.round(W * 0.86), lh = Math.round(size * 1.25);
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  ctx.font = `bold ${size}px ${s.subFont}`;
  const lines = wrapText(ctx, text.trim(), maxW - stroke * 2);
  const wMax = Math.max(...lines.map(l => ctx.measureText(l).width));
  c.width = Math.ceil(wMax + stroke * 2 + 4); c.height = lines.length * lh + stroke * 2 + 4;
  ctx.font = `bold ${size}px ${s.subFont}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.lineJoin = 'round'; ctx.lineWidth = stroke * 2; ctx.strokeStyle = s.subStroke; ctx.fillStyle = s.subColor;
  lines.forEach((ln, i) => { const y = stroke + 2 + i * lh + (lh - size) / 2; ctx.strokeText(ln, c.width / 2, y); ctx.fillText(ln, c.width / 2, y); });
  return c;
}

// ---------- pratinjau ----------
function fitFrame() {
  const p = preset(), st = $('#stage'), f = $('#frame');
  const aw = st.clientWidth - 28, ah = st.clientHeight - 28;
  const k = Math.min(aw / p.w, ah / p.h);
  f.style.width = Math.max(50, p.w * k) + 'px';
  f.style.height = Math.max(50, p.h * k) + 'px';
  $('#pvInfo').textContent = `${p.w}×${p.h} px`;
}
let t1;
function refreshPreview() {
  clearTimeout(t1);
  t1 = setTimeout(() => {
    const p = preset();
    $('#frame').style.background = state.bgColor;
    const img = $('#pvCard');
    const c = buildCard(p.w, p.h);
    if (c) {
      img.src = c.toDataURL('image/png');
      img.style.width = (c.width / p.w * 100) + '%';
      img.style.display = 'block';
    } else img.style.display = 'none';
    const sp = $('#pvSub');
    if (state.subOn) {
      const sc = buildSubPng('Contoh subtitle otomatis', p.w);
      sp.src = sc.toDataURL('image/png'); sp.style.width = (sc.width / p.w * 100) + '%'; sp.style.display = 'block';
      sp.style.top = state.subPos === 'top' ? '10%' : state.subPos === 'middle' ? '50%' : 'auto';
      sp.style.bottom = state.subPos === 'bottom' ? '10%' : 'auto';
      sp.style.transform = state.subPos === 'middle' ? 'translate(-50%,-50%)' : 'translateX(-50%)';
    } else sp.style.display = 'none';
  }, 120);
}
function refreshBg() {
  const v = $('#pvVideo'), im = $('#pvBg');
  const src = bg.kind === 'none' ? '' : (bg.preview || '');
  if (src && bg.isImage) {
    v.removeAttribute('src'); v.dataset.src = ''; v.style.display = 'none';
    im.src = src; im.style.display = 'block';
  } else if (src) {
    im.style.display = 'none';
    if (v.dataset.src !== src) { v.dataset.src = src; v.src = src; v.play().catch(() => {}); }
    v.style.display = 'block';
  } else {
    im.style.display = 'none'; im.removeAttribute('src');
    v.removeAttribute('src'); v.dataset.src = ''; v.load(); v.style.display = 'none';
  }
  $('#vSelected').textContent = bg.kind === 'none' ? '' : (bg.isImage ? 'Gambar latar: ' : 'Video latar: ') + bg.label;
  document.querySelectorAll('#vResults .card').forEach(el => el.classList.toggle('sel', el.dataset.url === bg.value));
}

// ---------- editor 3 kolom ----------
const RKEYS = ['c', 'f', 's', 'b', 'i', 'u', 'o'];
const sameStyle = (x, y) => RKEYS.every(k => x[k] === y[k]);
const normRuns = (runs) => { const out = []; for (const r of runs) { if (!r.t) continue; const l = out[out.length - 1]; if (l && sameStyle(l, r)) l.t += r.t; else out.push({ ...r }); } return out; };
const runsText = (runs) => runs.map(r => r.t).join('');
function applyToRange(runs, start, end, fn) {
  let pos = 0; const out = [];
  for (const r of runs) {
    const len = r.t.length, a0 = pos, b0 = pos + len; pos = b0;
    if (b0 <= start || a0 >= end) { out.push(r); continue; }
    const s0 = Math.max(start, a0) - a0, e0 = Math.min(end, b0) - a0;
    if (s0 > 0) out.push({ ...r, t: r.t.slice(0, s0) });
    const mid = { ...r, t: r.t.slice(s0, e0) }; fn(mid); out.push(mid);
    if (e0 < len) out.push({ ...r, t: r.t.slice(e0) });
  }
  return normRuns(out);
}
function runsIn(runs, start, end) {
  let pos = 0; const out = [];
  for (const r of runs) { const a0 = pos, b0 = pos + r.t.length; pos = b0; if (b0 > start && a0 < end) out.push(r); }
  return out;
}
function readRuns(ed) {
  const out = [];
  (function walk(n, st) {
    n.childNodes.forEach(c => {
      if (c.nodeType === 3) out.push({ ...st, t: c.nodeValue });
      else if (c.nodeType === 1) {
        if (c.tagName === 'BR') { out.push({ ...st, t: '\n' }); return; }
        const d = c.dataset, st2 = { ...st };
        RKEYS.forEach(k => { if (d[k] !== undefined) st2[k] = ['b', 'i', 'u'].includes(k) ? d[k] === '1' : k === 's' ? Number(d[k]) : d[k]; });
        walk(c, st2);
      }
    });
  })(ed, {});
  return normRuns(out);
}
const dispPx = (px, k) => Math.max(7, Math.min(60, px * (k || 0.26)));
function decorate(ed, b) {      // garis pinggir pada kotak tulis, sebanding dengan ukuran huruf tiap potongan
  const k = ed._k || 0.26, strokeOf = (o, px) => { const w = Math.max(0.3, px * 0.16); return o ? `${w}px ${o}` : ''; };
  const basePx = dispPx(b.size > 0 ? b.size : 65, k);
  ed.style.webkitTextStroke = strokeOf(b.outline, basePx); ed.style.paintOrder = 'stroke fill';
  ed.querySelectorAll('span').forEach(sp => {
    const o = sp.dataset.o !== undefined ? sp.dataset.o : b.outline;
    const px = sp.dataset.s ? dispPx(Number(sp.dataset.s), k) : basePx;
    sp.style.webkitTextStroke = strokeOf(o, px); sp.style.paintOrder = 'stroke fill';
  });
}
function renderEditor(ed, b) {
  ed.innerHTML = '';
  b.runs.forEach(r => {
    const sp = document.createElement('span'); sp.textContent = r.t;
    RKEYS.forEach(k => { if (r[k] !== undefined) sp.dataset[k] = typeof r[k] === 'boolean' ? (r[k] ? '1' : '0') : String(r[k]); });
    if (r.c !== undefined) sp.style.color = r.c;
    if (r.f !== undefined) sp.style.fontFamily = r.f;
    if (r.b !== undefined) sp.style.fontWeight = r.b ? '700' : '400';
    if (r.i !== undefined) sp.style.fontStyle = r.i ? 'italic' : 'normal';
    if (r.u !== undefined) sp.style.textDecoration = r.u ? 'underline' : 'none';
    if (r.s) sp.style.fontSize = dispPx(r.s, ed._k) + 'px';
    ed.appendChild(sp);
  });
  decorate(ed, b);
}
function selOffsets(ed) {
  const s = getSelection(); if (!s.rangeCount) return null;
  const r = s.getRangeAt(0);
  if (!ed.contains(r.startContainer) || !ed.contains(r.endContainer)) return null;
  const pre = document.createRange(); pre.selectNodeContents(ed);
  pre.setEnd(r.startContainer, r.startOffset); const a0 = pre.toString().length;
  pre.setEnd(r.endContainer, r.endOffset); const b0 = pre.toString().length;
  return { start: a0, end: b0 };
}
function setSelOffsets(ed, a0, b0) {
  const tw = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
  let n, pos = 0, sn = null, so = 0, en = null, eo = 0, last = null;
  while ((n = tw.nextNode())) {
    const len = n.nodeValue.length; last = n;
    if (!sn && a0 <= pos + len) { sn = n; so = a0 - pos; }
    if (sn && b0 <= pos + len) { en = n; eo = b0 - pos; break; }
    pos += len;
  }
  if (!last) return;
  if (!sn) { sn = last; so = last.nodeValue.length; }
  if (!en) { en = last; eo = last.nodeValue.length; }
  const r = document.createRange(); r.setStart(sn, so); r.setEnd(en, eo);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
const lumOf = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

const EMOJI = '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😎 🤩 🥳 😏 😒 😞 😔 😢 😭 😤 😡 🤯 😱 😨 😰 🤔 🤗 🤫 🙄 😴 🤒 🥵 🥶 😷 🤮 💀 👻 👽 🤖 🔥 ✨ ⭐ 🌟 💥 💯 ✅ ❌ ⚠️ ❗ ❓ 💡 🎉 🎊 🎁 🏆 🥇 🎯 📌 📣 🔔 🎵 🎶 📢 💬 💭 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 💖 🙏 👍 👎 👏 🙌 💪 👌 ✌️ 🤝 👀 🧠 🌹 🌸 🌈 🌙 ☀️ ⛅ 🌧️ ⚡ ❄️ 🌊 🍀 🐱 🐶 🦋 🍕 ☕ 🚗 ✈️ 🏠 📱 💻 📷 🎬 🎤 📚 💰'.split(' ');
const SYMBOLS = '★ ☆ ♥ ♡ ♦ ♣ ♠ ✓ ✔ ✗ ✘ ✦ ✧ ✪ ❖ ➜ ➔ ➤ → ← ↑ ↓ ↔ ⇒ ⇐ » « • ● ○ ◆ ◇ ■ □ ▲ ▼ ► ◄ ♪ ♫ ☀ ☁ ☂ ☎ ✉ ✂ ✈ ☮ ☯ ☪ ✝ ✿ ❀ ❁ ❤ ☺ ☹ ‼ ⁉ … — – © ® ™ ° ± × ÷ ≈ ≠ ≤ ≥ ∞ √ π € £ ¥ ₹ ¢ § ¶ † ‡ ″ ′ ‹ › „ “ ” ‘ ’ ¡ ¿ α β Ω № ☑ ☒ ❝ ❞'.split(' ');
const CASES = [['', 'Ubah huruf besar/kecil…'], ['sentence', 'Sentence case'], ['lower', 'lowercase'], ['upper', 'UPPERCASE'], ['title', 'Capitalize Each Word'], ['toggle', 'tOGGLE cASE']];
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function buildPicker(insert) {
  const wrap = mk('div', 'picker hide'), tabs = mk('div', 'pk-tabs'), grid = mk('div', 'pk-grid');
  let cur = 'emoji';
  const tE = mk('button', 'on', '😀 Emoji'), tS = mk('button', null, '★ Simbol');
  tE.type = tS.type = 'button';
  const fill = () => {
    grid.innerHTML = '';
    (cur === 'emoji' ? EMOJI : SYMBOLS).forEach(ch => {
      const b = mk('button', 'pk-ch', ch); b.type = 'button';
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => insert(ch);
      grid.appendChild(b);
    });
  };
  tE.onclick = () => { cur = 'emoji'; tE.classList.add('on'); tS.classList.remove('on'); fill(); };
  tS.onclick = () => { cur = 'simbol'; tS.classList.add('on'); tE.classList.remove('on'); fill(); };
  tabs.append(tE, tS); wrap.append(tabs, grid); fill();
  return wrap;
}

let editors = [];
document.addEventListener('selectionchange', () => {
  editors.forEach(E => { const o = selOffsets(E.ed); if (o) { E.lastSel = o; E.refresh(); } });
});

function buildBlocks() {
  const box = $('#blocks'); box.innerHTML = ''; editors = [];
  state.blocks.forEach((b, i) => {
    const upd = () => { persist(); refreshPreview(); };
    const E = { ed: null, lastSel: null, refresh() {} };
    const w = mk('div', 'blk' + (b.on ? '' : ' off'));
    const head = mk('label', 'blk-h'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = b.on;
    head.append(cb, mk('span', null, 'Kolom ' + (i + 1) + ' — centang untuk mengaktifkan'));
    const body = mk('div', 'blk-body'), left = mk('div', 'blk-left'), right = mk('div', 'blk-opts');

    // ---- editor teks kaya
    const ed = mk('div', 'rte'); E.ed = ed;
    ed.contentEditable = b.on ? 'plaintext-only' : 'false'; ed.spellcheck = false;
    ed.dataset.ph = i === 0 ? 'Tulis ceritamu di sini…' : 'Kolom ' + (i + 1) + ' (opsional)';
    const look = () => {
      ed.style.background = b.bg; ed.style.color = b.color; ed.style.caretColor = lumOf(b.bg) > 0.5 ? '#000' : '#fff';
      ed.style.fontFamily = b.font; ed.style.fontWeight = b.bold ? '700' : '400'; ed.style.fontStyle = b.italic ? 'italic' : 'normal';
      ed.style.textDecoration = b.underline ? 'underline' : 'none'; ed.style.fontSize = dispPx(b.size > 0 ? b.size : 65, ed._k) + 'px';
      ed.style.textAlign = b.align; ed.style.lineHeight = '1.3';
      decorate(ed, b);
    };
    // samakan tampilan kotak dengan kartu di pratinjau: ukuran huruf, jarak tepi, dan rata teks proporsional
    E.fit = () => {
      const w = ed.offsetWidth; if (!w) return;
      ed._k = w / (1080 * state.cardWidth / 100);
      ed.style.padding = Math.round(w * 0.05) + 'px';
      look();
      ed.querySelectorAll('span[data-s]').forEach(sp => { sp.style.fontSize = dispPx(Number(sp.dataset.s), ed._k) + 'px'; });
      decorate(ed, b);
    };
    const sync = () => { b.runs = normRuns(b.runs); b.text = runsText(b.runs); };
    const paint = (sel) => { renderEditor(ed, b); look(); if (sel) setSelOffsets(ed, sel.start, sel.end); };
    sync(); paint(null);
    ed.addEventListener('input', () => { b.runs = readRuns(ed); b.text = runsText(b.runs); if (!b.text) ed.innerHTML = ''; upd(); });
    ed.addEventListener('drop', e => e.preventDefault());
    ed.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });

    const insertText = (ch) => {
      ed.focus();
      if (E.lastSel) setSelOffsets(ed, E.lastSel.start, E.lastSel.end); else { const n = b.text.length; setSelOffsets(ed, n, n); }
      document.execCommand('insertText', false, ch);
    };
    const eb = mk('button', 'ghost tiny', '😀 Emoji & Simbol'); eb.type = 'button';
    const pk = buildPicker(insertText);
    eb.onclick = () => pk.classList.toggle('hide');
    left.append(ed, eb, pk);

    // ---- panel pengaturan (kanan): berlaku untuk teks yang ditandai, atau seluruh kolom bila tidak ada tanda
    const scopeLab = mk('div', 'scope');
    const colorIn = document.createElement('input'); colorIn.type = 'color';
    const bgIn = document.createElement('input'); bgIn.type = 'color'; bgIn.value = b.bg;
    const olIn = document.createElement('input'); olIn.type = 'color'; olIn.value = '#000000';
    const olCb = document.createElement('input'); olCb.type = 'checkbox'; olCb.title = 'Aktifkan garis pinggir teks';
    let olLast = '#000000';
    const fontSel = document.createElement('select');
    FONTS.forEach(([n, v]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; fontSel.appendChild(o); });
    const sizeLab = mk('label', null, 'Ukuran huruf (ketik angka)');
    const sizeIn = document.createElement('input'); sizeIn.type = 'number'; sizeIn.min = 8; sizeIn.max = 400; sizeIn.step = 1; sizeIn.placeholder = 'Otomatis';
    const sizeAuto = mk('button', 'ghost tiny', 'Oto'); sizeAuto.type = 'button'; sizeAuto.title = 'Kembali ke ukuran otomatis'; sizeAuto.style.margin = '0';
    const sizeRow = mk('div', 'sizerow'); sizeRow.append(sizeIn, sizeAuto);
    const caseSel = document.createElement('select');
    CASES.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; caseSel.appendChild(o); });
    const alignSel = document.createElement('select');
    [['left', 'Kiri'], ['center', 'Tengah'], ['right', 'Kanan']].forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; alignSel.appendChild(o); });
    const tgs = {};
    const tgRow = mk('div', 'tgrow');
    [['b', 'bold', 'B', 'font-weight:700'], ['i', 'italic', 'I', 'font-style:italic'], ['u', 'underline', 'U', 'text-decoration:underline']].forEach(([key, field, label, style]) => {
      const x = mk('button', 'tg', label); x.type = 'button'; x.style.cssText = style; x.onmousedown = e => e.preventDefault();
      x.onclick = () => toggle(key, field); tgs[key] = x; tgRow.appendChild(x);
    });

    const scoped = () => E.lastSel && E.lastSel.end > E.lastSel.start;
    E.refresh = () => {
      const sc = scoped(), sel = E.lastSel;
      scopeLab.textContent = sc ? `Berlaku untuk: teks yang ditandai (${sel.end - sel.start} huruf)` : 'Berlaku untuk: seluruh kolom';
      scopeLab.classList.toggle('sel', !!sc);
      const st = sc ? (runsIn(b.runs, sel.start, sel.end)[0] || {}) : {};
      const r = { c: st.c ?? b.color, f: st.f ?? b.font, s: st.s ?? b.size, b: st.b ?? b.bold, i: st.i ?? b.italic, u: st.u ?? b.underline, k: st.k ?? b.case };
      const ro = st.o !== undefined ? st.o : b.outline;
      if (ro) olLast = ro; olIn.value = olLast; olCb.checked = !!ro;
      colorIn.value = r.c; fontSel.value = r.f; caseSel.value = '';
      if (document.activeElement !== sizeIn) sizeIn.value = r.s > 0 ? r.s : '';
      Object.entries(tgs).forEach(([key, x]) => x.classList.toggle('on', !!r[key])); 
      bgIn.value = b.bg; alignSel.value = b.align;
    };
    const applyStyle = (key, field, val) => {
      const sel = E.lastSel, sc = scoped();
      if (sc) b.runs = applyToRange(b.runs, sel.start, sel.end, r => { if (val === undefined) delete r[key]; else r[key] = val; });
      else { b[field] = val === undefined ? 0 : val; b.runs = normRuns(b.runs.map(r => { const c = { ...r }; delete c[key]; return c; })); }
      sync(); paint(sc ? sel : null); upd(); E.refresh();
    };
    const toggle = (key, field) => {
      let nv;
      if (scoped()) nv = !runsIn(b.runs, E.lastSel.start, E.lastSel.end).every(r => (r[key] ?? b[field]));
      else nv = !b[field];
      applyStyle(key, field, nv);
    };
    colorIn.oninput = () => applyStyle('c', 'color', colorIn.value);
    olIn.oninput = () => { olLast = olIn.value; olCb.checked = true; applyStyle('o', 'outline', olLast); };
    olCb.onchange = () => applyStyle('o', 'outline', olCb.checked ? olLast : '');
    fontSel.onchange = () => applyStyle('f', 'font', fontSel.value);
    const applySize = () => {
      const raw = sizeIn.value.trim();
      if (raw === '') { applyStyle('s', 'size', undefined); return; }
      let v = Math.round(Number(raw)); if (!isFinite(v)) return;
      v = Math.max(8, Math.min(400, v)); sizeIn.value = v; applyStyle('s', 'size', v);
    };
    let sizeTimer;
    sizeIn.oninput = () => { clearTimeout(sizeTimer); const v = Number(sizeIn.value); if (sizeIn.value.trim() === '' || v >= 8) sizeTimer = setTimeout(applySize, 450); };
    sizeIn.onchange = () => { clearTimeout(sizeTimer); applySize(); };
    sizeIn.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(sizeTimer); applySize(); } };
    sizeAuto.onclick = () => { clearTimeout(sizeTimer); sizeIn.value = ''; applyStyle('s', 'size', undefined); };
    caseSel.onchange = () => {
      const mode = caseSel.value; caseSel.value = ''; if (!mode) return;
      const full = runsText(b.runs), sc = scoped();
      const start = sc ? E.lastSel.start : 0, end = sc ? E.lastSel.end : full.length;
      // ubah huruf langsung pada tulisan (yang ditandai, atau seluruh kolom bila tidak ada tanda)
      let pos = 0, newEnd = start; const out = [];
      for (const r of b.runs) {
        const a0 = pos, b0 = pos + r.t.length; pos = b0;
        if (b0 <= start || a0 >= end) { out.push(r); if (a0 < end && b0 <= start) newEnd = start; continue; }
        const s0 = Math.max(start, a0) - a0, e0 = Math.min(end, b0) - a0;
        const before = full.slice(0, a0 + s0);
        if (s0 > 0) out.push({ ...r, t: r.t.slice(0, s0) });
        const mid = { ...r, t: applyCaseCtx(r.t.slice(s0, e0), mode, before) }; out.push(mid); newEnd += mid.t.length;
        if (e0 < r.t.length) out.push({ ...r, t: r.t.slice(e0) });
      }
      b.runs = out; sync(); paint(sc ? { start, end: newEnd } : null); upd(); E.refresh();
    };
    bgIn.oninput = () => { b.bg = bgIn.value; look(); upd(); };
    alignSel.onchange = () => { b.align = alignSel.value; look(); upd(); };
    ed.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault(); const k = e.key.toLowerCase(); toggle(k, { b: 'bold', i: 'italic', u: 'underline' }[k]);
      }
    });

    const lab = (txt, el) => { const d = mk('div'); d.append(mk('label', null, txt), el); return d; };
    const olLab = mk('label'); olLab.append(olCb, document.createTextNode(' Warna garis pinggir'));
    const olBox = mk('div'); olBox.append(olLab, olIn);
    const colors = mk('div', 'colors'); colors.append(lab('Warna teks', colorIn), olBox);
    right.append(scopeLab, colors, lab('Warna kartu', bgIn), lab('Jenis font', fontSel), sizeLab, sizeRow, lab('Gaya huruf', tgRow), lab('Huruf besar/kecil', caseSel), lab('Rata teks', alignSel));
    E.refresh();

    cb.onchange = () => { b.on = cb.checked; ed.contentEditable = b.on ? 'plaintext-only' : 'false'; w.classList.toggle('off', !b.on); if (b.on) ed.focus(); upd(); };
    body.append(left, right); w.append(head, body); box.appendChild(w);
    editors.push(E);
    requestAnimationFrame(() => E.fit());
  });
}
function refitEditors() { editors.forEach(E => E.fit && E.fit()); }
window.addEventListener('resize', refitEditors);
// ---------- kontrol subtitle ----------
FONTS.forEach(([n, v]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; $('#subFont').appendChild(o); });
function syncSub() {
  $('#subBlk').classList.toggle('off', !state.subOn);
  $('#subOpts').querySelectorAll('input,select').forEach(e => { e.disabled = !state.subOn; });
  $('#vSubSize').textContent = state.subSize;
  $('#vSubOff').textContent = (state.subOffset > 0 ? '+' : '') + Number(state.subOffset).toFixed(1) + ' dtk';
}

// ---------- kontrol teks ----------
const bind = (id, key, type) => {
  const el = $('#' + id);
  if (type === 'check') el.checked = state[key]; else el.value = state[key];
  el.addEventListener('input', () => {
    state[key] = type === 'check' ? el.checked : type === 'num' ? Number(el.value) : el.value;
    syncLabels(); persist(); refreshPreview();
  });
};
const fmtDur = (s) => `${Math.floor(s / 60)} menit ${s % 60} detik`;
function syncDur() {
  const s = Math.max(1, Math.min(900, Math.round(state.duration)));
  if (document.activeElement !== $('#durMin')) $('#durMin').value = Math.floor(s / 60);
  if (document.activeElement !== $('#durSec')) $('#durSec').value = s % 60;
  $('#durTotal').textContent = 'Total: ' + fmtDur(s);
}
function readDur() {
  let m = Math.max(0, Math.min(15, parseInt($('#durMin').value, 10) || 0)), s = Math.max(0, Math.min(59, parseInt($('#durSec').value, 10) || 0));
  let t = m * 60 + s; if (t < 1) t = 1; if (t > 900) t = 900;
  state.duration = t; persist(); syncDur();
}
['#durMin', '#durSec'].forEach(id => { $(id).addEventListener('input', readDur); $(id).addEventListener('blur', () => { syncDur(); $('#durMin').value = Math.floor(state.duration / 60); $('#durSec').value = state.duration % 60; }); });
document.querySelectorAll('#volChips .chip').forEach(b => b.onclick = () => { state.volume = Number(b.dataset.vol); persist(); syncLabels(); });
function syncLabels() {
  syncSub();
  if (typeof refitEditors === 'function') refitEditors();
  $('#vOpacity').textContent = state.cardOpacity + '%';
  $('#vWidth').textContent = state.cardWidth + '%';
  $('#vGap').textContent = state.cardGap + '%';
  $('#vVol').textContent = state.volume + '%'; $('#vVol2').textContent = state.volume + '%';
  $('#volume').value = state.volume; $('#volume2').value = state.volume;
  $('#volWarn').textContent = state.volume > 200 ? 'Di atas 200% suara bisa terdengar pecah; pembatas otomatis menjaganya agar tidak terpotong.' : '';
  syncDur();
}
bind('subOn', 'subOn', 'check'); bind('subColor', 'subColor'); bind('subStroke', 'subStroke'); bind('subFont', 'subFont'); bind('subPos', 'subPos');
bind('subSize', 'subSize', 'num'); bind('subOffset', 'subOffset', 'num'); bind('subLang', 'subLang'); bind('subModel', 'subModel');
bind('cardGap', 'cardGap', 'num');
bind('cardOpacity', 'cardOpacity', 'num'); bind('cardWidth', 'cardWidth', 'num');
bind('bgColor', 'bgColor');
bind('fps', 'fps', 'num'); bind('autoDur', 'autoDur', 'check'); bind('muteVideo', 'muteVideo', 'check'); bind('volume', 'volume', 'num'); bind('volume2', 'volume', 'num');
PRESETS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; $('#preset').appendChild(o); });
$('#preset').value = state.preset;
$('#preset').addEventListener('input', () => { state.preset = $('#preset').value; persist(); fitFrame(); refreshPreview(); });
window.addEventListener('resize', fitFrame);

// ---------- video ----------
$('#btnPickVideo').onclick = async () => {
  const f = await api.pickFile('video'); if (!f) return;
  bg = { kind: 'file', value: f.path, preview: f.url, label: f.name, isImage: /\.(jpe?g|png|webp|bmp)$/i.test(f.name) }; refreshBg();
};
$('#btnClearVideo').onclick = () => { bg = { kind: 'none', value: '', preview: '', label: '', isImage: false }; refreshBg(); };
async function searchVideo() {
  const st = $('#vStatus'), box = $('#vResults');
  const provider = $('#vProvider').value;
  st.className = 'status'; st.textContent = 'Mencari…'; box.innerHTML = '';
  const r = await api.searchVideo({ provider, query: $('#vQuery').value, key: keys[provider], orientation: preset().orient });
  if (!r.ok) { st.className = 'status err'; st.textContent = r.error; return; }
  st.textContent = (r.items.length ? r.items.length + ' hasil — klik untuk memilih' : 'Tidak ada hasil untuk "' + $('#vQuery').value + '". Coba kata kunci lain.') + (r.changed ? ` (dicari sebagai: "${r.usedQuery}")` : '');
  r.items.forEach(it => {
    const d = document.createElement('div'); d.className = 'card'; d.dataset.url = it.url;
    const im = document.createElement('img'); im.src = it.thumb; im.loading = 'lazy';
    const t = document.createElement('div'); t.textContent = it.isImage ? it.title : `${it.title} · ${Math.round(it.duration || 0)} dtk`;
    d.append(im, t);
    d.onclick = () => { bg = { kind: 'url', value: it.url, preview: it.previewUrl, label: it.credit, isImage: !!it.isImage }; refreshBg(); };
    box.appendChild(d);
  });
  refreshBg();
}
$('#btnSearchVideo').onclick = searchVideo;
$('#vQuery').addEventListener('keydown', e => { if (e.key === 'Enter') searchVideo(); });

// ---------- suara ----------
function probeDuration(url) {
  return new Promise(res => {
    const a = new Audio(); a.preload = 'metadata';
    a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : null);
    a.onerror = () => res(null); a.src = url;
  });
}
async function setAudio(a, previewUrl, fallbackDur) {
  audio = a;
  const d = (await probeDuration(previewUrl)) || fallbackDur || null;
  audio.dur = d;
  if (d && state.autoDur) { state.duration = Math.min(900, Math.ceil(d)); persist(); syncDur(); }
  $('#aSelected').textContent = 'Suara: ' + a.label + (d ? ` (${Math.round(d)} dtk)` : '');
}
$('#btnPickAudio').onclick = async () => {
  const f = await api.pickFile('audio'); if (!f) return;
  setAudio({ kind: 'file', value: f.path, label: f.name }, f.url);
};
$('#btnClearAudio').onclick = () => { audio = { kind: 'none', value: '', label: '', dur: null }; $('#aSelected').textContent = ''; };
async function searchAudio() {
  const st = $('#aStatus'), box = $('#aResults');
  st.className = 'status'; st.textContent = 'Mencari…'; box.innerHTML = '';
  const prov = $('#aProvider').value;
  const r = await api.searchAudio({ query: $('#aQuery').value, provider: prov, key: prov === 'jamendo' ? keys.jamendo : keys.freesound, instrumental: $('#instrumental').checked });
  if (!r.ok) { st.className = 'status err'; st.textContent = r.error; return; }
  st.textContent = (r.items.length ? r.items.length + ' hasil' + (r.note ? ' (sebagian sumber gagal: ' + r.note + ')' : '') : 'Tidak ada hasil untuk "' + $('#aQuery').value + '". Coba kata kunci lain.') + (r.changed ? ` (dicari sebagai: "${r.usedQuery}")` : '');
  r.items.forEach(it => {
    const d = document.createElement('div'); d.className = 'item';
    const t = document.createElement('div'); t.className = 't'; t.textContent = it.title;
    const m = document.createElement('div'); m.className = 'm';
    m.textContent = `${it.creator} · ${it.license}` + (/NC/.test(it.license) ? ' (non-komersial)' : '') + (it.duration ? ` · ${Math.round(it.duration)} dtk` : '');
    const a = document.createElement('audio'); a.controls = true; a.preload = 'none'; a.src = it.url;
    const b = document.createElement('button'); b.textContent = 'Pakai suara ini';
    b.onclick = () => {
      box.querySelectorAll('.item').forEach(x => x.classList.remove('sel')); d.classList.add('sel');
      setAudio({ kind: 'url', value: it.url, label: `${it.title} — ${it.creator} (${it.license})` }, it.url, it.duration);
    };
    d.append(t, m, a, b); box.appendChild(d);
  });
}
$('#btnSearchAudio').onclick = searchAudio;
$('#aQuery').addEventListener('keydown', e => { if (e.key === 'Enter') searchAudio(); });

// ---------- rekomendasi musik ----------
const MOODS = [
  { id: 'horor', v: 'dark forest', label: '👻 Misteri / Horor', q: 'dark ambient horror', words: ['takut','hantu','makhluk','seram','angker','mistis','kuntilanak','pocong','tuyul','tumbal','merinding','gelap','kesurupan','arwah','jin','setan','suara aneh','mimpi buruk','doa'] },
  { id: 'sedih', v: 'rain window', label: '😢 Sedih / Emosional', q: 'sad emotional piano', words: ['sedih','nangis','menangis','kehilangan','meninggal','kecewa','air mata','ditinggal','rindu','patah hati','ibu','almarhum'] },
  { id: 'romantis', v: 'sunset', label: '💕 Romantis', q: 'romantic soft piano', words: ['cinta','sayang','pacar','nikah','suami','istri','kekasih','romantis','jodoh'] },
  { id: 'semangat', v: 'sunrise mountain', label: '🔥 Semangat / Motivasi', q: 'upbeat motivational energetic', words: ['semangat','sukses','berhasil','motivasi','bangkit','perjuangan','mimpi','kerja keras','bisnis','target'] },
  { id: 'lucu', v: 'confetti', label: '😂 Lucu / Ceria', q: 'happy funny ukulele', words: ['lucu','ngakak','kocak','wkwk','haha','konyol','gokil'] },
  { id: 'santai', v: 'coffee', label: '☕ Santai / Lo-fi', q: 'lofi chill', words: ['santai','tenang','damai','pagi','kopi','istirahat','liburan'] },
  { id: 'alam', v: 'forest', label: '🌿 Alam / Tenang', q: 'nature ambient relaxing', words: ['alam','hutan','hujan','gunung','pantai','sungai','sawah','embun'] },
  { id: 'cinematic', v: 'clouds', label: '🎬 Cinematic / Cerita', q: 'cinematic storytelling', words: [] },
];
function pickMood(text) {
  const t = text.toLowerCase(); let best = MOODS[MOODS.length - 1], top = 0;
  for (const m of MOODS) { const n = m.words.reduce((c, w) => c + (t.includes(w) ? 1 : 0), 0); if (n > top) { top = n; best = m; } }
  return best;
}
function useMood(m) {
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.id === m.id));
  $('#aQuery').value = m.q; $('#instrumental').checked = true; searchAudio();
}
MOODS.forEach(m => {
  const b = document.createElement('button'); b.className = 'chip'; b.dataset.id = m.id; b.textContent = m.label; b.onclick = () => useMood(m);
  $('#chips').appendChild(b);
});
$('#btnRecoText').onclick = () => {
  if (!allText().trim()) { $('#recoNote').textContent = 'Tulis teks di tab 1 dulu, supaya saya bisa menebak suasananya.'; return; }
  const m = pickMood(allText());
  $('#recoNote').textContent = 'Menurut isi teks, suasananya: ' + m.label + '. Bisa ganti lewat pilihan di atas.';
  useMood(m);
};

// rekomendasi gambar/video (tab Video)
function useVisual(m) {
  document.querySelectorAll('#vchips .chip').forEach(c => c.classList.toggle('on', c.dataset.id === m.id));
  $('#vQuery').value = m.v; searchVideo();
}
MOODS.forEach(m => {
  const b = document.createElement('button'); b.className = 'chip'; b.dataset.id = m.id; b.textContent = m.label; b.onclick = () => useVisual(m);
  $('#vchips').appendChild(b);
});
$('#btnRecoVideo').onclick = () => {
  if (!allText().trim()) { $('#vRecoNote').textContent = 'Tulis teks di tab 1 dulu, supaya saya bisa menebak suasananya.'; return; }
  const m = pickMood(allText());
  $('#vRecoNote').textContent = 'Menurut isi teks, suasananya: ' + m.label + '. Untuk hasil video lebih banyak, pilih sumber Pexels/Pixabay.';
  useVisual(m);
};

// ---------- API key ----------
$('#btnSettings').onclick = () => { $('#keyPexels').value = keys.pexels || ''; $('#keyPixabay').value = keys.pixabay || ''; $('#keyFreesound').value = keys.freesound || ''; $('#keyJamendo').value = keys.jamendo || ''; $('#modal').classList.remove('hide'); };
$('#btnSaveKeys').onclick = () => {
  keys = { pexels: $('#keyPexels').value.trim(), pixabay: $('#keyPixabay').value.trim(), freesound: $('#keyFreesound').value.trim(), jamendo: $('#keyJamendo').value.trim() };
  localStorage.setItem('ks_keys', JSON.stringify(keys)); $('#modal').classList.add('hide');
};
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').classList.add('hide'); });
document.querySelectorAll('[data-link]').forEach(a => a.onclick = (e) => { e.preventDefault(); api.openExternal(a.dataset.link); });

// ---------- ekspor ----------
api.onProgress(p => { $('#bar').style.width = p.pct + '%'; $('#progText').textContent = `${p.stage} ${Math.round(p.pct)}%`; });
$('#btnCancel').onclick = () => api.cancelExport();
let lastResult = null;
async function runRender(mode) {
  const res = $('#exportResult'); res.className = 'status'; res.textContent = '';
  const p = preset(), hasText = activeBlocks().length > 0;
  if (!hasText && bg.kind === 'none') { res.className = 'status err'; res.textContent = 'Tulis teks atau pilih video dulu.'; return; }
  const k = mode === 'draft' ? 0.5 : 1;
  const W = Math.round(p.w * k / 2) * 2, H = Math.round(p.h * k / 2) * 2;
  $('#reviewVideo').pause(); $('#reviewVideo').removeAttribute('src'); $('#reviewBox').classList.add('hide');
  const outPath = await api.tempPath();
  const cardPng = hasText ? buildCard(W, H).toDataURL('image/png').split(',')[1] : null;
  $('#btnExport').disabled = $('#btnDraft').disabled = true; $('#progWrap').classList.remove('hide'); $('#bar').style.width = '0';
  let subs = [], subNote = '';
  if (state.subOn) {
    const tr = await api.transcribe({
      audio: { kind: audio.kind, value: audio.value }, bg: { kind: bg.kind, value: bg.value, isImage: bg.isImage },
      duration: state.duration, lang: state.subLang, model: state.subModel, muteVideo: state.muteVideo,
    });
    if (!tr.ok) {
      $('#btnExport').disabled = $('#btnDraft').disabled = false; $('#progWrap').classList.add('hide');
      res.className = 'status err'; res.textContent = tr.cancelled ? 'Dibatalkan.' : 'Subtitle gagal: ' + tr.error; return;
    }
    subNote = tr.note || '';
    subs = tr.cues.map(c => ({ s: Math.max(0, c.s + state.subOffset), e: Math.max(0.5, c.e + state.subOffset), png: buildSubPng(c.text, W).toDataURL('image/png').split(',')[1] }));
  }
  const r = await api.exportVideo({
    subs, subPos: state.subPos,
    bg: { kind: bg.kind, value: bg.value, isImage: bg.isImage }, audio: { kind: audio.kind, value: audio.value },
    volume: state.volume / 100, cardPng, width: W, height: H, fps: state.fps,
    duration: state.duration, outPath, bgColor: state.bgColor, fast: mode === 'draft', muteVideo: state.muteVideo,
  });
  $('#btnExport').disabled = $('#btnDraft').disabled = false; $('#progWrap').classList.add('hide');
  if (!r.ok) { res.className = 'status err'; res.textContent = r.cancelled ? 'Dibatalkan.' : 'Gagal: ' + r.error; return; }
  lastResult = { path: r.path, mode };
  const rv = $('#reviewVideo'); rv.src = r.url + '?t=' + Date.now(); rv.load();
  $('#reviewTitle').textContent = mode === 'draft' ? 'Pratinjau cepat (resolusi rendah — hanya untuk mengecek)' : `Hasil final ${p.w}×${p.h} — periksa dulu, lalu simpan`;
  $('#saveBtns').classList.toggle('hide', mode === 'draft');
  $('#reviewBox').classList.remove('hide');
  res.className = 'status ok';
  res.textContent = (mode === 'draft' ? 'Pratinjau siap. Jika sudah cocok, klik "Buat video final".' : 'Video final siap. Tonton dulu, lalu klik "Simpan ke Save Video".')
    + (state.subOn ? (subs.length ? ` Subtitle: ${subs.length} baris.` : ' ' + subNote) : '');
}
$('#btnDraft').onclick = () => runRender('draft');
$('#btnExport').onclick = () => runRender('final');
$('#btnSaveAs').onclick = async () => {
  if (!lastResult || lastResult.mode !== 'final') return;
  const res = $('#exportResult');
  const dest = await api.saveAs(lastResult.path, 'konten-' + new Date().toISOString().slice(0, 10) + '.mp4');
  if (!dest) return;
  res.className = 'status ok'; res.textContent = 'Tersimpan di: ' + dest;
  const b = document.createElement('button'); b.textContent = '📂 Buka folder'; b.className = 'ghost'; b.style.marginLeft = '8px';
  b.onclick = () => api.showInFolder(dest); res.appendChild(b);
};
$('#btnSaveLib').onclick = async () => {
  if (!lastResult || lastResult.mode !== 'final') return;
  const it = await api.libSave(lastResult.path);
  libSel = it.path;
  activateTab('hasil');
  $('#libMsg').className = 'status ok'; $('#libMsg').textContent = 'Tersimpan: ' + it.name;
};

// ---------- suara pratinjau ----------
$('#btnPvSound').onclick = () => {
  const v = $('#pvVideo'); v.muted = !v.muted;
  $('#btnPvSound').textContent = v.muted ? '🔇 Suara pratinjau: mati' : '🔊 Suara pratinjau: nyala';
  if (!v.muted) v.play().catch(() => {});
};

$('#reviewVideo').addEventListener('loadedmetadata', () => {
  const d = $('#reviewVideo').duration;
  $('#reviewDur').textContent = isFinite(d) ? 'Durasi video: ' + fmtDur(Math.round(d)) : '';
});

// ---------- Menu 6: Reset & About ----------
function askConfirm(title, text, yes) {
  return new Promise(res => {
    $('#confirmTitle').textContent = title; $('#confirmText').textContent = text; $('#btnConfirmYes').textContent = yes || 'Ya';
    const m = $('#confirmModal'); m.classList.remove('hide');
    const done = (v) => { m.classList.add('hide'); $('#btnConfirmYes').onclick = $('#btnConfirmNo').onclick = null; res(v); };
    $('#btnConfirmYes').onclick = () => done(true); $('#btnConfirmNo').onclick = () => done(false);
  });
}
$('#btnReset').onclick = async () => {
  const ok = await askConfirm('Reset ke pengaturan awal?', 'Semua pengaturan dan isi teks akan dihapus, termasuk API key. Video di menu Save Video tidak ikut terhapus. Lanjutkan?', 'Ya, reset');
  if (!ok) return;
  localStorage.removeItem('ks_state'); localStorage.removeItem('ks_keys');
  location.reload();
};

// ---------- Menu 5: Save Video ----------
let lib = [], libSel = null, ctxItem = null;
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const fmtDate = ms => new Date(ms).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const libMsg = (t, cls) => { const m = $('#libMsg'); m.className = 'status ' + (cls || ''); m.textContent = t || ''; };

async function loadLib() {
  const info = await api.libInfo(); $('#libPath').textContent = info.dir;
  lib = await api.libList();
  if (libSel && !lib.find(x => x.path === libSel)) libSel = null;
  renderLib();
  const cur = lib.find(x => x.path === libSel);
  if (cur) playLib(cur); else clearPlayer();
}
function clearPlayer() {
  const p = $('#libPlayer'); p.pause(); p.removeAttribute('src'); p.load(); $('#libTitle').textContent = lib.length ? 'Pilih video di daftar sebelah kiri' : 'Belum ada video tersimpan';
}
function playLib(it) {
  const p = $('#libPlayer'); p.src = it.url; $('#libTitle').textContent = it.name; p.play().catch(() => {});
}
function selectLib(it) {
  libSel = it.path;
  document.querySelectorAll('.libitem').forEach(d => d.classList.toggle('sel', d.dataset.path === it.path));
  playLib(it);
}
function renderLib() {
  const box = $('#libList'); box.innerHTML = '';
  if (!lib.length) { const d = document.createElement('div'); d.className = 'status'; d.textContent = 'Belum ada video. Buat video di menu 4, lalu klik "Simpan ke Save Video".'; box.appendChild(d); return; }
  lib.forEach(it => {
    const d = document.createElement('div'); d.className = 'libitem' + (it.path === libSel ? ' sel' : ''); d.dataset.path = it.path;
    const v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; v.src = it.url + '#t=0.5';
    const t = document.createElement('div');
    const n = document.createElement('div'); n.className = 'nm'; n.textContent = it.name;
    const m = document.createElement('div'); m.className = 'mt'; m.textContent = fmtSize(it.size) + ' · ' + fmtDate(it.mtime);
    t.append(n, m); d.append(v, t);
    d.onclick = () => selectLib(it);
    d.oncontextmenu = (e) => { e.preventDefault(); selectLib(it); ctxItem = it; const c = $('#ctx'); c.classList.remove('hide'); c.style.left = Math.min(e.clientX, innerWidth - 230) + 'px'; c.style.top = Math.min(e.clientY, innerHeight - 200) + 'px'; };
    box.appendChild(d);
  });
}
// lepas file dari pemutar/thumbnail agar bisa diubah nama / dihapus di Windows
function releaseFile(p) {
  const pl = $('#libPlayer'); pl.pause(); pl.removeAttribute('src'); pl.load();
  document.querySelectorAll('.libitem').forEach(d => { if (d.dataset.path === p) { const v = d.querySelector('video'); v.removeAttribute('src'); v.load(); } });
  return new Promise(r => setTimeout(r, 300));
}
document.addEventListener('click', () => $('#ctx').classList.add('hide'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#ctx').classList.add('hide'); $('#renameModal').classList.add('hide'); } });
$('#ctx').addEventListener('click', async (e) => {
  const act = e.target.dataset.act, it = ctxItem; if (!act || !it) return;
  if (act === 'play') selectLib(it);
  else if (act === 'folder') api.showInFolder(it.path);
  else if (act === 'saveas') {
    const d = await api.saveAs(it.path, it.name);
    if (d) libMsg('Disalin ke: ' + d, 'ok');
  } else if (act === 'rename') {
    $('#renameInput').value = it.name.replace(/\.[^.]+$/, ''); $('#renameErr').textContent = '';
    $('#renameModal').classList.remove('hide'); $('#renameInput').focus(); $('#renameInput').select();
  } else if (act === 'delete') {
    await releaseFile(it.path);
    const r = await api.libDelete(it.path);
    if (r.ok) { if (libSel === it.path) libSel = null; libMsg('File dihapus permanen: ' + it.name, 'ok'); }
    else if (!r.cancelled) libMsg(r.error, 'err');
    await loadLib();
  }
});
async function doRename() {
  const it = ctxItem; if (!it) return;
  await releaseFile(it.path);
  const r = await api.libRename(it.path, $('#renameInput').value);
  if (!r.ok) { $('#renameErr').textContent = r.error; await loadLib(); return; }
  $('#renameModal').classList.add('hide');
  if (libSel === it.path) libSel = r.item.path;
  libMsg('Nama diubah menjadi: ' + r.item.name, 'ok');
  await loadLib();
}
$('#btnRenameOk').onclick = doRename;
$('#btnRenameCancel').onclick = () => { $('#renameModal').classList.add('hide'); loadLib(); };
$('#renameInput').addEventListener('keydown', e => { if (e.key === 'Enter') doRename(); });
$('#btnOpenLib').onclick = () => api.openLib();
$('#btnRefreshLib').onclick = () => loadLib();

// ---------- mulai ----------
buildBlocks(); syncLabels(); fitFrame(); refreshPreview(); refreshBg();
