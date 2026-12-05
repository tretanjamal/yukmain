/* =====================================================================
   Yuk Main — Dasbor Admin (laman admin/)
   Bergantung pada: config.js (CONFIG) dan inti.js (aturan fase/mapel, ikon, sampul, alamat game).
   Sandi diperiksa di server (Apps Script → Script Properties → ADMIN_TOKEN).
   Ditulis tanpa ?. dan ?? agar tetap jalan di browser lama.
   ===================================================================== */
'use strict';

/* ================= STATE ================= */
let GAMES = [], KOMENTAR = [], GALERI = [], FOTO_TUNGGU = [], SETTINGS = {}, ONLINE = 0, DIMUAT = 0;
let LAPORAN = [], HARIAN = [], CEKLINK = [], VERSI = 0;           // dari Code.gs versi 2 (tahap 2)
let GOOGLE_AKTIF = false, KUOTA_EMAIL = -1;                          // dari Code.gs versi 3
const PILIH = new Set();                                             // game yang dicentang untuk aksi massal
const cariGame = id => GAMES.find(x => x.id === id);              // dipakai sampulCadangan() di inti.js
const PORTAL = new URL('../', location.href).href;                  // alamat portal (satu tingkat di atas admin/)
const SIMPAN_SANDI = 'yukmain_admin';
const BAGIAN = {
  beranda: 'Beranda', game: 'Semua game', ajuan: 'Ajuan & draft', laporan: 'Laporan & cek link', kreator: 'Kreator & sekolah', statistik: 'Statistik',
  galeri: 'Galeri', pesan: 'Pesan pengunjung', tampilan: 'Tampilan portal', pengaturan: 'Pengaturan & cadangan'
};
const KUNCI_SETELAN = ['pengumuman', 'nama_pengembang', 'foto_pengembang', 'bio_pengembang', 'link_saweria', 'sosmed_instagram', 'sosmed_youtube', 'sosmed_portofolio',
  'wa_admin', 'qris_gambar', 'unggulan_label', 'unggulan_judul', 'unggulan_deskripsi', 'unggulan_link', 'unggulan_tombol',
  'peran_pengembang', 'hakcipta_gambar', 'hakcipta_sejak', 'hakcipta_teks', 'hakcipta_daftar'];
const G = { q: '', kat: '', fase: '', status: '', urut: 'baru', tampil: 40 };   // filter tabel game
const HARI = 864e5;

/* ================= UTILITAS KECIL ================= */
function toast(p) {
  const w = $('wadahToast'), t = document.createElement('div');
  t.className = 'toast'; t.textContent = p; w.appendChild(t);
  while (w.children.length > 3) w.removeChild(w.firstChild);
  setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, 3000);
}
const tayang = () => GAMES.filter(g => !g.sembunyi);
const isAjuan = g => g.sembunyi && String(g.status || '') === 'menunggu';
const isDraft = g => g.sembunyi && !isAjuan(g);
const tgl = t => t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
function relatif(t) {
  if (!t) return '-';
  const d = (Date.now() - t) / 1000;
  if (d < 3600) return Math.max(1, Math.round(d / 60)) + ' menit lalu';
  if (d < 86400) return Math.round(d / 3600) + ' jam lalu';
  if (d < 86400 * 30) return Math.round(d / 86400) + ' hari lalu';
  return tgl(t);
}
const kunciNama = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
const kosongIsi = s => !String(s || '').trim() || /^[-–—.]+$/.test(String(s).trim());
function petaSlugAdmin() { return buatPetaSlug(tayang()); }
function linkGame(id) { const s = petaSlugAdmin()[id]; return s ? PORTAL + s + '/' : PORTAL + '?game=' + encodeURIComponent(id); }
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const emailGame = g => RE_EMAIL.test(String(g.email || '').trim()) ? String(g.email).trim().toLowerCase() : RE_EMAIL.test(String(g.kontak || '').trim()) ? String(g.kontak).trim().toLowerCase() : '';
const waGame = g => RE_EMAIL.test(String(g.kontak || '').trim()) ? '' : nomorWA(g.kontak);
function kontakHTML(g) {
  const e = emailGame(g), wa = waGame(g), lain = !e && !wa && !kosongIsi(g.kontak) ? g.kontak : '';
  if (!e && !wa && !lain) return '';
  return `<dt>Kontak</dt><dd class="d-kontak">${e ? `<span>✉️ ${esc(e)} <button type="button" class="d-link" data-act="kabari-email" data-id="${esc(g.id)}">kirim email</button></span>` : ''}${wa ? `<span>📱 ${esc(String(g.kontak).replace(/^WA\s*/i, ''))} <a href="https://wa.me/${wa}" target="_blank" rel="noopener">chat WA</a></span>` : ''}${lain ? esc(lain) : ''}</dd>`;
}
function nomorWA(n) { let s = String(n || '').replace(/\D/g, ''); if (s.indexOf('0') === 0) s = '62' + s.slice(1); else if (s.indexOf('8') === 0) s = '62' + s; return s.length >= 10 ? s : ''; }
function unduh(nama, isi, jenis) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isi], { type: jenis }));
  a.download = nama; document.body.appendChild(a); a.click(); a.remove();
}
function kompresFoto(file, maxDim, q) {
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

/* ================= MASALAH DATA ("perlu perhatian") ================= */
function hitungMasalah() {
  const judul = {};
  GAMES.forEach(g => { const k = kunciNama(g.judul); judul[k] = (judul[k] || 0) + 1; });
  const rusak = {}; CEKLINK.forEach(c => { if (c.hasil === 'rusak') rusak[c.gameId] = 1; });
  const aturan = [
    { k: 'rusak', l: 'Link rusak (hasil cek otomatis)', s: 'Link game tidak bisa dibuka saat dicek server. Perbaiki atau sembunyikan.', f: g => !!rusak[g.id] },
    { k: 'sampul', l: 'Belum punya gambar sampul', s: 'Sampul otomatis dipakai. Gambar asli membuat kartu lebih menarik.', f: g => !amanUrl(g.thumbnail) || String(g.thumbnail).indexOf('data:') === 0 },
    { k: 'link', l: 'Link game perlu dicek', s: 'Bukan https, atau link GitHub "blob" yang tidak bisa dimainkan.', f: g => !/^https:\/\//i.test(String(g.url || '').trim()) || /github\.com\/[^/]+\/[^/]+\/blob\//i.test(g.url) },
    { k: 'kembar', l: 'Judul kembar', s: 'Ada lebih dari satu game dengan judul yang sama.', f: g => judul[kunciNama(g.judul)] > 1 },
    { k: 'deskripsi', l: 'Belum ada deskripsi', s: 'Deskripsi membantu guru dan Google memahami isi game.', f: g => kosongIsi(g.deskripsi) },
    { k: 'tujuan', l: 'Belum ada tujuan pembelajaran', s: 'Tujuan pembelajaran tampil di jendela detail game.', f: g => kosongIsi(g.tujuan) },
    { k: 'sekolah', l: 'Sekolah / pembuat kosong', s: 'Isi nama sekolah atau pembuat supaya kreditnya jelas.', f: g => kosongIsi(g.sekolah) || kosongIsi(g.creator) }
  ];
  return aturan.map(a => Object.assign({}, a, { list: GAMES.filter(a.f) }));
}
let MASALAH = [];
const punyaMasalah = g => MASALAH.some(m => m.list.indexOf(g) !== -1);

/* ================= API ================= */
let TOKEN = '';
try { TOKEN = sessionStorage.getItem(SIMPAN_SANDI) || localStorage.getItem(SIMPAN_SANDI) || ''; } catch (e) {}
async function kirim(p) {
  try {
    const r = await fetch(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({}, p, { token: TOKEN })) });
    const j = await r.json();
    if (j && j.error === 'unauthorized') { keluar(true); return null; }
    return j;
  } catch (e) { return null; }
}
async function muatSemua(diam) {
  if (!diam) $('infoMuat').textContent = 'Memuat data…';
  const [pub, adm, foto] = await Promise.all([
    fetch(CONFIG.API_URL).then(r => r.json()).catch(() => null),
    kirim({ action: 'daftar_admin' }),
    kirim({ action: 'galeri_menunggu' })
  ]);
  if (!TOKEN) return false;
  if (!adm || !adm.ok || !Array.isArray(adm.data)) { $('infoMuat').textContent = 'Gagal memuat data. Periksa internet lalu tekan 🔄.'; return false; }
  GAMES = adm.data.map(normalGame).filter(g => g.id);
  VERSI = Number(adm.versi) || 0;
  LAPORAN = adm.laporan || []; HARIAN = adm.harian || []; CEKLINK = adm.ceklink || [];
  GOOGLE_AKTIF = !!adm.googleAktif; KUOTA_EMAIL = typeof adm.kuotaEmail === 'number' ? adm.kuotaEmail : -1;
  PILIH.forEach(id => { if (!cariGame(id)) PILIH.delete(id); });
  if (pub && pub.ok) { KOMENTAR = pub.komentar || []; GALERI = pub.galeri || []; SETTINGS = pub.settings || {}; ONLINE = pub.online || 0; }
  FOTO_TUNGGU = foto && foto.ok ? (foto.data || []) : [];
  DIMUAT = Date.now();
  isiDatalist(); isiFormSetelan(); renderSemua();
  return true;
}

/* ================= MASUK / KELUAR ================= */
function tampilkanLogin() {
  $('layarMuat').hidden = true; $('aplikasi').hidden = true; $('layarLogin').hidden = false;
  setTimeout(() => $('inputSandi').focus(), 50);
  if (CONFIG.GOOGLE_CLIENT_ID) {
    $('loginGoogleAdmin').hidden = false;
    pasangTombolGoogle($('tombolGoogleAdmin'), masukGoogleAdmin).then(ok => { if (!ok) $('loginGoogleAdmin').hidden = true; });
  }
}
// Permintaan tanpa token (untuk login); kirim() memakai token & keluar otomatis bila ditolak.
async function postLangsung(p) {
  try { const r = await fetch(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) }); return await r.json(); }
  catch (e) { return null; }
}
const SIMPAN_NAMA = 'yukmain_admin_nama';
let NAMA_ADMIN = '';
try { NAMA_ADMIN = sessionStorage.getItem(SIMPAN_NAMA) || localStorage.getItem(SIMPAN_NAMA) || ''; } catch (e) {}
function simpanSesi(tok, nama) {
  TOKEN = tok; NAMA_ADMIN = nama || '';
  try { const st = $('ingatSaya').checked ? localStorage : sessionStorage; st.setItem(SIMPAN_SANDI, tok); st.setItem(SIMPAN_NAMA, NAMA_ADMIN); } catch (err) {}
  $('inputSandi').value = '';
  mulai();
}
async function masukGoogleAdmin(resp) {
  const j = await postLangsung({ action: 'masuk_google', untuk: 'admin', credential: resp && resp.credential, ingat: $('ingatSaya').checked });
  if (!j || !j.ok) { toast(j && j.error && j.error !== 'unauthorized' ? j.error : 'Login Google belum aktif di server (Code.gs versi 3).'); return; }
  simpanSesi(j.sesi, j.nama);
}
async function mulai() {
  if (!TOKEN) { tampilkanLogin(); return; }
  $('layarMuat').hidden = false;
  const ok = await muatSemua();
  if (!TOKEN) return;
  $('layarMuat').hidden = true; $('layarLogin').hidden = true; $('aplikasi').hidden = false;
  if (!ok) toast('Data belum termuat. Periksa internet lalu tekan tombol muat ulang.');
  pindah();
}
$('formLogin').addEventListener('submit', async e => {
  e.preventDefault();
  const user = $('inputUser').value.trim(), t = $('inputSandi').value, btn = $('btnLogin');
  btn.disabled = true; btn.textContent = 'Memeriksa…';
  let j = await postLangsung({ action: 'masuk', user: user, sandi: t, ingat: $('ingatSaya').checked });
  if (j && !j.ok && (j.error === 'unauthorized' || j.error === 'aksi tidak dikenal')) {   // Code.gs lama: belum kenal nama pengguna
    const k = await postLangsung({ action: 'auth', token: t });
    j = k && k.ok ? { ok: true, sesi: t, nama: user } : { ok: false, error: k ? 'Kata sandi salah.' : '' };
  }
  btn.disabled = false; btn.textContent = 'Masuk';
  if (!j || !j.ok) { toast((j && j.error) || 'Server tidak terjangkau. Periksa internet.'); $('inputSandi').select(); return; }
  simpanSesi(j.sesi, j.nama);
});
function keluar(kadaluarsa) {
  if (kadaluarsa && !TOKEN) return;            // beberapa permintaan bisa ditolak bersamaan
  TOKEN = ''; NAMA_ADMIN = '';
  try { [sessionStorage, localStorage].forEach(st => { st.removeItem(SIMPAN_SANDI); st.removeItem(SIMPAN_NAMA); }); } catch (e) {}
  try { google.accounts.id.disableAutoSelect(); } catch (e) {}
  GAMES = []; tutupLaci(); tampilkanLogin();
  if (kadaluarsa) toast('Sesi berakhir atau sandi sudah diganti. Silakan masuk lagi.');
}

/* ================= NAVIGASI ================= */
const bagianAktif = () => { const h = location.hash.replace('#', ''); return BAGIAN[h] ? h : 'beranda'; };
function pindah() {
  const b = bagianAktif();
  Object.keys(BAGIAN).forEach(k => { $('b-' + k).hidden = k !== b; });
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('aktif', a.dataset.nav === b));
  $('judulBagian').textContent = BAGIAN[b];
  document.title = BAGIAN[b] + ' — Dasbor Admin ' + CONFIG.NAMA;
  document.body.classList.remove('menu-buka');
  renderBagian(b);
  scrollTo(0, 0);
}
addEventListener('hashchange', pindah);
function renderBagian(b) {
  if (!GAMES.length && !DIMUAT) return;
  ({ beranda: renderBeranda, game: renderTabelGame, ajuan: renderAjuan, laporan: renderLaporan, kreator: renderKreator, statistik: renderStatistik,
    galeri: renderGaleriAdmin, pesan: renderPesan, tampilan: () => { renderSorotAdmin(); renderBannerAdmin(); }, pengaturan: renderTautan })[b]();
}
function renderSemua() {
  MASALAH = hitungMasalah();
  const nA = GAMES.filter(isAjuan).length;
  $('nGame').textContent = GAMES.length || '';
  $('nAjuan').textContent = nA || '';
  $('nFoto').textContent = FOTO_TUNGGU.length || '';
  $('nPesan').textContent = KOMENTAR.length || '';
  $('titikAjuan').hidden = !nA;
  const nL = jumlahLaporan();
  $('nLaporan').textContent = nL || ''; $('titikLaporan').hidden = !nL;
  $('infoMuat').textContent = DIMUAT ? 'Data diperbarui ' + new Date(DIMUAT).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
  renderBagian(bagianAktif());
}

