// Dibuat dari main.js & translate.js versi Windows
const Search = (() => {
const fetch = (u, o) => nativeFetch(u, o);
const toEnglish = (() => {
// Penerjemah kata kunci pencarian Indonesia -> Inggris.
// 1) kamus bawaan (offline, cepat)  2) bila ada kata yang tidak dikenal: terjemahan online (MyMemory), jatuh ke kamus bila gagal.
const PHRASES = `hutan hujan=rainforest;air terjun=waterfall;matahari terbit=sunrise;matahari terbenam=sunset;gunung berapi=volcano;kupu kupu=butterfly;kupu-kupu=butterfly;
hujan deras=heavy rain;hujan lebat=heavy rain;langit malam=night sky;kota malam=city night;lampu kota=city lights;tahun baru=new year;hari raya=holiday celebration;
ulang tahun=birthday;sepak bola=soccer;bola basket=basketball;kereta api=train;kapal laut=ship;pesawat terbang=airplane;rumah sakit=hospital;
pasar malam=night market;jalan raya=highway;lalu lintas=traffic;bunga mawar=rose flower;sawah padi=rice field;kebun teh=tea plantation;
musik santai=chill music;musik sedih=sad music;musik semangat=energetic music;musik tenang=calm music;musik romantis=romantic music;musik horor=horror music;
musik latar=background music;musik tradisional=traditional music;suara alam=nature sounds;suara hujan=rain sound;suara ombak=ocean waves sound;
suara burung=birds sound;suara angin=wind sound;lagu sedih=sad song;lagu cinta=love song;patah hati=heartbreak;kerja keras=hard work;
ibu kota=capital city;anak anak=children;anak-anak=children;kehidupan sehari-hari=daily life;sehari hari=daily life;cerita horor=horror story;
film horor=horror film;pantai tropis=tropical beach;hutan pinus=pine forest;padang rumput=meadow;bunga matahari=sunflower`;
const WORDS = `hutan=forest;rimba=jungle;hujan=rain;gerimis=drizzle;badai=storm;petir=lightning;guntur=thunder;angin=wind;kabut=fog;embun=dew;salju=snow;es=ice;
gunung=mountain;bukit=hill;lembah=valley;pantai=beach;laut=ocean;samudra=ocean;ombak=waves;sungai=river;danau=lake;kolam=pond;air=water;banjir=flood;gempa=earthquake;
langit=sky;awan=clouds;matahari=sun;bulan=moon;bintang=stars;senja=sunset;fajar=sunrise;subuh=dawn;pagi=morning;siang=noon;sore=afternoon;malam=night;gelap=dark;terang=bright;
api=fire;asap=smoke;sawah=rice field;kebun=garden;taman=park;ladang=farm;bunga=flower;mawar=rose;pohon=tree;daun=leaves;rumput=grass;pasir=sand;batu=rock;tanah=soil;
desa=village;kota=city;jalan=road;jembatan=bridge;rumah=house;gedung=building;kamar=bedroom;dapur=kitchen;jendela=window;pintu=door;lampu=light;lilin=candle;cermin=mirror;
mobil=car;motor=motorcycle;sepeda=bicycle;kereta=train;pesawat=airplane;kapal=ship;perahu=boat;bus=bus;truk=truck;
hewan=animal;binatang=animal;kucing=cat;anjing=dog;burung=bird;ikan=fish;kuda=horse;sapi=cow;kambing=goat;ayam=chicken;bebek=duck;kelinci=rabbit;harimau=tiger;singa=lion;
gajah=elephant;monyet=monkey;ular=snake;kupu=butterfly;lebah=bee;serangga=insect;kura=turtle;paus=whale;lumba=dolphin;
orang=people;manusia=human;anak=child;bayi=baby;ibu=mother;ayah=father;bapak=father;keluarga=family;teman=friend;sahabat=friends;wanita=woman;perempuan=woman;pria=man;laki=man;remaja=teenager;kakek=grandfather;nenek=grandmother;
sedih=sad;bahagia=happy;senang=happy;gembira=joyful;marah=angry;takut=scary;seram=scary;menyeramkan=scary;horor=horror;misteri=mystery;mistis=mystical;angker=haunted;hantu=ghost;setan=demon;
romantis=romantic;cinta=love;sayang=love;rindu=longing;kangen=missing;tenang=calm;damai=peaceful;santai=relax;semangat=energetic;motivasi=motivation;inspirasi=inspiration;
lucu=funny;kocak=funny;ceria=cheerful;galau=melancholy;kesepian=lonely;sendiri=alone;menangis=crying;tertawa=laughing;tersenyum=smiling;kecewa=disappointed;rahasia=secret;
berjalan=walking;jalan-jalan=walking;berlari=running;lari=running;menari=dancing;tari=dance;bernyanyi=singing;menyanyi=singing;bermain=playing;bekerja=working;kerja=work;belajar=study;
memasak=cooking;masak=cooking;makan=eating;minum=drinking;tidur=sleeping;bangun=wake up;berdoa=praying;doa=prayer;berenang=swimming;memancing=fishing;mendaki=hiking;berkemah=camping;
kopi=coffee;teh=tea;makanan=food;buah=fruit;sayur=vegetable;roti=bread;nasi=rice;kue=cake;
sekolah=school;kantor=office;buku=book;guru=teacher;murid=student;siswa=student;kampus=university;teknologi=technology;komputer=computer;internet=internet;ponsel=smartphone;
uang=money;bisnis=business;usaha=business;sukses=success;kerja=work;olahraga=sports;sepakbola=soccer;
musik=music;lagu=song;nyanyian=singing;gitar=guitar;piano=piano;drum=drums;biola=violin;suling=flute;gamelan=gamelan;suara=sound;nada=melody;irama=rhythm;akustik=acoustic;klasik=classical;tradisional=traditional;
religi=religious;islami=islamic;masjid=mosque;gereja=church;ramadan=ramadan;lebaran=eid;natal=christmas;pernikahan=wedding;pengantin=bride;liburan=vacation;wisata=tourism;perjalanan=travel;petualangan=adventure;
pasar=market;toko=shop;sepi=quiet;ramai=crowded;macet=traffic jam;indah=beautiful;cantik=beautiful;keren=cool;bagus=beautiful;besar=big;kecil=small;tua=old;baru=new;lama=old;cepat=fast;lambat=slow;panas=hot;dingin=cold;
kuning=yellow;merah=red;biru=blue;hijau=green;putih=white;hitam=black;ungu=purple;emas=gold;
dunia=world;alam=nature;lingkungan=environment;sejarah=history;budaya=culture;perang=war;damai=peace;kemerdekaan=independence;indonesia=indonesia;
cerita=story;kisah=story;film=film;video=video;latar=background;pemandangan=landscape;suasana=atmosphere;kehidupan=life;hidup=life;kematian=death;kuburan=cemetery;pemakaman=funeral;
instrumental=instrumental;lofi=lofi;ambient=ambient;sinematik=cinematic;epik=epic;pelan=slow;lembut=soft;keras=loud;ceria=upbeat;
timelapse=timelapse;drone=drone;gerak=motion;lambat=slow;abstrak=abstract;partikel=particles;ledakan=explosion;konfeti=confetti;kembang=flower;fireworks=fireworks;petasan=fireworks`;
const DROP = new Set('yang di ke dari dan untuk dengan pada itu ini saat sedang sebuah suatu ada tanpa atau serta oleh para dalam akan telah sudah lagi sangat sekali banget aja saja yg dgn utk dlm hari'.split(' '));
const EXTRA_EN = new Set('nature calm piano rain forest ambient chill cinematic sad happy epic dark night sunset sunrise ocean beach city sky clouds mountain river guitar relax lofi music sound video background storm fire snow flower tree dog cat bird love horror mystery romantic funny'.split(' '));

const mapOf = (s) => { const m = new Map(); s.split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) m.set(p.slice(0, i).trim().toLowerCase(), p.slice(i + 1).trim()); }); return m; };
const PH = mapOf(PHRASES.replace(/\n/g, '')), WD = mapOf(WORDS.replace(/\n/g, ''));
const EN = new Set(EXTRA_EN); WD.forEach(v => v.split(' ').forEach(w => EN.add(w.toLowerCase())));

function translateOffline(q) {
  let s = ' ' + String(q).toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const out = []; let idHits = 0, enHits = 0; const unknown = [];
  // frasa dulu
  PH.forEach((v, k) => { if (s.includes(' ' + k + ' ')) { s = s.replace(' ' + k + ' ', ` \u0001${out.push(v) - 1}\u0001 `); idHits++; } });
  const parts = [];
  for (const tok of s.trim().split(' ')) {
    if (!tok) continue;
    const ph = tok.match(/^\u0001(\d+)\u0001$/);
    if (ph) { parts.push(out[Number(ph[1])]); continue; }
    if (DROP.has(tok)) { idHits++; continue; }
    if (WD.has(tok)) { parts.push(WD.get(tok)); idHits++; continue; }
    const alt = tok.replace(/-/g, ' ');
    if (WD.has(alt)) { parts.push(WD.get(alt)); idHits++; continue; }
    if (EN.has(tok)) { parts.push(tok); enHits++; continue; }
    parts.push(tok); unknown.push(tok);
  }
  const seen = new Set(), text = parts.join(' ').split(' ').filter(w => w && !seen.has(w) && seen.add(w)).join(' ');
  return { text, idHits, enHits, unknown };
}

async function translateOnline(q, ms = 4000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try {
    const u = new URL('https://api.mymemory.translated.net/get');
    u.searchParams.set('q', q); u.searchParams.set('langpair', 'id|en');
    const r = await fetch(u, { signal: ctl.signal, headers: { 'User-Agent': 'KontenStudio/1.0' } });
    if (!r.ok) return null;
    const j = await r.json();
    const txt = j && j.responseData && j.responseData.translatedText;
    if (!txt || /MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(txt) || Number(j.responseStatus) !== 200) return null;
    return String(txt).replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  } catch (e) { return null; } finally { clearTimeout(t); }
}

// -> { q: kata kunci Inggris, how: 'asli' | 'kamus' | 'online', changed: bool }
async function toEnglish(q) {
  q = String(q || '').trim();
  if (!q) return { q, how: 'asli', changed: false };
  const off = translateOffline(q);
  let res = { q: off.text || q, how: 'kamus' };
  if (off.unknown.length && (off.idHits > 0 || off.enHits === 0)) {
    const on = await translateOnline(q);
    if (on) res = { q: on, how: 'online' };
  }
  res.changed = res.q.toLowerCase() !== q.toLowerCase();
  if (!res.changed) res.how = 'asli';
  return res;
}
return { toEnglish, translateOffline, translateOnline };

})().toEnglish;
const S = {};
async function getJSON(url, headers) {
  const r = await fetch(url, { headers: { 'User-Agent': 'KontenStudio/1.0', ...(headers || {}) } });
  if (r.status === 401 || r.status === 403) throw new Error('API key ditolak (' + r.status + '). Periksa API key di menu ⚙.');
  if (r.status === 429) throw new Error('Terlalu banyak permintaan. Coba lagi sebentar lagi.');
  if (!r.ok) throw new Error('Server membalas ' + r.status);
  return r.json();
}

