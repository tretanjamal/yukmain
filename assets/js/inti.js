/* =====================================================================
   Yuk Main — inti bersama (portal & laman admin)
   Utilitas, ikon, aturan kategori/fase/mapel, alamat pendek game, sampul otomatis.
   Dibaca juga oleh tools/buat-halaman-game.mjs. Butuh: config.js (CONFIG).
   sampulCadangan() memakai cariGame() yang disediakan halaman pemakai.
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
  { k: 'Fase E', j: 'SMA/SMK/MA Kelas 10', s: 'SMA 10', i: '🎓' },
  { k: 'Fase F', j: 'SMA/SMK/MA Kelas 11–12', s: 'SMA 11–12', i: '🏅' },
  { k: 'Umum', j: 'Semua jenjang', s: 'Semua jenjang', i: '🌈' }
];
// Mata pelajaran per fase untuk form Ajukan Karya. Nilai disimpan apa adanya; PAI/PJOK/IPAS memakai singkatan yang sudah dipakai data lama.
const MAPEL_AGAMA = ['PAI', 'Pendidikan Agama Kristen', 'Pendidikan Agama Katolik', 'Pendidikan Agama Hindu', 'Pendidikan Agama Buddha', 'Pendidikan Agama Khonghucu'];
const MAPEL_SENI = ['Seni Musik', 'Seni Rupa', 'Seni Tari', 'Seni Teater'];
const MAPEL_MADRASAH = ["Al-Qur'an Hadis", 'Akidah Akhlak', 'Fikih', 'Sejarah Kebudayaan Islam', 'Bahasa Arab'];
const MAPEL_LAIN = ['Umum', 'Literasi', 'Numerasi', 'Bimbingan dan Konseling', 'Kokurikuler / P5', 'Pendidikan Lingkungan', 'Bahasa Daerah', 'Muatan Lokal'];
const MAPEL_SD = MAPEL_AGAMA.concat(['Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika', 'IPAS', 'PJOK'], MAPEL_SENI, ['Bahasa Inggris']);
const MAPEL_SMP = MAPEL_AGAMA.concat(['Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika', 'IPA', 'IPS', 'Bahasa Inggris', 'PJOK', 'Informatika'], MAPEL_SENI, ['Prakarya', 'Koding & Kecerdasan Artifisial']);
const MAPEL_SMA = MAPEL_AGAMA.concat(['Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris', 'PJOK', 'Sejarah', 'Informatika', 'IPA', 'Fisika', 'Kimia', 'Biologi', 'IPS', 'Sosiologi', 'Ekonomi', 'Geografi'], MAPEL_SENI, ['Prakarya dan Kewirausahaan', 'Koding & Kecerdasan Artifisial']);
const MAPEL_SMA_LANJUT = ['Matematika Tingkat Lanjut', 'Bahasa Indonesia Tingkat Lanjut', 'Bahasa Inggris Tingkat Lanjut', 'Antropologi', 'Bahasa Jepang', 'Bahasa Jerman', 'Bahasa Mandarin', 'Bahasa Prancis', 'Bahasa Korea'];
// SMK (Kurikulum Merdeka): kelompok umum + kejuruan; program keahlian dipakai guru produktif sebagai "mapel".
const MAPEL_SMK_UMUM = MAPEL_AGAMA.concat(['Pendidikan Pancasila', 'Bahasa Indonesia', 'PJOK', 'Sejarah', 'Seni Budaya']);
const MAPEL_SMK_E = ['Matematika', 'Bahasa Inggris', 'Informatika', 'Projek IPAS', 'Dasar-dasar Program Keahlian', 'Koding & Kecerdasan Artifisial'];
const MAPEL_SMK_F = ['Matematika', 'Bahasa Inggris', 'Konsentrasi Keahlian', 'Projek Kreatif dan Kewirausahaan', 'Praktik Kerja Lapangan (PKL)', 'Mata Pelajaran Pilihan', 'Koding & Kecerdasan Artifisial'];
const PROGRAM_KEAHLIAN_SMK = ['Agribisnis Perikanan', 'Agribisnis Tanaman', 'Agribisnis Ternak', 'Agriteknologi Pengolahan Hasil Pertanian', 'Akuntansi dan Keuangan Lembaga',
  'Animasi', 'Broadcasting dan Perfilman', 'Desain dan Produksi Busana', 'Desain dan Produksi Kriya', 'Desain Komunikasi Visual', 'Desain Pemodelan dan Informasi Bangunan',
  'Farmasi', 'Kecantikan dan Spa', 'Kehutanan', 'Kimia Analisis', 'Kuliner', 'Layanan Kesehatan', 'Manajemen Perkantoran dan Layanan Bisnis', 'Nautika Kapal Niaga',
  'Nautika Kapal Penangkap Ikan', 'Pekerjaan Sosial', 'Pemasaran', 'Pengembangan Perangkat Lunak dan Gim', 'Perhotelan', 'Seni Pertunjukan', 'Seni Rupa',
  'Sistem Informasi, Jaringan, dan Aplikasi', 'Teknik Elektronika', 'Teknik Energi Terbarukan', 'Teknik Furnitur', 'Teknik Geologi Pertambangan', 'Teknik Geospasial',
  'Teknik Jaringan Komputer dan Telekomunikasi', 'Teknik Kimia Industri', 'Teknik Komputer dan Jaringan', 'Teknik Konstruksi dan Perumahan', 'Teknik Konstruksi Kapal',
  'Teknik Ketenagalistrikan', 'Teknik Logistik', 'Teknik Mesin', 'Teknik Otomotif', 'Teknik Pengelasan dan Fabrikasi Logam', 'Teknik Perminyakan', 'Teknik Pesawat Udara',
  'Teknik Tekstil', 'Teknika Kapal Niaga', 'Teknika Kapal Penangkap Ikan', 'Teknologi Laboratorium Medik', 'Usaha Layanan Wisata'];
const MAPEL_MA = MAPEL_MADRASAH.concat(['Ilmu Tafsir', 'Ilmu Hadis', 'Ushul Fikih', 'Ilmu Kalam', 'Akhlak']);
const MAPEL_FASE = {
  'Fase Fondasi': [['PAUD / TK (elemen capaian)', ['Nilai Agama dan Budi Pekerti', 'Jati Diri', 'Literasi', 'Matematika', 'Sains', 'Teknologi dan Rekayasa', 'Seni']], ['RA', ['Pendidikan Agama Islam (RA)']]],
  'Fase A': [['SD', MAPEL_SD], ['MI', MAPEL_MADRASAH]],
  'Fase B': [['SD', MAPEL_SD], ['MI', MAPEL_MADRASAH]],
  'Fase C': [['SD', MAPEL_SD.concat(['Koding & Kecerdasan Artifisial'])], ['MI', MAPEL_MADRASAH]],
  'Fase D': [['SMP', MAPEL_SMP], ['MTs', MAPEL_MADRASAH]],
  'Fase E': [['SMA', MAPEL_SMA], ['MA', MAPEL_MA]],
  'Fase F': [['SMA', MAPEL_SMA.concat(MAPEL_SMA_LANJUT)], ['MA', MAPEL_MA]],
  // Pilihan SMK di form: nilainya "SMK:Fase E/F", yang disimpan tetap "Fase E/F".
  'SMK:Fase E': [['SMK – umum', MAPEL_SMK_UMUM], ['SMK – kejuruan', MAPEL_SMK_E], ['SMK – program keahlian', PROGRAM_KEAHLIAN_SMK]],
  'SMK:Fase F': [['SMK – umum', MAPEL_SMK_UMUM], ['SMK – kejuruan', MAPEL_SMK_F], ['SMK – program keahlian', PROGRAM_KEAHLIAN_SMK]]
};
const LABEL_MAPEL = { PAI: 'Pendidikan Agama Islam (PAI)', PJOK: 'PJOK (Pendidikan Jasmani)', IPAS: 'IPAS (IPA & IPS)', Umum: 'Umum / lintas mapel' };
// Grup mapel untuk satu fase; "Umum" (semua jenjang) = gabungan semua tanpa dobel.
function mapelUntukFase(fase) {
  let grup = MAPEL_FASE[fase];
  if (!grup) {
    const per = {};
    Object.keys(MAPEL_FASE).forEach(f => MAPEL_FASE[f].forEach(([n, l]) => { const k = /^(MI|MTs|MA|RA)$/.test(n) ? 'Madrasah' : /SMK/.test(n) ? 'SMK' : 'Mapel'; (per[k] = per[k] || []).push(...l); }));
    grup = Object.keys(per).map(k => [k === 'Mapel' ? 'PAUD–SMA' : k, per[k].filter((x, i, a) => a.indexOf(x) === i)]);
  }
  return grup.concat([['Lainnya', MAPEL_LAIN]]);
}
const ALIAS_MAPEL = {
  'ipa': 'IPA', 'ipas': 'IPAS', 'ips': 'IPS', 'pai': 'PAI', 'pjok': 'PJOK', 'tik': 'Informatika', 'ipa / sains': 'IPA',
  'pkn': 'Pendidikan Pancasila', 'ppkn': 'Pendidikan Pancasila', 'pendidikan pancasila': 'Pendidikan Pancasila',
  'koding dan ka': 'Koding & Kecerdasan Artifisial', 'koding & ka': 'Koding & Kecerdasan Artifisial', 'koding dan kecerdasan artifisial': 'Koding & Kecerdasan Artifisial',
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
// Label di beranda: nama fase saja (SMA/SMK/MA berbagi Fase E–F, jadi nama jenjang bisa menyesatkan).
const labelFase = f => !f || f.k === 'Umum' ? 'Semua jenjang' : f.k;
function normMapel(m) {
  const t = String(m || '').trim().replace(/\s+/g, ' ');
  if (!t) return 'Umum';
  const a = ALIAS_MAPEL[t.toLowerCase()];
  if (a) return a;
  return t === t.toLowerCase() ? t.replace(/(^|\s)(\S)/g, (_, s, c) => s + c.toUpperCase()) : t;
}
// Urutan sorotan diatur admin (pengaturan "urutan_sorot" = daftar id dipisah koma); sisanya terbaru lebih dulu.
function urutkanSorotan(list, urutan) {
  const u = String(urutan || '').split(',').map(s => s.trim()).filter(Boolean);
  const pos = id => { const i = u.indexOf(id); return i === -1 ? 1e9 : i; };
  return list.slice().sort((a, b) => (pos(a.id) - pos(b.id)) || (b.waktu - a.waktu));
}
/* ---- Rapikan nama kreator & sekolah (sama persis di inti.js dan Code.gs) ---- */
const SINGKATAN_SEKOLAH = { UPTD: 'UPTD', UPT: 'UPT', SDN: 'SDN', SMPN: 'SMPN', SMAN: 'SMAN', SMKN: 'SMKN', MIN: 'MIN', MTSN: 'MTsN', MAN: 'MAN', SD: 'SD', SMP: 'SMP', SMA: 'SMA', SMK: 'SMK',
  MI: 'MI', MTS: 'MTs', MA: 'MA', TK: 'TK', TKN: 'TKN', KB: 'KB', RA: 'RA', PAUD: 'PAUD', SLB: 'SLB', SLBN: 'SLBN', SDIT: 'SDIT', SMPIT: 'SMPIT', SMAIT: 'SMAIT', IT: 'IT', PGRI: 'PGRI',
  YPI: 'YPI', TPQ: 'TPQ', PKBM: 'PKBM', SPS: 'SPS', TPA: 'TPA', PP: 'PP', MTSS: 'MTsS', MAS: 'MAS', MIS: 'MIS', SDS: 'SDS', SMPS: 'SMPS', SMAS: 'SMAS', SMKS: 'SMKS', NU: 'NU' };