/* ================= KOMPONEN TAMPILAN ================= */
const thumbHTML = (g, kelas) => `<img class="${kelas || 'd-thumb'}" src="${esc(sampul(g))}" alt="" loading="lazy" ${imgErrG(g.id)}>`;
function lencana(g) {
  const b = [];
  if (isAjuan(g)) b.push('<span class="d-lencana kuning">⏳ Menunggu</span>');
  else if (g.sembunyi) b.push('<span class="d-lencana abu">🙈 Draft</span>');
  else b.push('<span class="d-lencana hijau">Tayang</span>');
  if (g.sorot) b.push('<span class="d-lencana ungu">⭐ Sorotan</span>');
  if (isBaru(g)) b.push('<span class="d-lencana biru">Baru</span>');
  return b.join('');
}
function batang(data, opsi) {          // data: [{l, n, sub?, warna?, act?}]
  opsi = opsi || {};
  const maks = Math.max(1, ...data.map(d => d.n));
  return `<div class="d-batang">${data.map(d => `<div class="d-batang-baris"${d.act ? ` data-act="${d.act}" data-v="${esc(d.v)}" role="button" tabindex="0"` : ''}>
      <span class="d-batang-label" title="${esc(d.l)}">${esc(d.l)}</span>
      <span class="d-batang-jalur"><span style="width:${Math.max(d.n ? 2 : 0, Math.round(d.n / maks * 100))}%;${d.warna ? 'background:' + d.warna : ''}"></span></span>
      <span class="d-batang-n">${fmt(d.n)}${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</span></div>`).join('')}</div>`;
}
const kartuAngka = (ikon, n, label, sub, link) => `<${link ? `a href="${link}"` : 'div'} class="d-angka${link ? ' d-angka-link' : ''}"><span class="d-angka-ikon">${ikon}</span><b>${n}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</${link ? 'a' : 'div'}>`;
const daftarMini = (list, isi) => list.length ? `<ol class="d-mini">${list.map(g => `<li><button type="button" data-act="edit" data-id="${esc(g.id)}">${thumbHTML(g, 'd-thumb kecil')}<span><b>${esc(g.judul)}</b><small>${isi(g)}</small></span></button></li>`).join('')}</ol>` : '<p class="catatan">Belum ada data.</p>';

/* ================= BERANDA ================= */
function renderBeranda() {
  const T = tayang(), nA = GAMES.filter(isAjuan).length, nD = GAMES.filter(isDraft).length;
  const klik = T.reduce((s, g) => s + g.clicks, 0);
  const pesan7 = KOMENTAR.filter(k => Date.now() - Number(k.waktu) < 7 * HARI).length;
  const jam = new Date().getHours(), salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
  const perFase = FASE.map(f => ({ l: f.i + ' ' + f.s, n: T.filter(g => g.fase === f.k).length, act: 'saring-fase', v: f.k }));
  const masalah = MASALAH.filter(m => m.list.length);
  const kosongFase = perFase.filter(f => f.n < 3).map(f => f.l.replace(/^\S+\s/, ''));
  $('b-beranda').innerHTML = `
    <div class="d-sapa"><div><h2>${salam}, ${esc(NAMA_ADMIN && NAMA_ADMIN !== 'admin' ? NAMA_ADMIN.split(' ')[0] : 'Admin')} 👋</h2><p>${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <span class="d-sapa-baris">${nA ? `<a class="d-sapa-ajak" href="#ajuan">⏳ <b>${nA} karya</b> menunggu persetujuan →</a>` : '<span class="d-sapa-ajak tenang">✅ Tidak ada ajuan yang menunggu</span>'}
      ${jumlahLaporan() ? `<a class="d-sapa-ajak" href="#laporan">⚠️ <b>${jumlahLaporan()}</b> laporan / link rusak →</a>` : ''}</span></div>
    <div class="d-angka-grid">
      ${kartuAngka('🎮', fmt(T.length), 'Game tayang', nD ? fmt(nD) + ' disembunyikan' : 'semua tayang', '#game')}
      ${kartuAngka('⏳', fmt(nA), 'Menunggu persetujuan', 'kiriman kontributor', '#ajuan')}
      ${kartuAngka('▶️', fmt(klik), 'Kali dimainkan', HARIAN.length ? '+' + fmt(jumlahHari('dimainkan', 7)) + ' dalam 7 hari' : 'rata-rata ' + fmt(Math.round(klik / Math.max(1, T.length))) + ' per game', '#statistik')}
      ${kartuAngka('👀', fmt(SETTINGS.total_pengunjung), 'Kunjungan', HARIAN.length ? '+' + fmt(jumlahHari('kunjungan', 7)) + ' dalam 7 hari · ' + fmt(SETTINGS.pengunjung_unik) + ' unik' : fmt(SETTINGS.pengunjung_unik) + ' pengunjung unik', '#statistik')}
      ${kartuAngka('🟢', fmt(ONLINE), 'Sedang online', 'perkiraan saat ini')}
      ${kartuAngka('💬', fmt(KOMENTAR.length), 'Pesan', fmt(pesan7) + ' dalam 7 hari', '#pesan')}
    </div>
    ${kartuTrenBeranda()}
    <div class="d-dua">${kartuHariRamai()}${kartuKomposisi()}</div>
    <div class="d-dua">
      <div class="d-kartu">
        <h3>⚠️ Perlu perhatian</h3>
        ${masalah.length ? `<div class="d-masalah">${masalah.map(m => `<details><summary><span><b>${esc(m.l)}</b><small>${esc(m.s)}</small></span><em>${m.list.length}</em></summary>
          <ul>${m.list.slice(0, 30).map(g => `<li><button type="button" data-act="edit" data-id="${esc(g.id)}">${esc(g.judul)}${g.sembunyi ? ' <small>(tersembunyi)</small>' : ''}</button></li>`).join('')}${m.list.length > 30 ? `<li><a href="#game" data-act="saring-masalah">… dan ${m.list.length - 30} lainnya</a></li>` : ''}</ul></details>`).join('')}</div>`
          : '<p class="catatan">🎉 Semua data game sudah lengkap.</p>'}
      </div>
      <div class="d-tumpuk">
        <div class="d-kartu">
          <h3>⚡ Tindakan cepat</h3>
          <div class="d-cepat">
            <button type="button" data-act="tambah">➕<span>Tambah game</span></button>
            <a href="#ajuan">📥<span>Periksa ajuan</span></a>
            <a href="#tampilan">📢<span>Ubah pengumuman</span></a>
            <a href="#galeri">🖼️<span>Tambah foto galeri</span></a>
            <button type="button" data-act="unduh-csv">💾<span>Unduh cadangan</span></button>
            <a href="${esc(PORTAL)}" target="_blank" rel="noopener">↗️<span>Lihat portal</span></a>
          </div>
        </div>
      </div>
    </div>
    <div class="d-dua">
      <div class="d-kartu">
        <h3>🗺️ Peta isi per fase</h3>
        <p class="catatan">${kosongFase.length ? 'Masih sedikit (di bawah 3 game): <b>' + esc(kosongFase.join(', ')) + '</b>. Cocok jadi sasaran karya berikutnya.' : 'Semua fase sudah punya minimal 3 game.'} Klik baris untuk melihat gamenya.</p>
        ${batang(perFase)}
      </div>
      <div class="d-tumpuk">
        <div class="d-kartu"><h3>🔥 Paling sering dimainkan</h3>${daftarMini(T.slice().sort((a, b) => b.clicks - a.clicks).slice(0, 5), g => fmt(g.clicks) + 'x dimainkan · ' + esc(faseInfo(g.fase).s))}</div>
        <div class="d-kartu"><h3>🆕 Baru masuk</h3>${daftarMini(GAMES.slice().sort((a, b) => b.waktu - a.waktu).slice(0, 5), g => relatif(g.waktu) + ' · ' + esc(g.creator) + (g.sembunyi ? ' · tersembunyi' : ''))}</div>
      </div>
    </div>`;
  gambarGrafikBeranda();
}

/* ================= GRAFIK INTERAKTIF (beranda) =================
   Satu ukuran per grafik (tanpa dua sumbu), arahkan kursor / tekan panah untuk melihat angka, tabel tersedia. */
const TREN = { m: 'kunjungan', r: 30 };
const METRIK = { kunjungan: ['👀 Kunjungan', 'kunjungan'], dimainkan: ['▶️ Dimainkan', 'kali dimainkan'], unik: ['🆕 Pengunjung baru', 'pengunjung baru'] };
const WARNA_KAT = { 'k-gim': 'var(--g1)', 'k-mpi': 'var(--g2)', 'k-lab': 'var(--g3)' };
function deretHarian(k, n, mundur) {
  const peta = {}; HARIAN.forEach(h => { peta[h.tanggal] = h; });
  const L = [];
  for (let i = n - 1 + mundur; i >= mundur; i--) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); L.push({ d: d, n: Number((peta[tglKunci(d)] || {})[k]) || 0 }); }
  return L;
}
const jumlahDeret = L => L.reduce((s, x) => s + x.n, 0);
function langkahRapi(maks) { const kasar = maks / 4, p = Math.pow(10, Math.floor(Math.log10(Math.max(1, kasar)))), r = kasar / p; return Math.max(1, (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p); }
const fmtPendek = v => v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0).replace('.', ',') + 'rb' : String(v);
const tglPendek = d => d.getDate() + '/' + (d.getMonth() + 1);
function tipEl() {
  let t = $('grafikTip');
  if (!t) { t = document.createElement('div'); t.id = 'grafikTip'; t.className = 'g-tip'; t.hidden = true; document.body.appendChild(t); }
  return t;
}
function tampilTip(x, y, label, nilai) {
  const t = tipEl(), b = document.createElement('b'), s = document.createElement('span');
  b.textContent = nilai; s.textContent = label; t.textContent = ''; t.appendChild(b); t.appendChild(s); t.hidden = false;
  const w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = Math.min(innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px';
  t.style.top = (y - h - 12 < 8 ? y + 16 : y - h - 12) + 'px';
}
function sembunyiTip() { const t = $('grafikTip'); if (t) t.hidden = true; }
// Tooltip umum untuk elemen ber-data-tip (batang, segmen)
['pointerover', 'focusin'].forEach(ev => document.addEventListener(ev, e => {
  const el = e.target.closest && e.target.closest('[data-tip]'); if (!el) return;
  const r = el.getBoundingClientRect(); tampilTip(r.left + r.width / 2, r.top, el.getAttribute('data-tip'), el.getAttribute('data-nilai'));
}));
['pointerout', 'focusout'].forEach(ev => document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('[data-tip]')) sembunyiTip(); }));
addEventListener('scroll', sembunyiTip, { passive: true });

function kartuTrenBeranda() {
  if (!HARIAN.length) return `<div class="d-kartu"><h3>📈 Tren harian</h3><p class="catatan">${VERSI >= 2 ? 'Data harian mulai dicatat sejak Code.gs versi baru dipasang. Grafik muncul setelah ada kunjungan.' : 'Aktif setelah Code.gs versi baru dipasang & di-deploy.'}</p></div>`;
  const L = deretHarian(TREN.m, TREN.r, 0), total = jumlahDeret(L), m = METRIK[TREN.m];
  const lalu = TREN.r <= 45 ? jumlahDeret(deretHarian(TREN.m, TREN.r, TREN.r)) : 0;
  const ubah = lalu ? Math.round((total - lalu) / lalu * 100) : null;
  return `<div class="d-kartu d-tren">
    <div class="d-tren-kepala">
      <div><h3>📈 Tren ${esc(m[0].replace(/^\S+\s/, '').toLowerCase())}</h3>
        <p class="d-tren-angka"><b>${fmt(total)}</b><span>${esc(m[1])} · ${TREN.r} hari terakhir</span>${ubah !== null ? `<em class="${ubah >= 0 ? 'naik' : 'turun'}">${ubah >= 0 ? '▲' : '▼'} ${Math.abs(ubah)}%<small> dibanding ${TREN.r} hari sebelumnya</small></em>` : ''}</p></div>
      <div class="d-tren-pilih">
        <div class="d-segmen" role="group" aria-label="Data yang ditampilkan">${Object.keys(METRIK).map(k => `<button type="button" data-act="tren-m" data-v="${k}" aria-pressed="${k === TREN.m}">${METRIK[k][0]}</button>`).join('')}</div>
        <div class="d-segmen" role="group" aria-label="Rentang waktu">${[7, 30, 90].map(r => `<button type="button" data-act="tren-r" data-v="${r}" aria-pressed="${r === TREN.r}">${r} hari</button>`).join('')}</div>
      </div>
    </div>
    <div class="g-wadah" id="grafikTren" tabindex="0" role="img" aria-label="Grafik ${esc(m[1])} per hari, ${TREN.r} hari terakhir, total ${fmt(total)}. Tekan panah kiri/kanan untuk membaca tiap hari."></div>
    <details class="g-tabel"><summary>Lihat sebagai tabel</summary><div class="d-tabel-wadah"><table class="d-tabel"><thead><tr><th>Tanggal</th><th class="kanan">${esc(m[0])}</th></tr></thead>
      <tbody>${L.slice().reverse().map(x => `<tr><td>${esc(x.d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td class="kanan">${fmt(x.n)}</td></tr>`).join('')}</tbody></table></div></details>
  </div>`;
}
function gambarTren() {
  const el = $('grafikTren'); if (!el) return;
  const L = deretHarian(TREN.m, TREN.r, 0), satuan = METRIK[TREN.m][1];
  const W = Math.max(280, Math.round(el.clientWidth)), H = W < 520 ? 200 : 250, pl = 40, pr = 14, pt = 22, pb = 28;
  const maks = Math.max(1, ...L.map(p => p.n)), st = langkahRapi(maks), atas = Math.ceil(maks / st) * st;
  const lebar = (W - pl - pr) / Math.max(1, L.length - 1);
  const x = i => pl + i * lebar, y = v => pt + (H - pt - pb) * (1 - v / atas);
  const garis = L.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(p.n).toFixed(1)).join('');
  const isi = garis + 'L' + x(L.length - 1).toFixed(1) + ',' + y(0) + 'L' + x(0) + ',' + y(0) + 'Z';
  const grid = []; for (let v = 0; v <= atas; v += st) grid.push(`<line class="g-grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="g-sumbu" x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${fmtPendek(v)}</text>`);
  const tiap = TREN.r === 7 ? 1 : TREN.r === 30 ? (W < 520 ? 7 : 5) : (W < 520 ? 30 : 15);
  const lbX = L.map((p, i) => (L.length - 1 - i) % tiap === 0 ? `<text class="g-sumbu" x="${x(i)}" y="${H - 8}" text-anchor="${i === L.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}">${tglPendek(p.d)}</text>` : '').join('');
  const iMaks = L.map(p => p.n).lastIndexOf(maks);
  const labelMaks = L[iMaks].n ? `<text class="g-nilai" x="${Math.min(W - pr, Math.max(pl + 12, x(iMaks)))}" y="${y(maks) - 9}" text-anchor="middle">${fmt(maks)}</text>` : '';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <defs><linearGradient id="gIsiTren" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--g1);stop-opacity:.26"/><stop offset="1" style="stop-color:var(--g1);stop-opacity:0"/></linearGradient></defs>
    ${grid.join('')}${lbX}
    <path class="g-isi" d="${isi}" fill="url(#gIsiTren)"/><path class="g-garis" d="${garis}"/>${labelMaks}
    <line class="g-silang" x1="0" x2="0" y1="${pt}" y2="${H - pb}" visibility="hidden"/><circle class="g-titik" r="5" visibility="hidden"/>
    <rect class="g-sentuh" x="${pl - lebar / 2}" y="0" width="${W - pl - pr + lebar}" height="${H}"/></svg>`;
  const svg = el.querySelector('svg'), sil = svg.querySelector('.g-silang'), tt = svg.querySelector('.g-titik');
  const pilih = i => {
    i = Math.max(0, Math.min(L.length - 1, i)); el._i = i;
    const px = x(i), py = y(L[i].n);
    sil.setAttribute('x1', px); sil.setAttribute('x2', px); sil.setAttribute('visibility', 'visible');
    tt.setAttribute('cx', px); tt.setAttribute('cy', py); tt.setAttribute('visibility', 'visible');
    const r = svg.getBoundingClientRect();
    tampilTip(r.left + px * r.width / W, r.top + py * r.height / H, L[i].d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }), fmt(L[i].n) + ' ' + satuan);
  };
  const lepas = () => { sil.setAttribute('visibility', 'hidden'); tt.setAttribute('visibility', 'hidden'); sembunyiTip(); };
  svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(); pilih(Math.round(((e.clientX - r.left) * W / r.width - pl) / lebar)); });
  svg.addEventListener('pointerleave', lepas);
  el.onfocus = () => pilih(el._i === undefined ? L.length - 1 : el._i);
  el.onblur = lepas;
  el.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); pilih((el._i === undefined ? L.length - 1 : el._i) + (e.key === 'ArrowRight' ? 1 : -1));
  };
}
// Rata-rata per hari dalam seminggu (8 minggu terakhir): kapan portal paling banyak dipakai.
function kartuHariRamai() {
  if (!HARIAN.length) return '';
  return `<div class="d-kartu"><h3>📅 Hari paling ramai <small>rata-rata ${esc(METRIK[TREN.m][1])} per hari, 8 minggu terakhir</small></h3><div class="g-wadah" id="grafikHari"></div></div>`;
}
function gambarHari() {
  const el = $('grafikHari'); if (!el) return;
  const NAMA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], urut = [1, 2, 3, 4, 5, 6, 0];
  const jum = [0, 0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0, 0];
  deretHarian(TREN.m, 56, 0).forEach(p => { jum[p.d.getDay()] += p.n; n[p.d.getDay()]++; });
  const rata = urut.map(h => ({ h: h, v: n[h] ? Math.round(jum[h] / n[h] * 10) / 10 : 0 }));
  const W = Math.max(280, Math.round(el.clientWidth)), H = 190, pl = 6, pr = 6, pt = 24, pb = 26;
  const maks = Math.max(1, ...rata.map(r => r.v)), kol = (W - pl - pr) / 7, bw = Math.min(46, kol * 0.58), dasar = H - pb;
  const iMaks = rata.findIndex(r => r.v === maks);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="false" role="img" aria-label="Rata-rata ${esc(METRIK[TREN.m][1])} per hari dalam seminggu">
    <line class="g-grid" x1="${pl}" x2="${W - pr}" y1="${dasar}" y2="${dasar}"/>
    ${rata.map((r, i) => {
      const cx = pl + kol * i + kol / 2, h = r.v ? Math.max(3, (dasar - pt) * r.v / maks) : 0, x0 = cx - bw / 2, y0 = dasar - h, rr = Math.min(4, h, bw / 2);
      const d = h ? `M${x0},${dasar}V${y0 + rr}Q${x0},${y0} ${x0 + rr},${y0}H${x0 + bw - rr}Q${x0 + bw},${y0} ${x0 + bw},${y0 + rr}V${dasar}Z` : '';
      return `<g class="g-kolom" tabindex="0" data-tip="Rata-rata hari ${NAMA[r.h]}" data-nilai="${String(r.v).replace('.', ',')} ${esc(METRIK[TREN.m][1])}">
        <rect class="g-sentuh" x="${pl + kol * i}" y="${pt - 10}" width="${kol}" height="${dasar - pt + 10}"/>${d ? `<path class="g-batang" d="${d}"/>` : ''}
        ${i === iMaks && r.v ? `<text class="g-nilai" x="${cx}" y="${y0 - 7}" text-anchor="middle">${String(r.v).replace('.', ',')}</text>` : ''}
        <text class="g-sumbu" x="${cx}" y="${H - 8}" text-anchor="middle">${NAMA[r.h].slice(0, W < 420 ? 3 : 6)}</text></g>`;
    }).join('')}</svg>`;
}
// Komposisi game tayang per kategori: satu batang 100% + legenda berangka.
function kartuKomposisi() {
  const T = tayang(), tot = Math.max(1, T.length);
  const D = KATEGORI.map(k => ({ l: k.n, i: k.i, n: T.filter(g => g.kategori === k.n).length, w: WARNA_KAT[k.c] || 'var(--g1)' }));
  const pct = n => Math.round(n / tot * 100);
  return `<div class="d-kartu"><h3>📚 Komposisi koleksi <small>${fmt(T.length)} game tayang</small></h3>
    <div class="g-komposisi" role="img" aria-label="${esc(D.map(d => d.l + ' ' + d.n + ' game').join(', '))}">${D.filter(d => d.n).map(d => `<span class="g-seg" tabindex="0" style="flex:${d.n};background:${d.w}" data-tip="${esc(d.i + ' ' + d.l)}" data-nilai="${fmt(d.n)} game · ${pct(d.n)}%"></span>`).join('')}</div>
    <ul class="g-legenda">${D.map(d => `<li><i style="background:${d.w}"></i><span>${d.i} ${esc(d.l)}</span><b>${fmt(d.n)}</b><small>${pct(d.n)}%</small></li>`).join('')}</ul>
  </div>`;
}
function gambarGrafikBeranda() { gambarTren(); gambarHari(); }
let jedaUkur = 0;
addEventListener('resize', () => { clearTimeout(jedaUkur); jedaUkur = setTimeout(() => { if (bagianAktif() === 'beranda') gambarGrafikBeranda(); }, 150); });