async function searchPexels(q, key, orientation) {
  if (!key) throw new Error('Isi API key Pexels dulu di menu ⚙ (gratis di pexels.com/api).');
  const u = new URL('https://api.pexels.com/videos/search');
  u.searchParams.set('query', q); u.searchParams.set('per_page', '24');
  if (orientation) u.searchParams.set('orientation', orientation);
  const j = await getJSON(u, { Authorization: key });
  return (j.videos || []).map(v => {
    const files = (v.video_files || []).filter(f => f.file_type === 'video/mp4' && f.width && f.height);
    if (!files.length) return null;
    const big = files.filter(f => Math.max(f.width, f.height) <= 1920).sort((a, b) => b.width * b.height - a.width * a.height)[0]
      || files.sort((a, b) => a.width * a.height - b.width * b.height)[0];
    const small = files.filter(f => Math.min(f.width, f.height) >= 360).sort((a, b) => a.width * a.height - b.width * b.height)[0] || big;
    return { id: 'pexels-' + v.id, title: 'Pexels · ' + ((v.user && v.user.name) || ''), thumb: v.image, duration: v.duration, url: big.link, previewUrl: small.link, credit: 'Video: ' + ((v.user && v.user.name) || '?') + ' / Pexels' };
  }).filter(Boolean);
}

