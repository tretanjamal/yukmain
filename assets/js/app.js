/* =====================================================================
   Portal Game Edukasi — logika halaman publik
   Bergantung pada: config.js (CONFIG). Panel admin ada di admin.js.
   Ditulis tanpa ?. dan ?? agar tetap jalan di browser lama.
   ===================================================================== */
'use strict';

/* ================= UTILITAS ================= */
const $ = id => document.getElementById(id);
const API_URL = CONFIG.API_URL;
let ADMIN_TOKEN = '';
const KUNCI = {
  games: 'eduplay_games_data_v2', fav: 'eduplay_fav', recent: 'eduplay_recent', nama: 'eduplay_nama',
  tema: 'eduplay_tema', suara: 'eduplay_sound', kelas: 'eduplay_kelas', pengumuman: 'eduplay_pengumuman_tutup', pernah: 'eduplay_pernah'
};
const baca = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const amanUrl = u => { const t = String(u || '').trim(); return /^(https?:\/\/|data:image\/)/i.test(t) ? t : ''; };
const fmt = n => Number(n || 0).toLocaleString('id-ID');
const PH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EEF0FF"/><stop offset="1" stop-color="#FFF4DC"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><path d="M290 140v80l64-40z" fill="#4F46E5" opacity=".35"/></svg>');
const imgErr = 'onerror="this.onerror=null;this.src=PH"';
const WARNA_AV = ['#4F46E5', '#0E9F9A', '#EA6A12', '#E11D48', '#7C3AED', '#16A34A', '#0284C7', '#CA8A04'];
function avatar(n) {
  const s = String(n || '?').trim(); let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return { huruf: (s.charAt(0) || '?').toUpperCase(), warna: WARNA_AV[h % WARNA_AV.length] };
}

/* ================= IKON SVG ================= */
const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1.5l3-3a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.1-.5l-3 3a5 5 0 0 0 7.1 7.1l1.2-1.2"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20.5h.01M17.5 17.5H21V21h-3.5z"/>',
  moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  vol: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.5 9.5 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
  expand: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M3 10.5 12 3.5l9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  chat: '<path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.9A8.5 8.5 0 1 1 21 12z"/>',
  video: '<rect x="2.5" y="6" width="13.5" height="12" rx="2"/><path d="m16 10.5 5.5-3v9l-5.5-3z"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>',
  reply: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 5 5v6"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  send: '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.7.3-1.2.9-1.2 1.6v.5M12 17h.01"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  users: '<path d="M15.5 20v-1.4a3.6 3.6 0 0 0-3.6-3.6H7.1a3.6 3.6 0 0 0-3.6 3.6V20"/><circle cx="9.5" cy="8" r="3.5"/><path d="M20.5 20v-1.4a3.6 3.6 0 0 0-2.7-3.5M15 4.6a3.5 3.5 0 0 1 0 6.8"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.8l2.5 1.6M9.5 2.5h5"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 6H5.2a2.3 2.3 0 0 0 2.6 4.4M16 6h2.8a2.3 2.3 0 0 1-2.6 4.4M12 13.5v3.5M8.5 20.5h7M10 17h4"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.2" fill="currentColor" stroke="none"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.8h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.2h4.2"/>',
  minus: '<path d="M5 12h14"/>',
  crown: '<path d="M3.5 8.5 8 12l4-6.5 4 6.5 4.5-3.5-1.8 10H5.3z" fill="currentColor" stroke-linejoin="round"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10.5 9.4 4.4 2.6-4.4 2.6z" fill="currentColor"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5S9.7 5.9 12 3.5z"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.6 13.4 7.2 21l4.8-2.6 4.8 2.6-1.4-7.6"/>',
  wa: '<path class="ic-fill" d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.9 9.9 0 1 1 12 21.8zm8.4-18.3A11.8 11.8 0 0 0 .2 11.9c0 2.1.5 4.1 1.6 5.9L.1 24l6.3-1.7a11.9 11.9 0 0 0 5.7 1.4c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.5-8.4z"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const pasangIkon = (root) => (root || document).querySelectorAll('[data-ic]').forEach(el => { el.outerHTML = ic(el.dataset.ic); });

/* ================= DATA REFERENSI ================= */
const KATEGORI = [{ n: 'Gim Edukasi', i: '🎮', c: 'k-gim' }, { n: 'MPI', i: '📚', c: 'k-mpi' }, { n: 'Lab Maya', i: '🧪', c: 'k-lab' }];
const FASE = [
  { k: 'Fase Fondasi', j: 'PAUD / TK', s: 'PAUD', i: '🧸' },
  { k: 'Fase A', j: 'SD Kelas 1–2', s: 'SD 1–2', i: '🌱' },
  { k: 'Fase B', j: 'SD Kelas 3–4', s: 'SD 3–4', i: '🌿' },
  { k: 'Fase C', j: 'SD Kelas 5–6', s: 'SD 5–6', i: '🌳' },
  { k: 'Fase D', j: 'SMP Kelas 7–9', s: 'SMP', i: '🎒' },
  { k: 'Fase E', j: 'SMA Kelas 10', s: 'SMA 10', i: '🎓' },
  { k: 'Fase F', j: 'SMA Kelas 11–12', s: 'SMA 11–12', i: '🏅' },
  { k: 'Umum', j: 'Semua jenjang', s: 'Semua jenjang', i: '🌈' }
];
const ALIAS_MAPEL = {
  'ipa': 'IPA', 'ipas': 'IPAS', 'ips': 'IPS', 'pai': 'PAI', 'pjok': 'PJOK', 'tik': 'Informatika', 'ipa / sains': 'IPA',
  'pkn': 'Pendidikan Pancasila', 'ppkn': 'Pendidikan Pancasila', 'pendidikan pancasila': 'Pendidikan Pancasila',
  'b. inggris': 'Bahasa Inggris', 'bhs inggris': 'Bahasa Inggris', 'b. indonesia': 'Bahasa Indonesia', 'bhs indonesia': 'Bahasa Indonesia'
};
const normSumber = x => String(x || '').toLowerCase() === 'kontributor' ? 'kontributor' : 'kurator';
const normKat = k => (KATEGORI.find(x => x.n.toLowerCase() === String(k || '').trim().toLowerCase()) || KATEGORI[0]).n;
const katInfo = k => KATEGORI.find(x => x.n === normKat(k));
// Kolom "fase" di spreadsheet boleh ditulis longgar: "Fase A", "A", "fase b", "Fondasi", "PAUD", "TK", "kelas 3", "SD 5-6", "SMP", "SMA 10", "Semua".
const ALIAS_FASE = { fondasi: 'Fase Fondasi', paud: 'Fase Fondasi', tk: 'Fase Fondasi', ra: 'Fase Fondasi', kb: 'Fase Fondasi',
  a: 'Fase A', b: 'Fase B', c: 'Fase C', d: 'Fase D', e: 'Fase E', f: 'Fase F', smp: 'Fase D', mts: 'Fase D', semua: 'Umum', 'semua jenjang': 'Umum' };
function normFase(f) {
  let s = String(f || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const pas = FASE.find(x => x.k.toLowerCase() === s); if (pas) return pas.k;
  s = s.replace(/^fase\s*/, '');
  if (ALIAS_FASE[s]) return ALIAS_FASE[s];
  if (/^(smp|mts)/.test(s)) return 'Fase D';
  const n = +((s.match(/(?:kelas|kls|sd|mi|sma|smk|ma)\s*(\d{1,2})/) || [])[1] || 0);
  if (n >= 1 && n <= 12) return n <= 2 ? 'Fase A' : n <= 4 ? 'Fase B' : n <= 6 ? 'Fase C' : n <= 9 ? 'Fase D' : n === 10 ? 'Fase E' : 'Fase F';
  return 'Umum';
}
const faseInfo = f => FASE.find(x => x.k === normFase(f));
function normMapel(m) {
  const t = String(m || '').trim().replace(/\s+/g, ' ');
  if (!t) return 'Umum';
  const a = ALIAS_MAPEL[t.toLowerCase()];
  if (a) return a;
  return t === t.toLowerCase() ? t.replace(/(^|\s)(\S)/g, (_, s, c) => s + c.toUpperCase()) : t;
}
const isBaru = g => g.waktu && (Date.now() - g.waktu) < 14 * 864e5;
function normalGame(g) {
  return Object.assign({}, g, {
    id: String(g.id || ''), judul: String(g.judul || 'Tanpa judul'), creator: String(g.creator || '-'), sekolah: String(g.sekolah || ''),
    kategori: normKat(g.kategori), sumber: normSumber(g.sumber), fase: normFase(g.fase), mapel: normMapel(g.mapel),
    waktu: Number(g.waktu) || 0, clicks: Number(g.clicks) || 0, sorot: g.sorot === true || String(g.sorot).toLowerCase() === 'true',
    sembunyi: g.sembunyi === true || String(g.sembunyi).toLowerCase() === 'true'
  });
}

/* ================= ALAMAT PENDEK GAME: yukmain.id/judul-game =================
   Aturan ini juga dibaca oleh tools/buat-halaman-game.mjs (halaman per game untuk Google & WhatsApp).
   Jangan ubah nama/bentuk fungsi slugDasar & buatPetaSlug tanpa memeriksa skrip itu. */
const SLUG_CADANGAN = ['assets', 'backend', 'tools', 'index', '404', 'sitemap', 'robots', 'manifest', 'sw', 'api', 'admin', 'paket', 'game', 'g'];
function slugDasar(t) {
  let s = String(t || '');
  if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.toLowerCase().replace(/&/g, ' dan ').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return s || 'game';
}
function buatPetaSlug(list) {
  const peta = {}, dipakai = {};
  list.slice().sort((x, y) => (x.waktu - y.waktu) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)).forEach(g => {
    let s = slugDasar(g.judul); if (SLUG_CADANGAN.indexOf(s) !== -1) s += '-game';
    let u = s, n = 2; while (dipakai[u]) u = s + '-' + n++;
    dipakai[u] = 1; peta[g.id] = u;
  });
  return peta;
}
let petaSlugSumber = null, petaSlugIsi = {};
function petaSlug() { if (petaSlugSumber !== GAMES) { petaSlugSumber = GAMES; petaSlugIsi = buatPetaSlug(GAMES.filter(g => g.id && !g.sembunyi)); } return petaSlugIsi; }
function idDariSlug(s) { const p = petaSlug(), k = String(s || '').toLowerCase(); return Object.keys(p).find(id => p[id] === k) || ''; }

/* ================= SAMPUL OTOMATIS =================
   Game tanpa gambar (atau gambarnya gagal dimuat) mendapat sampul berwarna
   sesuai kategori, berisi emoji & judulnya. */