/* ================= TABEL GAME ================= */
function isiPilihanFilter() {
  $('gKat').innerHTML = '<option value="">Semua kategori</option>' + KATEGORI.map(k => `<option value="${esc(k.n)}">${k.i} ${esc(k.n)}</option>`).join('');
  $('gFase').innerHTML = '<option value="">Semua fase</option>' + FASE.map(f => `<option value="${esc(f.k)}">${f.i} ${esc(f.s)}</option>`).join('');
  $('inKategori').innerHTML = KATEGORI.map(k => `<option>${esc(k.n)}</option>`).join('');
  $('massalFase').innerHTML = '<option value="">Ubah fase…</option>' + FASE.map(f => `<option value="${esc(f.k)}">${f.i} ${esc(f.s)}</option>`).join('');
  $('massalKat').innerHTML = '<option value="">Ubah kategori…</option>' + KATEGORI.map(k => `<option value="${esc(k.n)}">${k.i} ${esc(k.n)}</option>`).join('');
  $('inFase').innerHTML = FASE.map(f => `<option value="${esc(f.k)}">${esc(f.j)}${f.k !== 'Umum' ? ' (' + esc(f.k) + ')' : ''}</option>`).join('');
}
function syncFilterUI() { $('gCari').value = G.q; $('gKat').value = G.kat; $('gFase').value = G.fase; $('gStatus').value = G.status; $('gUrut').value = G.urut; }
[['gCari', 'q', 'input'], ['gKat', 'kat', 'change'], ['gFase', 'fase', 'change'], ['gStatus', 'status', 'change'], ['gUrut', 'urut', 'change']].forEach(x => {
  $(x[0]).addEventListener(x[2], () => { G[x[1]] = $(x[0]).value; G.tampil = 40; renderTabelGame(); });
});
function saringGame() {
  const q = G.q.toLowerCase().trim();
  const urut = { baru: (a, b) => b.waktu - a.waktu, lama: (a, b) => a.waktu - b.waktu, populer: (a, b) => b.clicks - a.clicks, jarang: (a, b) => a.clicks - b.clicks, az: (a, b) => a.judul.localeCompare(b.judul, 'id') }[G.urut];
  return GAMES.filter(g => {
    if (q && (g.judul + ' ' + g.creator + ' ' + g.sekolah + ' ' + g.mapel + ' ' + g.deskripsi).toLowerCase().indexOf(q) === -1) return false;
    if (G.kat && g.kategori !== G.kat) return false;
    if (G.fase && g.fase !== G.fase) return false;
    switch (G.status) {
      case 'tayang': return !g.sembunyi;
      case 'menunggu': return isAjuan(g);
      case 'draft': return isDraft(g);
      case 'sorot': return g.sorot;
      case 'kurator': return g.sumber === 'kurator';
      case 'kontributor': return g.sumber === 'kontributor';
      case 'masalah': return punyaMasalah(g);
    }
    return true;
  }).sort(urut);
}
function renderTabelGame() {
  syncFilterUI();
  const list = saringGame(), tampil = list.slice(0, G.tampil);
  const aktif = G.q || G.kat || G.fase || G.status;
  $('gInfo').innerHTML = `Menampilkan <b>${fmt(tampil.length)}</b> dari ${fmt(list.length)} game${aktif ? ` · <button type="button" class="d-link" data-act="reset-filter">Hapus filter</button>` : ''}${list.length ? ` · <button type="button" class="d-link" data-act="pilih-semua">Pilih semua ${fmt(list.length)}</button>` : ''}`;
  perbaruiMassal();
  if (!list.length) { $('gTabel').innerHTML = '<div class="d-kosong">Tidak ada game yang cocok.</div>'; return; }
  $('gTabel').innerHTML = `<table class="d-tabel">
    <thead><tr><th class="d-sel-pilih"><input type="checkbox" id="gPilihSemua" aria-label="Pilih semua game yang cocok dengan filter" ${list.every(g => PILIH.has(g.id)) ? 'checked' : ''}></th><th>Game</th><th>Fase</th><th>Pembuat</th><th class="kanan">Dimainkan</th><th>Status</th><th class="kanan">Aksi</th></tr></thead>
    <tbody>${tampil.map(g => {
      const id = esc(g.id), url = amanUrl(g.url), k = katInfo(g.kategori);
      return `<tr class="${g.sembunyi ? 'redup' : ''}${PILIH.has(g.id) ? ' dipilih' : ''}">
        <td class="d-sel-pilih"><label><input type="checkbox" class="d-pilih" data-id="${id}" ${PILIH.has(g.id) ? 'checked' : ''} aria-label="Pilih ${esc(g.judul)}"><span>Pilih</span></label></td>
        <td class="d-sel-game"><button type="button" class="d-judul-game" data-act="edit" data-id="${id}">${thumbHTML(g)}<span><b>${esc(g.judul)}</b><small>${k.i} ${esc(g.kategori)} · ${esc(g.mapel)}${g.sumber === 'kontributor' ? ' · 🌱 Kontributor' : ''}</small></span></button></td>
        <td data-l="Fase">${esc(faseInfo(g.fase).s)}</td>
        <td data-l="Pembuat"><span class="d-2baris"><b>${esc(g.creator)}</b><small>${esc(kosongIsi(g.sekolah) ? '-' : g.sekolah)}</small></span></td>
        <td data-l="Dimainkan" class="kanan">${fmt(g.clicks)}</td>
        <td data-l="Status"><span class="d-lencana-baris">${lencana(g)}${punyaMasalah(g) ? '<span class="d-lencana merah" title="Ada data yang perlu dilengkapi">⚠️</span>' : ''}</span></td>
        <td class="kanan"><span class="d-aksi">
          ${isAjuan(g) ? `<button class="btn btn-sm btn-success" data-act="setujui" data-id="${id}" title="Setujui">✅</button>` : ''}
          ${url ? `<a class="btn btn-sm btn-ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Coba buka game">▶</a>` : ''}
          ${!g.sembunyi ? `<a class="btn btn-sm btn-ghost" href="${esc(linkGame(g.id))}" target="_blank" rel="noopener" title="Buka halaman game di portal">↗</a>` : ''}
          <button class="btn btn-sm btn-ghost" data-act="edit" data-id="${id}" title="Ubah">✏️</button>
          <button class="btn btn-sm btn-ghost" data-act="reset-klik" data-id="${id}" title="Reset hitungan dimainkan">🔄</button>
          <button class="btn btn-sm btn-danger" data-act="hapus" data-id="${id}" title="Hapus">🗑️</button>
        </span></td></tr>`;
    }).join('')}</tbody></table>
    ${list.length > tampil.length ? `<div class="d-lagi"><button class="btn btn-ghost" data-act="lagi">Tampilkan ${fmt(Math.min(40, list.length - tampil.length))} lagi</button></div>` : ''}`;
}