const GELAR_BAKU = ['S.Pd', 'S.Pd.I', 'S.Pd.SD', 'S.Pd.Gr', 'M.Pd', 'M.Pd.I', 'S.Si', 'M.Si', 'S.Kom', 'M.Kom', 'S.Ag', 'M.Ag', 'S.E', 'M.M', 'S.H', 'S.T', 'S.Sos', 'S.Hum', 'M.Hum',
  'S.Psi', 'S.IP', 'S.S', 'S.Kep', 'S.Tr.Kom', 'Gr', 'Lc', 'Ns', 'Dr', 'Drs', 'Dra', 'H', 'Hj', 'Ir', 'Prof'];
const kapitalKata = w => w.split('-').map(x => x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x).join('-');
const seragamHuruf = w => { const h = w.replace(/[^A-Za-z]/g, ''); return h.length > 0 && (h === h.toUpperCase() || h === h.toLowerCase()); };
function rapikanSekolah(s) {
  let t = String(s || '').replace(/\s+/g, ' ').trim();
  if (/^[-–—.\s]*$/.test(t)) return '';
  // "SD Negeri", "SD N", "sdn" → SDN (begitu juga SMP, SMA, SMK, MI, MTs, MA, TK)
  t = t.replace(/\b(SD|SMP|SMA|SMK|MI|MTS|MA|TK|SLB)\s*N(?:egeri|eg\.?)?\b\.?/gi, (m, j) => j.toUpperCase() + 'N');
  t = t.replace(/\bU\.?P\.?T\.?D\.?(?=\s)/gi, 'UPTD');
  return t.split(' ').map(w => {
    const u = w.toUpperCase().replace(/[.,]+$/, '');
    if (SINGKATAN_SEKOLAH[u]) return SINGKATAN_SEKOLAH[u] + w.slice(u.length);
    if (/\d/.test(w)) return w.toUpperCase();
    if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/i.test(w)) return w.toUpperCase();
    return seragamHuruf(w) ? kapitalKata(w) : w;
  }).join(' ').trim();
}
const kunciSekolah = s => rapikanSekolah(s).toLowerCase().replace(/^upt(d)?\s+/, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
function rapikanGelar(g) {
  const t = String(g || '').replace(/\s+/g, '').replace(/,/g, '.').replace(/\.+$/, '');
  if (!t) return '';
  const k = t.toLowerCase();
  for (let i = 0; i < GELAR_BAKU.length; i++) if (GELAR_BAKU[i].toLowerCase() === k) return GELAR_BAKU[i] + (GELAR_BAKU[i].indexOf('.') === -1 && GELAR_BAKU[i].length <= 4 ? '.' : '');
  return t.split('.').map(x => x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x).join('.');
}
const RE_GELAR = /^(s|m|d)[.,]\s?[a-z]{1,4}([.,]\s?[a-z]{1,4})*\.?$|^(dr|drs|dra|gr|lc|ns|ir|prof)\.?$/i;
const RE_GELAR_DEPAN = /^(dr|drs|dra|h|hj|ir|prof)\.$/i;
function pisahNama(s) {
  const t = String(s || '').replace(/\s+/g, ' ').trim()   // "S,pd" / "S. Pd" → "S.pd"
    .replace(/(^|\s)([SsMm])\s?[,.]\s?(pd|si|kom|ag|e|h|t|sos|hum|psi|ip|kep|ked|farm|ds|sn|s|m|ak|tr)(?=$|[\s,.])/gi, '$1$2.$3');
  if (/^[-–—.\s]*$/.test(t)) return { depan: [], nama: '', gelar: [] };
  const koma = t.split(',');
  let kata = koma[0].trim().split(' ').filter(Boolean);
  let gelar = koma.slice(1).join(',').split(/[,\s]+/).filter(Boolean);
  const depan = [];
  while (kata.length > 1 && RE_GELAR_DEPAN.test(kata[0])) depan.push(kata.shift());
  while (kata.length > 1 && RE_GELAR.test(kata[kata.length - 1])) gelar.unshift(kata.pop());
  // "S" "Pd" yang terpisah spasi → satu gelar
  const g2 = [];
  gelar.forEach(x => { if (g2.length && /^[a-z]{1,4}\.?$/i.test(x) && /^[sm]\.?$/i.test(g2[g2.length - 1])) g2[g2.length - 1] += '.' + x; else g2.push(x); });
  return { depan: depan, nama: kata.join(' '), gelar: g2 };
}
function rapikanNama(s) {
  const p = pisahNama(s); if (!p.nama) return '';
  const nama = p.nama.split(' ').map(w => seragamHuruf(w) ? kapitalKata(w) : w).join(' ');
  const depan = p.depan.map(rapikanGelar), gelar = p.gelar.map(rapikanGelar).filter(Boolean);
  return (depan.length ? depan.join(' ') + ' ' : '') + nama + (gelar.length ? ', ' + gelar.join(', ') : '');
}
const kunciOrang = s => pisahNama(s).nama.toLowerCase().replace(/[^a-z]/g, '');
/* ---- Banner laman utama (dibuat di dasbor → Tampilan, disimpan di pengaturan "banner") ---- */
const TEMA_BANNER = { ungu: ['#5B21B6', '#A855F7'], oranye: ['#C2410C', '#F59E0B'], hijau: ['#047857', '#22C55E'], biru: ['#075985', '#38BDF8'], merah: ['#BE123C', '#FB7185'], gelap: ['#0F172A', '#475569'] };
function bacaBanner(teks, semua) {
  let L = []; try { L = JSON.parse(teks || '[]'); } catch (e) { L = []; }
  if (!Array.isArray(L)) return [];
  const d = new Date(), kini = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return L.filter(b => b && typeof b === 'object' && (b.judul || b.gambar))
    .filter(b => semua || (b.aktif !== false && (!b.mulai || b.mulai <= kini) && (!b.sampai || b.sampai >= kini)));
}
function htmlBanner(b) {
  const g = String(b.gambar || '').trim();
  const t = TEMA_BANNER[b.tema] || TEMA_BANNER.ungu, img = amanUrl(g) || (/^(\.\/)?assets\/[\w\-./]+$/.test(g) && g.indexOf('..') < 0 ? (/\/admin\//.test(location.pathname) ? '../' : '') + g.replace(/^\.\//, '') : '');
  const link = /^(https?:\/\/|#)/i.test(String(b.link || '').trim()) ? String(b.link).trim() : '';
  const luar = /^https?:\/\//i.test(link) && link.indexOf(location.origin) !== 0;
  const penuh = b.tata === 'penuh' && img;
  return `<div class="banner-slide${penuh ? ' banner-penuh' : ''}${img ? '' : ' tanpa-gambar'}" style="--b1:${t[0]};--b2:${t[1]}">
    ${penuh ? `<img class="banner-latar" src="${esc(img)}" alt="" loading="lazy">` : ''}
    <div class="banner-isi">
      ${b.label ? `<span class="banner-label">${esc(b.label)}</span>` : ''}
      ${b.judul ? `<h2>${esc(b.judul)}</h2>` : ''}
      ${b.teks ? `<p>${esc(b.teks)}</p>` : ''}
      ${link ? `<a class="btn banner-tombol" href="${esc(link)}"${luar ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(b.tombol || 'Lihat selengkapnya')} →</a>` : ''}
    </div>
    ${!penuh && img ? `<div class="banner-gambar"><img src="${esc(img)}" alt="" loading="lazy"></div>` : ''}
  </div>`;
}
/* ---- Login Google (Google Identity Services); dipakai portal (kontributor) & dasbor (admin) ---- */
let janjiGSI = null;
function muatGoogleLogin() {
  if (!CONFIG.GOOGLE_CLIENT_ID) return Promise.resolve(false);
  if (window.google && google.accounts && google.accounts.id) return Promise.resolve(true);
  if (!janjiGSI) janjiGSI = new Promise(ok => {
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = () => ok(!!(window.google && google.accounts && google.accounts.id));
    sc.onerror = () => { janjiGSI = null; ok(false); };
    document.head.appendChild(sc);
  });
  return janjiGSI;
}
async function pasangTombolGoogle(el, callback, teks) {
  if (!el || !(await muatGoogleLogin())) return false;
  google.accounts.id.initialize({ client_id: CONFIG.GOOGLE_CLIENT_ID, callback: callback, cancel_on_tap_outside: true, ux_mode: 'popup' });
  el.innerHTML = '';
  google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: teks || 'signin_with', locale: 'id', width: Math.max(220, Math.min(320, el.clientWidth || 300)) });
  return true;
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
const SLUG_CADANGAN = ['assets', 'backend', 'tools', 'index', '404', 'sitemap', 'robots', 'manifest', 'sw', 'api', 'admin', 'paket', 'game', 'g', 'cv', 'karya', 'setor', 'taneyan', 'papan-data-sd', 'presentasi-mitra', 'presentasi-game-edukasi', 'surat-untuk-ibu', 'kirim', 'main', 'privasi', 'data', 'akun', 'sertifikat'];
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

/* ---------- kode QR: dibuat langsung di perangkat (pustaka qrcode-generator, MIT), dimuat hanya saat dibutuhkan ---------- */
const ASAL_ASET = ((document.currentScript && document.currentScript.src) || '').replace(/js\/inti\.js.*$/, '');
let janjiQR = null;
function muatQR() {
  if (typeof qrcode === 'function') return Promise.resolve();
  if (!janjiQR) janjiQR = new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = ASAL_ASET + 'js/vendor/qrcode.js?v=1';
    s.onload = ok; s.onerror = () => { janjiQR = null; s.remove(); gagal(new Error('Pustaka QR gagal dimuat')); };
    document.head.appendChild(s);
  });
  return janjiQR;
}
function petaQR(teks) {
  if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M'); q.addData(String(teks), 'Byte'); q.make(); return q;
}
/* SVG tajam di ukuran berapa pun (layar kelas/cetak); tepi putih 4 modul sesuai standar */
function svgQR(teks, label) {
  const q = petaQR(teks), n = q.getModuleCount(), m = 4, w = n + m * 2; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + w + '" shape-rendering="crispEdges" role="img" aria-label="' + esc(label || 'Kode QR') + '"><rect width="' + w + '" height="' + w + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
}
/* Gambar PNG untuk diunduh: QR + nama + alamat di bawahnya */
function pngQR(teks, judul, keterangan) {
  const q = petaQR(teks), n = q.getModuleCount(), m = 4, sel = Math.max(8, Math.floor(880 / (n + m * 2))), sisi = (n + m * 2) * sel;
  const bawah = judul || keterangan ? 150 : 0, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = sisi; c.height = sisi + bawah;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * sel, (r + m) * sel, sel, sel);
  x.textAlign = 'center';
  if (judul) { x.font = 'bold 44px Segoe UI, Roboto, Arial, sans-serif'; x.fillStyle = '#1E1B4B'; let t = String(judul); while (t.length > 3 && x.measureText(t).width > sisi - 60) t = t.slice(0, -2) + '…'; x.fillText(t, sisi / 2, sisi + 40); }
  if (keterangan) { x.font = '30px Segoe UI, Roboto, Arial, sans-serif'; x.fillStyle = '#4F46E5'; let t = String(keterangan); while (t.length > 3 && x.measureText(t).width > sisi - 60) t = t.slice(0, -2) + '…'; x.fillText(t, sisi / 2, sisi + 100); }
  return c.toDataURL('image/png');
}