async function searchPixabay(q, key) {
  if (!key) throw new Error('Isi API key Pixabay dulu di menu ⚙ (gratis di pixabay.com/api/docs).');
  const u = new URL('https://pixabay.com/api/videos/');
  u.searchParams.set('key', key); u.searchParams.set('q', q); u.searchParams.set('per_page', '24');
  const j = await getJSON(u);
  return (j.hits || []).map(h => {
    const v = h.videos || {};
    const big = (v.large && v.large.url) ? v.large : (v.medium && v.medium.url) ? v.medium : v.small;
    const small = (v.medium && v.medium.url) ? v.medium : (v.small && v.small.url) ? v.small : v.tiny;
    if (!big || !big.url) return null;
    return { id: 'pixabay-' + h.id, title: 'Pixabay · ' + (h.user || ''), thumb: `https://i.vimeocdn.com/video/${h.picture_id}_640x360.jpg`, duration: h.duration, url: big.url, previewUrl: (small && small.url) || big.url, credit: 'Video: ' + (h.user || '?') + ' / Pixabay' };
  }).filter(Boolean);
}

// ---- sumber tanpa API key ----
const stripHtml = (v) => String((v && v.value) || '').replace(/<[^>]*>/g, '').trim();

async function commonsSearch(q, kind) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  const p = { action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '24',
    gsrsearch: `filetype:${kind} ${q}`, prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '480' };
  Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
  const j = await getJSON(u);
  const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return pages.map(pg => {
    const ii = pg.imageinfo && pg.imageinfo[0];
    if (!ii || !ii.url) return null;
    const md = ii.extmetadata || {};
    return {
      id: 'wm-' + pg.pageid, title: pg.title.replace(/^File:/, '').replace(/\.[^.]+$/, ''),
      creator: stripHtml(md.Artist) || '?', license: stripHtml(md.LicenseShortName) || '?',
      duration: ii.duration || null, url: ii.url, thumb: ii.thumburl || '', page: ii.descriptionurl,
    };
  }).filter(Boolean);
}