/* ================= AJUAN ================= */
function renderAjuan() {
  const A = GAMES.filter(isAjuan).sort((a, b) => b.waktu - a.waktu), D = GAMES.filter(isDraft).sort((a, b) => b.waktu - a.waktu);
  const kartu = g => {
    const id = esc(g.id), url = amanUrl(g.url);
    return `<article class="d-ajuan">
      ${thumbHTML(g, 'd-ajuan-gambar')}
      <div class="d-ajuan-isi">
        <h3>${esc(g.judul)}</h3>
        <p class="d-ajuan-meta">${katInfo(g.kategori).i} ${esc(g.kategori)} · ${esc(faseInfo(g.fase).j)} · ${esc(g.mapel)} · dikirim ${esc(relatif(g.waktu))}</p>
        <dl>
          <dt>Pembuat</dt><dd>${esc(g.creator)} · ${esc(g.sekolah || '-')}</dd>
          ${kontakHTML(g)}
          <dt>Link</dt><dd>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url.length > 70 ? url.slice(0, 70) + '…' : url)}</a>` : '<span class="merah">tidak valid</span>'}</dd>
          ${g.tujuan ? `<dt>Tujuan</dt><dd>${esc(g.tujuan)}</dd>` : ''}
          ${g.deskripsi ? `<dt>Deskripsi</dt><dd>${esc(g.deskripsi)}</dd>` : ''}
        </dl>
        <div class="d-tombol-baris">
          ${isAjuan(g) ? `<button class="btn btn-sm btn-success" data-act="setujui" data-id="${id}">✅ Setujui & tayangkan</button>` : `<button class="btn btn-sm btn-success" data-act="tayangkan" data-id="${id}">👁️ Tayangkan</button>`}
          ${url ? `<a class="btn btn-sm btn-ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer">▶ Coba mainkan</a>` : ''}
          <button class="btn btn-sm btn-ghost" data-act="edit" data-id="${id}">✏️ Periksa & ubah</button>
          <button class="btn btn-sm btn-danger" data-act="hapus" data-id="${id}">${isAjuan(g) ? '✖ Tolak' : '🗑️ Hapus'}</button>
        </div>
      </div></article>`;
  };
  $('ajuanIsi').innerHTML = `
    <h2 class="d-subjudul">⏳ Menunggu persetujuan <span>${A.length}</span></h2>
    ${A.length ? A.map(kartu).join('') : '<div class="d-kosong">🎉 Tidak ada karya yang menunggu. Kiriman baru dari tombol "Ajukan Karya" di portal akan muncul di sini.</div>'}
    <h2 class="d-subjudul">🙈 Disembunyikan / draft <span>${D.length}</span></h2>
    ${D.length ? D.map(kartu).join('') : '<div class="d-kosong">Tidak ada game yang disembunyikan.</div>'}`;
}

/* ================= KREATOR & SEKOLAH ================= */
const K = { q: '' };
function kelompok(kunci) {
  const m = {};
  GAMES.forEach(g => {
    const nama = String(g[kunci] || '').trim(); if (kosongIsi(nama)) return;
    const k = kunciNama(nama);
    const x = m[k] || (m[k] = { nama: nama, karya: 0, tayang: 0, klik: 0, terbaru: 0, lain: {} });
    x.karya++; if (!g.sembunyi) { x.tayang++; x.klik += g.clicks; }
    x.terbaru = Math.max(x.terbaru, g.waktu);
    const lain = String(kunci === 'creator' ? g.sekolah : g.creator).trim();
    if (!kosongIsi(lain)) x.lain[lain] = (x.lain[lain] || 0) + 1;
  });
  return Object.keys(m).map(k => m[k]);
}
function renderKreator() {
  const q = K.q.toLowerCase().trim(), cocok = x => !q || (x.nama + ' ' + Object.keys(x.lain).join(' ') + ' ' + (x.email || '')).toLowerCase().indexOf(q) !== -1;
  const kr = kelompok('creator').sort((a, b) => b.karya - a.karya || b.klik - a.klik), sk = kelompok('sekolah').sort((a, b) => b.karya - a.karya || b.klik - a.klik);
  const bulanIni = kelompok('creator').map(x => Object.assign({}, x, { baru: GAMES.filter(g => kunciNama(g.creator) === kunciNama(x.nama) && Date.now() - g.waktu < 30 * HARI).length })).filter(x => x.baru).sort((a, b) => b.baru - a.baru)[0];
  const terbanyakMain = kr.slice().sort((a, b) => b.klik - a.klik)[0];
  const utama = o => { const k = Object.keys(o).sort((a, b) => o[b] - o[a]); return k.length ? k[0] + (k.length > 1 ? ' +' + (k.length - 1) : '') : '-'; };
  const em = {}; GAMES.forEach(g => { const e = emailGame(g), k = kunciOrang(g.creator); if (e && k && !em[k]) em[k] = e; });
  kr.forEach(x => { x.email = em[kunciOrang(x.nama)] || ''; });
  const nEmail = kr.filter(x => x.email).length, tanpaEmail = kr.filter(x => !x.email);
  RAPIKAN = saranRapikan();
  const namaUnik = Object.keys(GAMES.reduce((o, g) => { if (!kosongIsi(g.creator)) o[String(g.creator).trim()] = 1; return o; }, {})).sort((a, b) => a.localeCompare(b, 'id'));
  const tabel = (list, kolomLain, judulLain, pakaiEmail) => `<div class="d-tabel-wadah"><table class="d-tabel">
    <thead><tr><th>Nama</th><th>${judulLain}</th>${pakaiEmail ? '<th>Email</th>' : ''}<th class="kanan">Karya</th><th class="kanan">Dimainkan</th><th>Karya terbaru</th></tr></thead>
    <tbody>${list.filter(cocok).map(x => `<tr><td><button type="button" class="d-link tebal" data-act="cari-game" data-v="${esc(x.nama)}">${esc(x.nama)}</button></td>
      <td data-l="${judulLain}">${esc(kolomLain(x))}</td>
      ${pakaiEmail ? `<td data-l="Email"><span class="d-email-sel">${x.email ? esc(x.email) : '<small class="redup-teks">belum ada</small>'}<button type="button" class="d-link" data-act="email-kreator" data-v="${esc(x.nama)}" title="Pasang / ganti email">✏️</button></span></td>` : ''}
      <td data-l="Karya" class="kanan">${fmt(x.karya)}${x.karya !== x.tayang ? ` <small>(${fmt(x.tayang)} tayang)</small>` : ''}</td>
      <td data-l="Dimainkan" class="kanan">${fmt(x.klik)}</td><td data-l="Terbaru">${esc(tgl(x.terbaru))}</td></tr>`).join('') || `<tr><td colspan="${pakaiEmail ? 6 : 5}" class="d-kosong">Tidak ditemukan.</td></tr>`}</tbody></table></div>`;
  $('b-kreator').innerHTML = (VERSI && VERSI < 3 ? `<div class="info-box d-peringatan" style="margin-bottom:16px">🔧 <b>Code.gs versi 3 belum dipasang.</b> Rapikan data, email kreator, dan login Google aktif setelah Code.gs diperbarui & di-deploy ulang.</div>` : '') + `
    <div class="d-angka-grid">
      ${kartuAngka('👩‍🏫', fmt(kr.length), 'Kreator', 'yang karyanya ada di portal')}
      ${kartuAngka('🏫', fmt(sk.length), 'Sekolah / instansi', 'asal para kreator')}
      ${kartuAngka('🏆', bulanIni ? esc(bulanIni.nama) : '-', 'Kreator bulan ini', bulanIni ? fmt(bulanIni.baru) + ' karya dalam 30 hari' : 'belum ada karya baru 30 hari terakhir')}
      ${kartuAngka('🔥', terbanyakMain ? esc(terbanyakMain.nama) : '-', 'Karya paling sering dimainkan', terbanyakMain ? fmt(terbanyakMain.klik) + 'x dimainkan' : '')}
    </div>
    <div class="d-dua">
      <div class="d-kartu">
        <h3>🧹 Rapikan nama & sekolah <small>${RAPIKAN.length ? RAPIKAN.length + ' saran perbaikan' : 'semua sudah rapi'}</small></h3>
        ${RAPIKAN.length ? `<p class="catatan">Ejaan yang berbeda-beda untuk orang / sekolah yang sama. Centang yang ingin diperbaiki; tulisan tujuan boleh diubah dulu.</p>
          <div class="d-rapikan">${RAPIKAN.map((x, i) => `<div class="d-rapikan-baris">
            <input type="checkbox" class="rp-cek" data-i="${i}" checked aria-label="Perbaiki ${esc(x.ke)}">
            <span class="d-rapikan-jenis" title="${esc(x.jenis)}">${x.ikon}</span>
            <span class="d-rapikan-dari">${x.variasi.map(v => `<span>${esc(v.teks)} <small>×${v.n}</small></span>`).join('')}${x.ket ? `<small>${esc(x.ket)}</small>` : ''}</span>
            <span class="d-rapikan-panah" aria-hidden="true">→</span>
            <input type="text" class="input rp-ke" data-i="${i}" value="${esc(x.ke)}" aria-label="Tulisan yang benar">
          </div>`).join('')}</div>
          <div class="d-tombol-baris" style="margin-top:12px"><button type="button" class="btn btn-primary btn-sm" data-act="rapikan-terapkan">✨ Terapkan yang dicentang</button></div>`
          : '<p class="catatan">🎉 Tidak ada ejaan nama atau sekolah yang berbeda-beda.</p>'}
        <details class="d-gabung"><summary>🔗 Gabungkan dua nama kreator (orang yang sama)</summary>
          <p class="catatan">Contoh: "Jamaluddin" dan "Tretan Jamal" orang yang sama. Semua karya nama pertama akan memakai nama kedua.</p>
          <div class="grid-2">
            <div class="field"><label for="gabungDari">Nama yang diganti</label><select id="gabungDari" class="input">${namaUnik.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>
            <div class="field"><label for="gabungKe">Menjadi</label><select id="gabungKe" class="input">${namaUnik.map((n, i) => `<option${i === 1 ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
          </div>
          <button type="button" class="btn btn-sm btn-soft" data-act="gabung-kreator">🔗 Gabungkan</button>
        </details>
      </div>
      <div class="d-kartu">
        <h3>✉️ Email kreator <small>${fmt(nEmail)} dari ${fmt(kr.length)} kreator punya email</small></h3>
        <p class="catatan">Email dipakai untuk login Google kontributor dan untuk mengabari kreator. <b>Sinkronkan</b> mengambil email dari kolom kontak, lalu memasangnya ke semua karya milik kreator yang sama.</p>
        <div class="d-tombol-baris"><button type="button" class="btn btn-sm btn-soft" data-act="sinkron-email">🔄 Sinkronkan email</button><button type="button" class="btn btn-sm btn-primary" data-act="email-massal"${nEmail ? '' : ' disabled'}>📨 Kirim email ke kreator</button></div>
        ${KUOTA_EMAIL >= 0 ? `<p class="catatan" style="margin-top:8px">Sisa kuota email hari ini: <b>${fmt(KUOTA_EMAIL)}</b> (akun Gmail biasa ±100 per hari).</p>` : ''}
        ${tanpaEmail.length ? `<p class="catatan" style="margin-top:12px"><b>Belum punya email (${tanpaEmail.length}):</b> biasanya dulu mengisi WhatsApp. Tanyakan emailnya, lalu pasang dengan ✏️.</p>
          <ul class="d-tanpa-email">${tanpaEmail.slice(0, 12).map(x => `<li><span>${esc(x.nama)} <small>${fmt(x.karya)} karya</small></span><button type="button" class="btn btn-sm btn-ghost" data-act="email-kreator" data-v="${esc(x.nama)}">✏️ Pasang email</button></li>`).join('')}</ul>` : ''}
      </div>
    </div>
    <div class="d-alat"><input type="search" class="input" id="kCari" placeholder="Cari nama kreator, sekolah, atau email…" value="${esc(K.q)}" aria-label="Cari kreator atau sekolah"></div>
    <p class="catatan" style="margin-bottom:12px">Klik nama untuk melihat semua gamenya.</p>
    <div class="d-kartu"><h3>👩‍🏫 Kreator</h3>${tabel(kr, x => utama(x.lain), 'Sekolah', true)}</div>
    <div class="d-kartu"><h3>🏫 Sekolah / instansi</h3>${tabel(sk, x => Object.keys(x.lain).length + ' kreator', 'Kreator')}</div>`;
  const inp = $('kCari');
  inp.addEventListener('input', () => { K.q = inp.value; const pos = inp.selectionStart; renderKreator(); const b = $('kCari'); b.focus(); try { b.setSelectionRange(pos, pos); } catch (e) {} });
}

/* ================= TAHAP 3: RAPIKAN DATA, EMAIL, BANNER ================= */
const perluVersi = n => { if (VERSI >= n) return false; toast('Fitur ini aktif setelah Code.gs versi ' + n + ' dipasang & di-deploy.'); return true; };
let RAPIKAN = [];
// Saran perbaikan ejaan: sekolah yang sama ditulis berbeda, nama yang sama ditulis berbeda, sekolah kosong padahal karya lain ada.
function saranRapikan() {
  const hasil = [], hitung = (o, k) => { o[k] = (o[k] || 0) + 1; };
  // --- sekolah ---
  const grup = {};
  GAMES.forEach(g => { const raw = String(g.sekolah || '').trim(); if (kosongIsi(raw)) return; const k = kunciSekolah(raw); if (k) hitung(grup[k] = grup[k] || {}, raw); });
  const kunci = Object.keys(grup).sort((a, b) => a.length - b.length), induk = {};
  kunci.forEach(k => {   // "sdn kowel 3 pamekasan" ikut "sdn kowel 3" (awalan kata, kata berikutnya bukan angka)
    const p = kunci.find(x => x !== k && x.length < k.length && (k + ' ').indexOf(x + ' ') === 0 && !/^\d/.test(k.slice(x.length + 1)));
    induk[k] = p ? (induk[p] || p) : k;
  });
  const akar = {};
  kunci.forEach(k => { const a = akar[induk[k]] = akar[induk[k]] || {}; Object.keys(grup[k]).forEach(raw => { a[raw] = (a[raw] || 0) + grup[k][raw]; }); });
  const tujuanSekolah = {};
  Object.keys(akar).forEach(a => {
    const raw = akar[a], rapi = {};
    Object.keys(raw).forEach(r => { rapi[rapikanSekolah(r)] = (rapi[rapikanSekolah(r)] || 0) + raw[r]; });
    const ke = Object.keys(rapi).sort((x, y) => rapi[y] - rapi[x] || y.length - x.length)[0];
    Object.keys(raw).forEach(r => { tujuanSekolah[r] = ke; });
    if (Object.keys(raw).some(r => r !== ke)) hasil.push({ jenis: 'sekolah', ikon: '🏫', ke: ke, variasi: Object.keys(raw).sort((x, y) => raw[y] - raw[x]).map(r => ({ teks: r, n: raw[r] })),
      ops: t => Object.keys(raw).filter(r => r !== t).map(r => ({ kolom: 'sekolah', dari: r, ke: t })) });
  });
  // --- nama kreator ---
  const orang = {};
  GAMES.forEach(g => { const raw = String(g.creator || '').trim(); if (kosongIsi(raw)) return; const k = kunciOrang(raw); if (k) hitung(orang[k] = orang[k] || {}, raw); });
  Object.keys(orang).forEach(k => {
    const raw = orang[k], rapi = {};
    Object.keys(raw).forEach(r => { rapi[rapikanNama(r)] = (rapi[rapikanNama(r)] || 0) + raw[r]; });
    const ke = Object.keys(rapi).sort((x, y) => (rapi[y] - rapi[x]) || (y.length - x.length))[0];
    if (Object.keys(raw).some(r => r !== ke)) hasil.push({ jenis: 'nama kreator', ikon: '👩‍🏫', ke: ke, variasi: Object.keys(raw).sort((x, y) => raw[y] - raw[x]).map(r => ({ teks: r, n: raw[r] })),
      ops: t => Object.keys(raw).filter(r => r !== t).map(r => ({ kolom: 'creator', dari: r, ke: t })) });
  });
  // --- sekolah kosong, padahal karya lain dari orang yang sama punya sekolah ---
  Object.keys(orang).forEach(k => {
    const milik = GAMES.filter(g => kunciOrang(g.creator) === k), kosong = milik.filter(g => kosongIsi(g.sekolah));
    if (!kosong.length || kosong.length === milik.length) return;
    const s = {}; milik.forEach(g => { if (!kosongIsi(g.sekolah)) hitung(s, tujuanSekolah[String(g.sekolah).trim()] || rapikanSekolah(g.sekolah)); });
    const ke = Object.keys(s).sort((x, y) => s[y] - s[x])[0]; if (!ke) return;
    const namaRaw = Object.keys(kosong.reduce((o, g) => { o[String(g.creator).trim()] = 1; return o; }, {}));
    hasil.push({ jenis: 'sekolah kosong', ikon: '➕', ke: ke, variasi: [{ teks: 'sekolah kosong', n: kosong.length }], ket: 'karya ' + namaRaw.join(', '),
      ops: t => namaRaw.map(n => ({ kolom: 'sekolah', dari: '', ke: t, creator: n })) });
  });
  return hasil;
}
function terapkanGantiLokal(ganti) {
  ganti.slice().sort((a, b) => (a.kolom === 'sekolah' ? 0 : 1) - (b.kolom === 'sekolah' ? 0 : 1)).forEach(gt => {
    const k = gt.kolom === 'sekolah' ? 'sekolah' : 'creator';
    GAMES.forEach(g => {
      const v = String(g[k] || '').trim(), cocok = gt.dari === '' ? kosongIsi(v) : v === gt.dari;
      if (cocok && (gt.creator === undefined || String(g.creator).trim() === gt.creator)) g[k] = gt.ke;
    });
  });
}
async function kirimRapikan(ganti, pesan) {
  if (perluVersi(3)) return false;
  if (!ganti.length) { toast('Tidak ada yang perlu diubah.'); return false; }
  const j = await kirim({ action: 'rapikan_data', ganti: ganti });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyimpan. Coba lagi.'); return false; }
  terapkanGantiLokal(ganti); isiDatalist(); renderSemua();
  toast(pesan.replace('{n}', j.jumlah));
  return true;
}
function terapkanRapikan() {
  const ganti = [];
  document.querySelectorAll('.rp-cek').forEach(c => {
    if (!c.checked) return;
    const i = Number(c.dataset.i), x = RAPIKAN[i], ke = String(document.querySelector('.rp-ke[data-i="' + i + '"]').value || '').trim();
    if (x && ke) x.ops(ke).forEach(o => ganti.push(o));
  });
  if (ganti.length && !confirm('Terapkan ' + ganti.length + ' perbaikan ejaan ke spreadsheet?')) return;
  kirimRapikan(ganti, '✨ {n} isian diperbaiki.');
}
function gabungKreator() {
  const a = $('gabungDari').value, b = $('gabungKe').value;
  if (!a || !b || a === b) { toast('Pilih dua nama yang berbeda.'); return; }
  const n = GAMES.filter(g => String(g.creator).trim() === a).length;
  if (!confirm(`Ganti nama "${a}" menjadi "${b}" di ${n} karya?`)) return;
  kirimRapikan([{ kolom: 'creator', dari: a, ke: b }], '🔗 {n} karya kini atas nama ' + b + '.');
}
async function sinkronEmail(btn) {
  if (perluVersi(3)) return;
  btn.disabled = true; btn.textContent = '⏳ Menyinkronkan…';
  const j = await kirim({ action: 'sinkron_email' });
  btn.disabled = false; btn.textContent = '🔄 Sinkronkan email';
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyinkronkan.'); return; }
  await muatSemua(true);
  toast(j.diisi ? `✅ ${j.diisi} karya kini tercatat emailnya (${j.kreator} kreator).` : '✅ Email sudah sinkron.');
}
async function aturEmailKreator(nama) {
  if (perluVersi(3)) return;
  const k = kunciOrang(nama), lama = GAMES.find(g => kunciOrang(g.creator) === k && emailGame(g));
  const e = prompt(`Email untuk "${nama}" (dipakai untuk login Google & kabar dari admin).\nKosongkan untuk menghapus.`, lama ? emailGame(lama) : '');
  if (e === null) return;
  const v = e.trim().toLowerCase();
  if (v && !RE_EMAIL.test(v)) { toast('Alamat email tidak valid.'); return; }
  const j = await kirim({ action: 'atur_email_kreator', creator: nama, email: v });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyimpan email.'); return; }
  GAMES.forEach(g => { if (kunciOrang(g.creator) === k) g.email = v; });
  renderSemua(); toast(v ? `Email dipasang di ${j.jumlah} karya.` : 'Email dihapus.');
}

// ---- Dialog umum ----
function bukaDialog(judul, html) { $('dialogJudul').textContent = judul; $('dialogIsi').innerHTML = html; $('dialogUmum').hidden = false; document.body.classList.add('laci-buka'); }
function tutupDialog() { $('dialogUmum').hidden = true; $('dialogIsi').innerHTML = ''; if ($('laciGame').hidden) document.body.classList.remove('laci-buka'); }

// ---- Email massal ke kreator ----
const ISI_EMAIL_MASSAL = `Halo {nama},

Terima kasih sudah berbagi karya di ${CONFIG.NAMA}. Saat ini ada {jumlah} karya Anda yang tayang dan bisa dimainkan guru serta siswa.

Mulai sekarang, pengajuan karya baru memakai login akun Google. Caranya:
1. Buka {portal}
2. Tekan "Ajukan Karya", lalu "Masuk dengan Google"
3. Pakai akun Google dengan email ini ({email}), supaya karya lama dan baru tercatat atas nama yang sama.

Nama dan sekolah Anda akan terisi otomatis, dan hasil peninjauan kami kabarkan lewat email ini.

Salam hangat,
Tim ${CONFIG.NAMA}`;
function bukaEmailMassal() {
  if (perluVersi(3)) return;
  const peta = {};
  GAMES.forEach(g => { const e = emailGame(g); if (!e) return; const x = peta[e] || (peta[e] = { nama: g.creator, n: 0 }); if (!g.sembunyi) x.n++; });
  const L = Object.keys(peta).sort((a, b) => String(peta[a].nama).localeCompare(peta[b].nama, 'id'));
  if (!L.length) { toast('Belum ada kreator yang punya email. Tekan "Sinkronkan email" dulu.'); return; }
  bukaDialog('📨 Kirim email ke kreator', `<form id="formEmailMassal" class="form">
    <div class="d-penerima"><div class="d-penerima-kepala"><b>Penerima</b><label class="cek"><input type="checkbox" id="emSemua" checked><span>Pilih semua (${L.length})</span></label></div>
      <div class="d-penerima-daftar">${L.map(e => `<label class="cek"><input type="checkbox" class="em-ke" value="${esc(e)}" checked><span><b>${esc(peta[e].nama)}</b> <small>${esc(e)} · ${peta[e].n} karya tayang</small></span></label>`).join('')}</div></div>
    <div class="field"><label for="emSubjek">Subjek</label><input id="emSubjek" class="input" maxlength="150" required value="${esc('Ajukan karya di ' + CONFIG.NAMA + ' kini lewat akun Google')}"></div>
    <div class="field"><label for="emIsi">Isi email</label><textarea id="emIsi" rows="12" required>${esc(ISI_EMAIL_MASSAL)}</textarea><small>{nama}, {email}, {jumlah}, dan {portal} otomatis diganti untuk tiap penerima.</small></div>
    ${KUOTA_EMAIL >= 0 ? `<p class="catatan">Sisa kuota email hari ini: <b>${fmt(KUOTA_EMAIL)}</b>. Penerima di atas kuota tidak terkirim; ulangi besok.</p>` : ''}
    <div class="d-tombol-baris"><button type="submit" class="btn btn-primary" id="emKirim">📨 Kirim ke <span id="emJumlah">${L.length}</span> kreator</button><button type="button" class="btn btn-ghost" data-act="tutup-dialog">Batal</button></div>
  </form>`);
  const hitungPenerima = () => { $('emJumlah').textContent = document.querySelectorAll('.em-ke:checked').length; };
  $('emSemua').addEventListener('change', e => { document.querySelectorAll('.em-ke').forEach(c => { c.checked = e.target.checked; }); hitungPenerima(); });
  document.querySelectorAll('.em-ke').forEach(c => c.addEventListener('change', hitungPenerima));
  $('formEmailMassal').addEventListener('submit', async e => {
    e.preventDefault();
    const kepada = Array.from(document.querySelectorAll('.em-ke:checked')).map(c => c.value);
    if (!kepada.length) { toast('Pilih minimal satu penerima.'); return; }
    if (!confirm(`Kirim email ke ${kepada.length} kreator sekarang?`)) return;
    const btn = $('emKirim'); btn.disabled = true; btn.textContent = '⏳ Mengirim… (jangan tutup halaman)';
    const j = await kirim({ action: 'email_massal', kepada: kepada, subjek: $('emSubjek').value.trim(), isi: $('emIsi').value });
    btn.disabled = false; btn.innerHTML = `📨 Kirim ke <span id="emJumlah">${kepada.length}</span> kreator`;
    if (!j || !j.ok) { toast((j && j.error) || 'Gagal mengirim. Coba lagi.'); return; }
    if (typeof j.sisaKuota === 'number') KUOTA_EMAIL = j.sisaKuota;
    tutupDialog(); renderSemua();
    toast(`✅ ${j.terkirim} email terkirim.${j.gagal && j.gagal.length ? ' ' + j.gagal.length + ' belum terkirim (kuota/waktu habis).' : ''}`);
  });
}

// ---- Kabari satu pengaju lewat email ----
function templateKabari(g, jenis) {
  const sapa = `Halo ${g.creator},\n\n`, tutup = `\n\nSalam,\nTim ${CONFIG.NAMA}`;
  if (jenis === 'setuju') return { s: `Karya Anda tayang di ${CONFIG.NAMA}: ${g.judul}`, t: sapa + `Kabar baik! Karya Anda "${g.judul}" sudah disetujui dan tayang di ${CONFIG.NAMA}. Bisa langsung dimainkan di sini:\n${linkGame(g.id)}\n\nTerima kasih sudah berkontribusi.` + tutup };
  if (jenis === 'revisi') return { s: `Tentang karya Anda: ${g.judul}`, t: sapa + `Terima kasih sudah mengajukan "${g.judul}" ke ${CONFIG.NAMA}. Setelah kami tinjau, ada beberapa hal yang perlu diperbaiki sebelum karya ditayangkan:\n\n- \n\nSilakan perbaiki, lalu ajukan ulang. Kami tunggu karya terbaiknya!` + tutup };
  return { s: `Dari ${CONFIG.NAMA}: ${g.judul}`, t: sapa + '\n' + tutup };
}
function bukaKabariEmail(id, jenis) {
  const g = cariGame(id), e = g && emailGame(g);
  if (!e) { toast('Pengaju ini tidak punya alamat email.'); return; }
  if (perluVersi(3)) return;
  jenis = jenis || (g.sembunyi ? 'revisi' : 'setuju');
  const t = templateKabari(g, jenis);
  bukaDialog('✉️ Kabari lewat email', `<form id="formKabari" class="form">
    <p class="catatan">Kepada <b>${esc(g.creator)}</b> &lt;${esc(e)}&gt; · karya “${esc(g.judul)}”</p>
    <div class="pilih-sumber" role="group" aria-label="Contoh isi">${[['setuju', '✅ Disetujui'], ['revisi', '✏️ Perlu perbaikan'], ['kosong', '💬 Pesan bebas']].map(x => `<button type="button" data-act="kabari-template" data-id="${esc(id)}" data-v="${x[0]}" aria-pressed="${x[0] === jenis}">${x[1]}</button>`).join('')}</div>
    <div class="field"><label for="kbSubjek">Subjek</label><input id="kbSubjek" class="input" maxlength="150" required value="${esc(t.s)}"></div>
    <div class="field"><label for="kbIsi">Isi email</label><textarea id="kbIsi" rows="11" required>${esc(t.t)}</textarea></div>
    <div class="d-tombol-baris"><button type="submit" class="btn btn-primary" id="kbKirim">✉️ Kirim email</button>${waGame(g) ? `<a class="btn btn-wa" id="kbWA" target="_blank" rel="noopener noreferrer" href="#">${ic('wa')} Kirim lewat WhatsApp</a>` : ''}<button type="button" class="btn btn-ghost" data-act="tutup-dialog">Batal</button></div>
  </form>`);
  const waLink = () => { if ($('kbWA')) $('kbWA').href = 'https://wa.me/' + waGame(g) + '?text=' + encodeURIComponent($('kbIsi').value); };
  waLink(); $('kbIsi').addEventListener('input', waLink);
  $('formKabari').addEventListener('submit', async ev => {
    ev.preventDefault();
    const btn = $('kbKirim'); btn.disabled = true; btn.textContent = '⏳ Mengirim…';
    const j = await kirim({ action: 'kabari_email', gameId: id, subjek: $('kbSubjek').value.trim(), isi: $('kbIsi').value });
    btn.disabled = false; btn.textContent = '✉️ Kirim email';
    if (!j || !j.ok) { toast((j && j.error) || 'Gagal mengirim email.'); return; }
    if (typeof j.sisaKuota === 'number') KUOTA_EMAIL = j.sisaKuota;
    tutupDialog(); toast('✅ Email terkirim ke ' + j.ke);
  });
}

// ---- Pembuat banner laman utama ----
let BANNER = [], EDIT_BN = -1, BN_TEMA = 'ungu', BN_TATA = 'samping', bnGambarData = '';
const hariIni = () => tglKunci(new Date());
function statusBanner(b) {
  if (b.aktif === false) return '🙈 Disembunyikan';
  if (b.mulai && b.mulai > hariIni()) return '🕒 Mulai tampil ' + tgl(new Date(b.mulai + 'T00:00').getTime());
  if (b.sampai && b.sampai < hariIni()) return '⌛ Sudah berakhir';
  return '🟢 Sedang tampil' + (b.sampai ? ' sampai ' + tgl(new Date(b.sampai + 'T00:00').getTime()) : '');
}
function renderBannerAdmin() {
  BANNER = bacaBanner(SETTINGS.banner, true);
  $('daftarBanner').innerHTML = (VERSI && VERSI < 3 ? '<p class="info-box d-peringatan">🔧 Pembuat banner aktif setelah Code.gs versi 3 dipasang & di-deploy.</p>' : '') + (BANNER.length ? `<div class="d-banner-daftar">${BANNER.map((b, i) => `<article class="d-banner-item${b.aktif === false ? ' redup' : ''}">
      <div class="d-banner-mini" aria-hidden="true"><div class="banner-jalur">${htmlBanner(b)}</div></div>
      <div class="d-banner-ket"><b>${esc(b.judul || '(tanpa judul)')}</b><small>${statusBanner(b)}</small>
        <span class="d-tombol-baris">
          <button type="button" class="btn btn-sm btn-ghost" data-act="banner-geser" data-id="${i}" data-v="-1" ${i ? '' : 'disabled'} aria-label="Naikkan">↑</button>
          <button type="button" class="btn btn-sm btn-ghost" data-act="banner-geser" data-id="${i}" data-v="1" ${i < BANNER.length - 1 ? '' : 'disabled'} aria-label="Turunkan">↓</button>
          <button type="button" class="btn btn-sm btn-ghost" data-act="banner-ubah" data-id="${i}">✏️ Ubah</button>
          <button type="button" class="btn btn-sm btn-ghost" data-act="banner-aktif" data-id="${i}">${b.aktif === false ? '👁️ Tampilkan' : '🙈 Sembunyikan'}</button>
          <button type="button" class="btn btn-sm btn-danger" data-act="banner-hapus" data-id="${i}" aria-label="Hapus banner">🗑️</button>
        </span></div></article>`).join('')}</div>`
    : '<p class="catatan">Belum ada banner. Tekan <b>Buat banner</b> untuk membuat info lomba, pelatihan, atau ajakan, lengkap dengan gambar dan tombol.</p>');
}
function bukaEditorBanner(i) {
  if (perluVersi(3)) return;
  if (i < 0 && BANNER.length >= 5) { toast('Maksimal 5 banner. Hapus atau ubah yang lama.'); return; }
  EDIT_BN = i;
  const b = i >= 0 ? BANNER[i] : { aktif: true, tema: 'ungu', tata: 'samping' };
  [['bnLabel', 'label'], ['bnJudul', 'judul'], ['bnTeks', 'teks'], ['bnTombol', 'tombol'], ['bnLink', 'link'], ['bnMulai', 'mulai'], ['bnSampai', 'sampai']].forEach(x => { $(x[0]).value = b[x[1]] || ''; });
  $('bnGambar').value = String(b.gambar || '').indexOf('data:') === 0 ? '' : (b.gambar || ''); $('bnFile').value = ''; bnGambarData = '';
  $('bnAktif').checked = b.aktif !== false; BN_TEMA = TEMA_BANNER[b.tema] ? b.tema : 'ungu'; BN_TATA = b.tata === 'penuh' ? 'penuh' : 'samping';
  $('formBanner').hidden = false; $('btnSimpanBanner').textContent = i >= 0 ? 'Simpan perubahan' : 'Simpan banner';
  pratinjauBanner();
  $('formBanner').scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => $('bnJudul').focus({ preventScroll: true }), 300);
}
function dataBannerForm() {
  const lama = EDIT_BN >= 0 ? BANNER[EDIT_BN] : {};
  return { id: lama.id || 'bn-' + Date.now().toString(36), aktif: $('bnAktif').checked, label: $('bnLabel').value.trim(), judul: $('bnJudul').value.trim(), teks: $('bnTeks').value.trim(),
    tombol: $('bnTombol').value.trim(), link: $('bnLink').value.trim(), gambar: bnGambarData || $('bnGambar').value.trim(), tema: BN_TEMA, tata: BN_TATA, mulai: $('bnMulai').value, sampai: $('bnSampai').value };
}
function pratinjauBanner() {
  $('bnTema').innerHTML = Object.keys(TEMA_BANNER).map(k => `<button type="button" data-act="bn-tema" data-v="${k}" aria-pressed="${k === BN_TEMA}" aria-label="Warna ${k}" title="${k}" style="background:linear-gradient(120deg,${TEMA_BANNER[k][0]},${TEMA_BANNER[k][1]})"></button>`).join('');
  document.querySelectorAll('[data-act="bn-tata"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === BN_TATA));
  const d = dataBannerForm();
  $('bnPratinjau').innerHTML = d.judul || d.gambar ? htmlBanner(d) : '<p class="catatan" style="padding:30px;text-align:center">Isi judul untuk melihat pratinjau.</p>';
}
$('formBanner').addEventListener('input', e => { if (e.target.id === 'bnGambar') { bnGambarData = ''; $('bnFile').value = ''; } pratinjauBanner(); });
$('bnFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { bnGambarData = await kompresFoto(f, 1600, 0.82); $('bnGambar').value = ''; pratinjauBanner(); }
  catch (err) { bnGambarData = ''; toast('Gambar tidak bisa dibaca.'); }
});
async function simpanBanner(list, pesan) {
  const teks = JSON.stringify(list);
  if (teks.length > 8000) { toast('Banner terlalu panjang. Pendekkan teksnya.'); return false; }
  const j = await kirim({ action: 'simpan_pengaturan', settings: { banner: teks } });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyimpan banner.'); return false; }
  SETTINGS.banner = teks; renderBannerAdmin(); toast(pesan);
  return true;
}
$('formBanner').addEventListener('submit', async e => {
  e.preventDefault();
  const d = dataBannerForm();
  if (!d.judul) { toast('Judul banner wajib diisi.'); $('bnJudul').focus(); return; }
  if (d.mulai && d.sampai && d.sampai < d.mulai) { toast('Tanggal "sampai" harus setelah tanggal mulai.'); return; }
  const btn = $('btnSimpanBanner'), teks = btn.textContent; btn.disabled = true; btn.textContent = 'Menyimpan…';
  if (String(d.gambar).indexOf('data:') === 0) {
    btn.textContent = 'Mengunggah gambar…';
    const u = await kirim({ action: 'unggah_gambar', gambar: d.gambar });
    if (!u || !u.ok) { btn.disabled = false; btn.textContent = teks; toast((u && u.error) || 'Gagal mengunggah gambar.'); return; }
    d.gambar = u.url; bnGambarData = ''; $('bnGambar').value = u.url;
  }
  const L = BANNER.slice(); if (EDIT_BN >= 0) L[EDIT_BN] = d; else L.push(d);
  const ok = await simpanBanner(L, EDIT_BN >= 0 ? 'Banner diperbarui. Tampil di portal dalam beberapa menit.' : '🎉 Banner dibuat. Tampil di portal dalam beberapa menit.');
  btn.disabled = false; btn.textContent = teks;
  if (ok) $('formBanner').hidden = true;
});
async function ubahDaftarBanner(i, jenis, arah) {
  if (perluVersi(3)) return;
  const L = BANNER.slice(), b = L[i]; if (!b) return;
  if (jenis === 'hapus') { if (!confirm(`Hapus banner "${b.judul}"?`)) return; L.splice(i, 1); }
  else if (jenis === 'aktif') L[i] = Object.assign({}, b, { aktif: b.aktif === false });
  else { const j2 = i + arah; if (j2 < 0 || j2 >= L.length) return; L[i] = L[j2]; L[j2] = b; }
  await simpanBanner(L, jenis === 'hapus' ? 'Banner dihapus.' : jenis === 'aktif' ? (b.aktif === false ? 'Banner ditampilkan.' : 'Banner disembunyikan.') : 'Urutan banner disimpan.');
}

/* ================= STATISTIK ================= */
function renderStatistik() {
  const T = tayang(), klik = T.reduce((s, g) => s + g.clicks, 0);
  const perFase = FASE.map(f => { const l = T.filter(g => g.fase === f.k); return { l: f.i + ' ' + f.s, n: l.length, sub: fmt(l.reduce((s, g) => s + g.clicks, 0)) + 'x main', act: 'saring-fase', v: f.k }; });
  const mapel = {}; T.forEach(g => { mapel[g.mapel] = (mapel[g.mapel] || 0) + 1; });
  const perMapel = Object.keys(mapel).sort((a, b) => mapel[b] - mapel[a]).slice(0, 12).map(m => ({ l: m, n: mapel[m], act: 'cari-game', v: m }));
  const perKat = KATEGORI.map(k => { const l = T.filter(g => g.kategori === k.n); return { l: k.i + ' ' + k.n, n: l.length, sub: fmt(l.reduce((s, g) => s + g.clicks, 0)) + 'x main', warna: 'var(--' + ({ 'k-gim': 'gim', 'k-mpi': 'mpi', 'k-lab': 'lab' })[k.c] + ')' }; });
  const bulan = [], kini = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(kini.getFullYear(), kini.getMonth() - i, 1), s = new Date(kini.getFullYear(), kini.getMonth() - i + 1, 1);
    bulan.push({ l: d.toLocaleDateString('id-ID', { month: 'short' }) + (d.getMonth() === 0 || i === 11 ? ' ' + String(d.getFullYear()).slice(2) : ''), n: GAMES.filter(g => g.waktu >= d.getTime() && g.waktu < s.getTime()).length });
  }
  const maksB = Math.max(1, ...bulan.map(b => b.n)), nKontributor = T.filter(g => g.sumber === 'kontributor').length;
  const denganSampul = T.filter(g => amanUrl(g.thumbnail) && String(g.thumbnail).indexOf('data:') !== 0).length;
  $('b-statistik').innerHTML = `
    <div class="d-angka-grid">
      ${kartuAngka('▶️', fmt(klik), 'Total dimainkan', 'dari ' + fmt(T.length) + ' game tayang')}
      ${kartuAngka('📈', fmt(Math.round(klik / Math.max(1, T.length))), 'Rata-rata per game', 'kali dimainkan')}
      ${kartuAngka('🌱', fmt(nKontributor), 'Karya kontributor', fmt(T.length - nKontributor) + ' pilihan kurator')}
      ${kartuAngka('🖼️', Math.round(denganSampul / Math.max(1, T.length) * 100) + '%', 'Punya gambar sampul', fmt(T.length - denganSampul) + ' masih otomatis')}
    </div>
    ${kartuTren()}
    <div class="d-kartu">
      <h3>📅 Karya masuk per bulan <small>(12 bulan terakhir, termasuk yang disembunyikan)</small></h3>
      <div class="d-kolom">${bulan.map(b => `<div class="d-kolom-item" title="${esc(b.l)}: ${b.n} karya"><span class="d-kolom-n">${b.n || ''}</span><span class="d-kolom-batang" style="height:${Math.max(b.n ? 4 : 0, Math.round(b.n / maksB * 100))}%"></span><span class="d-kolom-l">${esc(b.l)}</span></div>`).join('')}</div>
    </div>
    <div class="d-dua">
      <div class="d-kartu"><h3>🗺️ Per fase <small>(jumlah game · kali dimainkan)</small></h3>${batang(perFase)}</div>
      <div class="d-kartu"><h3>📚 Per kategori</h3>${batang(perKat)}<h3 style="margin-top:18px">📖 Mata pelajaran terbanyak</h3>${batang(perMapel)}</div>
    </div>
    <div class="d-dua">
      <div class="d-kartu"><h3>🔥 10 paling sering dimainkan</h3>${daftarMini(T.slice().sort((a, b) => b.clicks - a.clicks).slice(0, 10), g => fmt(g.clicks) + 'x · ' + esc(faseInfo(g.fase).s) + ' · ' + esc(g.mapel))}</div>
      <div class="d-kartu"><h3>💤 10 paling jarang dimainkan</h3><p class="catatan">Coba jadikan sorotan atau bagikan ulang agar lebih dikenal.</p>${daftarMini(T.slice().sort((a, b) => a.clicks - b.clicks || b.waktu - a.waktu).slice(0, 10), g => fmt(g.clicks) + 'x · tayang sejak ' + esc(tgl(g.waktu)))}</div>
    </div>
    <p class="catatan">Data kunjungan lengkap (asal kota, perangkat, halaman yang dibuka) ada di <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Cloudflare Web Analytics</a>.</p>`;
}

/* ================= LACI: TAMBAH / EDIT GAME ================= */
let thumbAdmin = '';
function bukaLaci(id) {
  const g = id ? cariGame(id) : null;
  $('formGameAdmin').reset(); thumbAdmin = ''; $('inThumbPreview').hidden = true; $('cekUrl').textContent = '';
  $('editGameId').value = g ? g.id : '';
  $('laciJudul').textContent = g ? 'Ubah game' : 'Tambah game';
  $('btnSimpanGame').textContent = g ? 'Simpan perubahan' : 'Simpan game';
  if (g) {
    $('inJudul').value = g.judul; $('inKategori').value = g.kategori; $('inSumber').value = g.sumber;
    $('inFase').value = g.fase; $('inMapel').value = g.mapel; $('inCreator').value = g.creator === '-' ? '' : g.creator; $('inSekolah').value = g.sekolah || '';
    $('inUrl').value = g.url || ''; $('inThumb').value = String(g.thumbnail || '').indexOf('data:') === 0 ? '' : (g.thumbnail || ''); $('inVideo').value = g.video || '';
    $('inTujuan').value = g.tujuan || ''; $('inDeskripsi').value = g.deskripsi || '';
    $('inSorotan').checked = !!g.sorot; $('inSembunyi').checked = !!g.sembunyi;
    if (amanUrl(g.thumbnail)) { $('inThumbPreview').src = sampul(g); $('inThumbPreview').hidden = false; }
    const m = MASALAH.filter(x => x.list.indexOf(g) !== -1).map(x => x.l);
    $('laciInfo').innerHTML = `<div class="d-laci-ringkas">${thumbHTML(g)}<span><span class="d-lencana-baris">${lencana(g)}</span><small>${fmt(g.clicks)}x dimainkan · masuk ${esc(tgl(g.waktu))}${g.kontak ? ' · kontak: ' + esc(g.kontak) : ''}</small></span></div>${m.length ? `<div class="info-box d-peringatan">⚠️ ${m.map(esc).join(' · ')}</div>` : ''}`;
  } else {
    $('laciInfo').innerHTML = ''; $('inSumber').value = 'kurator'; $('inFase').value = 'Fase A';
  }
  cekLinkUrl();
  $('laciGame').hidden = false; document.body.classList.add('laci-buka');
  setTimeout(() => { if (matchMedia('(min-width: 721px)').matches) $('inJudul').focus(); }, 60);
}
function tutupLaci() { $('laciGame').hidden = true; document.body.classList.remove('laci-buka'); }
function cekLinkUrl() {
  const u = $('inUrl').value.trim(), el = $('cekUrl');
  if (!u) { el.textContent = ''; return; }
  el.className = '';
  if (/github\.com\/[^/]+\/[^/]+\/blob\//i.test(u)) { el.textContent = '⚠️ Ini link "blob" GitHub (halaman kode). Pakai link GitHub Pages (….github.io/…) agar bisa dimainkan.'; el.className = 'merah'; return; }
  if (!/^https:\/\//i.test(u)) { el.textContent = '⚠️ Sebaiknya link diawali https:// agar aman dibuka di semua perangkat.'; el.className = 'merah'; return; }
  const lain = GAMES.find(g => g.id !== $('editGameId').value && String(g.url || '').trim().replace(/\/+$/, '') === u.replace(/\/+$/, ''));
  if (lain) { el.textContent = '⚠️ Link ini sudah dipakai game "' + lain.judul + '".'; el.className = 'merah'; return; }
  el.textContent = '';
}
$('inUrl').addEventListener('input', cekLinkUrl);
$('inThumbFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { thumbAdmin = await kompresFoto(f, 1280, 0.8); $('inThumbPreview').src = thumbAdmin; $('inThumbPreview').hidden = false; $('inThumb').value = ''; }
  catch (err) { thumbAdmin = ''; toast('Gambar tidak bisa dibaca.'); }
});
$('inThumb').addEventListener('input', () => {
  const u = $('inThumb').value.trim();
  if (u) { thumbAdmin = ''; $('inThumbFile').value = ''; }
  if (amanUrl(u)) { $('inThumbPreview').src = u; $('inThumbPreview').hidden = false; } else if (!thumbAdmin) $('inThumbPreview').hidden = true;
});
const dataGame = g => ({
  id: g.id, judul: g.judul, kategori: g.kategori, sumber: g.sumber, fase: g.fase, mapel: g.mapel, creator: g.creator, sekolah: g.sekolah,
  url: g.url, thumbnail: g.thumbnail, video: g.video || '', tujuan: g.tujuan || '', deskripsi: g.deskripsi || '', sorot: !!g.sorot, sembunyi: !!g.sembunyi,
  clicks: g.clicks, waktu: g.waktu
});
async function simpanGame(p, lama) {
  const j = await kirim({ action: lama ? 'update' : 'add', game: p });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyimpan ke server. Coba lagi.'); return null; }
  if (j.id) p.id = j.id;
  if (j.thumbnail) p.thumbnail = j.thumbnail;
  const baru = normalGame(Object.assign({}, lama || {}, p));
  if (lama) { const i = GAMES.indexOf(lama); if (i !== -1) GAMES[i] = baru; } else GAMES.unshift(baru);
  renderSemua();
  return baru;
}
$('formGameAdmin').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('editGameId').value, lama = id ? cariGame(id) : null;
  const p = {
    id: id || 'gm-' + Date.now().toString(36), judul: $('inJudul').value.trim(), kategori: $('inKategori').value, sumber: $('inSumber').value,
    fase: $('inFase').value, mapel: normMapel($('inMapel').value), creator: $('inCreator').value.trim(), sekolah: $('inSekolah').value.trim(),
    url: $('inUrl').value.trim(), thumbnail: thumbAdmin || $('inThumb').value.trim(), video: $('inVideo').value.trim(), tujuan: $('inTujuan').value.trim(),
    deskripsi: $('inDeskripsi').value.trim(), sorot: $('inSorotan').checked, sembunyi: $('inSembunyi').checked,
    clicks: lama ? lama.clicks : 0, waktu: lama && lama.waktu ? lama.waktu : Date.now()
  };
  const btn = $('btnSimpanGame'); btn.disabled = true; btn.textContent = 'Menyimpan…';
  const hasil = await simpanGame(p, lama);
  btn.disabled = false; btn.textContent = lama ? 'Simpan perubahan' : 'Simpan game';
  if (!hasil) return;
  tutupLaci(); toast(lama ? 'Perubahan disimpan.' : 'Game ditambahkan.');
});