const WARNA_SAMPUL = { 'k-gim': ['#4F46E5', '#7C3AED'], 'k-mpi': ['#0E9F9A', '#0369A1'], 'k-lab': ['#EA6A12', '#D97706'] };
const escXml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
function sampulCadangan(id) {
  const g = cariGame(id) || {}, k = katInfo(g.kategori), w = WARNA_SAMPUL[k.c] || WARNA_SAMPUL['k-gim'];
  const baris = []; let cur = '';
  String(g.judul || 'Game Edukasi').split(/\s+/).forEach(x => {
    if (cur && (cur + ' ' + x).length > 18) { baris.push(cur); cur = x; } else cur = (cur ? cur + ' ' : '') + x;
  });
  if (cur) baris.push(cur);
  if (baris.length > 3) { baris.length = 3; baris[2] = baris[2].slice(0, 16) + '…'; }
  const y0 = 232 - (baris.length - 1) * 26;
  const teks = baris.map((b, i) => `<text x='40' y='${y0 + i * 52}' font-family='Segoe UI,Roboto,Helvetica,Arial,sans-serif' font-size='44' font-weight='800' fill='#fff'>${escXml(b)}</text>`).join('');
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${w[0]}'/><stop offset='1' stop-color='${w[1]}'/></linearGradient></defs><rect width='640' height='360' fill='url(#g)'/><circle cx='590' cy='30' r='160' fill='#fff' opacity='.09'/><circle cx='30' cy='370' r='120' fill='#fff' opacity='.07'/><text x='40' y='104' font-size='66'>${k.i}</text>${teks}</svg>`);
}
const sampul = g => { const u = amanUrl(g.thumbnail); return u && u.indexOf('data:') !== 0 ? u : sampulCadangan(g.id); };
const imgErrG = id => `data-g="${esc(id)}" onerror="this.onerror=null;this.src=sampulCadangan(this.dataset.g)"`;

/* ================= STATE ================= */
let GAMES = [], KOMENTAR = [], GALERI = [];
let SETTINGS = {
  nama_pengembang: 'Jamaluddin (Tretan Jamal)', bio_pengembang: 'Guru & pengembang media pembelajaran interaktif.',
  foto_pengembang: '', link_saweria: 'https://saweria.co', sosmed_instagram: '', sosmed_youtube: '', sosmed_portofolio: '',
  adsense_code: '', total_pengunjung: 0, pengunjung_unik: 0, pengumuman: '', wa_admin: '', qris_gambar: '',
  unggulan_label: '', unggulan_judul: '', unggulan_deskripsi: '', unggulan_link: '', unggulan_tombol: '',
  peran_pengembang: '', hakcipta_gambar: '', hakcipta_sejak: '', hakcipta_teks: '', hakcipta_daftar: ''
};
const S = { kategori: 'Semua', fase: 'Semua', mapel: 'Semua', sort: 'populer', q: '', fav: false, paket: null };
// Paket Kelas: ?paket=id1,id2,…&judul=… → hanya game pilihan guru yang tampil.
const MAKS_PAKET = 20;
S.paket = (() => {
  try {
    const p = new URLSearchParams(location.search), raw = p.get('paket'); if (!raw) return null;
    const ids = raw.split(',').map(x => x.trim()).filter(Boolean).slice(0, MAKS_PAKET);
    return ids.length ? { ids, judul: String(p.get('judul') || '').trim().slice(0, 60) } : null;
  } catch (e) { return null; }
})();
const tampil = { kurator: CONFIG.PER_HALAMAN, kontributor: CONFIG.PER_HALAMAN };
let FAV = new Set(baca(KUNCI.fav, [])), RECENT = baca(KUNCI.recent, []);
const terlihat = () => GAMES.filter(g => !g.sembunyi);
const cariGame = id => GAMES.find(x => x.id === id);
function simpanCache() {
  // Hanya game tayang yang disimpan di perangkat; kontak pengaju tidak pernah disimpan.
  simpan(KUNCI.games, terlihat().map(g => { const c = Object.assign({}, g); delete c.kontak; delete c.status; return c; }));
}

/* ================= SUARA ================= */
const SoundEffects = (() => {
  let c = null, a = localStorage.getItem(KUNCI.suara) !== 'mati';
  function siap() { if (!c) c = new (window.AudioContext || window.webkitAudioContext)(); if (c.state === 'suspended') c.resume(); }
  function nada(f, d, t, v) {
    if (!a) return;
    try {
      siap(); const o = c.createOscillator(), g = c.createGain();
      o.type = t || 'sine'; o.frequency.setValueAtTime(f, c.currentTime);
      g.gain.setValueAtTime(v || 0.12, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + d);
    } catch (e) {}
  }
  return {
    get isAktif() { return a; },
    toggle() { a = !a; localStorage.setItem(KUNCI.suara, a ? 'nyala' : 'mati'); if (a) nada(587.33, 0.12, 'triangle'); return a; },
    klik: () => nada(440, 0.06, 'triangle', 0.08),
    sukses: () => { nada(523.25, 0.1); setTimeout(() => nada(659.25, 0.1), 90); setTimeout(() => nada(783.99, 0.2, 'sine', 0.14), 180); },
    error: () => { nada(220, 0.15, 'sawtooth', 0.1); setTimeout(() => nada(180, 0.2, 'sawtooth', 0.1), 100); },
    bukaGame: () => { nada(330, 0.08); setTimeout(() => nada(660, 0.18, 'triangle', 0.16), 80); }
  };
})();

/* ================= API ================= */
// POST memakai text/plain agar tidak memicu preflight CORS (Apps Script tidak menangani OPTIONS).
async function kirimApi(p) {
  if (!API_URL) return null;
  try {
    const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(ADMIN_TOKEN ? Object.assign({}, p, { token: ADMIN_TOKEN }) : p) });
    return await r.json();
  } catch (e) { return null; }
}

async function initData() {
  try { localStorage.removeItem('eduplay_games_data_v1'); } catch (e) {}
  const cache = baca(KUNCI.games, null);
  if (Array.isArray(cache) && cache.length) { GAMES = cache.map(normalGame); renderSemua(); Pemuat.selesai(terlihat().length); }
  if (!sessionStorage.getItem('eduplay_visited')) {
    sessionStorage.setItem('eduplay_visited', '1');
    kirimApi({ action: 'visit', unik: !localStorage.getItem(KUNCI.pernah) });   // unik = pertama kali dari perangkat ini
    try { localStorage.setItem(KUNCI.pernah, '1'); } catch (e) {}
  }
  try {
    const r = await fetch(API_URL), j = await r.json();
    if (!j || !j.ok) throw new Error('respons tidak valid');
    if (Array.isArray(j.data)) {
      // Jika admin sudah login (memuat daftar lengkap), jangan timpa data admin.
      if (!window.ADMIN_DATA_LENGKAP) GAMES = j.data.map(normalGame).filter(g => g.id);
      simpanCache();
    }
    if (Array.isArray(j.komentar)) KOMENTAR = j.komentar;
    if (Array.isArray(j.galeri)) GALERI = j.galeri;
    if (j.online) $('statOnlineUsers').textContent = $('statOnline').textContent = fmt(j.online);
    if (j.settings) SETTINGS = Object.assign(SETTINGS, j.settings);
  } catch (e) {
    console.warn('Memakai data tersimpan di perangkat:', e);
    if (!GAMES.length) { tampilkanToast('Tidak bisa memuat data. Periksa koneksi internet lalu muat ulang.'); Pemuat.gagal(); }
  }
  window.DATA_SIAP = true;
  pasangDataPengaturan(); renderSemua(); renderObrolan(); renderGaleri();
  Pemuat.selesai(terlihat().length);
}

const SOSMED = [['sosmed_instagram', 'instagram', 'Instagram', 'ig'], ['sosmed_youtube', 'youtube', 'YouTube', 'yt'], ['sosmed_portofolio', 'globe', 'Portofolio', 'web']];
const htmlSosmed = () => SOSMED.filter(x => amanUrl(SETTINGS[x[0]])).map(x =>
  `<a class="sosmed-btn ${x[3]}" href="${esc(amanUrl(SETTINGS[x[0]]))}" target="_blank" rel="noopener noreferrer">${ic(x[1])}<span>${x[2]}</span></a>`).join('');
