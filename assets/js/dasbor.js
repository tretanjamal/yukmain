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
let KONTRIBUTOR = [], TESTIMONI = [], LOKASI = [];
let PERUBAHAN = [], CADANGAN = null;                                   // dari Code.gs versi 6 (ajuan perubahan kreator & cadangan otomatis)                                // dari Code.gs versi 4 (profil kontributor & testimoni)
const PILIH = new Set();                                             // game yang dicentang untuk aksi massal
const cariGame = id => GAMES.find(x => x.id === id);              // dipakai sampulCadangan() di inti.js
const PORTAL = new URL('../', location.href).href;                  // alamat portal (satu tingkat di atas admin/)
const SIMPAN_SANDI = 'yukmain_admin';
const BAGIAN = {
  beranda: 'Beranda', game: 'Semua Karya', ajuan: 'Ajuan & draft', laporan: 'Laporan & cek link', kreator: 'Kreator', statistik: 'Statistik',
  lokasi: 'Lokasi Pengunjung', aktivitas: 'Catatan Aktivitas', galeri: 'Galeri', pesan: 'Pesan pengunjung', testimoni: 'Testimoni', tampilan: 'Tampilan portal', pengaturan: 'Pengaturan & cadangan'
};
const KUNCI_SETELAN = ['pengumuman', 'nama_pengembang', 'foto_pengembang', 'bio_pengembang', 'link_saweria', 'sosmed_instagram', 'sosmed_youtube', 'sosmed_portofolio',
  'wa_admin', 'qris_gambar', 'unggulan_label', 'unggulan_judul', 'unggulan_deskripsi', 'unggulan_link', 'unggulan_tombol',
  'peran_pengembang', 'hakcipta_gambar', 'hakcipta_sejak', 'hakcipta_teks', 'hakcipta_daftar', 'notif_admin'];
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
  KONTRIBUTOR = adm.kontributor || []; TESTIMONI = adm.testimoni || []; LOKASI = adm.lokasi || [];
  PERUBAHAN = adm.perubahan || []; CADANGAN = adm.cadangan || null;
  if (bagianAktif() === 'aktivitas') muatAktivitas(true).then(() => { if (bagianAktif() === 'aktivitas') renderAktivitas(); });
  GOOGLE_AKTIF = !!adm.googleAktif; KUOTA_EMAIL = typeof adm.kuotaEmail === 'number' ? adm.kuotaEmail : -1;
  PILIH.forEach(id => { if (!cariGame(id)) PILIH.delete(id); });
  if (pub && pub.ok) { KOMENTAR = pub.komentar || []; GALERI = pub.galeri || []; SETTINGS = pub.settings || {}; ONLINE = pub.online || 0; }
  FOTO_TUNGGU = foto && foto.ok ? (foto.data || []) : [];
  DIMUAT = Date.now(); PERKIRAAN = null;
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
    galeri: renderGaleriAdmin, pesan: renderPesan, aktivitas: renderAktivitas, testimoni: renderTestimoni, lokasi: renderLokasi, tampilan: () => { renderSorotAdmin(); renderBannerAdmin(); }, pengaturan: renderTautan })[b]();
}
function renderSemua() {
  MASALAH = hitungMasalah();
  const nA = GAMES.filter(isAjuan).length + PERUBAHAN.filter(x => x.status === 'menunggu').length;
  $('nGame').textContent = GAMES.length || '';
  $('nAjuan').textContent = nA || '';
  $('nFoto').textContent = FOTO_TUNGGU.length || '';
  $('nPesan').textContent = KOMENTAR.length || '';
  $('nTestimoni').textContent = TESTIMONI.filter(t => t.status !== 'tampil').length || '';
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
// Kunjungan lama: sebelum pencatatan harian dimulai, server hanya menyimpan TOTAL (total_pengunjung, pengunjung_unik,
// klik per game). Selisih total − jumlah harian dibagi rata ke hari-hari sejak karya pertama tayang → ditandai "perkiraan".
let PERKIRAAN = null;
function perkiraanLama() {
  if (PERKIRAAN) return PERKIRAAN;
  const P = PERKIRAAN = { peta: {}, info: {}, awal: '' };
  const server = HARIAN.filter(h => !h.impor); if (!server.length) return P;
  const awal = P.awal = server.reduce((m, h) => h.tanggal < m ? h.tanggal : m, '9999');
  const wkt = GAMES.map(x => Number(x.waktu) || 0).filter(x => x > 0); if (!wkt.length) return P;
  const d = new Date(Math.min(...wkt)); d.setHours(12, 0, 0, 0);
  const hari = []; while (tglKunci(d) < awal && hari.length < 1500) { hari.push(tglKunci(d)); d.setDate(d.getDate() + 1); }
  if (!hari.length) return P;
  const impor = {}; HARIAN.forEach(h => { if (h.impor && h.tanggal < awal) impor[h.tanggal] = h; });
  const jum = (arr, k) => arr.reduce((s, h) => s + (Number(h[k]) || 0), 0);
  const total = { kunjungan: Number(SETTINGS.total_pengunjung) || 0, unik: Number(SETTINGS.pengunjung_unik) || 0, dimainkan: GAMES.reduce((s, x) => s + (Number(x.clicks) || 0), 0) };
  Object.keys(total).forEach(k => {
    const sisa = Math.max(0, total[k] - jum(server, k) - jum(Object.values(impor), k));
    const kosong = hari.filter(t => !(impor[t] && impor[t][k] !== null && impor[t][k] !== undefined));
    if (!sisa || !kosong.length) return;
    const dasar = Math.floor(sisa / kosong.length), lebih = sisa % kosong.length;   // dibagi rata, sisa bagi dibagikan 1-1 → jumlahnya tepat
    P.peta[k] = {}; kosong.forEach((t, i) => { P.peta[k][t] = dasar + (i < lebih ? 1 : 0); });
    P.info[k] = { sisa: sisa, hari: kosong.length, mulai: hari[0] };
  });
  return P;
}
function deretHarian(k, n, mundur) {
  const peta = {}, P = perkiraanLama(), kira = P.peta[k] || {}; let awal = '9999';
  HARIAN.forEach(h => { peta[h.tanggal] = h; if (!h.impor && h.tanggal < awal) awal = h.tanggal; });   // awal = hari pertama dihitung server
  const L = [];
  for (let i = n - 1 + mundur; i >= mundur; i--) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    const t = tglKunci(d), h = peta[t], ada = h && h[k] !== null && h[k] !== undefined;
    // null = belum ada data → tidak digambar sebagai 0; hari sebelum pencatatan diisi perkiraan bila ada
    if (ada) L.push({ d: d, n: Number(h[k]) || 0, impor: !!h.impor });
    else if (kira[t] !== undefined) L.push({ d: d, n: kira[t], kira: true });
    else L.push({ d: d, n: h || t < awal ? null : 0, impor: !!(h && h.impor) });
  }
  return L;
}
function catatanKira(L) {
  const P = perkiraanLama(), inf = P.info[TREN.m]; if (!inf || !L.some(x => x.kira)) return '';
  const tg = t => new Date(t + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<p class="catatan">┄ <b>Garis putus-putus = perkiraan.</b> Sebelum pencatatan harian dimulai (${esc(tg(P.awal))}), ${fmt(inf.sisa)} ${esc(METRIK[TREN.m][1])} hanya tersimpan sebagai total, jadi dibagi rata ke ${fmt(inf.hari)} hari sejak karya pertama tayang (${esc(tg(inf.mulai))}). Impor data asli (mis. dari Cloudflare) agar angkanya tepat.</p>`;
}
const jumlahDeret = L => L.reduce((s, x) => s + (x.n || 0), 0);
const RENTANG = [[7, '7 hari'], [30, '30 hari'], [90, '90 hari'], [365, '1 tahun']];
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

function kartuTrenBeranda(idGrafik, denganImpor) {
  idGrafik = idGrafik || 'grafikTren';
  if (!HARIAN.length) return `<div class="d-kartu"><h3>📈 Tren harian</h3><p class="catatan">${VERSI >= 2 ? 'Data harian mulai dicatat sejak Code.gs versi baru dipasang. Grafik muncul setelah ada kunjungan.' : 'Aktif setelah Code.gs versi baru dipasang & di-deploy.'}</p>${denganImpor ? tombolImpor() : ''}</div>`;
  const L = deretHarian(TREN.m, TREN.r, 0), total = jumlahDeret(L), m = METRIK[TREN.m];
  const lalu = TREN.r <= 90 ? jumlahDeret(deretHarian(TREN.m, TREN.r, TREN.r)) : 0;
  const ubah = lalu ? Math.round((total - lalu) / lalu * 100) : null, nImpor = L.filter(x => x.impor).length, nKosong = L.filter(x => x.n === null).length, nKira = L.filter(x => x.kira).length;
  return `<div class="d-kartu d-tren">
    <div class="d-tren-kepala">
      <div><h3>📈 Tren ${esc(m[0].replace(/^\S+\s/, '').toLowerCase())}</h3>
        <p class="d-tren-angka"><b>${nKira ? '≈ ' : ''}${fmt(total)}</b><span>${esc(m[1])} · ${TREN.r === 365 ? '1 tahun' : TREN.r + ' hari'} terakhir</span>${ubah !== null ? `<em class="${ubah >= 0 ? 'naik' : 'turun'}">${ubah >= 0 ? '▲' : '▼'} ${Math.abs(ubah)}%<small> dibanding periode sebelumnya</small></em>` : ''}</p></div>
      <div class="d-tren-pilih">
        <div class="d-segmen" role="group" aria-label="Data yang ditampilkan">${Object.keys(METRIK).map(k => `<button type="button" data-act="tren-m" data-v="${k}" aria-pressed="${k === TREN.m}">${METRIK[k][0]}</button>`).join('')}</div>
        <div class="d-segmen" role="group" aria-label="Rentang waktu">${RENTANG.map(r => `<button type="button" data-act="tren-r" data-v="${r[0]}" aria-pressed="${r[0] === TREN.r}">${r[1]}</button>`).join('')}</div>
      </div>
    </div>
    <div class="g-wadah" id="${idGrafik}" tabindex="0" role="img" aria-label="Grafik ${esc(m[1])} per hari, total ${fmt(total)}. Tekan panah kiri/kanan untuk membaca tiap hari."></div>
    ${catatanKira(L)}${nImpor || nKosong ? `<p class="catatan">${nImpor ? `🗂️ ${fmt(nImpor)} hari berasal dari riwayat yang diimpor. ` : ''}${nKosong ? `Bagian tanpa garis = belum ada data${denganImpor ? '' : ' (bisa diisi lewat Statistik → Impor riwayat)'}.` : ''}</p>` : ''}
    <details class="g-tabel"><summary>Lihat sebagai tabel</summary><div class="d-tabel-wadah"><table class="d-tabel"><thead><tr><th>Tanggal</th><th class="kanan">${esc(m[0])}</th></tr></thead>
      <tbody>${L.slice().reverse().filter(x => x.n !== null).map(x => `<tr><td>${esc(x.d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: TREN.r > 90 ? 'numeric' : undefined }))}${x.impor ? ' <small>(impor)</small>' : x.kira ? ' <small>(perkiraan)</small>' : ''}</td><td class="kanan">${fmt(x.n)}</td></tr>`).join('')}</tbody></table></div></details>
    ${denganImpor ? tombolImpor() : ''}
  </div>`;
}
function gambarTren(idGrafik) {
  const el = $(idGrafik || 'grafikTren'); if (!el) return;
  const L = deretHarian(TREN.m, TREN.r, 0), satuan = METRIK[TREN.m][1];
  const W = Math.max(280, Math.round(el.clientWidth)), H = W < 520 ? 200 : 250, pl = 40, pr = 14, pt = 22, pb = 28;
  const ada = L.filter(p => p.n !== null), maks = Math.max(1, ...ada.map(p => p.n)), st = langkahRapi(maks), atas = Math.ceil(maks / st) * st;
  const lebar = (W - pl - pr) / Math.max(1, L.length - 1);
  const x = i => pl + i * lebar, y = v => pt + (H - pt - pb) * (1 - v / atas);
  // Garis & isian dipecah per potongan data yang bersambung (hari tanpa data = celah)
  const potong = []; let kini = [];
  L.forEach((p, i) => {
    if (p.n === null || (kini.length && !!L[kini[0]].kira !== !!p.kira)) { if (kini.length) potong.push(kini); kini = p.n === null ? [] : [i]; }
    else kini.push(i);
  });
  if (kini.length) potong.push(kini);
  const jalur = s => s.map((i, j) => (j ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(L[i].n).toFixed(1)).join('') + (s.length === 1 ? 'h0.1' : '');
  const garisKira = potong.filter(s => L[s[0]].kira).map(jalur).join('');
  const garis = potong.filter(s => !L[s[0]].kira).map(s => s.map((i, j) => (j ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(L[i].n).toFixed(1)).join('') + (s.length === 1 ? 'h0.1' : '')).join('');
  const isi = potong.filter(s => s.length > 1 && !L[s[0]].kira).map(s => s.map((i, j) => (j ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(L[i].n).toFixed(1)).join('') + 'L' + x(s[s.length - 1]).toFixed(1) + ',' + y(0) + 'L' + x(s[0]).toFixed(1) + ',' + y(0) + 'Z').join('');
  const grid = []; for (let v = 0; v <= atas; v += st) grid.push(`<line class="g-grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="g-sumbu" x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${fmtPendek(v)}</text>`);
  const tahunan = TREN.r >= 365;
  const tiap = TREN.r === 7 ? 1 : TREN.r === 30 ? (W < 520 ? 7 : 5) : TREN.r === 90 ? (W < 520 ? 30 : 15) : 0;
  const lbX = tahunan
    ? L.map((p, i) => p.d.getDate() === 1 && (W >= 620 || p.d.getMonth() % 2 === 0) ? `<text class="g-sumbu" x="${x(i)}" y="${H - 8}" text-anchor="middle">${p.d.toLocaleDateString('id-ID', { month: 'short' })}${p.d.getMonth() === 0 ? ' ' + String(p.d.getFullYear()).slice(2) : ''}</text>` : '').join('')
    : L.map((p, i) => (L.length - 1 - i) % tiap === 0 ? `<text class="g-sumbu" x="${x(i)}" y="${H - 8}" text-anchor="${i === L.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}">${tglPendek(p.d)}</text>` : '').join('');
  const iMaks = L.map(p => p.n).lastIndexOf(maks);
  const labelMaks = iMaks >= 0 && L[iMaks].n ? `<text class="g-nilai" x="${Math.min(W - pr - 10, Math.max(pl + 12, x(iMaks)))}" y="${y(maks) - 9}" text-anchor="middle">${fmt(maks)}</text>` : '';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <defs><linearGradient id="gIsi${el.id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--g1);stop-opacity:.26"/><stop offset="1" style="stop-color:var(--g1);stop-opacity:0"/></linearGradient></defs>
    ${grid.join('')}${lbX}
    <path class="g-isi" d="${isi}" fill="url(#gIsi${el.id})"/><path class="g-garis" d="${garis}"/><path class="g-garis g-garis-kira" d="${garisKira}"/>${labelMaks}
    <line class="g-silang" x1="0" x2="0" y1="${pt}" y2="${H - pb}" visibility="hidden"/><circle class="g-titik" r="5" visibility="hidden"/>
    <rect class="g-sentuh" x="${pl - lebar / 2}" y="0" width="${W - pl - pr + lebar}" height="${H}"/></svg>`;
  const svg = el.querySelector('svg'), sil = svg.querySelector('.g-silang'), tt = svg.querySelector('.g-titik');
  const pilih = i => {
    i = Math.max(0, Math.min(L.length - 1, i)); el._i = i;
    const px = x(i), py = L[i].n === null ? y(0) : y(L[i].n);
    sil.setAttribute('x1', px); sil.setAttribute('x2', px); sil.setAttribute('visibility', 'visible');
    tt.setAttribute('cx', px); tt.setAttribute('cy', py); tt.setAttribute('visibility', L[i].n === null ? 'hidden' : 'visible');
    const r = svg.getBoundingClientRect();
    tampilTip(r.left + px * r.width / W, r.top + py * r.height / H, L[i].d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: tahunan ? 'numeric' : undefined }) + (L[i].impor ? ' · impor' : L[i].kira ? ' · perkiraan' : ''),
      L[i].n === null ? 'belum ada data' : (L[i].kira ? '≈ ' : '') + fmt(L[i].n) + ' ' + satuan);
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
  deretHarian(TREN.m, 56, 0).forEach(p => { if (p.n === null || p.kira) return; jum[p.d.getDay()] += p.n; n[p.d.getDay()]++; });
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
addEventListener('resize', () => { clearTimeout(jedaUkur); jedaUkur = setTimeout(() => { const b = bagianAktif(); if (b === 'beranda') gambarGrafikBeranda(); else if (b === 'statistik') gambarStatistik(); }, 150); });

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
    if (q && (g.judul + ' ' + g.creator + ' ' + g.sekolah + ' ' + g.mapel + ' ' + (g.topik || '') + ' ' + g.deskripsi).toLowerCase().indexOf(q) === -1) return false;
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
// Profil sekolah pengaju (sheet Kontributor): dicari lewat email, atau kontak bila tanpa login.
function profilKontributor(g) {
  const kunci = [emailGame(g), String(g.kontak || '').trim().toLowerCase()].filter(Boolean);
  return KONTRIBUTOR.find(p => kunci.indexOf(p.kunci) !== -1 || kunci.indexOf(p.kunci.replace(/^wa\s*/, '')) !== -1) || null;
}
function profilHTML(g) {
  const p = profilKontributor(g); if (!p) return '';
  const bag = [[p.jenjang, p.status].filter(Boolean).join(' '), p.kabkota, p.provinsi].filter(Boolean);
  return bag.length ? `<dt>Asal</dt><dd>${esc(bag.join(' · '))}</dd>` : '';
}
function renderAjuan() {
  const A = GAMES.filter(isAjuan).sort((a, b) => b.waktu - a.waktu), D = GAMES.filter(isDraft).sort((a, b) => b.waktu - a.waktu);
  const kartu = g => {
    const id = esc(g.id), url = amanUrl(g.url);
    return `<article class="d-ajuan">
      ${thumbHTML(g, 'd-ajuan-gambar')}
      <div class="d-ajuan-isi">
        <h3>${esc(g.judul)}</h3>
        <p class="d-ajuan-meta">${katInfo(g.kategori).i} ${esc(g.kategori)} · ${esc(faseInfo(g.fase).j)} · ${esc(g.mapel)}${g.topik ? ' · 🏷️ ' + esc(g.topik) : ''} · dikirim ${esc(relatif(g.waktu))}</p>
        <dl>
          <dt>Pembuat</dt><dd>${esc(g.creator)} · ${esc(g.sekolah || '-')}</dd>
          ${profilHTML(g)}
          ${kontakHTML(g)}
          <dt>${/\/main\/\?f=/.test(url) ? 'File HTML' : 'Link'}</dt><dd>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${/\/main\/\?f=/.test(url) ? '📄 Karya diunggah sebagai file HTML — buka' : esc(url.length > 70 ? url.slice(0, 70) + '…' : url)}</a>` : '<span class="merah">tidak valid</span>'}</dd>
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
  const PU = PERUBAHAN.filter(x => x.status === 'menunggu').sort((a, b) => a.waktu - b.waktu), riwayatPU = PERUBAHAN.filter(x => x.status !== 'menunggu').sort((a, b) => b.waktu - a.waktu);
  $('ajuanIsi').innerHTML = `
    ${PU.length ? `<h2 class="d-subjudul">✏️ Ajuan perubahan dari kreator <span>${PU.length}</span></h2>${PU.map(kartuPerubahan).join('')}` : ''}
    <h2 class="d-subjudul">⏳ Menunggu persetujuan <span>${A.length}</span></h2>
    ${A.length ? A.map(kartu).join('') : '<div class="d-kosong">🎉 Tidak ada karya yang menunggu. Kiriman baru dari tombol "Ajukan Karya" di portal akan muncul di sini.</div>'}
    <h2 class="d-subjudul">🙈 Disembunyikan / draft <span>${D.length}</span></h2>
    ${D.length ? D.map(kartu).join('') : '<div class="d-kosong">Tidak ada game yang disembunyikan.</div>'}
    ${riwayatPU.length ? `<details class="d-kartu d-riwayat-ubah"><summary>🕘 Riwayat ajuan perubahan (60 hari) · ${riwayatPU.length}</summary><ul>${riwayatPU.map(x =>
      `<li><b>${esc(x.judul)}</b> · ${esc(x.creator)} · ${Object.keys(x.ubah).map(k => esc(LABEL_UBAH[k] || k)).join(', ')} · <span class="${x.status === 'disetujui' ? 'hijau' : 'merah'}">${x.status === 'disetujui' ? '✅ diterapkan' : '✖ ditolak'}</span> · ${esc(relatif(x.waktu))}${x.alasan ? ' · “' + esc(x.alasan) + '”' : ''}</li>`).join('')}</ul></details>` : ''}`;
}
// Ajuan perubahan karya (Code.gs v6): bandingkan isi sekarang dengan yang diajukan kreator.
const LABEL_UBAH = { judul: 'Judul', url: 'Link / file karya', thumbnail: 'Gambar sampul', deskripsi: 'Deskripsi', video: 'Video tutorial', tujuan: 'Tujuan pembelajaran', topik: 'Topik' };
function kartuPerubahan(x) {
  const g = cariGame(x.gameId), id = esc(x.id);
  const nilai = (k, v) => {
    v = String(v || '');
    if (!v) return '<i class="d-redup">(kosong)</i>';
    if (k === 'thumbnail') return amanUrl(v) ? `<img class="d-ubah-gambar" src="${esc(v)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : esc(v);
    if (k === 'url' || k === 'video') { const u = amanUrl(v); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${/\/main\/\?f=/.test(u) ? '📄 File HTML — buka' : esc(u.length > 60 ? u.slice(0, 60) + '…' : u)}</a>` : esc(v); }
    return esc(v);
  };
  const baris = Object.keys(x.ubah).map(k => `<tr><th>${esc(LABEL_UBAH[k] || k)}</th><td>${nilai(k, g ? g[k] : '')}</td><td>${nilai(k, x.ubah[k])}</td></tr>`).join('');
  return `<article class="d-kartu d-ubah">
    <div class="d-ubah-kepala">${g ? thumbHTML(g, 'd-thumb kecil') : ''}<div><h3>${esc(x.judul)}</h3><p class="d-ajuan-meta">oleh ${esc(x.creator)} · ${esc(x.email)} · diajukan ${esc(relatif(x.waktu))}${g ? '' : ' · <span class="merah">karya sudah dihapus</span>'}</p></div></div>
    ${x.catatan ? `<p class="d-ubah-catatan">💬 ${esc(x.catatan)}</p>` : ''}
    <div class="d-tabel-wadah"><table class="d-tabel d-tabel-ubah"><thead><tr><th>Bagian</th><th>Sekarang</th><th>Diajukan</th></tr></thead><tbody>${baris}</tbody></table></div>
    <div class="d-tombol-baris">
      <button class="btn btn-sm btn-success" data-act="ubah-setujui" data-id="${id}"${g ? '' : ' disabled'}>✅ Terapkan perubahan</button>
      <button class="btn btn-sm btn-danger" data-act="ubah-tolak" data-id="${id}">✖ Tolak</button>
      ${g ? `<button class="btn btn-sm btn-ghost" data-act="edit" data-id="${esc(g.id)}">✏️ Buka karyanya</button>` : ''}
    </div></article>`;
}
async function aturPerubahan(id, setujui) {
  const x = PERUBAHAN.find(p => p.id === id); if (!x || perluVersi(6)) return;
  let alasan = '';
  if (setujui) { if (!confirm(`Terapkan perubahan untuk "${x.judul}"?\nKreator akan dikabari lewat email.`)) return; }
  else { alasan = prompt(`Tolak perubahan untuk "${x.judul}"?\nTulis alasan singkat untuk kreator (boleh kosong):`, ''); if (alasan === null) return; }
  const j = await kirim({ action: 'atur_perubahan', perubahanId: id, setujui: !!setujui, alasan: alasan });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal terhubung ke server. Coba lagi.'); return; }
  toast((setujui ? '✅ Perubahan diterapkan.' : 'Ajuan perubahan ditolak.') + (j.emailTerkirim ? ' Kreator sudah dikabari lewat email.' : ''));
  await muatSemua(true);
}
// Cadangan otomatis ke Google Drive (Code.gs v6) di bagian Pengaturan.
function renderCadangan() {
  const el = $('infoCadangan'); if (!el) return;
  if (VERSI < 6) { el.innerHTML = '<p class="catatan">🔧 Cadangan otomatis ke Google Drive aktif setelah Code.gs versi 6 dipasang.</p>'; return; }
  const c = CADANGAN;
  el.innerHTML = `<p class="catatan">☁️ Setiap <b>Minggu dini hari</b>, seluruh spreadsheet otomatis disalin sebagai file Excel ke folder Google Drive <b>Cadangan Data Yuk Main</b>. Disimpan 8 salinan terakhir.</p>
    <p class="d-cadangan-status">${c && c.waktu ? `✅ Terakhir: <b>${esc(new Date(c.waktu).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</b> · ${esc(c.nama || '')}` : '⏳ Belum ada cadangan otomatis.'}</p>
    <div class="d-tombol-baris"><button class="btn btn-soft btn-sm" data-act="cadangkan">☁️ Cadangkan sekarang</button>${c && c.folder ? `<a class="btn btn-ghost btn-sm" href="${esc(c.folder)}" target="_blank" rel="noopener">📁 Buka folder Drive</a>` : ''}</div>`;
}
async function cadangkanSekarang(btn) {
  if (perluVersi(6)) return;
  btn.disabled = true; btn.textContent = '⏳ Menyalin…';
  const j = await kirim({ action: 'cadangkan' });
  btn.disabled = false; btn.textContent = '☁️ Cadangkan sekarang';
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal membuat cadangan. Coba lagi.'); return; }
  CADANGAN = j; renderCadangan(); toast('✅ Cadangan tersimpan di Google Drive.');
}

/* ================= KREATOR (mode: kreator / sekolah saja) ================= */
const K = { q: '', mode: 'kreator', kat: '', fase: '', kontak: '', urut: 'karya' };
function kelompok(kunci) {
  const m = {};
  GAMES.forEach(g => {
    const nama = String(g[kunci] || '').trim(); if (kosongIsi(nama)) return;
    const k = kunciNama(nama);
    const x = m[k] || (m[k] = { nama: nama, karya: 0, tayang: 0, klik: 0, terbaru: 0, lain: {}, kat: {}, fase: {}, wa: '' });
    x.karya++; if (!g.sembunyi) { x.tayang++; x.klik += g.clicks; }
    x.terbaru = Math.max(x.terbaru, g.waktu);
    x.kat[g.kategori] = 1; x.fase[g.fase] = 1;
    if (!x.wa) x.wa = waGame(g);
    const lain = String(kunci === 'creator' ? g.sekolah : g.creator).trim();
    if (!kosongIsi(lain)) x.lain[lain] = (x.lain[lain] || 0) + 1;
  });
  return Object.keys(m).map(k => m[k]);
}
// Daftar kreator lengkap dengan email (dari karya mana pun milik orang yang sama) & wilayah profil.
function daftarKreator() {
  const em = {}; GAMES.forEach(g => { const e = emailGame(g), k = kunciOrang(g.creator); if (e && k && !em[k]) em[k] = e; });
  const kr = kelompok('creator');
  kr.forEach(x => { x.email = em[kunciOrang(x.nama)] || ''; const p = KONTRIBUTOR.find(k => k.kunci === x.email); x.wilayah = p ? [[p.jenjang, p.status].filter(Boolean).join(' '), p.kabkota].filter(Boolean).join(' · ') : ''; });
  return kr;
}
const URUT_KREATOR = { karya: ['Karya terbanyak', (a, b) => b.karya - a.karya || b.klik - a.klik], klik: ['Paling sering dimainkan', (a, b) => b.klik - a.klik || b.karya - a.karya],
  terbaru: ['Karya terbaru', (a, b) => b.terbaru - a.terbaru], nama: ['Nama A–Z', (a, b) => a.nama.localeCompare(b.nama, 'id')] };
const KONTAK_KREATOR = { '': 'Semua kontak', email: '✉️ Punya email', belum: '⚠️ Belum punya email', wa: '💬 Hanya WhatsApp' };
// Catatan lokal "sudah dikirimi WA" (di perangkat admin ini saja) supaya tahu siapa yang sudah dihubungi.
const waTerkirim = () => { try { return JSON.parse(localStorage.getItem('yukmain_wa_kreator') || '{}'); } catch (e) { return {}; } };
function tombolWA(x, kecil) {
  if (!x.wa) return '';
  const t = waTerkirim()[kunciOrang(x.nama)];
  return `<button type="button" class="btn btn-sm ${kecil ? 'btn-ghost' : 'btn-wa'}" data-act="wa-kreator" data-v="${esc(x.nama)}" title="Kirim pesan WhatsApp">${ic('wa')} WA</button>${t ? `<small class="d-wa-sudah" title="Sudah dikirimi WA">✓ ${esc(tglPendek(new Date(t)))}</small>` : ''}`;
}
function bukaWAKreator(nama) {
  const x = daftarKreator().find(k => kunciNama(k.nama) === kunciNama(nama)); if (!x || !x.wa) { toast('Nomor WhatsApp kreator ini tidak ditemukan.'); return; }
  const situs = location.origin.indexOf('localhost') !== -1 ? 'https://yukmain.id' : location.origin;
  const teks = `Halo ${x.nama} 👋
Saya admin ${CONFIG.NAMA} (${situs.replace(/^https?:\/\//, '')}). Terima kasih, ${fmt(x.tayang)} karya Anda sudah tayang di portal${x.klik ? ' dan sudah dimainkan ' + fmt(x.klik) + ' kali' : ''} 🎉

Sekarang setiap kreator punya *laman akun* sendiri:
${situs}/akun/

Silakan masuk dengan akun Google untuk melihat karya & statistik Anda, melengkapi data diri, dan mengajukan karya baru. Setelah itu kabar berikutnya bisa kami kirim lewat email.

Terima kasih 🙏`;
  bukaDialog('💬 Kirim WhatsApp ke kreator', `
    <p class="catatan">Ke <b>${esc(x.nama)}</b> · +${esc(x.wa)}${x.email ? ' · sudah punya email ' + esc(x.email) : ' · <b>belum punya email</b>'}. Pesan boleh diubah dulu.</p>
    <div class="field"><label for="waIsi">Pesan</label><textarea id="waIsi" class="input" rows="11">${esc(teks)}</textarea></div>
    <div class="d-tombol-baris"><a class="btn btn-sm btn-wa" id="waKirim" target="_blank" rel="noopener noreferrer" href="#">${ic('wa')} Buka WhatsApp</a><button type="button" class="btn btn-ghost btn-sm" data-act="tutup-dialog">Batal</button></div>`);
  const kini = () => { $('waKirim').href = 'https://wa.me/' + x.wa + '?text=' + encodeURIComponent($('waIsi').value); };
  $('waIsi').addEventListener('input', kini); kini();
  $('waKirim').addEventListener('click', () => {
    const w = waTerkirim(); w[kunciOrang(x.nama)] = Date.now(); localStorage.setItem('yukmain_wa_kreator', JSON.stringify(w));
    setTimeout(() => { tutupDialog(); if (bagianAktif() === 'kreator') renderKreator(); }, 300);
  });
}
function renderKreator() {
  const q = K.q.toLowerCase().trim(), sekolahSaja = K.mode === 'sekolah';
  const cocok = x => (!q || (x.nama + ' ' + Object.keys(x.lain).join(' ') + ' ' + (x.email || '') + ' ' + (x.wilayah || '')).toLowerCase().indexOf(q) !== -1)
    && (!K.kat || x.kat[K.kat]) && (!K.fase || x.fase[K.fase])
    && (sekolahSaja || !K.kontak || (K.kontak === 'email' ? !!x.email : K.kontak === 'belum' ? !x.email : !x.email && !!x.wa));
  const urut = (URUT_KREATOR[K.urut] || URUT_KREATOR.karya)[1];
  const kr = daftarKreator().sort(URUT_KREATOR.karya[1]), sk = kelompok('sekolah').sort(URUT_KREATOR.karya[1]);
  const bulanIni = kr.map(x => Object.assign({}, x, { baru: GAMES.filter(g => kunciNama(g.creator) === kunciNama(x.nama) && Date.now() - g.waktu < 30 * HARI).length })).filter(x => x.baru).sort((a, b) => b.baru - a.baru)[0];
  const terbanyakMain = kr.slice().sort((a, b) => b.klik - a.klik)[0];
  const utama = o => { const k = Object.keys(o).sort((a, b) => o[b] - o[a]); return k.length ? k[0] + (k.length > 1 ? ' +' + (k.length - 1) : '') : '-'; };
  const nEmail = kr.filter(x => x.email).length, tanpaEmail = kr.filter(x => !x.email), nWA = tanpaEmail.filter(x => x.wa).length;
  RAPIKAN = saranRapikan();
  const namaUnik = Object.keys(GAMES.reduce((o, g) => { if (!kosongIsi(g.creator)) o[String(g.creator).trim()] = 1; return o; }, {})).sort((a, b) => a.localeCompare(b, 'id'));
  const daftar = (sekolahSaja ? sk : kr).filter(cocok).sort(urut), total = sekolahSaja ? sk.length : kr.length;
  const tabelKreator = () => `<div class="d-tabel-wadah"><table class="d-tabel">
    <thead><tr><th>Nama</th><th>Sekolah</th><th>Kontak</th><th class="kanan">Karya</th><th class="kanan">Dimainkan</th><th>Karya terbaru</th></tr></thead>
    <tbody>${daftar.map(x => `<tr><td><button type="button" class="d-link tebal" data-act="cari-game" data-v="${esc(x.nama)}">${esc(x.nama)}</button></td>
      <td data-l="Sekolah">${esc(utama(x.lain))}${x.wilayah ? `<small class="d-wilayah">${esc(x.wilayah)}</small>` : ''}</td>
      <td data-l="Kontak"><span class="d-email-sel">${x.email ? esc(x.email) : '<small class="redup-teks">email belum ada</small>'}<button type="button" class="d-link" data-act="email-kreator" data-v="${esc(x.nama)}" title="Pasang / ganti email">✏️</button></span>${x.wa ? `<span class="d-wa-sel">${tombolWA(x, true)}</span>` : ''}</td>
      <td data-l="Karya" class="kanan">${fmt(x.karya)}${x.karya !== x.tayang ? ` <small>(${fmt(x.tayang)} tayang)</small>` : ''}</td>
      <td data-l="Dimainkan" class="kanan">${fmt(x.klik)}</td><td data-l="Terbaru">${esc(tgl(x.terbaru))}</td></tr>`).join('') || '<tr><td colspan="6" class="d-kosong">Tidak ada kreator yang cocok dengan filter.</td></tr>'}</tbody></table></div>`;
  const tabelSekolah = () => `<div class="d-tabel-wadah"><table class="d-tabel">
    <thead><tr><th>Sekolah / instansi</th><th>Kreator</th><th class="kanan">Karya</th><th class="kanan">Dimainkan</th><th>Karya terbaru</th></tr></thead>
    <tbody>${daftar.map(x => `<tr><td><button type="button" class="d-link tebal" data-act="cari-game" data-v="${esc(x.nama)}">${esc(x.nama)}</button></td>
      <td data-l="Kreator">${esc(Object.keys(x.lain).sort((a, b) => x.lain[b] - x.lain[a]).join(', ') || '-')}</td>
      <td data-l="Karya" class="kanan">${fmt(x.karya)}${x.karya !== x.tayang ? ` <small>(${fmt(x.tayang)} tayang)</small>` : ''}</td>
      <td data-l="Dimainkan" class="kanan">${fmt(x.klik)}</td><td data-l="Terbaru">${esc(tgl(x.terbaru))}</td></tr>`).join('') || '<tr><td colspan="5" class="d-kosong">Tidak ada sekolah yang cocok dengan filter.</td></tr>'}</tbody></table></div>`;
  const pilih = (kunci, opsi, label) => `<select class="input" data-kr="${kunci}" aria-label="${esc(label)}">${Object.keys(opsi).map(v => `<option value="${esc(v)}"${K[kunci] === v ? ' selected' : ''}>${esc(opsi[v])}</option>`).join('')}</select>`;
  const opsiKat = { '': 'Semua kategori' }; KATEGORI.forEach(k => { opsiKat[k.n] = k.i + ' ' + k.n; });
  const opsiFase = { '': 'Semua jenjang' }; FASE.forEach(f => { opsiFase[f.k] = f.i + ' ' + f.j; });
  const opsiUrut = {}; Object.keys(URUT_KREATOR).forEach(k => { opsiUrut[k] = '↕ ' + URUT_KREATOR[k][0]; });
  const adaFilter = K.q || K.kat || K.fase || (!sekolahSaja && K.kontak);
  $('b-kreator').innerHTML = (VERSI && VERSI < 3 ? `<div class="info-box d-peringatan" style="margin-bottom:16px">🔧 <b>Code.gs versi 3 belum dipasang.</b> Rapikan data, email kreator, dan login Google aktif setelah Code.gs diperbarui & di-deploy ulang.</div>` : '') + `
    <div class="d-angka-grid">
      ${kartuAngka('👩‍🏫', fmt(kr.length), 'Kreator', 'yang karyanya ada di portal')}
      ${kartuAngka('🏫', fmt(sk.length), 'Sekolah / instansi', 'asal para kreator')}
      ${kartuAngka('🏆', bulanIni ? esc(bulanIni.nama) : '-', 'Kreator bulan ini', bulanIni ? fmt(bulanIni.baru) + ' karya dalam 30 hari' : 'belum ada karya baru 30 hari terakhir')}
      ${kartuAngka('🔥', terbanyakMain ? esc(terbanyakMain.nama) : '-', 'Karya paling sering dimainkan', terbanyakMain ? fmt(terbanyakMain.klik) + 'x dimainkan' : '')}
    </div>
    <div class="d-alat d-alat-kreator">
      <div class="d-segmen" role="group" aria-label="Tampilkan"><button type="button" data-act="kr-mode" data-v="kreator" aria-pressed="${!sekolahSaja}">👩‍🏫 Kreator</button><button type="button" data-act="kr-mode" data-v="sekolah" aria-pressed="${sekolahSaja}">🏫 Sekolah saja</button></div>
      <input type="search" class="input" id="kCari" placeholder="${sekolahSaja ? 'Cari sekolah atau nama kreator…' : 'Cari nama, sekolah, email, atau kota…'}" value="${esc(K.q)}" aria-label="Cari">
    </div>
    <div class="d-alat">
      ${pilih('kat', opsiKat, 'Kategori karya')}${pilih('fase', opsiFase, 'Jenjang karya')}${sekolahSaja ? '' : pilih('kontak', KONTAK_KREATOR, 'Kontak')}${pilih('urut', opsiUrut, 'Urutkan')}
      ${adaFilter ? '<button type="button" class="btn btn-sm btn-ghost" data-act="kr-reset">✕ Hapus filter</button>' : ''}
    </div>
    <p class="catatan" style="margin-bottom:12px">${fmt(daftar.length)} dari ${fmt(total)} ${sekolahSaja ? 'sekolah' : 'kreator'}. Klik nama untuk melihat semua karyanya.</p>
    <div class="d-kartu"><h3>${sekolahSaja ? '🏫 Sekolah / instansi' : '👩‍🏫 Kreator'}</h3>${sekolahSaja ? tabelSekolah() : tabelKreator()}</div>
    <div class="d-dua">
      ${sekolahSaja ? '' : `<div class="d-kartu">
        <h3>✉️ Email & WhatsApp kreator <small>${fmt(nEmail)} dari ${fmt(kr.length)} kreator punya email</small></h3>
        <p class="catatan">Email dipakai untuk login Google kontributor dan untuk mengabari kreator. <b>Sinkronkan</b> mengambil email dari kolom kontak, lalu memasangnya ke semua karya milik kreator yang sama.</p>
        <div class="d-tombol-baris"><button type="button" class="btn btn-sm btn-soft" data-act="sinkron-email">🔄 Sinkronkan email</button><button type="button" class="btn btn-sm btn-primary" data-act="email-massal"${nEmail ? '' : ' disabled'}>📨 Kirim email ke kreator</button></div>
        ${KUOTA_EMAIL >= 0 ? `<p class="catatan" style="margin-top:8px">Sisa kuota email hari ini: <b>${fmt(KUOTA_EMAIL)}</b> (akun Gmail biasa ±100 per hari).</p>` : ''}
        ${tanpaEmail.length ? `<p class="catatan" style="margin-top:12px"><b>Belum punya email (${tanpaEmail.length}${nWA ? ', ' + nWA + ' punya WhatsApp' : ''}):</b> kirim WA agar mereka masuk ke laman akun dengan Google, atau pasang emailnya dengan ✏️.</p>
          <ul class="d-tanpa-email">${tanpaEmail.sort((a, b) => !!b.wa - !!a.wa || b.karya - a.karya).slice(0, 30).map(x => `<li><span>${esc(x.nama)} <small>${fmt(x.karya)} karya</small></span><span class="d-tombol-baris">${tombolWA(x)}<button type="button" class="btn btn-sm btn-ghost" data-act="email-kreator" data-v="${esc(x.nama)}">✏️ Email</button></span></li>`).join('')}</ul>` : ''}
      </div>`}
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
    </div>`;
  const inp = $('kCari');
  inp.addEventListener('input', () => { K.q = inp.value; const pos = inp.selectionStart; renderKreator(); const b = $('kCari'); b.focus(); try { b.setSelectionRange(pos, pos); } catch (e) {} });
  document.querySelectorAll('#b-kreator [data-kr]').forEach(s => s.addEventListener('change', () => { K[s.dataset.kr] = s.value; renderKreator(); }));
}

/* ================= LOKASI PENGUNJUNG (Code.gs v5) =================
   Lokasi perkiraan dari alamat IP (dicari di browser pengunjung lewat GeoJS). Server hanya menyimpan
   jumlah kunjungan per bulan per kota; nama provinsi dari layanan itu berbahasa Inggris → diterjemahkan. */
const LOK = { r: 'semua', q: '' };
const PROV_ID = { 'Aceh': 'Aceh', 'North Sumatra': 'Sumatera Utara', 'West Sumatra': 'Sumatera Barat', 'Riau': 'Riau', 'Riau Islands': 'Kepulauan Riau', 'Jambi': 'Jambi',
  'South Sumatra': 'Sumatera Selatan', 'Bangka-Belitung Islands': 'Kepulauan Bangka Belitung', 'Bangka–Belitung Islands': 'Kepulauan Bangka Belitung', 'Bangka Belitung Islands': 'Kepulauan Bangka Belitung',
  'Bengkulu': 'Bengkulu', 'Lampung': 'Lampung', 'Jakarta': 'DKI Jakarta', 'Special Capital Region of Jakarta': 'DKI Jakarta', 'Banten': 'Banten', 'West Java': 'Jawa Barat',
  'Central Java': 'Jawa Tengah', 'Yogyakarta': 'DI Yogyakarta', 'Special Region of Yogyakarta': 'DI Yogyakarta', 'East Java': 'Jawa Timur', 'Bali': 'Bali',
  'West Nusa Tenggara': 'Nusa Tenggara Barat', 'East Nusa Tenggara': 'Nusa Tenggara Timur', 'West Kalimantan': 'Kalimantan Barat', 'Central Kalimantan': 'Kalimantan Tengah',
  'South Kalimantan': 'Kalimantan Selatan', 'East Kalimantan': 'Kalimantan Timur', 'North Kalimantan': 'Kalimantan Utara', 'North Sulawesi': 'Sulawesi Utara', 'Gorontalo': 'Gorontalo',
  'Central Sulawesi': 'Sulawesi Tengah', 'West Sulawesi': 'Sulawesi Barat', 'South Sulawesi': 'Sulawesi Selatan', 'Southeast Sulawesi': 'Sulawesi Tenggara', 'Maluku': 'Maluku',
  'North Maluku': 'Maluku Utara', 'Papua': 'Papua', 'West Papua': 'Papua Barat', 'Southwest Papua': 'Papua Barat Daya', 'Central Papua': 'Papua Tengah', 'Highland Papua': 'Papua Pegunungan', 'South Papua': 'Papua Selatan' };
const namaProv = w => PROV_ID[w] || String(w || '').replace(/^Province of /i, '').trim() || 'Tidak diketahui';
let namaNegaraId = null;
const namaNegara = (kode, n) => { try { namaNegaraId = namaNegaraId || new Intl.DisplayNames(['id'], { type: 'region' }); return namaNegaraId.of(kode) || n; } catch (e) { return n || kode; } };
const bendera = kode => /^[A-Z]{2}$/.test(kode) ? String.fromCodePoint(...[...kode].map(c => 127397 + c.charCodeAt(0))) : '🏳️';
function renderLokasi() {
  const b = $('b-lokasi');
  if (VERSI < 5) { b.innerHTML = '<div class="info-box d-peringatan">🔧 <b>Code.gs versi 5 belum dipasang.</b> Lokasi pengunjung mulai dicatat setelah Code.gs terbaru di-deploy.</div>'; return; }
  const kini = new Date(), bln = m => { const d = new Date(kini.getFullYear(), kini.getMonth() - m, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const batas = { bulan: bln(0), '3': bln(2), '12': bln(11), semua: '' }[LOK.r] || '';
  const D = LOKASI.filter(x => !batas || x.bulan >= batas), total = D.reduce((s, x) => s + x.n, 0);
  const RENTANG_LOK = [['bulan', 'Bulan ini'], ['3', '3 bulan'], ['12', '12 bulan'], ['semua', 'Semua']];
  const pilihan = `<div class="d-alat"><div class="d-segmen" role="group" aria-label="Rentang waktu">${RENTANG_LOK.map(r => `<button type="button" data-act="lok-r" data-v="${r[0]}" aria-pressed="${LOK.r === r[0]}">${r[1]}</button>`).join('')}</div></div>`;
  const catatan = '<p class="catatan">📍 Lokasi adalah <b>perkiraan dari alamat internet</b> pengunjung, tingkat provinsi/kota. Pengguna data seluler kadang tercatat di kota besar terdekat. Dicatat sejak Code.gs versi 5; satu perangkat dicek ulang tiap 7 hari. Alamat IP tidak disimpan.</p>';
  if (!D.length) { b.innerHTML = pilihan + `<div class="d-kosong">🌏 Belum ada data lokasi${batas ? ' pada rentang ini' : ''}. Data muncul setelah ada kunjungan baru ke portal.</div>` + catatan; return; }
  const kelompokkan = (list, kunci, label) => { const o = {}; list.forEach(x => { const k = kunci(x); const y = o[k] || (o[k] = { l: label(x), n: 0, unik: 0, v: k }); y.n += x.n; y.unik += x.unik; }); return Object.values(o).sort((p, q) => q.n - p.n); };
  const negara = kelompokkan(D, x => x.kode, x => bendera(x.kode) + ' ' + namaNegara(x.kode, x.negara));
  const ID = D.filter(x => x.kode === 'ID'), nID = ID.reduce((s, x) => s + x.n, 0);
  const prov = kelompokkan(ID, x => namaProv(x.wilayah), x => namaProv(x.wilayah));
  const kota = kelompokkan(D, x => x.kode + '|' + x.wilayah + '|' + x.kota, x => (x.kota || '(kota tidak diketahui)') + (x.kode === 'ID' ? ', ' + namaProv(x.wilayah) : ', ' + namaNegara(x.kode, x.negara)));
  const potong = (L, n) => L.length > n ? L.slice(0, n).concat([{ l: 'Lainnya (' + (L.length - n) + ')', n: L.slice(n).reduce((s, x) => s + x.n, 0) }]) : L;
  const q = LOK.q.toLowerCase().trim(), kotaCari = kota.filter(x => !q || x.l.toLowerCase().indexOf(q) !== -1);
  const teratas = prov[0];
  b.innerHTML = pilihan + `
    <div class="d-angka-grid">
      ${kartuAngka('👀', fmt(total), 'Kunjungan tercatat', 'dengan lokasi')}
      ${kartuAngka('📍', rapiPersen(nID, total) + '%', 'Dari Indonesia', fmt(prov.length) + ' provinsi · ' + fmt(kelompokkan(ID, x => x.wilayah + '|' + x.kota, x => x.kota).length) + ' kota')}
      ${kartuAngka('🌏', fmt(negara.length), 'Negara', negara.length > 1 ? 'termasuk luar negeri' : 'semua dari satu negara')}
      ${kartuAngka('🏆', teratas ? esc(teratas.l) : '-', 'Provinsi teramai', teratas ? fmt(teratas.n) + ' kunjungan' : '')}
    </div>
    <div class="d-dua">
      <div class="d-kartu"><h3>🗺️ Provinsi asal pengunjung <small>Indonesia</small></h3>${lolipop(potong(prov, 12), 'kunjungan')}
        ${tabelMini(['Provinsi', 'Kunjungan', 'Pengunjung baru'], prov.map(x => [x.l, x.n, x.unik]))}</div>
      <div class="d-kartu"><h3>🌏 Negara</h3>${donat(lipatLainnya(negara), 'kunjungan', 'kunjungan')}
        ${tabelMini(['Negara', 'Kunjungan', 'Pengunjung baru'], negara.map(x => [x.l, x.n, x.unik]))}</div>
    </div>
    <div class="d-kartu"><h3>🏙️ Kota / kabupaten teratas</h3>${lolipop(potong(kota, 15), 'kunjungan')}</div>
    <div class="d-kartu"><h3>📋 Semua lokasi <small>${fmt(kota.length)} kota</small></h3>
      <div class="d-alat"><input type="search" class="input" id="lokCari" placeholder="Cari kota, provinsi, atau negara…" value="${esc(LOK.q)}" aria-label="Cari lokasi"></div>
      <div class="d-tabel-wadah"><table class="d-tabel"><thead><tr><th>Kota / kabupaten</th><th class="kanan">Kunjungan</th><th class="kanan">Pengunjung baru</th><th class="kanan">Bagian</th></tr></thead>
      <tbody>${kotaCari.slice(0, 300).map(x => `<tr><td>${esc(x.l)}</td><td class="kanan">${fmt(x.n)}</td><td class="kanan">${fmt(x.unik)}</td><td class="kanan">${rapiPersen(x.n, total)}%</td></tr>`).join('') || '<tr><td colspan="4" class="d-kosong">Tidak ditemukan.</td></tr>'}</tbody></table></div></div>
    ${catatan}`;
  const inp = $('lokCari');
  inp.addEventListener('input', () => { LOK.q = inp.value; const pos = inp.selectionStart; renderLokasi(); const c = $('lokCari'); c.focus(); try { c.setSelectionRange(pos, pos); } catch (e) {} });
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

/* ================= STATISTIK =================
   Tiap grafik satu ukuran, bentuk dipilih sesuai tugasnya: garis (tren), peta panas (pola harian),
   donat (komposisi ≤4 bagian), lolipop (peringkat), kolom (urutan fase), garis bertitik (per bulan).
   Warna kategori urut tetap: --g1, --g2, --g3; sisanya "Lainnya" abu-abu. Semua ada tooltip & tabel. */
const WARNA_URUT = ['var(--g1)', 'var(--g2)', 'var(--g3)'], WARNA_LAIN = 'var(--g-lain)';
const rapiPersen = (n, t) => Math.round(n / Math.max(1, t) * 100);
// Komposisi ≤ 4 bagian: 3 terbesar + "Lainnya"
function lipatLainnya(D) {
  const urut = D.filter(d => d.n).sort((a, b) => b.n - a.n);
  if (urut.length <= 4) return urut.map((d, i) => Object.assign({ w: WARNA_URUT[i] || WARNA_LAIN }, d));
  const lain = urut.slice(3).reduce((s, d) => s + d.n, 0);
  return urut.slice(0, 3).map((d, i) => Object.assign({ w: WARNA_URUT[i] }, d)).concat([{ l: 'Lainnya', n: lain, w: WARNA_LAIN, rinci: urut.slice(3).map(d => d.l + ' ' + d.n).join(', ') }]);
}
function donat(D, judulTengah, satuan) {
  const tot = D.reduce((s, d) => s + d.n, 0), R = 62, T = 22, C = 2 * Math.PI * R, celah = D.length > 1 ? 3 : 0;
  let jalan = 0;
  const busur = D.map(d => {
    const pj = d.n / Math.max(1, tot) * C, s = `<circle class="g-donat-irisan" cx="80" cy="80" r="${R}" stroke="${d.w}" stroke-width="${T}"
      stroke-dasharray="${Math.max(0.5, pj - celah).toFixed(2)} ${(C - Math.max(0.5, pj - celah)).toFixed(2)}" stroke-dashoffset="${(-jalan).toFixed(2)}"
      tabindex="0" data-tip="${esc(d.l)}${d.rinci ? ' (' + esc(d.rinci) + ')' : ''}" data-nilai="${fmt(d.n)} ${esc(satuan)} · ${rapiPersen(d.n, tot)}%"/>`;
    jalan += pj; return s;
  }).join('');
  return `<div class="g-donat-wadah">
    <svg class="g-donat" viewBox="0 0 160 160" role="img" aria-label="${esc(D.map(d => d.l + ' ' + d.n).join(', '))}">
      <circle cx="80" cy="80" r="${R}" fill="none" stroke="var(--surface-2)" stroke-width="${T}"/>
      <g transform="rotate(-90 80 80)">${busur}</g>
      <text x="80" y="78" text-anchor="middle" class="g-donat-angka">${fmt(tot)}</text><text x="80" y="97" text-anchor="middle" class="g-donat-ket">${esc(judulTengah)}</text>
    </svg>
    <ul class="g-legenda">${D.map(d => `<li><i style="background:${d.w}"></i><span title="${esc(d.rinci || '')}">${esc(d.l)}</span><b>${fmt(d.n)}</b><small>${rapiPersen(d.n, tot)}%</small></li>`).join('')}</ul>
  </div>`;
}
// Lolipop: peringkat (batang tipis + titik), label kiri, angka kanan.
function lolipop(D, satuan, act) {
  if (!D.length) return '<p class="catatan">Belum ada data.</p>';
  const maks = Math.max(1, ...D.map(d => d.n));
  return `<ol class="g-lolipop">${D.map(d => `<li${act ? ` data-act="${act}" data-v="${esc(d.v || d.l)}" role="button"` : ''} tabindex="0" data-tip="${esc(d.l)}" data-nilai="${fmt(d.n)} ${esc(satuan)}">
    <span class="g-lolipop-l">${esc(d.l)}</span><span class="g-lolipop-jalur"><span style="width:${Math.max(1, d.n / maks * 100).toFixed(1)}%"></span></span><b>${fmt(d.n)}</b></li>`).join('')}</ol>`;
}
// Bagian Negeri/Swasta dll: satu batang 100%.
function batangBagian(D, satuan) {
  const tot = D.reduce((s, d) => s + d.n, 0);
  if (!tot) return '<p class="catatan">Belum ada data.</p>';
  return `<div class="g-komposisi">${D.filter(d => d.n).map(d => `<span class="g-seg" tabindex="0" style="flex:${d.n};background:${d.w}" data-tip="${esc(d.l)}" data-nilai="${fmt(d.n)} ${esc(satuan)} · ${rapiPersen(d.n, tot)}%"></span>`).join('')}</div>
    <ul class="g-legenda">${D.map(d => `<li><i style="background:${d.w}"></i><span>${esc(d.l)}</span><b>${fmt(d.n)}</b><small>${rapiPersen(d.n, tot)}%</small></li>`).join('')}</ul>`;
}
function tabelMini(kolom, baris) {
  return `<details class="g-tabel"><summary>Lihat sebagai tabel</summary><div class="d-tabel-wadah"><table class="d-tabel"><thead><tr>${kolom.map((k, i) => `<th${i ? ' class="kanan"' : ''}>${esc(k)}</th>`).join('')}</tr></thead>
    <tbody>${baris.map(b => `<tr>${b.map((v, i) => `<td${i ? ' class="kanan"' : ''}>${typeof v === 'number' ? fmt(v) : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}
function renderStatistik() {
  const T = tayang(), klik = T.reduce((s, g) => s + g.clicks, 0), nKontributor = T.filter(g => g.sumber === 'kontributor').length;
  const denganSampul = T.filter(g => amanUrl(g.thumbnail) && String(g.thumbnail).indexOf('data:') !== 0).length;
  const kat = KATEGORI.map((k, i) => ({ l: k.i + ' ' + k.n, n: T.filter(g => g.kategori === k.n).length, w: WARNA_URUT[i] }));
  const mapel = {}; T.forEach(g => { mapel[g.mapel] = (mapel[g.mapel] || 0) + 1; });
  const perMapel = Object.keys(mapel).sort((a, b) => mapel[b] - mapel[a]).slice(0, 10).map(m => ({ l: m, n: mapel[m], v: m }));
  const main = T.slice().sort((a, b) => b.clicks - a.clicks).slice(0, 8).map(g => ({ l: g.judul, n: g.clicks, v: g.judul }));
  // Profil kontributor (sheet Kontributor, Code.gs v4)
  const P = KONTRIBUTOR, hitungP = k => { const o = {}; P.forEach(p => { const v = p[k]; if (v) o[v] = (o[v] || 0) + 1; }); return o; };
  const jen = hitungP('jenjang'), prov = hitungP('provinsi'), st = hitungP('status');
  const jenD = lipatLainnya(Object.keys(jen).map(k => ({ l: k, n: jen[k] })));
  const provD = Object.keys(prov).sort((a, b) => prov[b] - prov[a]).slice(0, 8).map(k => ({ l: k, n: prov[k] }));
  const stD = [{ l: '🏫 Negeri', n: st.Negeri || 0, w: 'var(--g1)' }, { l: '🏠 Swasta', n: st.Swasta || 0, w: 'var(--g3)' }];
  $('b-statistik').innerHTML = `
    <div class="d-angka-grid">
      ${kartuAngka('▶️', fmt(klik), 'Total dimainkan', 'dari ' + fmt(T.length) + ' karya tayang')}
      ${kartuAngka('📈', fmt(Math.round(klik / Math.max(1, T.length))), 'Rata-rata per karya', 'kali dimainkan')}
      ${kartuAngka('🌱', fmt(nKontributor), 'Karya kontributor', fmt(T.length - nKontributor) + ' pilihan kurator')}
      ${kartuAngka('🖼️', rapiPersen(denganSampul, T.length) + '%', 'Punya gambar sampul', fmt(T.length - denganSampul) + ' masih otomatis')}
    </div>
    ${kartuTrenBeranda('grafikTrenStat', true)}
    ${HARIAN.length ? `<div class="d-kartu"><h3>🗓️ Peta kunjungan <small>${esc(METRIK[TREN.m][1])} per hari, 26 minggu terakhir · makin gelap makin ramai</small></h3><div class="g-wadah" id="grafikKalender"></div></div>` : ''}
    <div class="d-dua">
      <div class="d-kartu"><h3>📚 Komposisi koleksi <small>${fmt(T.length)} karya tayang</small></h3>${donat(kat.filter(d => d.n), 'karya', 'karya')}
        ${tabelMini(['Kategori', 'Karya'], kat.map(d => [d.l, d.n]))}</div>
      <div class="d-kartu"><h3>🎯 Karya per fase <small>jumlah karya tayang</small></h3><div class="g-wadah" id="grafikFase"></div>
        ${tabelMini(['Fase', 'Karya', 'Dimainkan'], FASE.map(f => { const l = T.filter(g => g.fase === f.k); return [f.j, l.length, l.reduce((s, g) => s + g.clicks, 0)]; }))}</div>
    </div>
    <div class="d-dua">
      <div class="d-kartu"><h3>📖 Mata pelajaran terbanyak <small>klik untuk melihat karyanya</small></h3>${lolipop(perMapel, 'karya', 'cari-game')}</div>
      <div class="d-kartu"><h3>🔥 Paling sering dimainkan</h3>${lolipop(main, 'kali dimainkan', 'cari-game')}</div>
    </div>
    <div class="d-kartu"><h3>📅 Karya masuk per bulan <small>12 bulan terakhir, termasuk yang disembunyikan</small></h3><div class="g-wadah" id="grafikBulan"></div></div>
    <h2 class="d-subjudul">👩‍🏫 Profil kontributor <span>${fmt(P.length)}</span></h2>
    ${P.length ? `<div class="d-dua">
      <div class="d-kartu"><h3>🎒 Jenjang sekolah</h3>${donat(jenD, 'kontributor', 'kontributor')}</div>
      <div class="d-kartu"><h3>🏫 Status sekolah</h3>${batangBagian(stD, 'kontributor')}<h3 style="margin-top:18px">🗺️ Provinsi terbanyak</h3>${lolipop(provD, 'kontributor')}</div>
    </div>` : `<div class="d-kosong">Belum ada data. Profil (provinsi, kab/kota, jenjang, status sekolah) terkumpul saat kontributor mengisi data diri di laman Ajukan Karya${VERSI < 4 ? ' — aktif setelah Code.gs versi 4 dipasang' : ''}.</div>`}
    <div class="d-kartu"><h3>💤 Jarang dimainkan</h3><p class="catatan">Coba jadikan sorotan atau bagikan ulang agar lebih dikenal.</p>${daftarMini(T.slice().sort((a, b) => a.clicks - b.clicks || b.waktu - a.waktu).slice(0, 8), g => fmt(g.clicks) + 'x · tayang sejak ' + esc(tgl(g.waktu)))}</div>
    <p class="catatan">Data kunjungan lengkap (asal kota, perangkat, halaman yang dibuka) ada di <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Cloudflare Web Analytics</a>.</p>`;
  gambarStatistik();
}
function gambarStatistik() { gambarTren('grafikTrenStat'); gambarKalender(); gambarFase(); gambarBulan(); }
// Peta panas kalender: kolom = minggu, baris = hari. Satu warna, makin gelap makin banyak (5 tingkat).
function gambarKalender() {
  const el = $('grafikKalender'); if (!el) return;
  const minggu = 26, kini = new Date(); kini.setHours(12, 0, 0, 0);
  const geser = (kini.getDay() + 6) % 7;                    // Senin = baris 0
  const n = minggu * 7 - (6 - geser), L = deretHarian(TREN.m, n, 0);
  const maks = Math.max(1, ...L.map(p => p.n || 0));
  const W = Math.max(280, Math.round(el.clientWidth)), kiri = 30, atas = 18;
  const sel = Math.max(8, Math.min(30, Math.floor((W - kiri) / minggu) - 3)), jarak = sel + 3, H = atas + jarak * 7 + 26;
  const tingkat = v => v === null ? -1 : v === 0 ? 0 : Math.min(4, Math.ceil(v / maks * 4));
  const HARI_P = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  let bulanLalu = -1, lb = '';
  const kotak = L.map((p, i) => {
    const kol = Math.floor(i / 7), bar = i % 7, x0 = kiri + kol * jarak, y0 = atas + bar * jarak, t = tingkat(p.n);
    if (bar === 0 && p.d.getMonth() !== bulanLalu) { bulanLalu = p.d.getMonth(); if (kol < minggu - 1) lb += `<text class="g-sumbu" x="${x0}" y="12">${p.d.toLocaleDateString('id-ID', { month: 'short' })}</text>`; }
    return `<rect class="g-sel t${t}${p.kira ? ' kira' : ''}" x="${x0}" y="${y0}" width="${sel}" height="${sel}" rx="3" tabindex="-1"
      data-tip="${esc(p.d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }))}" data-nilai="${p.n === null ? 'belum ada data' : (p.kira ? '≈ ' : '') + fmt(p.n) + ' ' + esc(METRIK[TREN.m][1]) + (p.kira ? ' (perkiraan)' : '')}"/>`;
  }).join('');
  const leg = [0, 1, 2, 3, 4].map(t => `<rect class="g-sel t${t}" x="${W - 120 + t * 16}" y="${H - 16}" width="12" height="12" rx="3"/>`).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Peta panas ${esc(METRIK[TREN.m][1])} per hari selama 26 minggu">
    ${lb}${[0, 2, 4].map(b => `<text class="g-sumbu" x="0" y="${atas + b * jarak + sel - 2}">${HARI_P[b]}</text>`).join('')}${kotak}
    <text class="g-sumbu" x="${W - 128}" y="${H - 6}" text-anchor="end">Sepi</text>${leg}<text class="g-sumbu" x="${W - 36}" y="${H - 6}">Ramai</text>${L.some(p => p.kira) ? `<rect class="g-sel t1 kira" x="${kiri}" y="${H - 16}" width="12" height="12" rx="3"/><text class="g-sumbu" x="${kiri + 18}" y="${H - 6}">perkiraan (sebelum pencatatan harian)</text>` : ''}</svg>`;
}
const LABEL_FASE = { 'Fase Fondasi': 'PAUD', 'Fase A': 'SD 1-2', 'Fase B': 'SD 3-4', 'Fase C': 'SD 5-6', 'Fase D': 'SMP', 'Fase E': 'SMA 10', 'Fase F': 'SMA 11-12', Umum: 'Umum' };
// Kolom vertikal per fase (urutan jenjang tetap, bukan diurutkan besar-kecil).
function gambarFase() {
  const el = $('grafikFase'); if (!el) return;
  const T = tayang(), D = FASE.map(f => ({ l: f.s, ik: f.i, n: T.filter(g => g.fase === f.k).length, v: f.k }));
  const W = Math.max(280, Math.round(el.clientWidth)), H = 226, pt = 24, pb = 44, kol = W / D.length, bw = Math.min(40, kol * 0.56), dasar = H - pb;
  const maks = Math.max(1, ...D.map(d => d.n));
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Jumlah karya per fase">
    <line class="g-grid" x1="0" x2="${W}" y1="${dasar}" y2="${dasar}"/>
    ${D.map((d, i) => {
      const cx = kol * i + kol / 2, h = d.n ? Math.max(3, (dasar - pt) * d.n / maks) : 0, x0 = cx - bw / 2, y0 = dasar - h, rr = Math.min(4, h, bw / 2);
      const p = h ? `M${x0},${dasar}V${y0 + rr}Q${x0},${y0} ${x0 + rr},${y0}H${x0 + bw - rr}Q${x0 + bw},${y0} ${x0 + bw},${y0 + rr}V${dasar}Z` : '';
      return `<g class="g-kolom" tabindex="0" data-act="saring-fase" data-v="${esc(d.v)}" role="button" data-tip="${esc(d.ik + ' ' + d.l)}" data-nilai="${fmt(d.n)} karya">
        <rect class="g-sentuh" x="${kol * i}" y="${pt - 12}" width="${kol}" height="${dasar - pt + 12}"/>${p ? `<path class="g-batang" d="${p}"/>` : ''}
        <text class="g-nilai" x="${cx}" y="${y0 - 6}" text-anchor="middle">${d.n || ''}</text>
        <text x="${cx}" y="${H - 24}" text-anchor="middle" font-size="14">${d.ik}</text><text class="g-sumbu" x="${cx}" y="${H - 6}" text-anchor="middle" style="font-size:${kol < 64 ? 10 : 11}px">${esc(LABEL_FASE[d.v] || d.l)}</text></g>`;
    }).join('')}</svg>`;
}
// Garis bertitik: jumlah karya masuk per bulan.
function gambarBulan() {
  const el = $('grafikBulan'); if (!el) return;
  const kini = new Date(), B = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(kini.getFullYear(), kini.getMonth() - i, 1), s = new Date(kini.getFullYear(), kini.getMonth() - i + 1, 1);
    B.push({ d: d, n: GAMES.filter(g => g.waktu >= d.getTime() && g.waktu < s.getTime()).length });
  }
  const W = Math.max(280, Math.round(el.clientWidth)), H = 200, pl = 34, pr = 16, pt = 24, pb = 28;
  const maks = Math.max(1, ...B.map(b => b.n)), st = langkahRapi(maks), atasN = Math.ceil(maks / st) * st;
  const x = i => pl + i * (W - pl - pr) / 11, y = v => pt + (H - pt - pb) * (1 - v / atasN);
  const grid = []; for (let v = 0; v <= atasN; v += st) grid.push(`<line class="g-grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="g-sumbu" x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`);
  const garis = B.map((b, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(b.n).toFixed(1)).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Karya masuk per bulan, 12 bulan terakhir">
    ${grid.join('')}<path class="g-garis g-garis-2" d="${garis}"/>
    ${B.map((b, i) => `<g class="g-kolom" tabindex="0" data-tip="${esc(b.d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }))}" data-nilai="${fmt(b.n)} karya masuk">
      <rect class="g-sentuh" x="${x(i) - (W - pl - pr) / 22}" y="0" width="${(W - pl - pr) / 11}" height="${H}"/>
      <circle class="g-titik-tetap" cx="${x(i)}" cy="${y(b.n)}" r="5"/>
      ${b.n === maks || i === 11 ? `<text class="g-nilai" x="${x(i)}" y="${y(b.n) - 10}" text-anchor="middle">${b.n}</text>` : ''}
      ${W >= 520 || i % 2 === 1 ? `<text class="g-sumbu" x="${x(i)}" y="${H - 8}" text-anchor="middle">${b.d.toLocaleDateString('id-ID', { month: 'short' })}${b.d.getMonth() === 0 ? ' ' + String(b.d.getFullYear()).slice(2) : ''}</text>` : ''}</g>`).join('')}</svg>`;
}

/* ================= IMPOR RIWAYAT KUNJUNGAN LAMA ================= */
const tombolImpor = () => `<div class="d-tombol-baris" style="margin-top:10px"><button type="button" class="btn btn-sm btn-soft" data-act="impor-harian">📥 Impor riwayat kunjungan lama</button></div>`;
function bacaCSVHarian(teks) {
  const hasil = [], bulan = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
  const tanggal = s => {
    s = String(s || '').trim().replace(/^"|"$/g, '');
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/); if (m && bulan[m[2].toLowerCase()]) return m[3] + '-' + String(bulan[m[2].toLowerCase()]).padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return '';
  };
  const angka = s => { const t = String(s === undefined ? '' : s).trim().replace(/^"|"$/g, '').replace(/[.\s](?=\d{3}\b)/g, ''); return t === '' || !/^\d+$/.test(t) ? null : Number(t); };
  String(teks || '').split(/\r?\n/).forEach(baris => {
    const k = baris.split(/[;,\t]/); const t = tanggal(k[0]);
    if (!t) return;
    hasil.push({ tanggal: t, kunjungan: angka(k[1]), unik: angka(k[2]), dimainkan: angka(k[3]) });
  });
  return hasil;
}
function bukaImporHarian() {
  if (perluVersi(4)) return;
  const pertama = HARIAN.filter(h => !h.impor).map(h => h.tanggal).sort()[0] || '';
  bukaDialog('📥 Impor riwayat kunjungan lama', `
    <p class="catatan">Hitungan harian di server baru mulai ${pertama ? '<b>' + esc(new Date(pertama + 'T12:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })) + '</b>' : 'baru-baru ini'}. Riwayat sebelum tanggal itu bisa diisi dari catatan lain (mis. Cloudflare Web Analytics, Google Analytics, atau catatan manual). Angka hitungan server tidak akan tertimpa.</p>
    <p class="catatan"><b>Format:</b> satu baris per hari — <code>tanggal, kunjungan, pengunjung baru, dimainkan</code>. Kolom selain kunjungan boleh kosong. Tanggal boleh <code>2026-03-15</code> atau <code>15/03/2026</code>.</p>
    <div class="field"><label for="imporFile">Unggah file CSV</label><input type="file" id="imporFile" accept=".csv,.txt,text/csv"></div>
    <div class="field"><label for="imporTeks">… atau tempel di sini</label><textarea id="imporTeks" class="input" rows="7" placeholder="2026-06-01, 120, 45&#10;2026-06-02, 98, 30"></textarea></div>
    <p class="catatan" id="imporRingkas"></p>
    <div class="d-tombol-baris"><button type="button" class="btn btn-primary btn-sm" id="btnImporKirim" disabled>Impor</button><button type="button" class="btn btn-ghost btn-sm" data-act="tutup-dialog">Batal</button></div>`);
  let data = [];
  const ringkas = () => {
    data = bacaCSVHarian($('imporTeks').value).filter(d => !pertama || d.tanggal < pertama);
    const semua = bacaCSVHarian($('imporTeks').value).length;
    $('imporRingkas').innerHTML = data.length ? `✅ ${fmt(data.length)} hari siap diimpor (${esc(data[0].tanggal)} s.d. ${esc(data[data.length - 1].tanggal)}), total ${fmt(data.reduce((s, d) => s + (d.kunjungan || 0), 0))} kunjungan.${semua > data.length ? ` ${fmt(semua - data.length)} baris dilewati karena tanggalnya sudah tercatat server.` : ''}`
      : semua ? 'Semua tanggal sudah tercatat oleh server.' : '';
    $('btnImporKirim').disabled = !data.length;
  };
  $('imporTeks').addEventListener('input', ringkas);
  $('imporFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { $('imporTeks').value = String(rd.result || ''); ringkas(); }; rd.readAsText(f); });
  $('btnImporKirim').addEventListener('click', async () => {
    data.sort((a, b) => a.tanggal < b.tanggal ? -1 : 1);
    const b = $('btnImporKirim'); b.disabled = true; b.textContent = 'Mengimpor…';
    const j = await kirim({ action: 'impor_harian', baris: data });
    if (j && j.ok) { tutupDialog(); toast('📥 ' + fmt(j.jumlah) + ' hari riwayat diimpor.'); TREN.r = 365; muatSemua(true); }
    else { b.disabled = false; b.textContent = 'Impor'; toast((j && j.error) || 'Gagal mengimpor.'); }
  });
}

/* ================= CATATAN AKTIVITAS ================= */
let AKTIVITAS = [], AKT_DIMUAT = 0;
const AKT = { q: '', jenis: '', tampil: 100 };
const JENIS_AKT = { admin: '🛠️ Admin', kontributor: '🌱 Kontributor', pengunjung: '👀 Pengunjung' };
const AKSI_PUBLIK_AKT = ['Ajukan karya', 'Login kontributor', 'Ubah profil kontributor'];
const AKSI_PENGUNJUNG_AKT = ['Kirim testimoni', 'Kirim pesan', 'Kirim foto galeri', 'Lapor game bermasalah'];
const jenisAkt = a => AKSI_PUBLIK_AKT.indexOf(a.aksi) !== -1 ? 'kontributor' : AKSI_PENGUNJUNG_AKT.indexOf(a.aksi) !== -1 ? 'pengunjung' : 'admin';
const IKON_AKT = { 'Ajukan karya': '🚀', 'Login kontributor': '🔑', 'Login admin': '🔐', 'Kirim testimoni': '💬', 'Kirim pesan': '✉️', 'Kirim foto galeri': '📸', 'Lapor game bermasalah': '⚠️',
  'Ubah profil kontributor': '🪪', 'Tambah karya': '➕', 'Ubah karya': '✏️', 'Hapus karya': '🗑️', 'Setujui ajuan': '✅', 'Hapus banyak karya': '🗑️', 'Ubah banyak karya': '🗂️',
  'Simpan pengaturan': '⚙️', 'Atur testimoni': '⭐', 'Hapus testimoni': '🗑️', 'Kirim email ke pengaju': '📧', 'Kirim email massal': '📨', 'Impor riwayat kunjungan': '📥' };
async function muatAktivitas(paksa) {
  if (VERSI < 4) return;
  if (!paksa && Date.now() - AKT_DIMUAT < 60000) return;
  const j = await kirim({ action: 'aktivitas', batas: 1500 });
  if (j && j.ok) { AKTIVITAS = j.data || []; AKT_DIMUAT = Date.now(); }
}
function renderAktivitas() {
  const b = $('b-aktivitas');
  if (VERSI < 4) { b.innerHTML = '<div class="info-box d-peringatan">🔧 Catatan Aktivitas aktif setelah Code.gs versi 4 dipasang & di-deploy.</div>'; return; }
  if (!AKT_DIMUAT) { b.innerHTML = '<p class="catatan">⏳ Memuat catatan aktivitas…</p>'; muatAktivitas(true).then(() => { if (bagianAktif() === 'aktivitas') renderAktivitas(); }); return; }
  const q = AKT.q.toLowerCase().trim();
  const L = AKTIVITAS.filter(a => (!AKT.jenis || jenisAkt(a) === AKT.jenis) && (!q || (a.pelaku + ' ' + a.aksi + ' ' + a.detail).toLowerCase().indexOf(q) !== -1));
  const hariIni = AKTIVITAS.filter(a => Date.now() - a.waktu < HARI).length, ajuan7 = AKTIVITAS.filter(a => a.aksi === 'Ajukan karya' && Date.now() - a.waktu < 7 * HARI).length;
  const login7 = AKTIVITAS.filter(a => a.aksi === 'Login kontributor' && Date.now() - a.waktu < 7 * HARI).length;
  let hariLalu = '';
  const baris = L.slice(0, AKT.tampil).map(a => {
    const d = new Date(a.waktu), hk = d.toDateString(), kep = hk !== hariLalu ? `<li class="d-akt-hari">${esc(d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</li>` : '';
    hariLalu = hk;
    return kep + `<li class="d-akt j-${jenisAkt(a)}"><span class="d-akt-ikon" aria-hidden="true">${IKON_AKT[a.aksi] || '•'}</span>
      <span class="d-akt-isi"><b>${esc(a.aksi)}</b>${a.detail ? `<span>${esc(a.detail)}</span>` : ''}<small>${esc(a.pelaku)}</small></span>
      <time datetime="${new Date(a.waktu).toISOString()}" title="${esc(d.toLocaleString('id-ID'))}">${esc(d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }))}</time></li>`;
  }).join('');
  b.innerHTML = `
    <div class="d-angka-grid">
      ${kartuAngka('🕒', fmt(hariIni), 'Aktivitas 24 jam', 'semua jenis')}
      ${kartuAngka('🚀', fmt(ajuan7), 'Ajuan 7 hari', 'karya dikirim kontributor')}
      ${kartuAngka('🔑', fmt(login7), 'Login kontributor', 'dalam 7 hari')}
      ${kartuAngka('🗂️', fmt(AKTIVITAS.length), 'Catatan dimuat', 'terbaru ' + (AKTIVITAS[0] ? relatif(AKTIVITAS[0].waktu) : '-'))}
    </div>
    <div class="d-alat">
      <input type="search" class="input" id="aktCari" placeholder="Cari nama, email, judul karya…" value="${esc(AKT.q)}" aria-label="Cari aktivitas">
      <div class="d-segmen" role="group" aria-label="Jenis aktivitas"><button type="button" data-act="akt-jenis" data-v="" aria-pressed="${!AKT.jenis}">Semua</button>${Object.keys(JENIS_AKT).map(k => `<button type="button" data-act="akt-jenis" data-v="${k}" aria-pressed="${AKT.jenis === k}">${JENIS_AKT[k]}</button>`).join('')}</div>
      <button type="button" class="btn btn-ghost btn-sm" data-act="akt-muat">🔄 Muat ulang</button>
    </div>
    <div class="d-kartu">${L.length ? `<ul class="d-akt-daftar">${baris}</ul>${L.length > AKT.tampil ? `<button type="button" class="btn btn-ghost btn-sm btn-block" data-act="akt-lagi">Tampilkan lagi (${fmt(L.length - AKT.tampil)})</button>` : ''}` : '<div class="d-kosong">Belum ada aktivitas yang cocok.</div>'}</div>
    <p class="catatan">Kunjungan & klik main tidak dicatat di sini agar daftar tetap ringkas (lihat Statistik). Catatan tertua dibuang otomatis setelah ±4.000 baris.</p>`;
  const inp = $('aktCari');
  inp.addEventListener('input', () => { AKT.q = inp.value; AKT.tampil = 100; const pos = inp.selectionStart; renderAktivitas(); const x = $('aktCari'); x.focus(); try { x.setSelectionRange(pos, pos); } catch (e) {} });
}

/* ================= TESTIMONI ================= */
function bintangTeks(n) { n = Math.max(1, Math.min(5, Number(n) || 5)); return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
function renderTestimoni() {
  const b = $('b-testimoni');
  if (VERSI < 4) { b.innerHTML = '<div class="info-box d-peringatan">🔧 Testimoni aktif setelah Code.gs versi 4 dipasang & di-deploy.</div>'; return; }
  const M = TESTIMONI.filter(t => t.status !== 'tampil').sort((a, c) => c.waktu - a.waktu), Tm = TESTIMONI.filter(t => t.status === 'tampil').sort((a, c) => c.waktu - a.waktu);
  const kartu = t => `<article class="d-testi">
    <div class="d-testi-kepala"><span class="d-testi-bintang" aria-label="${t.bintang} dari 5 bintang">${bintangTeks(t.bintang)}</span><small>${esc(relatif(t.waktu))}</small></div>
    <p>“${esc(t.pesan)}”</p>
    <p class="d-testi-oleh"><b>${esc(t.nama)}</b> · ${esc(t.peran)}${t.asal ? ' · ' + esc(t.asal) : ''}</p>
    <div class="d-tombol-baris">${t.status === 'tampil'
      ? `<button class="btn btn-sm btn-ghost" data-act="testi-status" data-id="${esc(t.id)}" data-v="menunggu">🙈 Sembunyikan</button>`
      : `<button class="btn btn-sm btn-success" data-act="testi-status" data-id="${esc(t.id)}" data-v="tampil">✅ Setujui & tampilkan</button>`}
      <button class="btn btn-sm btn-danger" data-act="testi-hapus" data-id="${esc(t.id)}">🗑️ Hapus</button></div></article>`;
  b.innerHTML = `<p class="catatan" style="margin-bottom:12px">Testimoni dikirim pengunjung dari beranda portal (bagian "Kata mereka") dan baru tampil setelah Anda setujui.</p>
    <h2 class="d-subjudul">⏳ Menunggu persetujuan <span>${M.length}</span></h2>
    ${M.length ? `<div class="d-testi-grid">${M.map(kartu).join('')}</div>` : '<div class="d-kosong">Tidak ada testimoni yang menunggu.</div>'}
    <h2 class="d-subjudul">⭐ Tampil di portal <span>${Tm.length}</span></h2>
    ${Tm.length ? `<div class="d-testi-grid">${Tm.map(kartu).join('')}</div>` : '<div class="d-kosong">Belum ada testimoni yang tampil.</div>'}`;
}
async function aturTestimoni(id, status) {
  const j = await kirim({ action: 'atur_testimoni', testimoniId: id, status: status });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal.'); return; }
  const t = TESTIMONI.find(x => x.id === id); if (t) t.status = j.status;
  toast(status === 'tampil' ? '⭐ Testimoni ditampilkan di portal.' : 'Testimoni disembunyikan.'); renderSemua();
}
async function hapusTestimoni(id) {
  if (!confirm('Hapus testimoni ini? Tidak bisa dibatalkan.')) return;
  const j = await kirim({ action: 'hapus_testimoni', testimoniId: id });
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menghapus.'); return; }
  TESTIMONI = TESTIMONI.filter(x => x.id !== id); toast('Testimoni dihapus.'); renderSemua();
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
    $('inFase').value = g.fase; $('inMapel').value = g.mapel; $('inTopik').value = g.topik || ''; $('inCreator').value = g.creator === '-' ? '' : g.creator; $('inSekolah').value = g.sekolah || '';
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
  id: g.id, judul: g.judul, kategori: g.kategori, sumber: g.sumber, fase: g.fase, mapel: g.mapel, topik: g.topik || '', creator: g.creator, sekolah: g.sekolah,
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
    fase: $('inFase').value, mapel: normMapel($('inMapel').value), topik: $('inTopik').value.trim(), creator: $('inCreator').value.trim(), sekolah: $('inSekolah').value.trim(),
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
function isiFormSetelan() {
  KUNCI_SETELAN.forEach(k => { const el = $('set_' + k); if (el && document.activeElement !== el) el.value = SETTINGS[k] || ''; });
  if ($('set_notif_admin') && !$('set_notif_admin').value) $('set_notif_admin').value = 'ya';
  renderCadangan();
}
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
    case 'ubah-setujui': aturPerubahan(id, true); break;
    case 'ubah-tolak': aturPerubahan(id, false); break;
    case 'cadangkan': cadangkanSekarang(el); break;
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
    case 'tren-m': TREN.m = v; renderBagian(bagianAktif()); break;
    case 'tren-r': TREN.r = Number(v); renderBagian(bagianAktif()); break;
    case 'impor-harian': bukaImporHarian(); break;
    case 'akt-jenis': AKT.jenis = v; AKT.tampil = 100; renderAktivitas(); break;
    case 'akt-muat': muatAktivitas(true).then(renderAktivitas); break;
    case 'akt-lagi': AKT.tampil += 150; renderAktivitas(); break;
    case 'testi-status': aturTestimoni(id, v); break;
    case 'testi-hapus': hapusTestimoni(id); break;
    case 'gabung-kreator': gabungKreator(); break;
    case 'sinkron-email': sinkronEmail(el); break;
    case 'email-kreator': aturEmailKreator(v); break;
    case 'wa-kreator': bukaWAKreator(v); break;
    case 'kr-mode': K.mode = v; renderKreator(); break;
    case 'lok-r': LOK.r = v; renderLokasi(); break;
    case 'kr-reset': Object.assign(K, { q: '', kat: '', fase: '', kontak: '' }); renderKreator(); break;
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