/* ================= AKSI GAME ================= */
async function setujuiGame(id) {
  const g = cariGame(id); if (!g) return;
  if (!confirm(`Setujui & tayangkan "${g.judul}"?\nPengaju akan diberi tahu (email otomatis / WhatsApp).`)) return;
  const j = await kirim({ action: 'setujui', gameId: id });
  if (!j || !j.ok) { toast('Gagal terhubung ke server. Coba lagi.'); return; }
  g.sembunyi = false; g.status = 'disetujui'; renderSemua();
  const box = $('hasilSetuju'), kotak = (kls, isi) => `<div class="info-box d-hasil ${kls}">${isi}<button type="button" class="icon-btn kecil" data-act="tutup-hasil" aria-label="Tutup">${ic('x')}</button></div>`;
  if (j.dilewati) { toast('Game ditayangkan.'); return; }
  const email = j.email || (j.tipe === 'email' ? j.kontak : ''), wa = nomorWA(j.wa || (j.tipe === 'wa' ? j.kontak : ''));
  const teksWA = `Halo ${j.creator}, kabar baik! Karya Anda "${j.judul}" sudah disetujui dan tayang di ${CONFIG.NAMA}: ${linkGame(id)}

Terima kasih sudah berkontribusi.`;
  const bagian = [];
  if (email) bagian.push(j.emailTerkirim ? `📧 Email otomatis terkirim ke <b>${esc(email)}</b>.` : `⚠️ Email ke <b>${esc(email)}</b> gagal terkirim.`);
  if (!email && !wa) bagian.push(`Kontak pengaju: <b>${esc(j.kontak || '-')}</b>`);
  const tombol = (wa ? `<a class="btn btn-sm btn-wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/${wa}?text=${encodeURIComponent(teksWA)}">${ic('wa')} Kabari lewat WhatsApp</a>` : '') +
    (email ? `<button type="button" class="btn btn-sm btn-soft" data-act="kabari-email" data-id="${esc(id)}" data-v="setuju">✉️ ${j.emailTerkirim ? 'Kirim email tambahan' : 'Kirim email'}</button>` : '');
  box.innerHTML = kotak(email && !j.emailTerkirim ? 'merah' : 'hijau', `✅ "${esc(g.judul)}" disetujui. ${bagian.join(' ')}${tombol ? `<span class="d-tombol-baris">${tombol}</span>` : ''}`);
  toast('Game ditayangkan.');
  if (bagianAktif() !== 'ajuan') location.hash = '#ajuan';
}
async function ubahCepat(id, ubah, pesan) {
  const g = cariGame(id); if (!g) return;
  const p = Object.assign(dataGame(g), ubah);
  if (await simpanGame(p, g)) toast(pesan);
}
async function resetKlik(id) {
  const g = cariGame(id); if (!g || !confirm(`Reset hitungan dimainkan "${g.judul}" ke 0?`)) return;
  const j = await kirim({ action: 'resetCounter', gameId: id });
  if (!j || !j.ok) { toast('Gagal mereset di server.'); return; }
  g.clicks = 0; renderSemua(); toast('Hitungan direset.');
}
async function hapusGame(id) {
  const g = cariGame(id); if (!g) return;
  if (!confirm(`${isAjuan(g) ? 'Tolak dan hapus' : 'Hapus'} "${g.judul}" secara permanen dari spreadsheet?\nTindakan ini tidak bisa dibatalkan.`)) return;
  const j = await kirim({ action: 'delete', gameId: id });
  if (!j || !j.ok) { toast('Gagal menghapus di server.'); return; }
  GAMES = GAMES.filter(x => x.id !== id); tutupLaci(); renderSemua(); toast('Game dihapus.');
}