async function openverseSearch(q, kind) {
  const u = new URL('https://api.openverse.org/v1/' + kind + '/');
  u.searchParams.set('q', q); u.searchParams.set('page_size', '24');
  const j = await getJSON(u);
  return (j.results || []).filter(r => r.url).map(r => ({
    id: 'ov-' + r.id, title: r.title || '(tanpa judul)', creator: r.creator || '?',
    license: (/^(cc|pdm)/i.test(r.license || '') ? '' : 'CC ') + String(r.license || '').toUpperCase() + (r.license_version ? ' ' + r.license_version : ''),
    duration: r.duration ? r.duration / 1000 : null, url: r.url, thumb: r.thumbnail || r.url, page: r.foreign_landing_url,
  }));
}

async function freesoundSearch(q, key) {
  if (!key) throw new Error('Isi API key Freesound dulu di menu ⚙ (gratis di freesound.org/apiv2/apply).');
  const u = new URL('https://freesound.org/apiv2/search/text/');
  u.searchParams.set('query', q); u.searchParams.set('page_size', '20'); u.searchParams.set('token', key);
  u.searchParams.set('fields', 'id,name,username,duration,license,previews');
  const j = await getJSON(u);
  return (j.results || []).map(r => ({
    id: 'fs-' + r.id, title: r.name, creator: r.username, duration: r.duration,
    url: r.previews && (r.previews['preview-hq-mp3'] || r.previews['preview-lq-mp3']),
    license: String(r.license || '').split('/').slice(-3, -1).join(' ').toUpperCase() || 'Freesound',
  })).filter(r => r.url);
}