const FOTO_STOK_LAMA = /photo-1534528741775-53994a69daeb/;   // foto contoh bawaan kode lama, bukan foto pengembang
function inisial(nama) {
  const panggilan = String(nama || '').match(/\(([^)]+)\)/);          // "Jamaluddin (Tretan Jamal)" → "TJ"
  const k = String(panggilan ? panggilan[1] : nama || '').replace(/[()]/g, ' ').trim().split(/\s+/).filter(Boolean);
  return ((k[0] || '?').charAt(0) + (k.length > 1 ? k[k.length - 1].charAt(0) : '')).toUpperCase();
}
function pasangDataPengaturan() {
  $('statTotalPengunjung').textContent = fmt(SETTINGS.total_pengunjung);
  $('devNama').textContent = SETTINGS.nama_pengembang || '';
  $('namaDevFooter').textContent = SETTINGS.nama_pengembang || '';
  $('devPeran').textContent = String(SETTINGS.peran_pengembang || '').trim() || 'Guru · Kreator Game Edukasi';
  $('devBio').textContent = SETTINGS.bio_pengembang || '';
  // Foto pengembang; tanpa foto asli → inisial bergradasi
  let foto = amanUrl(SETTINGS.foto_pengembang); if (FOTO_STOK_LAMA.test(foto)) foto = '';
  const df = $('devFoto'), di = $('devInisial');
  di.textContent = inisial(SETTINGS.nama_pengembang);
  df.onerror = () => { df.hidden = true; di.hidden = false; };
  df.hidden = !foto; di.hidden = !!foto; if (foto) df.src = foto;
  // Media sosial (Tentang, Apresiasi, footer)
  const sos = htmlSosmed();
  $('wadahSosmedDev').innerHTML = $('apresiasiSosmed').innerHTML = $('footerSosmed').innerHTML = sos;
  $('apresiasiSosmedLabel').hidden = !sos;
  // Apresiasi: QRIS + Saweria
  const saw = amanUrl(SETTINGS.link_saweria), qris = amanUrl(SETTINGS.qris_gambar);
  $('devModalSaweriaBtn').hidden = !saw; if (saw) $('devModalSaweriaBtn').href = saw;
  $('qrisBox').hidden = !qris; if (qris) $('qrisImg').src = qris;
  $('modalApresiasi').classList.toggle('tanpa-qris', !qris);
  $('apresiasiPetunjuk').textContent = qris ? 'Pindai kode QRIS dengan aplikasi pembayaran apa pun, nominal bebas.' : (saw ? 'Dukungan bisa dikirim lewat tombol di bawah ini.' : 'Dukungan terbaik: pakai, bagikan, dan beri masukan untuk karya-karyanya.');
  // Hak cipta & karya (opsional)
  const hcGbr = amanUrl(SETTINGS.hakcipta_gambar), hcTeks = String(SETTINGS.hakcipta_teks || '').trim();
  const hcDaftar = String(SETTINGS.hakcipta_daftar || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  $('devHakCipta').hidden = !(hcGbr || hcTeks || hcDaftar.length);
  $('hcKiri').hidden = !hcGbr; if (hcGbr) $('hcImg').src = hcGbr;
  $('modalHakCipta').classList.toggle('tanpa-gambar', !hcGbr);
  $('hcSejakBox').hidden = !String(SETTINGS.hakcipta_sejak || '').trim(); $('hcSejak').textContent = String(SETTINGS.hakcipta_sejak || '').trim();
  $('hcTeks').textContent = hcTeks; $('hcDaftar').innerHTML = hcDaftar.map(x => `<li>${esc(x)}</li>`).join('');
  if (SETTINGS.adsense_code && String(SETTINGS.adsense_code).trim()) { const w = $('wadahAdsense'); w.innerHTML = SETTINGS.adsense_code; w.hidden = false; }
  $('statPengunjungUnik').textContent = fmt(SETTINGS.pengunjung_unik);
  AngkaFooter.set('footerPengunjung', SETTINGS.total_pengunjung);
  $('devWA').hidden = !(typeof nomorWA === 'function' && nomorWA(SETTINGS.wa_admin));
  renderPengumuman(); renderUnggulan();
}
function renderUnggulan() {
  const judul = String(SETTINGS.unggulan_judul || '').trim(), link = amanUrl(SETTINGS.unggulan_link);
  $('unggulan').hidden = !judul;
  if (!judul) return;
  $('unggulanLabel').textContent = String(SETTINGS.unggulan_label || '').trim() || '⭐ Program unggulan';
  $('unggulanJudul').textContent = judul;
  $('unggulanDesk').textContent = String(SETTINGS.unggulan_deskripsi || '').trim();
  $('unggulanTombol').hidden = !link;
  if (link) { $('unggulanTombol').href = link; $('unggulanTombol').textContent = String(SETTINGS.unggulan_tombol || '').trim() || 'Mulai sekarang'; }
}
function renderPengumuman() {
  const t = String(SETTINGS.pengumuman || '').trim();
  if (!t || localStorage.getItem(KUNCI.pengumuman) === t) { $('pengumuman').hidden = true; return; }
  $('pengumumanTeks').textContent = t; $('pengumuman').hidden = false;
  $('pengumumanTeks').style.setProperty('--durasi', Math.max(12, Math.round(t.length * 0.28)) + 's');   // makin panjang, makin lama
}

/* ================= FILTER ================= */
function lolos(g, abaikan) {
  if (g.sembunyi) return false;
  if (S.paket && S.paket.ids.indexOf(g.id) === -1) return false;
  if (abaikan !== 'kategori' && S.kategori !== 'Semua' && g.kategori !== S.kategori) return false;
  if (abaikan !== 'fase' && S.fase !== 'Semua' && g.fase !== S.fase && g.fase !== 'Umum') return false;
  if (abaikan !== 'mapel' && S.mapel !== 'Semua' && g.mapel !== S.mapel) return false;
  if (S.fav && !FAV.has(g.id)) return false;
  if (S.q) {
    const teks = [g.judul, g.creator, g.sekolah, g.deskripsi, g.mapel, g.kategori, faseInfo(g.fase).j, g.fase, g.tujuan].join(' ').toLowerCase();
    if (!S.q.split(/\s+/).every(k => teks.indexOf(k) !== -1)) return false;
  }
  return true;
}
function renderFilters() {
  const nKat = k => GAMES.filter(g => lolos(g, 'kategori') && (k === 'Semua' || g.kategori === k)).length;
  $('wadahKategori').innerHTML = [{ n: 'Semua', i: '✨' }].concat(KATEGORI).map(k =>
    `<button data-act="kat" data-v="${esc(k.n)}" aria-pressed="${S.kategori === k.n}">${k.i} ${esc(k.n)} <span class="n">${nKat(k.n)}</span></button>`).join('');

  const faseList = FASE.filter(f => f.k !== 'Umum');
  $('wadahJenjang').innerHTML = `<button class="jenjang" data-act="fase" data-v="Semua" aria-pressed="${S.fase === 'Semua'}">🌈 Semua</button>` +
    faseList.map(f => `<button class="jenjang" data-act="fase" data-v="${esc(f.k)}" aria-pressed="${S.fase === f.k}" title="${esc(f.k)} · ${esc(f.j)}">${f.i} <span class="jenjang-teks">${esc(f.s)}<small>${esc(f.k === 'Fase Fondasi' ? 'Fondasi' : f.k)}</small></span></button>`).join('');
  $('wadahFase').innerHTML = `<button class="chip" data-act="fase" data-v="Semua" aria-pressed="${S.fase === 'Semua'}">Semua</button>` +
    faseList.map(f => `<button class="chip" data-act="fase" data-v="${esc(f.k)}" aria-pressed="${S.fase === f.k}">${f.i} ${esc(f.j)} <small>${esc(f.k)}</small></button>`).join('');

  const hitung = {};
  terlihat().forEach(g => { hitung[g.mapel] = (hitung[g.mapel] || 0) + 1; });
  const mapel = Object.keys(hitung).sort((a, b) => ((a === 'Umum') - (b === 'Umum')) || (hitung[b] - hitung[a]) || a.localeCompare(b, 'id'));
  $('wadahMapel').innerHTML = `<button class="chip" data-act="mapel" data-v="Semua" aria-pressed="${S.mapel === 'Semua'}">Semua</button>` +
    mapel.map(m => `<button class="chip" data-act="mapel" data-v="${esc(m)}" aria-pressed="${S.mapel === m}">${esc(m)} <small>${hitung[m]}</small></button>`).join('');
  updateIndikatorFilter();
}
function updateIndikatorFilter() {
  const j = (S.fase !== 'Semua' ? 1 : 0) + (S.mapel !== 'Semua' ? 1 : 0);
  $('badgeTotalFilter').textContent = j; $('badgeTotalFilter').hidden = !j;
  const pill = [];
  if (S.q) pill.push(['q', '🔍 “' + S.q + '”']);
  if (S.kategori !== 'Semua') pill.push(['kategori', katInfo(S.kategori).i + ' ' + S.kategori]);
  if (S.fase !== 'Semua') pill.push(['fase', faseInfo(S.fase).i + ' ' + faseInfo(S.fase).j]);
  if (S.mapel !== 'Semua') pill.push(['mapel', '📘 ' + S.mapel]);
  if (S.fav) pill.push(['fav', '❤️ Favorit saja']);
  if (S.paket) pill.unshift(['paket', '📦 ' + (S.paket.judul || 'Paket Kelas')]);
  $('filterAktif').innerHTML = pill.length ? pill.map(p => `<span class="tag-x">${esc(p[1])}<button class="icon-btn kecil" data-act="hapus-filter" data-v="${p[0]}" aria-label="Hapus filter ${esc(p[1])}">${ic('x')}</button></span>`).join('') +
    (S.fav && FAV.size && !S.paket ? '<button class="link-btn paket-ajak" data-act="paket-buat">📦 Jadikan Paket Kelas</button>' : '') +
    '<button class="link-btn" data-act="reset-filter">Reset semua</button>' : '';
  $('btnFavorit').setAttribute('aria-pressed', S.fav);
  $('navFav').classList.toggle('aktif', S.fav);
}
function setFilter(k, v) { S[k] = v; tampil.kurator = tampil.kontributor = CONFIG.PER_HALAMAN; SoundEffects.klik(); renderFilters(); renderGrid(); }
function resetSemuaFilter() {
  Object.assign(S, { kategori: 'Semua', fase: 'Semua', mapel: 'Semua', q: '', fav: false });
  if (S.paket) { S.paket = null; hapusParamPaket(); }
  $('kotakCari').value = $('kotakCariMini').value = '';
  renderFilters(); renderGrid(); tampilkanToast('Filter direset.');
}

/* ================= KARTU & GRID ================= */
const teksMain = n => `${ic('play')} ${fmt(n)}x dimainkan`;
function kartuHTML(g) {
  const k = katInfo(g.kategori), f = faseInfo(g.fase), fav = FAV.has(g.id), id = esc(g.id);
  return `<article class="kartu ${k.c}" id="kartu-${id}">
    <button class="kartu-media" data-act="detail" data-id="${id}" aria-label="Lihat detail ${esc(g.judul)}">
      <img src="${esc(sampul(g))}" alt="" loading="lazy" decoding="async" ${imgErrG(g.id)}>
      <span class="kat-badge"><i></i>${esc(k.n)}</span>
      ${isBaru(g) ? '<span class="badge-baru">✨ Baru</span>' : ''}
    </button>
    <button class="fav-btn" data-act="fav" data-id="${id}" aria-pressed="${fav}" aria-label="${fav ? 'Hapus dari' : 'Tambah ke'} favorit">${ic('heart')}</button>
    <div class="kartu-isi">
      <div class="tags"><span class="tag tag-fase" title="${esc(g.fase)}">${f.i} ${esc(f.s)}</span><span class="tag tag-mapel">${esc(g.mapel)}</span></div>
      <h3><a class="kartu-judul" href="${esc(linkGame(g.id))}" data-act="detail" data-id="${id}">${esc(g.judul)}</a></h3>
      <p class="kartu-oleh"><b>${esc(g.creator)}</b>${g.sekolah ? ' · ' + esc(g.sekolah) : ''}</p>
      <div class="kartu-kaki">
        <div class="aksi">
          <button class="btn btn-ghost btn-sm btn-info" data-act="detail" data-id="${id}" aria-label="Info ${esc(g.judul)}">${ic('info')}<span>Info</span></button>
          <button class="btn btn-primary btn-sm" data-act="main" data-id="${id}">${ic('play')}Mainkan</button>
        </div>
        <span class="main-n">${teksMain(g.clicks)}</span>
      </div>
    </div>
  </article>`;
}
function urutkan(a, b) {
  if (S.sort === 'terbaru') return b.waktu - a.waktu;
  if (S.sort === 'az') return a.judul.localeCompare(b.judul, 'id');
  return (b.clicks - a.clicks) || (b.waktu - a.waktu);
}
const hasilFilter = () => GAMES.filter(g => lolos(g)).sort(S.paket ? (x, y) => S.paket.ids.indexOf(x.id) - S.paket.ids.indexOf(y.id) : urutkan);
function kosongHTML(key) {
  const adaFilter = S.q || S.kategori !== 'Semua' || S.fase !== 'Semua' || S.mapel !== 'Semua' || S.fav;
  const m = CONFIG.MASKOT || {};
  const gambar = m.cari ? `<img src="${esc(m.cari)}" alt="" onerror="this.remove()">` : `<div class="em">${S.fav ? '💔' : '🔍'}</div>`;
  const teks = S.fav ? 'Belum ada favorit di bagian ini. Ketuk ikon ❤️ pada kartu untuk menyimpan.'
    : adaFilter ? 'Tidak ada karya yang cocok dengan pencarian atau filter ini.'
    : key === 'kontributor' ? 'Belum ada karya kontributor. Jadilah yang pertama!' : 'Belum ada karya.';
  const tombol = adaFilter ? '<button class="btn btn-ghost btn-sm" data-act="reset-filter">Reset filter</button>'
    : key === 'kontributor' ? '<button class="btn btn-primary btn-sm" data-act="ajukan">Ajukan Karya</button>' : '';
  return `<div class="kosong">${gambar}<p>${teks}</p>${tombol}</div>`;
}
function renderGrid() {
  const semua = hasilFilter();
  [['kurator', 'gridKurator', 'jmlKurator'], ['kontributor', 'gridKontributor', 'jmlKontributor']].forEach(x => {
    const key = x[0], gd = $(x[1]), f = semua.filter(g => g.sumber === key);
    $(x[2]).textContent = fmt(f.length) + ' karya';
    gd.closest('.bagian').hidden = !!S.paket && !f.length && GAMES.length > 0;   // paket: sembunyikan bagian yang kosong
    if (!f.length) { gd.innerHTML = kosongHTML(key); return; }
    const sisa = f.length - tampil[key];
    gd.innerHTML = f.slice(0, tampil[key]).map(kartuHTML).join('') +
      (sisa > 0 ? `<div class="lagi"><button class="btn btn-ghost" data-act="lagi" data-v="${key}">Tampilkan ${Math.min(CONFIG.PER_HALAMAN, sisa)} lagi <span style="color:var(--ink-3);font-weight:600">· ${fmt(sisa)} tersisa</span></button></div>` : '');
  });
  renderPaketBanner(); renderInfoFase();
  updateIndikatorFilter();
  bukaDeepLink(); gulirPaketSekali();
}

/* ================= SOROTAN (carousel) ================= */
let sorotanIdx = 0, sorotanTimer = null, jedaSorotan = false;
function renderSorotan() {
  const w = $('wadahSorotan');
  let list = terlihat().filter(g => g.sorot).sort((a, b) => b.waktu - a.waktu), label = '⭐ SOROTAN';
  if (!list.length) { list = terlihat().sort((a, b) => b.clicks - a.clicks).slice(0, 4); label = '🔥 TERPOPULER'; }
  clearInterval(sorotanTimer);
  if (!list.length) { w.innerHTML = '<div class="sorotan-kosong">🎮</div>'; return; }
  sorotanIdx = Math.min(sorotanIdx, list.length - 1);
  w.innerHTML = list.map((g, i) => {
    const f = faseInfo(g.fase), id = esc(g.id), on = i === sorotanIdx, tab = on ? '' : 'tabindex="-1"';
    return `<div class="slide${on ? ' aktif' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${list.length}"${on ? '' : ' aria-hidden="true"'}>
      <div class="slide-media"><img src="${esc(sampul(g))}" alt="" ${i ? 'loading="lazy"' : ''} ${imgErrG(g.id)}></div>
      <div class="slide-isi">
        <div class="slide-atas"><span class="slide-merek"><img src="${esc(CONFIG.LOGO || 'assets/img/logo.webp')}" alt="">${esc(CONFIG.NAMA)}</span><span class="slide-badge">${label}</span></div>
        <h2>${esc(g.judul)}</h2>
        <div class="slide-meta">${katInfo(g.kategori).i} ${esc(g.kategori)} · ${f.i} ${esc(f.j)} · ${esc(g.mapel)}</div>
        <div class="slide-aksi">
          <button class="btn btn-accent" data-act="main" data-id="${id}" ${tab}>${ic('play')}Mainkan</button>
          <button class="btn btn-ghost" data-act="detail" data-id="${id}" ${tab}>${ic('info')}Detail</button>
        </div>
      </div>
    </div>`;
  }).join('') + (list.length > 1 ?
    `<div class="sorotan-nav"><button data-act="geser" data-v="-1" aria-label="Sebelumnya">${ic('chevL')}</button><button data-act="geser" data-v="1" aria-label="Berikutnya">${ic('chevR')}</button></div>
     <div class="titik">${list.map((_, i) => `<button class="${i === sorotanIdx ? 'aktif' : ''}" data-act="ke-slide" data-v="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}</div>` : '');
  if (list.length > 1) mulaiOtoSorotan();
}
function tampilSorotan(i) {
  const sl = document.querySelectorAll('#wadahSorotan .slide'); if (!sl.length) return;
  sorotanIdx = (i + sl.length) % sl.length;
  sl.forEach((el, k) => {
    const on = k === sorotanIdx; el.classList.toggle('aktif', on);
    if (on) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
    el.querySelectorAll('button').forEach(b => { if (on) b.removeAttribute('tabindex'); else b.setAttribute('tabindex', '-1'); });
  });
  document.querySelectorAll('#wadahSorotan .titik button').forEach((b, k) => b.classList.toggle('aktif', k === sorotanIdx));
}
function mulaiOtoSorotan() {
  clearInterval(sorotanTimer);
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  sorotanTimer = setInterval(() => { if (!document.hidden && !jedaSorotan) tampilSorotan(sorotanIdx + 1); }, 6500);
}
(() => {
  const w = $('wadahSorotan'); let x0 = null, y0 = null;
  w.addEventListener('mouseenter', () => { jedaSorotan = true; });
  w.addEventListener('mouseleave', () => { jedaSorotan = false; });
  w.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  w.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { tampilSorotan(sorotanIdx + (dx < 0 ? 1 : -1)); mulaiOtoSorotan(); }
  });
})();