/* ================= SOROTAN (Tampilan portal) ================= */
function renderSorotAdmin() {
  const S = urutkanSorotan(tayang().filter(g => g.sorot), SETTINGS.urutan_sorot);
  $('daftarSorot').innerHTML = S.length ? `<ol class="d-mini d-urut">${S.map((g, i) => `<li><span class="d-urut-no">${i + 1}</span><span class="d-mini-isi">${thumbHTML(g, 'd-thumb kecil')}<span><b>${esc(g.judul)}</b><small>${esc(faseInfo(g.fase).s)} · ${fmt(g.clicks)}x dimainkan</small></span></span>
      <span class="d-urut-tombol"><button class="btn btn-sm btn-ghost" data-act="sorot-geser" data-id="${esc(g.id)}" data-v="-1" ${i ? '' : 'disabled'} aria-label="Naikkan">↑</button><button class="btn btn-sm btn-ghost" data-act="sorot-geser" data-id="${esc(g.id)}" data-v="1" ${i < S.length - 1 ? '' : 'disabled'} aria-label="Turunkan">↓</button><button class="btn btn-sm btn-danger" data-act="lepas-sorot" data-id="${esc(g.id)}">Lepas</button></span></li>`).join('')}</ol>`
    : '<p class="info-box d-peringatan">Belum ada sorotan. Portal sedang menampilkan 4 game terpopuler.</p>';
  renderCariSorot();
}
function renderCariSorot() {
  const q = $('cariSorot').value.toLowerCase().trim();
  if (!q) { $('hasilCariSorot').innerHTML = ''; return; }
  const L = tayang().filter(g => !g.sorot && g.judul.toLowerCase().indexOf(q) !== -1).slice(0, 6);
  $('hasilCariSorot').innerHTML = L.length ? `<ul class="d-mini">${L.map(g => `<li><span class="d-mini-isi">${thumbHTML(g, 'd-thumb kecil')}<span><b>${esc(g.judul)}</b><small>${esc(faseInfo(g.fase).s)}</small></span></span><button class="btn btn-sm btn-soft" data-act="pasang-sorot" data-id="${esc(g.id)}">⭐ Jadikan sorotan</button></li>`).join('')}</ul>` : '<p class="catatan">Tidak ditemukan, atau game itu sudah jadi sorotan.</p>';
}
$('cariSorot').addEventListener('input', renderCariSorot);

