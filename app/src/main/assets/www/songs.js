// Daftar lagu di HP: dengarkan dulu, baru pilih
(() => {
  const old = document.querySelector('#btnPickAudio');
  const btn = document.createElement('button'); btn.textContent = '🎵 Dengar & pilih lagu di HP'; btn.style.width = '100%';
  const find = document.createElement('input'); find.placeholder = 'Cari nama lagu…'; find.className = 'hide'; find.style.width = '100%';
  const box = document.createElement('div'); box.className = 'list-res'; box.style.cssText = 'max-height:55vh;overflow:auto';
  const player = new Audio(); let playing = null, songs = [];
  const stop = () => { player.pause(); if (playing) playing.textContent = '▶ Dengar'; playing = null; };
  const close = () => { stop(); box.innerHTML = ''; find.className = 'hide'; };
  player.onended = stop;
  document.addEventListener('play', stop, true);
  function show() {
    stop(); box.innerHTML = '';
    const q = find.value.toLowerCase();
    const found = songs.filter(s => s.name.toLowerCase().includes(q));
    if (!found.length) box.textContent = 'Tidak ada lagu.';
    found.slice(0, 200).forEach(s => {
      const d = document.createElement('div'); d.className = 'item';
      const t = document.createElement('div'); t.className = 't'; t.textContent = s.name;
      const p = document.createElement('button'); p.textContent = '▶ Dengar';
      p.onclick = () => {
        const same = playing === p; stop(); if (same) return;
        playing = p; p.textContent = '⏸ Berhenti'; player.src = s.url;
        player.play().catch(() => { stop(); alert('Lagu ini tidak bisa diputar.'); });
      };
      const u = document.createElement('button'); u.textContent = 'Pakai'; u.style.marginLeft = '8px';
      u.onclick = () => { close(); setAudio({ kind: 'file', value: s.path, label: s.name }, s.url); };
      d.append(t, p, u); box.appendChild(d);
    });
  }
  btn.onclick = async () => {
    if (box.childNodes.length) return close();
    box.textContent = 'Memuat daftar lagu…';
    try { songs = await call('songs'); find.className = ''; show(); }
    catch (e) { box.textContent = e.message; }
  };
  find.oninput = show;
  old.before(btn, find, box);
  old.textContent = '📁 Pilih file lain';
})();