/* ================= TERAKHIR DIMAINKAN & FAVORIT ================= */
function renderRecent() {
  const list = RECENT.map(cariGame).filter(g => g && !g.sembunyi).slice(0, 10);
  $('wadahRecent').hidden = !list.length;
  $('listRecent').innerHTML = list.map(g => `<button class="mini" data-act="detail" data-id="${esc(g.id)}"><img src="${esc(sampul(g))}" alt="" loading="lazy" ${imgErrG(g.id)}><b>${esc(g.judul)}</b></button>`).join('');
}
function toggleFav(id) {
  if (!cariGame(id)) return;
  if (FAV.has(id)) FAV.delete(id); else FAV.add(id);
  simpan(KUNCI.fav, Array.from(FAV));
  const on = FAV.has(id); SoundEffects.klik();
  document.querySelectorAll('[data-act="fav"]').forEach(b => {
    if (b.dataset.id !== id) return;
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Hapus dari' : 'Tambah ke') + ' favorit');
  });
  tampilkanToast(on ? '❤️ Disimpan ke favorit' : 'Dihapus dari favorit');
  if (S.fav) renderGrid();
}

/* ================= DETAIL GAME ================= */
const dasarPath = () => location.pathname.replace(/[^/]*$/, '');
const linkGame = id => { const s = petaSlug()[id]; return location.origin + dasarPath() + (s ? s + '/' : '?game=' + encodeURIComponent(id)); };
function bukaDetail(id) {
  const g = cariGame(id); if (!g) return;
  const k = katInfo(g.kategori), f = faseInfo(g.fase), av = avatar(g.creator), sid = esc(g.id);
  const img = $('detailImg'); img.onerror = function () { this.onerror = null; this.src = sampulCadangan(g.id); }; img.src = sampul(g); img.alt = g.judul;
  $('detailTags').innerHTML = `<span class="tag">${k.i} ${esc(k.n)}</span><span class="tag tag-fase">${f.i} ${esc(f.j)}${g.fase !== 'Umum' ? ' · ' + esc(g.fase) : ''}</span><span class="tag">📘 ${esc(g.mapel)}</span><span class="tag">${ic('play')} ${fmt(g.clicks)}x dimainkan</span>`;
  $('detailJudul').textContent = g.judul;
  $('detailAvatar').textContent = av.huruf; $('detailAvatar').style.background = av.warna;
  $('detailCreator').textContent = g.creator;
  $('detailSekolah').textContent = g.sekolah || (g.sumber === 'kurator' ? 'Pilihan kurator' : 'Kontributor');
  const desk = String(g.deskripsi || '').trim(), tuj = String(g.tujuan || '').trim();
  $('detailDeskBox').hidden = !desk; $('detailDeskripsi').textContent = desk;
  $('detailTujuanBox').hidden = tuj.length < 3; $('detailTujuan').textContent = tuj;
  $('detailAksi').innerHTML = [
    dapatkanIdYouTube(g.video) ? `<button class="aksi-kotak" data-act="video" data-id="${sid}">${ic('video')}Tutorial</button>` : '',
    `<button class="aksi-kotak" data-act="qr" data-id="${sid}">${ic('qr')}QR Kode</button>`,
    `<button class="aksi-kotak wa" data-act="wa" data-id="${sid}">${ic('wa')}WhatsApp</button>`,
    `<button class="aksi-kotak" data-act="salin" data-id="${sid}">${ic('link')}Salin link</button>`,
    navigator.share ? `<button class="aksi-kotak" data-act="share" data-id="${sid}">${ic('share')}Bagikan</button>` : ''
  ].filter(Boolean).slice(0, 4).join('');
  $('detailMain').dataset.id = g.id; $('detailFav').dataset.id = g.id; $('detailLapor').dataset.id = g.id; $('detailFav').setAttribute('aria-pressed', FAV.has(g.id));
  SoundEffects.klik(); bukaModal('modalDetail');
  $('modalDetail').querySelector('.modal-scroll').scrollTop = 0;
}