/* ================= GALERI ================= */
let base64UploadGaleri = '';
function renderGaleriAdmin() {
  $('galeriMenunggu').innerHTML = FOTO_TUNGGU.length ? `<div class="d-kartu d-kartu-sorot"><h3>⏳ Foto kiriman pengunjung menunggu persetujuan (${FOTO_TUNGGU.length})</h3><div class="d-galeri">${FOTO_TUNGGU.map(g => `<figure>
      <img src="${esc(amanUrl(g.url) || PH)}" alt="" data-act="zoom" data-url="${esc(amanUrl(g.url))}" loading="lazy">
      <figcaption><b>${esc(g.judul || 'Tanpa judul')}</b><small>Dari ${esc(g.pengirim || '-')}${g.deskripsi ? ' · ' + esc(g.deskripsi) : ''}</small>
      <span class="d-tombol-baris"><button class="btn btn-sm btn-success" data-act="foto-ok" data-id="${esc(g.id)}">✅ Setujui</button><button class="btn btn-sm btn-danger" data-act="foto-tolak" data-id="${esc(g.id)}">Tolak</button></span></figcaption></figure>`).join('')}</div></div>` : '';
  $('galeriJumlah').textContent = GALERI.length ? '(' + GALERI.length + ')' : '';
  $('listGaleriAdmin').innerHTML = GALERI.length ? GALERI.map(g => `<figure>
      <img src="${esc(amanUrl(g.url) || PH)}" alt="" data-act="zoom" data-url="${esc(amanUrl(g.url))}" loading="lazy" ${imgErr}>
      <figcaption><b>${esc(g.judul || 'Dokumentasi')}</b><small>${esc(g.deskripsi || '')}${g.pengirim && g.pengirim !== 'Admin' ? ' · ' + esc(g.pengirim) : ''}</small>
      <span class="d-tombol-baris"><button class="btn btn-sm btn-danger" data-act="foto-hapus" data-id="${esc(g.id)}">🗑️ Hapus</button></span></figcaption></figure>`).join('')
    : '<p class="catatan">Belum ada foto.</p>';
}
async function setujuiFoto(id) {
  const g = FOTO_TUNGGU.find(x => x.id === id); if (!g) return;
  const j = await kirim({ action: 'setujui_galeri', galeriId: id });
  if (!j || !j.ok) { toast('Gagal menyetujui foto.'); return; }
  FOTO_TUNGGU = FOTO_TUNGGU.filter(x => x.id !== id);
  GALERI.unshift({ id: g.id, judul: g.judul, url: g.url, deskripsi: g.deskripsi, pengirim: g.pengirim });
  renderSemua(); toast('Foto tayang di galeri.');
}
async function hapusFoto(id, menunggu) {
  if (!confirm(menunggu ? 'Tolak dan hapus foto ini?' : 'Hapus foto ini dari galeri?')) return;
  const j = await kirim({ action: 'delete_galeri', galeriId: id });
  if (!j || !j.ok) { toast('Gagal menghapus foto.'); return; }
  FOTO_TUNGGU = FOTO_TUNGGU.filter(x => x.id !== id); GALERI = GALERI.filter(x => x.id !== id);
  renderSemua(); toast('Foto dihapus.');
}
$('inGaleriFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { base64UploadGaleri = await kompresFoto(f, 1200, 0.82); $('imgGaleriPreview').src = base64UploadGaleri; $('imgGaleriPreview').hidden = false; $('inGaleriUrl').value = ''; }
  catch (err) { toast('Gambar tidak bisa dibaca.'); }
});
$('formTambahGaleri').addEventListener('submit', async e => {
  e.preventDefault();
  const url = base64UploadGaleri || $('inGaleriUrl').value.trim();
  if (!url) { toast('Pilih file atau isi link gambar.'); return; }
  const btn = $('btnSimpanGaleri'); btn.disabled = true; btn.textContent = 'Menyimpan…';
  const p = { id: 'gl-' + Date.now().toString(36), judul: $('inGaleriJudul').value.trim(), url: url, deskripsi: $('inGaleriDeskripsi').value.trim() };
  const j = await kirim({ action: 'add_galeri', galeri: p });
  btn.disabled = false; btn.textContent = 'Simpan ke Galeri';
  if (!j || !j.ok) { toast('Server menolak foto: ' + ((j && j.error) || 'periksa koneksi')); return; }
  if (j.url) p.url = j.url;
  GALERI.unshift(p); renderGaleriAdmin();
  $('formTambahGaleri').reset(); base64UploadGaleri = ''; $('imgGaleriPreview').hidden = true;
  toast('Foto disimpan.');
});

/* ================= PESAN ================= */
function pisahJenis(p) { const s = String(p || ''), m = s.match(/^\[(Request|Laporan|Masukan)\]\s*/); return m ? { j: m[1], t: s.slice(m[0].length) } : { j: '', t: s }; }
const LABEL_JENIS = { Request: '💡 Request', Laporan: '🛠️ Laporan', Masukan: '💬 Masukan' };
function renderPesan() {
  const q = $('pCari').value.toLowerCase().trim(), jenis = $('pJenis').value;
  const induk = {}; KOMENTAR.forEach(k => { induk[k.id] = k; });
  const list = KOMENTAR.slice().sort((a, b) => b.waktu - a.waktu).filter(k => {
    const p = pisahJenis(k.pesan);
    if (jenis === 'balasan' ? !k.parentId : (jenis && p.j !== jenis)) return false;
    return !q || (k.nama + ' ' + k.pesan).toLowerCase().indexOf(q) !== -1;
  });
  $('listKomentarAdmin').innerHTML = list.length ? list.map(k => {
    const p = pisahJenis(k.pesan), ind = k.parentId ? induk[k.parentId] : null;
    const av = avatar(k.nama);
    return `<article class="d-pesan"><span class="d-av" style="background:${av.warna}">${esc(av.huruf)}</span><div class="d-pesan-isi">
      <p class="d-pesan-kepala"><b>${esc(k.nama)}</b>${p.j ? `<span class="d-lencana ${p.j === 'Laporan' ? 'merah' : p.j === 'Request' ? 'kuning' : 'biru'}">${LABEL_JENIS[p.j]}</span>` : ''}${k.parentId ? '<span class="d-lencana abu">↪ balasan</span>' : ''}<small>${esc(relatif(Number(k.waktu)))}</small></p>
      ${ind ? `<p class="d-pesan-kutip">Membalas ${esc(ind.nama)}: “${esc(pisahJenis(ind.pesan).t.slice(0, 90))}”</p>` : ''}
      <p>${esc(p.t)}</p></div>
      <button class="btn btn-sm btn-danger" data-act="pesan-hapus" data-id="${esc(k.id)}" title="Hapus pesan">🗑️</button></article>`;
  }).join('') : '<div class="d-kosong">Tidak ada pesan.</div>';
}
$('pCari').addEventListener('input', renderPesan);
$('pJenis').addEventListener('change', renderPesan);
async function hapusPesan(id) {
  if (!confirm('Hapus pesan ini (beserta balasannya)?')) return;
  const j = await kirim({ action: 'delete_komentar', komentarId: id });
  if (!j || !j.ok) { toast('Gagal menghapus pesan.'); return; }
  KOMENTAR = KOMENTAR.filter(k => k.id !== id && k.parentId !== id); renderSemua(); toast('Pesan dihapus.');
}