async function jamendoSearch(q, key, instrumental) {
  if (!key) throw new Error('Isi Client ID Jamendo dulu di menu ⚙ (gratis di devportal.jamendo.com).');
  const u = new URL('https://api.jamendo.com/v3.0/tracks/');
  u.searchParams.set('client_id', key); u.searchParams.set('format', 'json'); u.searchParams.set('limit', '24');
  u.searchParams.set('audioformat', 'mp32'); u.searchParams.set('include', 'musicinfo');
  if (q) u.searchParams.set('search', q); else u.searchParams.set('order', 'popularity_week');
  if (instrumental) u.searchParams.set('vocalinstrumental', 'instrumental');
  const j = await getJSON(u);
  if (j.headers && j.headers.status === 'failed') throw new Error('Jamendo: ' + (j.headers.error_message || 'permintaan gagal'));
  return (j.results || []).filter(r => r.audio).map(r => {
    const m = String(r.license_ccurl || '').match(/licenses\/([a-z-]+)\/([\d.]+)/i);
    return { id: 'jm-' + r.id, title: r.name, creator: r.artist_name, duration: r.duration, url: r.audio,
      license: m ? ('CC ' + m[1].toUpperCase() + ' ' + m[2]) : 'Jamendo' };
  });
}

S['search-video'] = (async (o) => {
  try {
    const q0 = (o.query || '').trim();
    if (!q0) throw new Error('Ketik kata kunci dulu.');
    const tr = await toEnglish(q0);          // kata Indonesia -> Inggris
    const q = tr.q;
    let items;
    if (o.provider === 'pixabay') items = await searchPixabay(q, o.key);
    else if (o.provider === 'pexels') items = await searchPexels(q, o.key, o.orientation);
    else if (o.provider === 'openverse') {
      items = (await openverseSearch(q, 'images')).map(r => ({
        id: r.id, title: 'Gambar · ' + r.title, thumb: r.thumb, duration: 0, isImage: true, url: r.url, previewUrl: r.url,
        credit: `${r.title} — ${r.creator} (${r.license}) / Openverse`,
      }));
    } else {
      // Wikimedia punya konten berbahasa Indonesia juga: cari dengan kata asli dan terjemahannya, lalu gabung
      const lists = await Promise.all([commonsSearch(q, 'video'), tr.changed ? commonsSearch(q0, 'video').catch(() => []) : []]);
      const seen = new Set();
      items = lists.flat().filter(r => !seen.has(r.id) && seen.add(r.id)).map(r => ({
        id: r.id, title: r.title, thumb: r.thumb, duration: r.duration, url: r.url, previewUrl: r.url,
        credit: `${r.title} — ${r.creator} (${r.license}) / Wikimedia Commons`,
      }));
    }
    return { ok: true, items, usedQuery: tr.q, changed: tr.changed, how: tr.how };
  } catch (e) { return { ok: false, error: e.message }; }
});

S['search-audio'] = (async (o) => {
  try {
    const prov = o.provider || 'all';
    const q0 = (o.query || '').trim();
    if (!q0 && prov !== 'jamendo') throw new Error('Ketik kata kunci dulu.');
    const tr = q0 ? await toEnglish(q0) : { q: '', changed: false, how: 'asli' };   // kata Indonesia -> Inggris
    let q = tr.q;
    const instr = !!o.instrumental;
    if (instr && q && prov !== 'jamendo' && !/instrument/i.test(q)) q += ' instrumental';
    let items = [], errs = [];
    const jobs = [];
    if (prov === 'all' || prov === 'openverse') jobs.push(['Openverse', openverseSearch(q, 'audio')]);
    if (prov === 'all' || prov === 'wikimedia') jobs.push(['Wikimedia', Promise.all([commonsSearch(q, 'audio'), tr.changed ? commonsSearch(q0, 'audio').catch(() => []) : []]).then(l => { const seen = new Set(); return l.flat().filter(r => !seen.has(r.id) && seen.add(r.id)); })]);
    if (prov === 'freesound') jobs.push(['Freesound', freesoundSearch(q, o.key)]);
    if (prov === 'jamendo') jobs.push(['Jamendo', jamendoSearch(q, o.key, instr)]);
    const res = await Promise.allSettled(jobs.map(j => j[1]));
    res.forEach((r, i) => {
      if (r.status === 'fulfilled') items = items.concat(r.value);
      else errs.push(jobs[i][0] + ': ' + r.reason.message);
    });
    if (!items.length && errs.length) throw new Error(errs.join(' | '));
    return { ok: true, items, note: errs.length ? errs.join(' | ') : '', usedQuery: tr.q, changed: tr.changed, how: tr.how };
  } catch (e) { return { ok: false, error: e.message }; }
});

return S;
})();