function mainkanGame(id) {
  const g = cariGame(id), u = g ? amanUrl(g.url) : '';
  if (!u || u.indexOf('data:') === 0) { tampilkanToast('Link game tidak valid.'); return; }
  SoundEffects.bukaGame();
  // Main di dalam portal bila situs game mengizinkan; selain itu buka tab baru.
  if (typeof Panggung !== 'undefined' && Panggung.bisa(u)) Panggung.buka(g, u);
  else window.open(u, '_blank', 'noopener,noreferrer');
  g.clicks = (g.clicks || 0) + 1; simpanCache();
  RECENT = [id].concat(RECENT.filter(x => x !== id)).slice(0, 12); simpan(KUNCI.recent, RECENT);
  kirimApi({ action: 'click', gameId: id, currentClicks: g.clicks });
  renderRecent(); updateStatistik();
  const el = document.querySelector('#kartu-' + CSS.escape(id) + ' .main-n');
  if (el) el.innerHTML = teksMain(g.clicks);
}
function dapatkanIdYouTube(u) { const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([\w-]{11})/); return m ? m[1] : ''; }
function bukaTutorialVideo(id) {
  const g = cariGame(id), y = g ? dapatkanIdYouTube(g.video) : '';
  if (!y) { tampilkanToast('Video tutorial belum tersedia.'); return; }
  $('judulModalVideo').textContent = '📺 ' + g.judul;
  $('wadahIframeVideo').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${y}?autoplay=1&rel=0" title="Video tutorial ${esc(g.judul)}" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen></iframe>`;
  bukaModal('modalVideo');
}
function bukaQRLink(link, nama, teksLink) {
  const img = $('qrImg');
  img.onerror = () => tampilkanToast('QR kode butuh koneksi internet.');
  img.src = CONFIG.QR_API + encodeURIComponent(link);
  $('qrNamaGame').textContent = nama; $('qrLink').textContent = teksLink || link.replace(/^https?:\/\//, '');
  bukaModal('modalQR');
}
function bukaQR(id) { const g = cariGame(id); if (g) bukaQRLink(linkGame(id), g.judul); }
function bagikanWA(id) {
  const g = cariGame(id); if (!g) return;
  const f = faseInfo(g.fase);
  const teks = `${linkGame(id)}\n\n🎮 *${g.judul}*\n${g.kategori} · ${f.j} · ${g.mapel}\nOleh ${g.creator}${g.sekolah ? ' (' + g.sekolah + ')' : ''}`;
  window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener,noreferrer');
}
async function salinTeks(u, pesan) {
  try { await navigator.clipboard.writeText(u); tampilkanToast(pesan); }
  catch (e) { window.prompt('Salin link ini:', u); }
}
function salinLink(id) { salinTeks(linkGame(id), '🔗 Link disalin. Tempel di grup WhatsApp atau Google Classroom.'); }
async function bagikanNative(id) {
  const g = cariGame(id); if (!g) return;
  try { await navigator.share({ title: g.judul, text: g.judul + ' — ' + CONFIG.NAMA, url: linkGame(id) }); } catch (e) {}
}
/* ================= LAPOR GAME RUSAK ================= */
function laporGame(id) {
  const g = cariGame(id); if (!g) return;
  tutupSemuaModal();
  $('chatJenis').value = 'Laporan';
  $('chatPesan').value = `Game "${g.judul}" tidak bisa dibuka / link rusak.\nKeterangan (perangkat, pesan yang muncul, dll.): `;
  setTimeout(() => {
    $('formKirimChat').scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t = $('chatNama').value.trim() ? $('chatPesan') : $('chatNama');
    setTimeout(() => {
      try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
      if (t.id === 'chatPesan') t.setSelectionRange(t.value.length, t.value.length);
    }, 450);
  }, 150);
  tampilkanToast('🛠️ Tambahkan keterangan singkat, lalu kirim. Terima kasih!');
}

/* ================= PAKET KELAS ================= */
const linkPaket = (ids, judul) => location.origin + location.pathname + '?paket=' + ids.map(encodeURIComponent).join(',') + (judul ? '&judul=' + encodeURIComponent(judul) : '');
const teksLinkPaket = n => location.host + '/?paket=…  (' + n + ' game)';
function bukaPaket() {
  const list = Array.from(FAV).map(cariGame).filter(g => g && !g.sembunyi), isi = $('paketIsi');
  $('paketKaki').hidden = !list.length;
  if (!list.length) {
    isi.innerHTML = `<div class="kosong"><div class="em">❤️</div><p>Belum ada game favorit. Ketuk ikon ❤️ pada kartu game yang ingin dimasukkan, lalu buka Paket Kelas lagi.</p><button class="btn btn-primary btn-sm" data-act="paket-ke-koleksi">Pilih game</button></div>`;
  } else {
    isi.innerHTML = `<div class="field"><label for="paketNama">Nama paket <small>(opsional)</small></label><input type="text" id="paketNama" maxlength="60" placeholder="Contoh: IPAS Kelas 5 — Siklus Air" autocomplete="off"></div>
      <div class="paket-hitung"><b id="paketJumlah">0</b> game dipilih <span class="catatan">· maksimal ${MAKS_PAKET}</span></div>
      <ul class="paket-daftar">${list.map((g, i) => { const f = faseInfo(g.fase); return `<li><label class="paket-item"><input type="checkbox" value="${esc(g.id)}"${i < MAKS_PAKET ? ' checked' : ''}><img src="${esc(sampul(g))}" alt="" loading="lazy" ${imgErrG(g.id)}><span><b>${esc(g.judul)}</b><small>${f.i} ${esc(f.s)} · ${esc(g.mapel)}</small></span></label></li>`; }).join('')}</ul>`;
    hitungPaket();
  }
  bukaModal('modalPaket');
}
const paketTerpilih = () => Array.from(document.querySelectorAll('#paketIsi input[type=checkbox]:checked')).map(c => c.value);
function hitungPaket() { if ($('paketJumlah')) $('paketJumlah').textContent = paketTerpilih().length; }
$('paketIsi').addEventListener('change', e => {
  if (e.target.type !== 'checkbox') return;
  if (e.target.checked && paketTerpilih().length > MAKS_PAKET) { e.target.checked = false; tampilkanToast('Maksimal ' + MAKS_PAKET + ' game per paket.'); }
  hitungPaket();
});
function paketAksi(jenis) {
  const ids = paketTerpilih(), judul = ($('paketNama') ? $('paketNama').value : '').trim().slice(0, 60);
  if (!ids.length) { tampilkanToast('Pilih minimal satu game.'); return; }
  const link = linkPaket(ids, judul), nama = judul || 'Paket Kelas';
  SoundEffects.klik();
  if (jenis === 'salin') salinTeks(link, '🔗 Link paket disalin. Tempel di grup WhatsApp atau Google Classroom.');
  else if (jenis === 'wa') {
    const daftar = ids.map(cariGame).filter(Boolean).map(g => '• ' + g.judul).join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(`📦 *${nama}*\n${ids.length} game pilihan untuk belajar:\n${daftar}\n\nBuka di sini:\n${link}`), '_blank', 'noopener,noreferrer');
  } else if (jenis === 'qr') bukaQRLink(link, nama + ' · ' + ids.length + ' game', teksLinkPaket(ids.length));
  else if (jenis === 'buka') {
    tutupSemuaModal();
    setTimeout(() => { try { history.replaceState(history.state, '', link); } catch (e) {} terapkanPaket(ids, judul); }, 200);
  }
}
function terapkanPaket(ids, judul) {
  S.paket = { ids: ids.slice(0, MAKS_PAKET), judul: judul || '' };
  Object.assign(S, { kategori: 'Semua', fase: 'Semua', mapel: 'Semua', q: '', fav: false });
  $('kotakCari').value = $('kotakCariMini').value = '';
  tampil.kurator = tampil.kontributor = CONFIG.PER_HALAMAN;
  paketDigulir = false; renderFilters(); renderGrid();
}
function hapusParamPaket() {
  try { const u = new URL(location.href); u.searchParams.delete('paket'); u.searchParams.delete('judul'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
}
function keluarPaket(beriTahu) {
  if (!S.paket) return;
  S.paket = null; hapusParamPaket();
  tampil.kurator = tampil.kontributor = CONFIG.PER_HALAMAN;
  renderFilters(); renderGrid();
  if (beriTahu) tampilkanToast('Menampilkan semua game.');
}
let paketDigulir = false;
function gulirPaketSekali() {
  if (!S.paket || paketDigulir || !GAMES.length || document.documentElement.classList.contains('kunci-gulir')) return;
  paketDigulir = true; setTimeout(gulirKeKoleksi, 350);
}
function renderPaketBanner() {
  const pb = $('paketBanner');
  if (!S.paket) { pb.hidden = true; return; }
  const n = GAMES.filter(g => !g.sembunyi && S.paket.ids.indexOf(g.id) !== -1).length;
  pb.hidden = false;
  pb.innerHTML = `<span class="paket-ikon" aria-hidden="true">📦</span>
    <div class="paket-teks"><small>Paket Kelas</small><b>${esc(S.paket.judul || 'Game pilihan guru')}</b>
      <span>${!GAMES.length ? 'Memuat game…' : n ? n + ' game pilihan · tekan <b>Mainkan</b> untuk mulai' : 'Game dalam paket ini sudah tidak tersedia.'}</span></div>
    <div class="paket-tombol"><button class="btn btn-ghost btn-sm" data-act="paket-qr-aktif">${ic('qr')}QR</button><button class="btn btn-ghost btn-sm" data-act="paket-keluar">Lihat semua game</button></div>`;
}
function renderInfoFase() {
  const inf = $('infoFase'), f = S.fase !== 'Semua' && !S.paket ? faseInfo(S.fase) : null;
  if (!f || !GAMES.length || terlihat().some(g => g.fase === S.fase)) { inf.hidden = true; return; }
  inf.hidden = false;
  inf.innerHTML = `<span class="info-fase-em" aria-hidden="true">${f.i}</span>
    <div><b>Belum ada game khusus ${esc(f.k)} (${esc(f.j)}).</b><p>Yang tampil di bawah adalah game untuk semua jenjang. Punya karya untuk fase ini? Bagikan agar bisa dipakai guru lain.</p></div>
    <button class="btn btn-primary btn-sm" data-act="ajukan">Ajukan Karya</button>`;
}

function bagikanPortal() {
  const link = location.origin + dasarPath();
  // Link di baris pertama: WhatsApp lebih pasti menampilkan gambar pratinjau.
  const teks = `${link}\n\n🎮 *${CONFIG.NAMA}* — ${CONFIG.SLOGAN}\nKumpulan game edukasi gratis untuk PAUD, SD, SMP, dan SMA. Tanpa login, bisa dimainkan di HP, laptop, dan papan interaktif.`;
  window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener,noreferrer');
}
function gameAcak() {
  const p = hasilFilter();
  if (!p.length) { tampilkanToast('Tidak ada game yang cocok dengan filter.'); return; }
  if (typeof Kejutan !== 'undefined') { Kejutan.mulai(); return; }
  bukaDetail(p[Math.floor(Math.random() * p.length)].id);
}
let deepDone = false;
function bukaDeepLink() {
  if (deepDone) return;
  const q = new URLSearchParams(location.search), raw = q.get('game');
  if (!raw) { deepDone = true; return; }
  const id = cariGame(raw) ? raw : idDariSlug(raw), g = id ? cariGame(id) : null;
  if (!g || g.sembunyi) {
    if (!window.DATA_SIAP) return;                       // tunggu data terbaru dari spreadsheet
    deepDone = true;                                      // tidak ditemukan → tampilkan pencarian yang mirip
    S.q = String(raw).replace(/[-_]+/g, ' ').toLowerCase().trim();
    $('kotakCari').value = $('kotakCariMini').value = S.q;
    renderFilters(); renderGrid(); tampilkanToast('Game tidak ditemukan. Ini hasil pencarian yang mirip.');
    return;
  }
  deepDone = true;
  const langsung = q.get('main') === '1';
  if (langsung) { try { q.delete('main'); history.replaceState(history.state, '', location.pathname + '?' + q.toString() + location.hash); } catch (e) {} }
  setTimeout(() => {
    if (langsung && typeof Panggung !== 'undefined' && Panggung.bisa(amanUrl(g.url))) mainkanGame(id);
    else bukaDetail(id);
  }, 250);
}

/* ================= STATISTIK ================= */
// Penghitung besar di footer: berhitung naik saat footer pertama kali terlihat.
const AngkaFooter = (() => {
  let sudahTerlihat = false;
  const ids = ['footerPengunjung', 'footerDimainkan'];
  function hitungNaik(el) {
    const tujuan = Number(el.dataset.angka) || 0, mulai = performance.now(), lama = 1300;
    if (tujuan === 0 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { el.textContent = fmt(tujuan); return; }
    (function f(t) {
      const k = Math.min(1, (t - mulai) / lama), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(tujuan * e));
      if (k < 1 && Number(el.dataset.angka) === tujuan) requestAnimationFrame(f); else el.textContent = fmt(Number(el.dataset.angka) || 0);
    })(mulai);
    setTimeout(() => { el.textContent = fmt(Number(el.dataset.angka) || 0); }, lama + 200);   // pengaman bila animasi tersendat
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(x => x.isIntersecting)) { sudahTerlihat = true; ids.forEach(i => hitungNaik($(i))); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe($('footerAngka'));
  } else sudahTerlihat = true;
  return { set(id, n) { const el = $(id); el.dataset.angka = Number(n) || 0; if (sudahTerlihat) el.textContent = fmt(n); } };
})();
function updateStatistik() {
  const a = terlihat(), totalMain = a.reduce((s, c) => s + (c.clicks || 0), 0);
  $('statJumlahGame').textContent = $('statJumlahGame2').textContent = fmt(a.length);
  $('statTotalKlikGame').textContent = fmt(totalMain);
  AngkaFooter.set('footerDimainkan', totalMain);
  $('statKontributor').textContent = fmt(new Set(a.map(g => g.creator.trim().toLowerCase())).size);
  $('statSekolah').textContent = fmt(new Set(a.map(g => g.sekolah.trim().toLowerCase()).filter(Boolean)).size);
  $('statMapel').textContent = fmt(new Set(a.map(g => g.mapel).filter(m => m !== 'Umum')).size);
}
function renderSemua() { renderFilters(); renderSorotan(); renderGrid(); renderRecent(); updateStatistik(); }

/* ================= PAPAN MASUKAN ================= */
const JENIS = { Request: { l: '💡 Request', c: 'req' }, Laporan: { l: '🛠️ Laporan', c: 'lap' }, Masukan: { l: '💬 Masukan', c: '' } };
const RE_TAUTAN = /(https?:\/\/|www\.|\b[\w-]+\.(com|id|net|org|co|xyz|me|io|info|biz|site|online|link|ly)\b)/i;
const RE_TELEPON = /(\+?\d[\s.-]?){9,}/;
function pisahJenis(p) { const s = String(p || ''), m = s.match(/^\[(Request|Laporan|Masukan)\]\s*/); return m ? { j: JENIS[m[1]], t: s.slice(m[0].length) } : { j: null, t: s }; }
function waktuRelatif(t) {
  t = Number(t) || 0; const d = (Date.now() - t) / 1000;
  if (d < 60) return 'baru saja';
  if (d < 3600) return Math.floor(d / 60) + ' mnt lalu';
  if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
  if (d < 604800) return Math.floor(d / 86400) + ' hari lalu';
  return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
function renderObrolan() {
  const w = $('wadahDaftarChat');
  if (!KOMENTAR.length) { w.innerHTML = '<p class="catatan" style="text-align:center;padding:20px">Belum ada pesan. Jadilah yang pertama menyapa! 👋</p>'; return; }
  const baris = (k, kecil) => {
    const av = avatar(k.nama), p = pisahJenis(k.pesan);
    return `<div class="chat-meta"><span class="avatar${kecil ? ' kecil' : ''}" style="background:${av.warna}">${esc(av.huruf)}</span><span class="chat-nama">${esc(k.nama)}</span>${p.j ? `<span class="chat-jenis ${p.j.c}">${p.j.l}</span>` : ''}<span class="chat-waktu">${waktuRelatif(k.waktu)}</span></div>
      <div class="chat-pesan">${esc(p.t)}</div>`;
  };
  w.innerHTML = KOMENTAR.filter(k => !k.parentId).sort((a, b) => b.waktu - a.waktu).map(k => {
    const b = KOMENTAR.filter(x => x.parentId === k.id).sort((m, n) => m.waktu - n.waktu);
    return `<div class="chat">${baris(k)}
      <button class="chat-balas" data-act="balas" data-id="${esc(k.id)}" data-v="${esc(k.nama)}">${ic('reply')} Balas</button>
      ${b.length ? `<div class="balasan">${b.map(x => `<div>${baris(x, true)}</div>`).join('')}</div>` : ''}</div>`;
  }).join('');
}
function siapkanBalasan(id, nama) { $('chatParentId').value = id; $('labelBalasPesan').textContent = '↪ Membalas ' + nama; $('boxInfoBalas').hidden = false; $('chatPesan').focus(); }
function batalBalasChat() { $('chatParentId').value = ''; $('boxInfoBalas').hidden = true; }
$('chatNama').value = localStorage.getItem(KUNCI.nama) || '';
$('formKirimChat').addEventListener('submit', async e => {
  e.preventDefault();
  const nama = $('chatNama').value.trim(), isi = $('chatPesan').value.trim(), jenis = $('chatJenis').value, parent = $('chatParentId').value;
  if (!nama || !isi) return;
  if (RE_TAUTAN.test(isi) || RE_TELEPON.test(isi)) { SoundEffects.error(); tampilkanToast('Demi keamanan anak, pesan tidak boleh berisi tautan atau nomor telepon.'); return; }
  const btn = $('btnKirimChat'); btn.disabled = true;
  const pK = { id: 'msg-' + Date.now().toString(36), parentId: parent, nama: nama, pesan: (jenis && !parent ? '[' + jenis + '] ' : '') + isi, waktu: Date.now(), website: $('chatWeb').value };
  try { localStorage.setItem(KUNCI.nama, nama); } catch (err) {}
  KOMENTAR.push(pK); renderObrolan();
  const j = await kirimApi({ action: 'kirim_komentar', komentar: pK });
  btn.disabled = false;
  if (!j || !j.ok) {
    KOMENTAR = KOMENTAR.filter(x => x !== pK); renderObrolan(); SoundEffects.error();
    tampilkanToast((j && j.error) || 'Gagal mengirim pesan. Coba lagi.'); return;
  }
  if (j.id) pK.id = j.id;
  $('chatPesan').value = ''; $('chatJenis').value = ''; batalBalasChat(); SoundEffects.sukses(); tampilkanToast('Pesan terkirim. Terima kasih!');
});

/* ================= GALERI ================= */
function renderGaleri() {
  const w = $('wadahDaftarGaleri');
  if (!GALERI.length) { w.innerHTML = '<div class="kosong" style="min-width:260px"><div class="em">📷</div><p>Belum ada foto. Bagikan dokumentasi kegiatan belajarmu!</p><button class="btn btn-primary btn-sm" data-act="kirim-foto">Kirim Foto</button></div>'; return; }
  w.innerHTML = GALERI.map((g, i) => `<button class="foto" data-act="zoom" data-v="${i}">
    <div class="foto-img"><img src="${esc(amanUrl(g.url) || PH)}" alt="${esc(g.judul || 'Foto kegiatan')}" loading="lazy" ${imgErr}></div>
    <div class="foto-info"><b>${esc(g.judul || 'Dokumentasi belajar')}</b><small>${esc(g.deskripsi || '')}${g.pengirim && g.pengirim !== 'Admin' ? ' · 📷 ' + esc(g.pengirim) : ''}</small></div></button>`).join('');
}
function bukaZoomFoto(url, caption) { $('imgZoomDetail').src = amanUrl(url) || PH; $('captionZoomDetail').textContent = caption || ''; bukaModal('modalZoom'); }
function kompresFoto(file, maxDim, q) {
  maxDim = maxDim || 1200; q = q || 0.8;
  return new Promise((ok, gagal) => {
    const rd = new FileReader();
    rd.onerror = () => gagal(new Error('baca'));
    rd.onload = ev => {
      const img = new Image();
      img.onerror = () => gagal(new Error('gambar'));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) { if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; } else { w = Math.round(w * maxDim / h); h = maxDim; } }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        ok(c.toDataURL('image/jpeg', q));
      };
      img.src = ev.target.result;
    };
    rd.readAsDataURL(file);
  });
}
let fotoKirim = '';
function bukaModalKirimFoto() { $('formKirimFoto').reset(); fotoKirim = ''; $('kfPreview').hidden = true; bukaModal('modalKirimFoto'); }
$('kfFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) { tampilkanToast('Pilih file gambar.'); e.target.value = ''; return; }
  try { fotoKirim = await kompresFoto(f, 1200, 0.8); $('kfPreview').src = fotoKirim; $('kfPreview').hidden = false; }
  catch (err) { fotoKirim = ''; tampilkanToast('Gambar tidak bisa dibaca.'); }
});
$('formKirimFoto').addEventListener('submit', async e => {
  e.preventDefault();
  if (!fotoKirim) { tampilkanToast('Pilih foto terlebih dahulu.'); return; }
  const btn = $('btnKirimFoto'); btn.disabled = true; btn.textContent = 'Mengirim…';
  const j = await kirimApi({ action: 'kirim_galeri', galeri: { judul: $('kfJudul').value.trim(), deskripsi: $('kfDeskripsi').value.trim(), pengirim: $('kfNama').value.trim(), website: $('kfWeb').value, foto: fotoKirim } });
  btn.disabled = false; btn.textContent = 'Kirim Foto';
  if (j && j.ok) { SoundEffects.sukses(); tutupModal('modalKirimFoto'); if (window.konfeti) konfeti(); tampilkanToast('Terima kasih! Foto tampil setelah ditinjau admin.'); }
  else { SoundEffects.error(); tampilkanToast((j && j.error) || 'Gagal terhubung ke server.'); }
});