/* ================= PENGATURAN ================= */
function isiFormSetelan() { KUNCI_SETELAN.forEach(k => { const el = $('set_' + k); if (el && document.activeElement !== el) el.value = SETTINGS[k] || ''; }); }
document.querySelectorAll('.form-setelan').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault();
  const data = {}; KUNCI_SETELAN.forEach(k => { const el = $('set_' + k); data[k] = el ? el.value.trim() : String(SETTINGS[k] || ''); });
  const btn = f.querySelector('[type=submit]'), teks = btn.textContent; btn.disabled = true; btn.textContent = 'Menyimpan…';
  const j = await kirim({ action: 'simpan_pengaturan', settings: data });
  btn.disabled = false; btn.textContent = teks;
  if (!j || !j.ok) { toast('Gagal menyimpan. Pastikan Code.gs versi terbaru sudah di-deploy.'); return; }
  Object.assign(SETTINGS, data); toast('Tersimpan. Portal memakai pengaturan baru dalam beberapa menit.');
}));
function renderTautan() {
  const T = [
    ['📊', 'Statistik pengunjung', 'Cloudflare Web Analytics', 'https://dash.cloudflare.com/'],
    ['🔎', 'Google Search Console', 'Posisi di pencarian Google', 'https://search.google.com/search-console'],
    ['🤖', 'Robot penerbit', 'Terbitkan ulang halaman game sekarang (Run workflow)', 'https://github.com/tretanjamal/yukmain/actions/workflows/terbitkan.yml'],
    ['🧾', 'Google Apps Script', 'Kode server & spreadsheet data', 'https://script.google.com/home'],
    ['🌐', 'Portal Yuk Main', 'Lihat portal seperti pengunjung', PORTAL]
  ];
  $('tautanAlat').innerHTML = T.map(t => `<a href="${esc(t[3])}" target="_blank" rel="noopener"><span>${t[0]}</span><span><b>${esc(t[1])}</b><small>${esc(t[2])}</small></span></a>`).join('');
}
function unduhCSV() {
  const kol = ['id', 'judul', 'kategori', 'fase', 'mapel', 'creator', 'sekolah', 'url', 'thumbnail', 'deskripsi', 'video', 'tujuan', 'clicks', 'sorot', 'sembunyi', 'waktu', 'kontak', 'status', 'sumber'];
  const sel = v => { const s = String(v === undefined || v === null ? '' : v); return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const baris = [kol.join(',')].concat(GAMES.map(g => kol.map(k => sel(k === 'waktu' && g.waktu ? new Date(g.waktu).toISOString() : g[k])).join(',')));
  unduh('yukmain-game-' + new Date().toISOString().slice(0, 10) + '.csv', '﻿' + baris.join('\r\n'), 'text/csv;charset=utf-8');
  toast('File cadangan (CSV) diunduh. Bisa dibuka di Excel / Google Sheets.');
}
function unduhJSON() {
  unduh('yukmain-cadangan-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ diunduh: new Date().toISOString(), games: GAMES, galeri: GALERI, komentar: KOMENTAR, settings: SETTINGS }, null, 2), 'application/json');
  toast('File cadangan (JSON) diunduh.');
}

/* ================= TAHAP 2: LAPORAN, CEK LINK, TREN, MASSAL, URUTAN SOROTAN ================= */
const ALASAN = { 'tidak-bisa-dibuka': '🚫 Tidak bisa dibuka', macet: '🐢 Macet / lambat', 'isi-salah': '❌ Isi / jawaban salah', lainnya: '💬 Lainnya' };
const perluBackendBaru = () => { if (VERSI >= 2) return false; toast('Fitur ini aktif setelah Code.gs versi baru dipasang & di-deploy.'); return true; };
const kotakBackendLama = () => VERSI >= 2 ? '' : `<div class="info-box d-peringatan" style="margin-bottom:16px">🔧 <b>Code.gs versi baru belum dipasang.</b> Laporan pengunjung, cek link otomatis, tren harian, aksi massal, dan urutan sorotan aktif setelah Code.gs diperbarui dan di-deploy ulang (langkahnya di README bagian Backend).</div>`;
function jumlahLaporan() {
  const g = {}; LAPORAN.forEach(l => { if (l.status === 'baru') g[l.gameId] = 1; });
  CEKLINK.forEach(c => { if (c.hasil === 'rusak') g[c.gameId] = 1; });
  return Object.keys(g).length;
}
function jumlahHari(k, n) {
  const batas = new Date(); batas.setDate(batas.getDate() - (n - 1));
  const mulai = tglKunci(batas);
  return HARIAN.filter(h => h.tanggal >= mulai).reduce((s, h) => s + (Number(h[k]) || 0), 0);
}
function tglKunci(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function kartuTren() {
  if (!HARIAN.length) return `<div class="d-kartu"><h3>📈 Tren harian</h3><p class="catatan">${VERSI >= 2 ? 'Data harian mulai dicatat sejak Code.gs versi baru dipasang. Grafik muncul setelah ada kunjungan.' : 'Aktif setelah Code.gs versi baru dipasang & di-deploy.'}</p></div>`;
  const peta = {}; HARIAN.forEach(h => { peta[h.tanggal] = h; });
  const hari = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); hari.push(d); }
  const grafik = (k, warna) => {
    const n = hari.map(d => Number((peta[tglKunci(d)] || {})[k]) || 0), maks = Math.max(1, ...n), iMaks = n.lastIndexOf(maks);
    return `<div class="d-kolom d-kolom-30">${hari.map((d, i) => `<div class="d-kolom-item" title="${d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}: ${n[i]}"><span class="d-kolom-n">${n[i] && (i === iMaks || i === 29) ? n[i] : ''}</span><span class="d-kolom-batang" style="height:${Math.max(n[i] ? 4 : 0, Math.round(n[i] / maks * 100))}%;${warna ? 'background:' + warna : ''}"></span><span class="d-kolom-l">${i % 5 === 4 || i === 29 ? d.getDate() + '/' + (d.getMonth() + 1) : ''}</span></div>`).join('')}</div>`;
  };
  return `<div class="d-dua">
    <div class="d-kartu"><h3>▶️ Dimainkan per hari <small>30 hari terakhir · ${fmt(jumlahHari('dimainkan', 7))} dalam 7 hari</small></h3>${grafik('dimainkan')}</div>
    <div class="d-kartu"><h3>👀 Kunjungan per hari <small>30 hari terakhir · ${fmt(jumlahHari('kunjungan', 7))} dalam 7 hari</small></h3>${grafik('kunjungan', 'linear-gradient(180deg,var(--mpi),#0369A1)')}</div>
  </div>`;
}
function renderLaporan() {
  const terbuka = LAPORAN.filter(l => l.status === 'baru'), kel = {};
  terbuka.forEach(l => { (kel[l.gameId] = kel[l.gameId] || []).push(l); });
  const ids = Object.keys(kel).sort((a, b) => kel[b].length - kel[a].length);
  const tombolGame = (gid, url) => { const g = cariGame(gid), u = amanUrl(url || (g && g.url)); return `${u ? `<a class="btn btn-sm btn-ghost" href="${esc(u)}" target="_blank" rel="noopener noreferrer">▶ Coba buka</a>` : ''}${g ? `<button class="btn btn-sm btn-ghost" data-act="edit" data-id="${esc(gid)}">✏️ Ubah</button>` : ''}`; };
  const judulGame = (gid, cadangan) => { const g = cariGame(gid); return g ? `${thumbHTML(g, 'd-thumb kecil')}<span><b>${esc(g.judul)}</b><small>${esc(faseInfo(g.fase).s)} · ${esc(g.creator)}${g.sembunyi ? ' · tersembunyi' : ''}</small></span>` : `<span><b>${esc(cadangan || gid)}</b><small>game sudah dihapus</small></span>`; };
  const cek = CEKLINK.slice(), waktuCek = cek.reduce((m, c) => Math.max(m, c.waktu), 0);
  const nOk = cek.filter(c => c.hasil === 'ok').length, rusak = cek.filter(c => c.hasil === 'rusak'), manual = cek.filter(c => c.hasil === 'cek');
  const selesai = LAPORAN.filter(l => l.status !== 'baru').sort((a, b) => b.waktu - a.waktu);
  $('b-laporan').innerHTML = kotakBackendLama() + `
    <div class="d-kartu">
      <h3>📨 Laporan dari pengunjung <small>${terbuka.length ? terbuka.length + ' laporan untuk ' + ids.length + ' game' : 'tombol "Game tidak bisa dibuka?" di jendela detail game'}</small></h3>
      ${ids.length ? ids.map(gid => `<article class="d-lapor">
        <div class="d-lapor-kepala"><span class="d-mini-isi">${judulGame(gid, kel[gid][0].judul)}</span><em>${kel[gid].length}×</em></div>
        <ul>${kel[gid].sort((a, b) => b.waktu - a.waktu).map(l => `<li><span class="d-lencana ${l.alasan === 'tidak-bisa-dibuka' ? 'merah' : 'kuning'}">${ALASAN[l.alasan] || esc(l.alasan)}</span> ${l.keterangan ? '“' + esc(l.keterangan) + '”' : '<small>tanpa keterangan</small>'} <small>· ${esc(relatif(l.waktu))}</small></li>`).join('')}</ul>
        <div class="d-tombol-baris">${tombolGame(gid)}<button class="btn btn-sm btn-success" data-act="laporan-selesai" data-id="${esc(gid)}">✅ Sudah dicek / beres</button></div></article>`).join('')
        : '<p class="catatan">🎉 Tidak ada laporan baru.</p>'}
    </div>
    <div class="d-kartu">
      <h3>🔗 Cek link otomatis <small>${waktuCek ? 'terakhir dicek ' + esc(relatif(waktuCek)) : 'belum pernah dicek'} · otomatis tiap pagi</small></h3>
      <div class="d-cek-ringkas">
        <span class="d-lencana hijau">✅ ${fmt(nOk)} lancar</span><span class="d-lencana kuning">🔍 ${fmt(manual.length)} perlu dicek manual</span><span class="d-lencana merah">❌ ${fmt(rusak.length)} rusak</span>
        <button class="btn btn-sm btn-soft" data-act="cek-link">🔄 Cek semua link sekarang</button>
      </div>
      ${rusak.concat(manual).length ? `<ul class="d-cek-daftar">${rusak.concat(manual).map(c => `<li><span class="d-mini-isi">${judulGame(c.gameId, c.judul)}</span>
        <span class="d-cek-ket"><span class="d-lencana ${c.hasil === 'rusak' ? 'merah' : 'kuning'}">${c.hasil === 'rusak' ? '❌ Rusak' : '🔍 Cek manual'}${c.kode ? ' · ' + c.kode : ''}</span><small>${esc(c.keterangan)}</small></span>
        <span class="d-tombol-baris">${tombolGame(c.gameId, c.url)}</span></li>`).join('')}</ul>`
        : (cek.length ? '<p class="catatan">🎉 Semua link bisa dibuka.</p>' : '')}
      <p class="catatan" style="margin-top:10px">"Perlu dicek manual" artinya situs game menolak dicek oleh robot (umum untuk Canva, Wordwall, dll.). Biasanya tetap bisa dibuka pengunjung.</p>
    </div>
    ${selesai.length ? `<details class="d-kartu"><summary><b>🗂️ Laporan yang sudah beres (${selesai.length}, 90 hari terakhir)</b></summary>
      <ul class="d-riwayat">${selesai.map(l => `<li><b>${esc(l.judul)}</b> · ${ALASAN[l.alasan] || esc(l.alasan)}${l.keterangan ? ' · “' + esc(l.keterangan) + '”' : ''} <small>· ${esc(tgl(l.waktu))}</small></li>`).join('')}</ul></details>` : ''}`;
}
async function selesaikanLaporan(gid) {
  if (perluBackendBaru()) return;
  const j = await kirim({ action: 'laporan_selesai', gameId: gid });
  if (!j || !j.ok) { toast('Gagal menyimpan. Coba lagi.'); return; }
  LAPORAN.forEach(l => { if (l.gameId === gid) l.status = 'selesai'; });
  renderSemua(); toast('Laporan ditandai beres.');
}
async function cekLinkSekarang(btn) {
  if (perluBackendBaru()) return;
  btn.disabled = true; btn.textContent = '⏳ Mengecek ' + GAMES.filter(g => g.url).length + ' link… (1–2 menit)';
  const j = await kirim({ action: 'cek_link' });
  btn.disabled = false; btn.textContent = '🔄 Cek semua link sekarang';
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal mengecek. Coba lagi nanti.'); return; }
  CEKLINK = j.ceklink || []; renderSemua();
  toast(j.rusak ? '⚠️ ' + j.rusak + ' link rusak ditemukan.' : '✅ Semua ' + j.jumlah + ' link sudah dicek.');
}
// ---- Aksi massal ----
function perbaruiMassal() {
  $('gMassal').hidden = !PILIH.size;
  $('gMassalN').textContent = PILIH.size + ' dipilih';
  $('massalFase').value = ''; $('massalKat').value = '';
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.classList && t.classList.contains('d-pilih')) {
    if (t.checked) PILIH.add(t.dataset.id); else PILIH.delete(t.dataset.id);
    const tr = t.closest('tr'); if (tr) tr.classList.toggle('dipilih', t.checked);
    perbaruiMassal();
  } else if (t.id === 'gPilihSemua') {
    saringGame().forEach(g => { if (t.checked) PILIH.add(g.id); else PILIH.delete(g.id); });
    renderTabelGame();
  } else if (t.id === 'massalFase' && t.value) aksiMassal('fase', t.value);
  else if (t.id === 'massalKat' && t.value) aksiMassal('kategori', t.value);
});
async function aksiMassal(jenis, nilai) {
  const ids = Array.from(PILIH); if (!ids.length) return;
  if (perluBackendBaru()) { perbaruiMassal(); return; }
  const UBAH = { tayang: { sembunyi: false }, sembunyi: { sembunyi: true }, sorot: { sorot: true }, 'lepas-sorot': { sorot: false } };
  const ubah = jenis === 'fase' ? { fase: nilai } : jenis === 'kategori' ? { kategori: nilai } : UBAH[jenis];
  const label = { tayang: 'tayangkan', sembunyi: 'sembunyikan', sorot: 'jadikan sorotan', 'lepas-sorot': 'lepas dari sorotan', hapus: 'HAPUS PERMANEN',
    fase: 'ubah fasenya ke ' + (faseInfo(nilai) || {}).j, kategori: 'ubah kategorinya ke ' + nilai }[jenis];
  if (!confirm(`${ids.length} game akan di-${label}.${jenis === 'hapus' ? '\nTindakan ini tidak bisa dibatalkan.' : ''} Lanjutkan?`)) { perbaruiMassal(); return; }
  const j = await kirim(jenis === 'hapus' ? { action: 'hapus_massal', gameIds: ids } : { action: 'ubah_massal', gameIds: ids, ubah: ubah });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyimpan. Coba lagi.'); perbaruiMassal(); return; }
  if (jenis === 'hapus') GAMES = GAMES.filter(g => !PILIH.has(g.id));
  else GAMES = GAMES.map(g => {
    if (!PILIH.has(g.id)) return g;
    const b = normalGame(Object.assign({}, g, ubah));
    if (ubah.sembunyi === false && isAjuan(g)) b.status = 'disetujui';
    return b;
  });
  PILIH.clear(); renderSemua();
  toast(`${j.jumlah} game diperbarui.${j.email ? ' ' + j.email + ' pengaju dikabari lewat email.' : ''}`);
}
// ---- Urutan sorotan ----
async function geserSorot(id, arah) {
  if (perluBackendBaru()) return;
  const S = urutkanSorotan(tayang().filter(g => g.sorot), SETTINGS.urutan_sorot).map(g => g.id);
  const i = S.indexOf(id), j2 = i + arah; if (i < 0 || j2 < 0 || j2 >= S.length) return;
  S[i] = S[j2]; S[j2] = id;
  const lama = SETTINGS.urutan_sorot; SETTINGS.urutan_sorot = S.join(','); renderSorotAdmin();
  const j = await kirim({ action: 'simpan_pengaturan', settings: { urutan_sorot: SETTINGS.urutan_sorot } });
  if (!j || !j.ok) { SETTINGS.urutan_sorot = lama; renderSorotAdmin(); toast('Gagal menyimpan urutan.'); return; }
  toast('Urutan sorotan disimpan.');
}

/* ================= TEMA ================= */
function pasangTema(t) {
  document.documentElement.setAttribute('data-tema', t);
  $('btnTema').innerHTML = ic(t === 'dark' ? 'sun' : 'moon');
}
function isiDatalist() {
  const unik = k => Object.keys(GAMES.reduce((o, g) => { const v = String(g[k] || '').trim(); if (!kosongIsi(v)) o[v] = 1; return o; }, {})).sort();
  $('listKreator').innerHTML = unik('creator').map(v => `<option value="${esc(v)}">`).join('');
  $('listSekolah').innerHTML = unik('sekolah').map(v => `<option value="${esc(v)}">`).join('');
}

/* ================= KLIK (event delegation) ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const id = el.dataset.id, v = el.dataset.v;
  switch (el.dataset.act) {
    case 'buka-menu': document.body.classList.add('menu-buka'); break;
    case 'tutup-menu': document.body.classList.remove('menu-buka'); break;
    case 'muat-ulang': muatSemua().then(ok => toast(ok ? 'Data terbaru dimuat.' : 'Gagal memuat data.')); break;
    case 'tema': { const t = document.documentElement.getAttribute('data-tema') === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('eduplay_tema', t); } catch (er) {} pasangTema(t); break; }
    case 'keluar': if (confirm('Keluar dari dasbor admin?')) keluar(); break;
    case 'tambah': bukaLaci(''); break;
    case 'edit': bukaLaci(id); break;
    case 'tutup-laci': tutupLaci(); break;
    case 'setujui': setujuiGame(id); break;
    case 'tayangkan': ubahCepat(id, { sembunyi: false }, 'Game ditayangkan.'); break;
    case 'hapus': hapusGame(id); break;
    case 'reset-klik': resetKlik(id); break;
    case 'lepas-sorot': ubahCepat(id, { sorot: false }, 'Sorotan dilepas.'); break;
    case 'pasang-sorot': ubahCepat(id, { sorot: true }, 'Jadi sorotan.'); $('cariSorot').value = ''; break;
    case 'lagi': G.tampil += 40; renderTabelGame(); break;
    case 'massal': aksiMassal(v); break;
    case 'massal-batal': PILIH.clear(); renderTabelGame(); break;
    case 'pilih-semua': saringGame().forEach(g => PILIH.add(g.id)); renderTabelGame(); break;
    case 'sorot-geser': geserSorot(id, Number(v)); break;
    case 'laporan-selesai': selesaikanLaporan(id); break;
    case 'cek-link': cekLinkSekarang(el); break;
    case 'reset-filter': Object.assign(G, { q: '', kat: '', fase: '', status: '', tampil: 40 }); renderTabelGame(); break;
    case 'saring-fase': Object.assign(G, { q: '', kat: '', fase: v, status: '', tampil: 40 }); location.hash = '#game'; renderTabelGame(); break;
    case 'saring-masalah': e.preventDefault(); Object.assign(G, { q: '', kat: '', fase: '', status: 'masalah', tampil: 40 }); location.hash = '#game'; renderTabelGame(); break;
    case 'cari-game': Object.assign(G, { q: v, kat: '', fase: '', status: '', tampil: 40 }); location.hash = '#game'; renderTabelGame(); break;
    case 'tutup-hasil': $('hasilSetuju').innerHTML = ''; break;
    case 'foto-ok': setujuiFoto(id); break;
    case 'foto-tolak': hapusFoto(id, true); break;
    case 'foto-hapus': hapusFoto(id, false); break;
    case 'zoom': if (el.dataset.url) { $('zoomGambar').src = el.dataset.url; $('zoomFoto').hidden = false; } break;
    case 'tutup-zoom': $('zoomFoto').hidden = true; break;
    case 'pesan-hapus': hapusPesan(id); break;
    case 'unduh-csv': unduhCSV(); break;
    case 'unduh-json': unduhJSON(); break;
    case 'rapikan-terapkan': terapkanRapikan(); break;
    case 'tren-m': TREN.m = v; renderBeranda(); break;
    case 'tren-r': TREN.r = Number(v); renderBeranda(); break;
    case 'gabung-kreator': gabungKreator(); break;
    case 'sinkron-email': sinkronEmail(el); break;
    case 'email-kreator': aturEmailKreator(v); break;
    case 'email-massal': bukaEmailMassal(); break;
    case 'kabari-email': bukaKabariEmail(id, v); break;
    case 'kabari-template': { const g = cariGame(id), t = g && templateKabari(g, v); if (!t) break; $('kbSubjek').value = t.s; $('kbIsi').value = t.t; $('kbIsi').dispatchEvent(new Event('input')); document.querySelectorAll('[data-act="kabari-template"]').forEach(x => x.setAttribute('aria-pressed', x === el)); break; }
    case 'tutup-dialog': tutupDialog(); break;
    case 'banner-baru': bukaEditorBanner(-1); break;
    case 'banner-ubah': bukaEditorBanner(Number(id)); break;
    case 'banner-batal': $('formBanner').hidden = true; break;
    case 'banner-geser': ubahDaftarBanner(Number(id), 'geser', Number(v)); break;
    case 'banner-aktif': ubahDaftarBanner(Number(id), 'aktif'); break;
    case 'banner-hapus': ubahDaftarBanner(Number(id), 'hapus'); break;
    case 'bn-tema': BN_TEMA = v; pratinjauBanner(); break;
    case 'bn-tata': BN_TATA = v; pratinjauBanner(); break;
    case 'bn-layar': document.querySelectorAll('[data-act="bn-layar"]').forEach(x => x.setAttribute('aria-pressed', x === el)); document.querySelector('.d-pratinjau-layar').classList.toggle('hp', v === 'hp'); break;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('dialogUmum').hidden) tutupDialog(); else if (!$('zoomFoto').hidden) $('zoomFoto').hidden = true; else if (!$('laciGame').hidden) tutupLaci(); else document.body.classList.remove('menu-buka'); }
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.d-batang-baris[role=button]')) e.target.click();
});

/* ================= MULAI ================= */
pasangIkon();
pasangTema(document.documentElement.getAttribute('data-tema') === 'dark' ? 'dark' : 'light');
isiPilihanFilter();
renderTautan();
mulai();
// Data diperbarui diam-diam tiap 5 menit selama dasbor terbuka (laci edit tidak terganggu).
setInterval(() => { if (TOKEN && !document.hidden && $('laciGame').hidden) muatSemua(true); }, 5 * 60 * 1000);