/* ================= AJUKAN KARYA ================= */
let thumbMode = 'url', thumbData = '';
function setThumbMode(m) {
  thumbMode = m;
  document.querySelectorAll('[data-act="thumb-mode"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === m));
  $('ajukanThumb').hidden = m !== 'url';
  $('ajukanThumbFile').hidden = m !== 'file';
  $('ajukanThumbPreview').hidden = !(m === 'file' && thumbData);
}
$('ajukanThumbFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { thumbData = await kompresFoto(f, 960, 0.78); $('ajukanThumbPreview').src = thumbData; $('ajukanThumbPreview').hidden = false; }
  catch (err) { thumbData = ''; tampilkanToast('Gambar tidak bisa dibaca.'); }
});
$('formAjukanKarya').addEventListener('submit', async e => {
  e.preventDefault();
  const thumb = thumbMode === 'file' ? thumbData : $('ajukanThumb').value.trim();   // opsional: kosong = sampul otomatis
  if (thumb && thumbMode === 'url' && !/^https?:\/\//i.test(thumb)) { tampilkanToast('Link gambar sampul harus diawali https://'); return; }
  const btn = $('btnKirimAjukan'); btn.disabled = true; btn.textContent = 'Mengirim…';
  const payload = {
    id: 'gm-' + Date.now().toString(36), judul: $('ajukanJudul').value.trim(), fase: $('ajukanFase').value, mapel: normMapel($('ajukanMapel').value),
    kategori: $('ajukanKategori').value, creator: $('ajukanCreator').value.trim(), sekolah: $('ajukanSekolah').value.trim(), kontak: $('ajukanKontak').value.trim(),
    url: $('ajukanUrl').value.trim(), video: $('ajukanVideo').value.trim(), thumbnail: thumb, tujuan: $('ajukanTujuan').value.trim(),
    deskripsi: $('ajukanDeskripsi').value.trim(), website: $('ajukanWeb').value, sorot: false, sembunyi: true, sumber: 'kontributor', clicks: 0, waktu: Date.now()
  };
  const j = await kirimApi({ action: 'ajukan', game: payload });
  btn.disabled = false; btn.textContent = 'Kirim Pengajuan';
  if (j && j.ok) {
    SoundEffects.sukses(); tutupModal('modalAjukan'); $('formAjukanKarya').reset(); thumbData = ''; setThumbMode('url');
    if (window.konfeti) konfeti();
    tampilkanToast('🎉 Karya terkirim! Kami kabari setelah ditinjau.');
  } else {
    SoundEffects.error();
    tampilkanToast((j && j.error) || (thumbMode === 'file' ? 'Gagal mengirim. Coba pakai link gambar.' : 'Gagal mengirim pengajuan. Coba lagi.'));
  }
});

/* ================= RIWAYAT: tombol "Kembali" di HP menutup jendela, bukan keluar portal ================= */
let lapisRiwayat = 0, abaikanPop = 0;
function dorongRiwayat() { try { history.pushState({ lapis: Date.now() }, ''); lapisRiwayat++; } catch (e) {} }
function mundurRiwayat() { if (lapisRiwayat > 0) { lapisRiwayat--; abaikanPop++; history.back(); } }
addEventListener('popstate', () => {
  if (abaikanPop > 0) { abaikanPop--; return; }
  if (lapisRiwayat > 0) { lapisRiwayat--; tutupTeratas(true); }
});
function tutupTeratas(dariRiwayat) {
  if (typeof Panggung !== 'undefined' && Panggung.terbuka) { Panggung.tutup(dariRiwayat); return true; }
  const all = document.querySelectorAll('.overlay.buka');
  if (all.length) { tutupModal(all[all.length - 1].id, dariRiwayat); return true; }
  return false;
}
function tutupSemuaModal() {
  const terbuka = document.querySelectorAll('.overlay.buka'); if (!terbuka.length) return;
  terbuka.forEach(o => tutupModal(o.id, true));
  const n = Math.min(terbuka.length, lapisRiwayat);
  if (n > 0) { lapisRiwayat -= n; abaikanPop++; history.go(-n); }
}

/* ================= MODAL ================= */
let fokusSebelum = null, zLapis = 100;
function bukaModal(id) {
  const o = $(id); if (o.classList.contains('buka')) return;
  if (!document.querySelector('.overlay.buka')) { fokusSebelum = document.activeElement; zLapis = 100; }
  o.style.zIndex = ++zLapis;                                  // jendela yang terakhir dibuka selalu di paling atas
  o.classList.add('buka'); document.body.style.overflow = 'hidden';
  dorongRiwayat();
  setTimeout(() => {
    if (!window.matchMedia || !matchMedia('(min-width: 721px)').matches) return; // HP: jangan munculkan keyboard otomatis
    const f = o.querySelector('input:not([type=hidden]):not([hidden]):not([tabindex="-1"]),select,textarea,[data-tutup]');
    if (f) try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
  }, 60);
}
function tutupModal(id, dariRiwayat) {
  const o = $(id); if (!o || !o.classList.contains('buka')) return;
  if (id === 'modalVideo') $('wadahIframeVideo').innerHTML = '';
  if (document.fullscreenElement && o.contains(document.fullscreenElement) && document.exitFullscreen) { const q = document.exitFullscreen(); if (q && q.catch) q.catch(() => {}); }
  o.querySelectorAll('.layar-penuh').forEach(x => x.classList.remove('layar-penuh'));
  o.classList.remove('buka');
  if (!dariRiwayat) mundurRiwayat();
  if (!document.querySelector('.overlay.buka') && !(typeof Panggung !== 'undefined' && Panggung.terbuka)) {
    document.body.style.overflow = '';
    if (fokusSebelum && fokusSebelum.focus) try { fokusSebelum.focus({ preventScroll: true }); } catch (e) {}
  }
}
document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => {
  if (e.target === o || e.target.closest('[data-tutup]')) tutupModal(o.id);
}));
// Tutup bottom sheet dengan menggeser pegangan/judul ke bawah (HP)
document.querySelectorAll('.overlay .modal').forEach(m => {
  let y0 = null;
  m.addEventListener('touchstart', e => { y0 = (e.target.closest('.handle,.modal-head') ? e.touches[0].clientY : null); }, { passive: true });
  m.addEventListener('touchend', e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) tutupModal(m.closest('.overlay').id); y0 = null; });
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') { tutupTeratas(false); return; }
  const tag = document.activeElement ? document.activeElement.tagName : '';
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)) { e.preventDefault(); $('kotakCari').focus(); }
});

/* ================= KLIK (event delegation) ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id, v = el.dataset.v;
  switch (a) {
    case 'detail':
      if (el.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey)) break;   // Ctrl/Shift+klik: buka halaman game di tab baru
      e.preventDefault(); bukaDetail(id); break;
    case 'main': mainkanGame(id); break;
    case 'fav': toggleFav(id); break;
    case 'video': bukaTutorialVideo(id); break;
    case 'qr': bukaQR(id); break;
    case 'wa': bagikanWA(id); break;
    case 'salin': salinLink(id); break;
    case 'share': bagikanNative(id); break;
    case 'lapor': laporGame(id); break;
    case 'paket-buat': SoundEffects.klik(); bukaPaket(); break;
    case 'paket-salin': paketAksi('salin'); break;
    case 'paket-wa': paketAksi('wa'); break;
    case 'paket-qr': paketAksi('qr'); break;
    case 'paket-buka': paketAksi('buka'); break;
    case 'paket-keluar': keluarPaket(true); break;
    case 'paket-qr-aktif': if (S.paket) bukaQRLink(linkPaket(S.paket.ids, S.paket.judul), (S.paket.judul || 'Paket Kelas') + ' · ' + S.paket.ids.length + ' game', teksLinkPaket(S.paket.ids.length)); break;
    case 'paket-ke-koleksi': tutupSemuaModal(); setTimeout(gulirKeKoleksi, 200); break;
    case 'kat': setFilter('kategori', v); break;
    case 'fase': setFilter('fase', v); if (el.classList.contains('jenjang') && v !== 'Semua') gulirKeKoleksi(); break;
    case 'mapel': setFilter('mapel', v); break;
    case 'hapus-filter':
      if (v === 'q') { S.q = ''; $('kotakCari').value = $('kotakCariMini').value = ''; renderFilters(); renderGrid(); }
      else if (v === 'paket') keluarPaket(true);
      else setFilter(v, v === 'fav' ? false : 'Semua');
      break;
    case 'reset-filter': resetSemuaFilter(); break;
    case 'filter': SoundEffects.klik(); bukaModal('modalFilter'); break;
    case 'toggle-fav': setFilter('fav', !S.fav); break;
    case 'acak': gameAcak(); break;
    case 'lagi': tampil[v] += CONFIG.PER_HALAMAN; renderGrid(); break;
    case 'geser': tampilSorotan(sorotanIdx + Number(v)); mulaiOtoSorotan(); break;
    case 'ke-slide': tampilSorotan(Number(v)); mulaiOtoSorotan(); break;
    case 'ajukan': SoundEffects.klik(); bukaModal('modalAjukan'); break;
    case 'pengembang': e.preventDefault(); SoundEffects.klik(); bukaModal('modalPengembang'); break;
    case 'apresiasi': SoundEffects.klik(); bukaModal('modalApresiasi'); break;
    case 'hakcipta': SoundEffects.klik(); bukaModal('modalHakCipta'); break;
    case 'zoom-qris': bukaZoomFoto(SETTINGS.qris_gambar, 'QRIS apresiasi pengembang'); break;
    case 'zoom-hc': bukaZoomFoto(SETTINGS.hakcipta_gambar, 'Sertifikat hak cipta'); break;
    case 'kirim-foto': SoundEffects.klik(); bukaModalKirimFoto(); break;
    case 'zoom': { const g = GALERI[Number(v)] || {}; bukaZoomFoto(g.url, (g.judul || '') + (g.pengirim && g.pengirim !== 'Admin' ? ' — oleh ' + g.pengirim : '')); break; }
    case 'balas': siapkanBalasan(id, v); break;
    case 'batal-balas': batalBalasChat(); break;
    case 'hapus-recent': RECENT = []; simpan(KUNCI.recent, RECENT); renderRecent(); break;
    case 'thumb-mode': setThumbMode(v); break;
    case 'tutup-pengumuman': try { localStorage.setItem(KUNCI.pengumuman, String(SETTINGS.pengumuman || '').trim()); } catch (err) {} $('pengumuman').hidden = true; break;
    case 'pasang': pasangAplikasi(); break;
    case 'pasang-footer': SoundEffects.klik(); pasangDariFooter(); break;
    case 'bagikan-portal': SoundEffects.klik(); bagikanPortal(); break;
    case 'nav-beranda': window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'nav-cari': gulirKeKoleksi(); setTimeout(() => $('kotakCariMini').focus(), 400); break;
    case 'nav-fav': setFilter('fav', !S.fav); gulirKeKoleksi(); break;
    case 'nav-diskusi': tutupSemuaModal(); $('diskusi').scrollIntoView({ behavior: 'smooth' }); break;
    case 'nav-galeri': tutupSemuaModal(); $('galeri').scrollIntoView({ behavior: 'smooth' }); break;
    case 'nav-menu': SoundEffects.klik(); if (typeof perbaruiMenu === 'function') perbaruiMenu(); bukaModal('modalMenu'); break;
  }
});
function gulirKeKoleksi() {
  const h = $('header').offsetHeight || 60;
  window.scrollTo({ top: $('koleksi').getBoundingClientRect().top + window.pageYOffset - h + 1, behavior: 'smooth' });
}

/* Pencarian: dua kotak (hero & toolbar) saling sinkron */
let tCari = null;
['kotakCari', 'kotakCariMini'].forEach(idk => $(idk).addEventListener('input', e => {
  const v = e.target.value; $(idk === 'kotakCari' ? 'kotakCariMini' : 'kotakCari').value = v;
  clearTimeout(tCari);
  tCari = setTimeout(() => { S.q = v.toLowerCase().trim(); tampil.kurator = tampil.kontributor = CONFIG.PER_HALAMAN; renderFilters(); renderGrid(); }, 160);
}));
$('kotakCari').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); gulirKeKoleksi(); } });
$('kotakCariMini').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('pilihSort').addEventListener('change', e => { S.sort = e.target.value; SoundEffects.klik(); renderGrid(); });

/* Header, navigasi bawah aktif, tombol utilitas */
(() => {
  const header = $('header'), navB = $('navBeranda');
  let jalan = false;
  addEventListener('scroll', () => {
    if (jalan) return; jalan = true;
    requestAnimationFrame(() => {
      header.classList.toggle('scrolled', window.pageYOffset > 8);
      navB.classList.toggle('aktif', !S.fav);
      jalan = false;
    });
  }, { passive: true });
})();
(() => {
  const root = document.documentElement, bT = $('btnTema'), bS = $('btnSuara'), bK = $('btnKelas'), bL = $('btnLayar');
  const tema = t => { root.setAttribute('data-tema', t); bT.innerHTML = ic(t === 'dark' ? 'sun' : 'moon'); bT.title = t === 'dark' ? 'Mode terang' : 'Mode gelap'; };
  tema(root.getAttribute('data-tema') === 'dark' ? 'dark' : 'light');
  bT.addEventListener('click', () => { const t = root.getAttribute('data-tema') === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(KUNCI.tema, t); } catch (e) {} tema(t); SoundEffects.klik(); });
  const suara = () => { bS.innerHTML = ic(SoundEffects.isAktif ? 'vol' : 'mute'); bS.setAttribute('aria-pressed', SoundEffects.isAktif); };
  suara(); bS.addEventListener('click', () => { const k = SoundEffects.toggle(); suara(); tampilkanToast(k ? 'Suara aktif' : 'Suara mati'); });
  bK.innerHTML = ic('monitor'); bK.setAttribute('aria-pressed', root.classList.contains('mode-kelas'));
  bK.addEventListener('click', () => {
    const on = root.classList.toggle('mode-kelas');
    try { localStorage.setItem(KUNCI.kelas, on ? '1' : '0'); } catch (e) {}
    bK.setAttribute('aria-pressed', on); SoundEffects.klik();
    tampilkanToast(on ? '📺 Mode Kelas aktif: tampilan diperbesar' : 'Mode Kelas nonaktif');
  });
  bL.innerHTML = ic('expand');
  if (!document.documentElement.requestFullscreen) bL.hidden = true;
  bL.addEventListener('click', () => {
    SoundEffects.klik();
    if (!document.fullscreenElement) { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); }
    else { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
  });
})();

function tampilkanToast(p) {
  const w = $('wadahToast'), t = document.createElement('div');
  t.className = 'toast'; t.textContent = p; w.appendChild(t);
  while (w.children.length > 3) w.removeChild(w.firstChild);
  setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = '0'; t.style.transform = 'translateY(10px)'; setTimeout(() => t.remove(), 320); }, 2800);
}

/* ================= PWA: pasang aplikasi & mode offline ================= */
let promptPasang = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptPasang = e; $('btnPasang').hidden = false; });
addEventListener('appinstalled', () => { $('btnPasang').hidden = $('btnPasangFooter').hidden = true; promptPasang = null; tampilkanToast('✅ Aplikasi terpasang di perangkat ini.'); });
function pasangAplikasi() { if (!promptPasang) return; promptPasang.prompt(); promptPasang = null; $('btnPasang').hidden = true; }
// Tombol "Pasang Aplikasi" di footer: pasang langsung bila browser mendukung; bila tidak, tampilkan cara pasang sesuai perangkat.
const sudahTerpasang = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
if (sudahTerpasang()) $('btnPasangFooter').hidden = true;
function pasangDariFooter() {
  if (promptPasang) { pasangAplikasi(); return; }
  if (typeof bukaBantuan !== 'function') return;
  bukaBantuan();
  const ua = navigator.userAgent;
  const jenis = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/i.test(ua) ? 'android' : 'laptop';
  document.querySelectorAll('#modalBantuan details[data-perangkat]').forEach(d => { d.open = d.dataset.perangkat === jenis; });
  const d = document.querySelector('#modalBantuan details[data-perangkat="' + jenis + '"]');
  if (d) setTimeout(() => d.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
// Statistik Cloudflare Web Analytics: hanya di situs online (bukan file lokal/localhost).
// spa:false → membuka/menutup jendela (tombol Kembali) tidak dihitung sebagai kunjungan baru.
if (CONFIG.CF_ANALYTICS_TOKEN && location.protocol === 'https:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
  const cf = document.createElement('script');
  cf.defer = true; cf.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  cf.setAttribute('data-cf-beacon', JSON.stringify({ token: CONFIG.CF_ANALYTICS_TOKEN, spa: false }));
  document.head.appendChild(cf);
}

/* ================= LAYAR MEMUAT & SAMBUTAN ================= */
// Nama portal berhuruf warna-warni (dipakai di layar sambutan & hero)
const WARNA_HURUF = ['#FF7A1A', '#2F80FF', '#FFC21A', '#22B573', '#F4405F', '#9B5CF6', '#14B8C4'];
function hurufWarna(teks) {
  let n = 0;
  return String(teks).trim().split(/\s+/).map(kata => '<span class="kata" aria-hidden="true">' + Array.from(kata).map(c => {
    const i = n++;
    return `<span class="huruf" style="--w:${WARNA_HURUF[i % WARNA_HURUF.length]};--d:${i * 60}ms;--r:${(i % 2 ? -1 : 1) * (2 + (i % 3))}deg">${esc(c)}</span>`;
  }).join('') + '</span>').join(' ') + '<span class="sr-only">' + esc(teks) + '</span>';
}
const PERNAH_DATANG = !!localStorage.getItem(KUNCI.pernah);   // dibaca sebelum initData menandai kunjungan
const Pemuat = (() => {
  const el = $('pemuat'), html = document.documentElement;
  const nonaktif = { selesai() {}, gagal() {} };
  window.PEMUAT_AKTIF = true;
  if (!el) return nonaktif;
  let sudahDisambut = false;
  try { sudahDisambut = CONFIG.PEMUAT === 'sekali' && !!sessionStorage.getItem('eduplay_sambut'); } catch (e) {}
  if (html.classList.contains('tanpa-pemuat') || sudahDisambut) { el.remove(); html.classList.remove('kunci-gulir'); return nonaktif; }

  const PESAN = ['Menyiapkan papan permainan…', 'Menyusun kartu game…', 'Mengasah pensil warna…', 'Menghitung bintang…', 'Membuka kotak ide…', 'Sebentar lagi siap!'];
  const MIN = 1400, MAKS = 10000, t0 = Date.now();
  let p = 0, siap = false, tampil = false, jumlah = 0, iPesan = 0, gagalMuat = false, sampulSiap = false;
  $('pemuatNama').textContent = CONFIG.NAMA;
  if (CONFIG.LOGO) { const li = $('pemuatLogo').querySelector('img'); if (li) li.src = CONFIG.LOGO; }

  // Ilustrasi sampul (opsional): dimuat diam-diam selama progres berjalan.
  const SB = CONFIG.SAMBUTAN || {};
  if (!(SB.lanskap || SB.potret)) el.classList.remove('tema-sampul');      // tanpa sampul: kembali ke latar ungu
  if (SB.lanskap || SB.potret) {
    $('pemuatSampul').hidden = false;                                         // tampil samar selama memuat
    const img = $('pemuatSampulImg'), sumber = $('pemuatSampulPotret');
    if (SB.potret) sumber.srcset = SB.potret; else sumber.remove();
    img.onload = () => { sampulSiap = true; if (tampil) pasangSampul(); };
    img.onerror = () => { sampulSiap = false; $('pemuatSampul').hidden = true; };
    img.src = SB.lanskap || SB.potret;
  }
  function pasangSampul() { $('pemuatSampul').hidden = false; el.classList.add('ada-sampul'); }

  // Tombol layar penuh (berguna di papan interaktif); klik tidak ikut "masuk".
  const bL = $('pemuatLayar');
  if (document.documentElement.requestFullscreen) {
    bL.hidden = false;
    bL.addEventListener('click', e => {
      e.stopPropagation();
      const q = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      if (q && q.catch) q.catch(() => {});
    });
  }
  try { if (window.speechSynthesis) speechSynthesis.getVoices(); } catch (e) {}   // memancing daftar suara dimuat lebih awal
  const tPesan = setInterval(() => { iPesan = (iPesan + 1) % PESAN.length; $('pemuatPesan').textContent = PESAN[iPesan]; }, 1100);

  // Progres dihitung dari waktu nyata (bukan per frame), jadi tetap tepat walau frame tersendat
  // (HP lambat / tab di latar belakang). Penghitung cadangan menjaga progres tetap jalan.
  let tSiap = 0, pSiap = 0, beres = false;
  function gambar() {
    if (beres) return true;
    const lama = Date.now() - t0;
    if (!tSiap && ((siap && lama >= MIN) || lama >= MAKS)) { tSiap = Date.now(); pSiap = p; }
    p = tSiap ? pSiap + (100 - pSiap) * Math.min(1, (Date.now() - tSiap) / 450) : 92 * (1 - Math.exp(-lama / 1100));
    $('pemuatBar').style.width = p.toFixed(1) + '%';
    $('pemuatPersen').textContent = Math.floor(p) + '%';
    $('pemuatBarWadah').setAttribute('aria-valuenow', Math.floor(p));
    if (p >= 99.95) {
      beres = true; clearInterval(tPesan); clearInterval(tCadangan);
      $('pemuatPesan').textContent = 'Siap! ✨'; setTimeout(sapa, 300);
    }
    return beres;
  }
  const tCadangan = setInterval(gambar, 200);
  (function putaran() { if (!gambar()) requestAnimationFrame(putaran); })();

  function salamWaktu() {
    const j = new Date().getHours();
    if (j >= 4 && j < 11) return ['Selamat pagi', '☀️'];
    if (j >= 11 && j < 15) return ['Selamat siang', '🌤️'];
    if (j >= 15 && j < 18) return ['Selamat sore', '🌇'];
    return ['Selamat malam', '🌙'];
  }
  function teksSub() {
    if (gagalMuat && !jumlah) return '📶 Internet sedang lambat. Koleksi muncul begitu koneksi tersambung.';
    return (jumlah ? '✅ ' + fmt(jumlah) + ' game siap dimainkan · ' : '') + 'ketuk di mana saja untuk masuk';
  }
  function sapa() {
    if (tampil) return; tampil = true;
    const s = salamWaktu(), nama = String(localStorage.getItem(KUNCI.nama) || '').trim().split(/\s+/).slice(0, 3).join(' ').slice(0, 30);
    $('pemuatSalam').innerHTML = esc(s[0] + (nama ? ', ' + nama : '') + '!') + ' <span class="lambai">' + (nama ? '👋' : s[1]) + '</span>';
    $('pemuatJudulKecil').textContent = PERNAH_DATANG ? 'Selamat datang kembali di' : 'Selamat datang di';
    $('pemuatNamaWarna').innerHTML = hurufWarna(CONFIG.NAMA);
    $('pemuatPita').textContent = CONFIG.SLOGAN;
    $('pemuatSub').textContent = teksSub();
    if (sampulSiap) pasangSampul();
    const m = (CONFIG.MASKOT || {}).sapa;
    if (m && !sampulSiap) { const mi = $('pemuatMaskot'); mi.onerror = () => { mi.hidden = true; $('pemuatLogo').hidden = false; }; mi.src = m; mi.hidden = false; $('pemuatLogo').hidden = true; }
    el.classList.add('tahap-sapa');
    $('pemuatMuat').hidden = true; $('pemuatSapa').hidden = false;
    setTimeout(() => { try { $('pemuatMasuk').focus({ preventScroll: true }); } catch (e) {} }, 60);
    el.addEventListener('click', masuk);
    addEventListener('keydown', tombol);
  }
  function tombol(e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); masuk(); } }
  function ucapkan() {
    if (!CONFIG.SUARA_SAMBUTAN || !SoundEffects.isAktif || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    try {
      const suara = speechSynthesis.getVoices().filter(v => /^id([-_]|$)/i.test(v.lang));
      if (!suara.length) return;                                // tanpa suara Bahasa Indonesia: jangan dipaksa (lafal jadi aneh)
      const u = new SpeechSynthesisUtterance(salamWaktu()[0] + '! Selamat datang di ' + CONFIG.NAMA + '. Ayo belajar sambil bermain!');
      u.voice = suara.filter(v => /google/i.test(v.name))[0] || suara[0]; u.lang = u.voice.lang; u.rate = 1; u.pitch = 1.1;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  }
  function masuk() {
    if (!tampil || el.classList.contains('keluar')) return;
    removeEventListener('keydown', tombol);
    try { sessionStorage.setItem('eduplay_sambut', '1'); } catch (e) {}
    SoundEffects.sukses(); ucapkan();
    el.classList.add('keluar'); html.classList.remove('kunci-gulir');
    gulirPaketSekali();
    setTimeout(() => { el.remove(); }, 550);
  }
  return {
    selesai(n) { siap = true; if (n) jumlah = n; if (tampil) $('pemuatSub').textContent = teksSub(); },
    gagal() { gagalMuat = true; siap = true; if (tampil) $('pemuatSub').textContent = teksSub(); }
  };
})();

/* ================= INISIALISASI ================= */
(function siapkan() {
  document.querySelectorAll('.pilih-fase').forEach(s => { s.innerHTML = FASE.map(f => `<option value="${esc(f.k)}">${esc(f.j)}${f.k !== 'Umum' ? ' (' + esc(f.k) + ')' : ''}</option>`).join(''); });
  ['namaPortal', 'namaFooter', 'namaFooter2'].forEach(i => { const el = $(i); if (el) el.textContent = CONFIG.NAMA; });
  ['sloganPortal', 'sloganFooter'].forEach(i => { const el = $(i); if (el) el.textContent = CONFIG.SLOGAN; });
  if (CONFIG.LOGO_TULISAN) $('heroLockup').src = CONFIG.LOGO_TULISAN;
  $('tahun').textContent = new Date().getFullYear();
  if (CONFIG.LOGO) document.querySelectorAll('.logo img').forEach(img => { img.src = CONFIG.LOGO; });
  const m = CONFIG.MASKOT || {};
  if (m.sapa) { const im = $('ctaMaskot'); im.onerror = () => { im.hidden = true; $('cta').classList.remove('ada-maskot'); }; im.src = m.sapa; im.hidden = false; $('cta').classList.add('ada-maskot'); }
  pasangIkon(); setThumbMode('url');
})();
window.addEventListener('DOMContentLoaded', initData);
