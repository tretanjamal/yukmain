/* =====================================================================
   Yuk Main — laman Ajukan Karya (kirim/)
   Alur: 1) masuk dengan Google → 2) isi data diri (sekali) → 3) isi data karya.
   Bergantung pada: config.js (CONFIG) dan inti.js.
   ===================================================================== */
'use strict';

const KUNCI_AKUN = 'yukmain_kontributor';          // sama dengan app.js agar login di portal ikut terbawa
const KUNCI_PROFIL_LOKAL = 'yukmain_profil_lokal'; // dipakai hanya bila login Google mati di server
const JENJANG = ['PAUD/TK', 'SD', 'MI', 'SMP', 'MTs', 'SMA', 'SMK', 'MA', 'SLB', 'Perguruan Tinggi', 'Lainnya'];
const MAKS_HTML = 3000000;
const RE_EMAIL_K = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RE_WA_K = /^[+\d][\d\s.-]{6,20}$/;

let GAMES = [], LOGIN_SERVER = false, WILAYAH = [];
const PARAM = new URLSearchParams(location.search);
let AKUN = (() => { const a = baca(KUNCI_AKUN, null); return a && a.sesi && a.exp > Date.now() ? a : null; })();
let PROFIL = {};                                      // { nama, sekolah, provinsi, kabkota, jenjang, statusSekolah, wa, terkunci }
let modeKarya = 'link', modeSampul = 'url', sampulData = '', htmlTeks = '', htmlNama = '';
const loginAktif = () => !!CONFIG.GOOGLE_CLIENT_ID && LOGIN_SERVER;
const cariGame = id => GAMES.find(g => g.id === id);  // dipakai sampulCadangan() di inti.js

/* ---------- utilitas ---------- */
async function kirimApi(p) {
  if (!API_URL) return null;
  try {
    const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) });
    return await r.json();
  } catch (e) { return null; }
}
function toast(p) {
  const w = $('wadahToast'), t = document.createElement('div');
  t.className = 'toast'; t.textContent = p; w.appendChild(t);
  while (w.children.length > 3) w.removeChild(w.firstChild);
  setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, 3200);
}
function simpanAkun(a) { AKUN = a; if (a) simpan(KUNCI_AKUN, a); else { try { localStorage.removeItem(KUNCI_AKUN); } catch (e) {} } }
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
const bacaTeks = file => new Promise((ok, gagal) => { const rd = new FileReader(); rd.onload = () => ok(String(rd.result || '')); rd.onerror = gagal; rd.readAsText(file, 'UTF-8'); });
const profilLengkap = p => !!(p && p.nama && p.sekolah && p.provinsi && p.kabkota && p.jenjang && p.statusSekolah && (loginAktif() || p.wa));

/* ---------- langkah ---------- */
const LANGKAH = { masuk: 'langkahMasuk', profil: 'langkahProfil', karya: 'langkahKarya', selesai: 'langkahSelesai' };
// Login Google aktif → masuk & data diri diurus di laman Akun (akun/?lanjut=kirim), lalu kembali ke sini untuk isi karya.
const KE_AKUN = '../akun/?lanjut=kirim';
function keLangkah(l) {
  if (loginAktif() && l === 'masuk') { location.replace(KE_AKUN); return; }
  if (loginAktif() && l === 'profil') { location.href = KE_AKUN + '&ubah=profil'; return; }
  $('kirimMemuat').hidden = true;
  Object.keys(LANGKAH).forEach(k => { $(LANGKAH[k]).hidden = k !== l; });
  const urut = ['masuk', 'profil', 'karya'], i = urut.indexOf(l === 'selesai' ? 'karya' : l);
  $('langkahNav').hidden = !loginAktif() && l === 'masuk';
  document.querySelectorAll('#langkahNav li').forEach(li => {
    const j = urut.indexOf(li.dataset.l);
    li.className = j < i || l === 'selesai' ? 'selesai' : j === i ? 'aktif' : '';
    if (j === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  if (!loginAktif()) $('langkahNav').querySelector('[data-l="masuk"]').hidden = true;
  if (l === 'masuk') pasangTombolGoogle($('tombolGoogle'), masukGoogle, 'continue_with').then(ok => {
    if (!ok) $('tombolGoogle').innerHTML = '<p class="catatan">Tombol Google belum termuat. Periksa internet, lalu muat ulang halaman.</p>';
  });
  if (l === 'profil') isiFormProfil();
  if (l === 'karya') renderProfilRingkas();
  scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- login ---------- */
async function masukGoogle(resp) {
  $('tombolGoogle').innerHTML = '<p class="catatan">⏳ Memeriksa akun…</p>';
  const j = await kirimApi({ action: 'masuk_google', credential: resp && resp.credential });
  if (!j || !j.ok) { toast(j && j.error && j.error !== 'unauthorized' ? j.error : 'Login gagal. Coba lagi.'); keLangkah('masuk'); return; }
  simpanAkun({ sesi: j.sesi, email: j.email, nama: j.nama, sekolah: j.sekolah, terkunci: !!j.terkunci, foto: j.foto, karya: j.karya || [], exp: Date.now() + 29 * 864e5 });
  ambilProfilDari(j);
  toast('👋 Halo, ' + (j.nama || j.email) + '!');
  keLangkah(profilLengkap(PROFIL) ? 'karya' : 'profil');
}
function ambilProfilDari(j) {
  PROFIL = { nama: j.nama || '', sekolah: j.sekolah || '', provinsi: j.provinsi || '', kabkota: j.kabkota || '', jenjang: j.jenjang || '',
    statusSekolah: j.statusSekolah || '', wa: j.wa || '', terkunci: !!j.terkunci };
}
function keluar() {
  simpanAkun(null); PROFIL = {};
  try { google.accounts.id.disableAutoSelect(); } catch (e) {}
  keLangkah('masuk');
}

/* ---------- data diri ---------- */
function isiPilihanWilayah() {
  $('pProvinsi').innerHTML = '<option value="">Pilih provinsi…</option>' + WILAYAH.map(p => `<option>${esc(p[0])}</option>`).join('');
  $('pJenjang').innerHTML = '<option value="">Pilih jenjang…</option>' + JENJANG.map(j => `<option>${esc(j)}</option>`).join('');
}
function isiKabkota(prov, pilih) {
  const p = WILAYAH.find(x => x[0] === prov), s = $('pKabkota');
  s.disabled = !p;
  s.innerHTML = p ? '<option value="">Pilih kabupaten/kota…</option>' + p[1].map(k => `<option>${esc(k)}</option>`).join('') : '<option value="">Pilih provinsi dulu</option>';
  if (p && pilih) s.value = pilih;
}
function aturStatus(v) {
  document.querySelectorAll('#pStatus button').forEach(b => { const on = b.dataset.v === v; b.setAttribute('aria-checked', on); b.setAttribute('aria-pressed', on); });
  $('pStatus').dataset.v = v || '';
}
function isiFormProfil() {
  const p = PROFIL, login = loginAktif() && AKUN;
  $('akunRingkas').hidden = !login;
  if (login) $('akunRingkas').innerHTML = htmlAkun(false);
  $('pNama').value = p.nama || ($('pNama').value || '');
  $('pNama').readOnly = !!p.terkunci;
  $('pNamaCatatan').hidden = !p.terkunci;
  $('pNamaCatatan').textContent = 'Nama mengikuti karya Anda sebelumnya agar tidak dobel. Perlu diganti? Hubungi admin.';
  $('pSekolah').value = p.sekolah || '';
  $('pProvinsi').value = p.provinsi || '';
  isiKabkota(p.provinsi, p.kabkota);
  $('pJenjang').value = p.jenjang || '';
  aturStatus(p.statusSekolah);
  $('pWa').value = p.wa || '';
  $('pWa').required = !loginAktif();
  $('pWaLabel').textContent = loginAktif() ? 'Nomor WhatsApp (opsional)' : 'WhatsApp atau email *';
  $('pWaCatatan').textContent = loginAktif() ? 'Hanya untuk admin bila perlu menghubungi Anda. Kabar peninjauan tetap dikirim ke email.' : 'Untuk mengabari hasil peninjauan. Tidak ditampilkan di website.';
  $('btnSimpanProfil').textContent = profilLengkap(p) ? 'Simpan perubahan →' : 'Simpan & lanjut →';
}
function sekolahPortal() {
  const peta = {};
  GAMES.forEach(g => { const s = rapikanSekolah(g.sekolah); if (s) { const k = kunciSekolah(s); peta[k] = peta[k] || {}; peta[k][s] = (peta[k][s] || 0) + 1; } });
  return Object.keys(peta).map(k => Object.keys(peta[k]).sort((a, b) => peta[k][b] - peta[k][a])[0]).sort();
}
$('pProvinsi').addEventListener('change', e => isiKabkota(e.target.value, ''));
$('pStatus').addEventListener('click', e => { const b = e.target.closest('button'); if (b) aturStatus(b.dataset.v); });
$('pSekolah').addEventListener('change', e => {
  const v = rapikanSekolah(e.target.value), k = kunciSekolah(v);
  e.target.value = sekolahPortal().find(x => kunciSekolah(x) === k) || v;
});
$('pNama').addEventListener('change', e => {
  if (e.target.readOnly) return;
  const v = rapikanNama(e.target.value), k = kunciOrang(v), sama = GAMES.find(g => kunciOrang(g.creator) === k);
  e.target.value = sama && k ? sama.creator : v;
});
$('formProfil').addEventListener('submit', async e => {
  e.preventDefault();
  const d = {
    nama: $('pNama').value.trim(), sekolah: $('pSekolah').value.trim(), provinsi: $('pProvinsi').value, kabkota: $('pKabkota').value,
    jenjang: $('pJenjang').value, statusSekolah: $('pStatus').dataset.v || '', wa: $('pWa').value.trim()
  };
  const kurang = [['nama', 'nama', 'pNama'], ['sekolah', 'sekolah', 'pSekolah'], ['provinsi', 'provinsi', 'pProvinsi'], ['kabkota', 'kabupaten/kota', 'pKabkota'],
    ['jenjang', 'jenjang sekolah', 'pJenjang'], ['statusSekolah', 'status sekolah', 'pStatus']].filter(x => !d[x[0]]);
  if (kurang.length) { toast('Lengkapi ' + kurang.map(x => x[1]).join(', ') + '.'); const el = $(kurang[0][2]); if (el.focus) el.focus(); return; }
  if (!loginAktif() && !(RE_WA_K.test(d.wa) || RE_EMAIL_K.test(d.wa))) { toast('Isi nomor WhatsApp atau email yang benar.'); $('pWa').focus(); return; }
  if (loginAktif() && d.wa && !RE_WA_K.test(d.wa)) { toast('Nomor WhatsApp belum benar. Boleh dikosongkan.'); $('pWa').focus(); return; }
  const btn = $('btnSimpanProfil'); btn.disabled = true; btn.textContent = 'Menyimpan…';
  if (loginAktif()) {
    const j = await kirimApi({ action: 'simpan_profil', sesi: AKUN && AKUN.sesi, profil: d });
    btn.disabled = false;
    if (j && j.perluLogin) { simpanAkun(null); toast('Sesi login berakhir. Silakan masuk lagi.'); keLangkah('masuk'); return; }
    if (!j || !j.ok) { isiFormProfil(); toast((j && j.error) || 'Gagal menyimpan. Periksa internet lalu coba lagi.'); return; }
    PROFIL = Object.assign({}, PROFIL, d, { nama: j.nama || d.nama, sekolah: j.sekolah || d.sekolah, terkunci: !!j.terkunci || PROFIL.terkunci });
    simpanAkun(Object.assign({}, AKUN, { nama: PROFIL.nama, sekolah: PROFIL.sekolah }));
  } else {
    btn.disabled = false;
    PROFIL = Object.assign({}, PROFIL, d);
    simpan(KUNCI_PROFIL_LOKAL, PROFIL);
  }
  toast('✅ Data diri tersimpan.');
  if (PARAM.get('kembali') === 'akun') { setTimeout(() => { location.href = '../akun/'; }, 600); return; }
  keLangkah('karya');
});

/* ---------- ringkasan akun & profil ---------- */
function htmlAkun(denganProfil) {
  const a = AKUN || {}, p = PROFIL, av = avatar(p.nama || a.nama || a.email || '?');
  const foto = amanUrl(a.foto) ? `<img class="ajukan-akun-foto" src="${esc(amanUrl(a.foto))}" alt="" referrerpolicy="no-referrer">` : `<span class="ajukan-akun-foto" style="background:${av.warna}">${esc(av.huruf)}</span>`;
  const baris2 = denganProfil ? [p.sekolah, [p.jenjang, p.statusSekolah].filter(Boolean).join(' '), p.kabkota].filter(Boolean).join(' · ') : a.email;
  const label = { tayang: '✅ Tayang', menunggu: '⏳ Ditinjau', disembunyikan: '🙈 Disembunyikan' }, k = a.karya || [];
  return `<div class="ajukan-akun-baris">${foto}
      <span class="ajukan-akun-teks"><small>${denganProfil ? 'Diajukan oleh' : 'Masuk sebagai'}</small><b>${esc(p.nama || a.nama || 'Kontributor')}</b><small>${esc(baris2 || '')}</small></span>
      <span class="ajukan-akun-aksi">${denganProfil ? '<button type="button" class="link-btn" data-aksi="ubah-profil">Ubah data diri</button>' : ''}
      ${loginAktif() && AKUN ? '<button type="button" class="link-btn" data-aksi="keluar">Ganti akun</button>' : ''}</span></div>
    ${denganProfil && k.length ? `<details class="ajukan-karya"><summary>📚 Karya Anda di ${esc(CONFIG.NAMA)} (${k.length})</summary><ul>${k.map(x => `<li><span>${esc(x.judul)}</span><em class="st-${esc(x.status)}">${label[x.status] || esc(x.status)}</em></li>`).join('')}</ul></details>` : ''}`;
}
function renderProfilRingkas() { $('profilRingkas').innerHTML = htmlAkun(true); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-aksi]'); if (!b) return;
  if (b.dataset.aksi === 'ubah-profil') keLangkah('profil');
  if (b.dataset.aksi === 'keluar') keluar();
});

/* ---------- data karya ---------- */
function aturModeKarya(m) {
  modeKarya = m;
  document.querySelectorAll('[data-mode-karya]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modeKarya === m));
  $('karyaLink').hidden = m !== 'link'; $('karyaHtml').hidden = m !== 'html';
  $('kUrl').required = m === 'link';
}
function aturModeSampul(m) {
  modeSampul = m;
  document.querySelectorAll('[data-mode-sampul]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modeSampul === m));
  $('kThumb').hidden = m !== 'url'; $('kThumbFile').hidden = m !== 'file';
  $('kThumbPreview').hidden = !(m === 'file' && sampulData);
}
document.querySelectorAll('[data-mode-karya]').forEach(b => b.addEventListener('click', () => aturModeKarya(b.dataset.modeKarya)));
document.querySelectorAll('[data-mode-sampul]').forEach(b => b.addEventListener('click', () => aturModeSampul(b.dataset.modeSampul)));
$('kThumbFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { sampulData = await kompresFoto(f, 960, 0.78); $('kThumbPreview').src = sampulData; $('kThumbPreview').hidden = false; }
  catch (err) { sampulData = ''; toast('Gambar tidak bisa dibaca.'); }
});
$('kHtml').addEventListener('change', async e => {
  const f = e.target.files[0], info = $('infoHtml');
  htmlTeks = ''; htmlNama = ''; info.hidden = true;
  if (!f) return;
  if (!/\.html?$/i.test(f.name)) { toast('Pilih file berakhiran .html'); e.target.value = ''; return; }
  if (f.size > MAKS_HTML) { toast('File terlalu besar (maks. 3 MB). Kecilkan gambar di dalamnya.'); e.target.value = ''; return; }
  try {
    const t = await bacaTeks(f);
    if (!/<(html|body|script|canvas|div|svg)\b/i.test(t)) { toast('Isi file tidak tampak seperti halaman HTML.'); e.target.value = ''; return; }
    htmlTeks = t; htmlNama = f.name;
    const luar = (t.match(/\b(src|href)=["'](?!https?:|data:|#|javascript:|mailto:)[^"']+\.(png|jpe?g|gif|webp|svg|mp3|wav|ogg|mp4|js|css)["']/gi) || []).length;
    info.hidden = false;
    info.innerHTML = `📄 <b>${esc(f.name)}</b> · ${(f.size / 1024).toFixed(0)} KB` +
      (luar ? `<br><span class="kirim-peringatan">⚠️ Ada ${luar} file pendukung (gambar/suara/skrip) yang dipanggil dari folder lokal. Itu tidak ikut terunggah, jadi bisa tidak tampil. Sematkan di dalam HTML atau pakai link https.</span>` : '<br>✅ Siap diunggah.') +
      ` <button type="button" class="link-btn" id="btnPratinjauHtml">Coba buka</button>`;
    $('btnPratinjauHtml').onclick = () => {
      const w = window.open('', '_blank'); if (!w) { toast('Izinkan jendela baru untuk mencoba.'); return; }
      w.document.open(); w.document.write(htmlTeks); w.document.close();
    };
  } catch (err) { toast('File tidak bisa dibaca.'); e.target.value = ''; }
});
// Mapel: daftar mengikuti fase yang dipilih; "Lainnya…" membuka isian bebas.
function isiMapel() {
  const lama = $('kMapel').value;
  $('kMapel').innerHTML = '<option value="">— Pilih mata pelajaran —</option>' + mapelUntukFase($('kFase').value).map(([g, l]) =>
    `<optgroup label="${esc(g)}">${l.map(m => `<option value="${esc(m)}">${esc(LABEL_MAPEL[m] || m)}</option>`).join('')}</optgroup>`).join('') +
    '<option value="__lain">Lainnya… (tulis sendiri)</option>';
  if (lama && [...$('kMapel').options].some(o => o.value === lama)) $('kMapel').value = lama;
  $('kMapelLain').hidden = $('kMapel').value !== '__lain'; $('kMapelLain').required = !$('kMapelLain').hidden;
}
$('kFase').addEventListener('change', isiMapel);
$('kMapel').addEventListener('change', () => { const lain = $('kMapel').value === '__lain'; $('kMapelLain').hidden = !lain; $('kMapelLain').required = lain; if (lain) $('kMapelLain').focus(); });
$('kMapelLain').addEventListener('change', e => { e.target.value = normMapel(e.target.value); });

$('formKarya').addEventListener('submit', async e => {
  e.preventDefault();
  if (!profilLengkap(PROFIL)) { toast('Lengkapi data diri dulu.'); keLangkah('profil'); return; }
  const url = $('kUrl').value.trim(), thumb = modeSampul === 'file' ? sampulData : $('kThumb').value.trim();
  if (modeKarya === 'link' && !/^https?:\/\/\S{3,}$/i.test(url)) { toast('Link game harus diawali https://'); $('kUrl').focus(); return; }
  if (modeKarya === 'html' && !htmlTeks) { toast('Pilih file HTML karya Anda.'); $('kHtml').focus(); return; }
  if (!thumb) { toast(modeSampul === 'file' ? 'Pilih file gambar sampul.' : 'Isi link gambar sampul (atau pilih Unggah file).'); (modeSampul === 'file' ? $('kThumbFile') : $('kThumb')).focus(); return; }
  if (modeSampul === 'url' && !/^https?:\/\//i.test(thumb)) { toast('Link gambar sampul harus diawali https://'); $('kThumb').focus(); return; }
  if (!$('kTujuan').value.trim()) { toast('Tujuan pembelajaran wajib diisi.'); $('kTujuan').focus(); return; }
  const mapel = $('kMapel').value === '__lain' ? normMapel($('kMapelLain').value) : $('kMapel').value;
  if (!mapel || mapel === '__lain') { toast('Pilih mata pelajaran.'); $('kMapel').focus(); return; }
  const btn = $('btnKirimKarya'); btn.disabled = true; btn.textContent = modeKarya === 'html' ? 'Mengunggah file…' : 'Mengirim…';
  const p = PROFIL;
  const game = {
    judul: $('kJudul').value.trim(), kategori: $('kKategori').value, fase: $('kFase').value.replace(/^SMK:/, ''), mapel: mapel, topik: $('kTopik').value.trim(),
    url: modeKarya === 'link' ? url : '', berkasHtml: modeKarya === 'html' ? htmlTeks : '', thumbnail: thumb, video: $('kVideo').value.trim(),
    tujuan: $('kTujuan').value.trim(), deskripsi: $('kDeskripsi').value.trim(), website: $('kWeb').value,
    creator: p.nama, sekolah: p.sekolah, kontak: p.wa || '', provinsi: p.provinsi, kabkota: p.kabkota, jenjang: p.jenjang, statusSekolah: p.statusSekolah
  };
  const j = await kirimApi(Object.assign({ action: 'ajukan', game: game }, loginAktif() && AKUN ? { sesi: AKUN.sesi } : {}));
  btn.disabled = false; btn.textContent = 'Kirim Pengajuan';
  if (j && j.perluLogin) { simpanAkun(null); toast('Sesi login berakhir. Silakan masuk lagi.'); keLangkah('masuk'); return; }
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal mengirim. Periksa internet lalu coba lagi.'); return; }
  if (AKUN) simpanAkun(Object.assign({}, AKUN, { nama: j.creator || p.nama, sekolah: j.sekolah || p.sekolah, terkunci: true,
    karya: [{ judul: game.judul, status: 'menunggu', waktu: Date.now() }].concat(AKUN.karya || []) }));
  PROFIL.terkunci = !!AKUN || PROFIL.terkunci;
  $('teksSelesai').textContent = '"' + game.judul + '" sudah kami terima. Admin akan meninjaunya lalu mengabari ' + (AKUN ? 'lewat email ' + AKUN.email : 'lewat kontak Anda') + '.';
  clearTimeout(tDraf); hapusDraf();
  $('formKarya').reset(); isiMapel(); sampulData = ''; htmlTeks = ''; $('infoHtml').hidden = true; aturModeSampul('url'); aturModeKarya('link');
  keLangkah('selesai');
});
$('btnLagi').addEventListener('click', () => keLangkah('karya'));

/* ---------- draf otomatis: isian form karya disimpan di perangkat ini, dipulihkan bila halaman tertutup ---------- */
const KUNCI_DRAF = 'yukmain_draf_karya';
const ISIAN_DRAF = ['kJudul', 'kKategori', 'kFase', 'kMapel', 'kMapelLain', 'kTopik', 'kUrl', 'kThumb', 'kVideo', 'kTujuan', 'kDeskripsi'];
const ISIAN_TEKS_DRAF = ['kJudul', 'kTopik', 'kUrl', 'kThumb', 'kVideo', 'kTujuan', 'kDeskripsi'];
let tDraf = 0;
function hapusDraf() { try { localStorage.removeItem(KUNCI_DRAF); } catch (e) {} const b = $('infoDraf'); if (b) b.remove(); }
function simpanDraf() {
  const v = {}; ISIAN_DRAF.forEach(id => { v[id] = $(id).value; });
  if (!ISIAN_TEKS_DRAF.some(id => String(v[id] || '').trim())) { try { localStorage.removeItem(KUNCI_DRAF); } catch (e) {} return; }
  simpan(KUNCI_DRAF, { waktu: Date.now(), v: v, modeKarya: modeKarya, modeSampul: modeSampul });
}
function pulihkanDraf() {
  const d = baca(KUNCI_DRAF, null);
  if (!d || !d.v || Date.now() - (d.waktu || 0) > 30 * 864e5) return;
  ['kJudul', 'kKategori', 'kFase', 'kTopik', 'kUrl', 'kThumb', 'kVideo', 'kTujuan', 'kDeskripsi'].forEach(id => { if (typeof d.v[id] === 'string') $(id).value = d.v[id]; });
  if (!$('kFase').value) $('kFase').selectedIndex = 0;
  isiMapel();
  if (d.v.kMapel && [...$('kMapel').options].some(o => o.value === d.v.kMapel)) $('kMapel').value = d.v.kMapel;
  $('kMapelLain').value = d.v.kMapelLain || '';
  $('kMapel').dispatchEvent(new Event('change'));
  const fileHilang = d.modeKarya === 'html' || d.modeSampul === 'file';
  if (d.modeKarya === 'html') aturModeKarya('html');
  if (d.modeSampul === 'file') aturModeSampul('file');
  const b = document.createElement('p');
  b.className = 'info-box info-draf'; b.id = 'infoDraf';
  b.innerHTML = '📝 Isian yang belum terkirim (' + esc(new Date(d.waktu).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + ') sudah dipulihkan.' +
    (fileHilang ? ' File yang tadi dipilih perlu dipilih ulang.' : '') + ' <button type="button" class="link-btn" id="btnHapusDraf">Mulai dari kosong</button>';
  $('formKarya').parentNode.insertBefore(b, $('formKarya'));
  $('btnHapusDraf').addEventListener('click', () => {
    $('formKarya').reset(); isiMapel(); sampulData = ''; htmlTeks = ''; $('infoHtml').hidden = true; aturModeSampul('url'); aturModeKarya('link');
    hapusDraf(); toast('Form dikosongkan.');
  });
}
['input', 'change'].forEach(t => $('formKarya').addEventListener(t, () => { clearTimeout(tDraf); tDraf = setTimeout(simpanDraf, 500); }));
document.querySelectorAll('[data-mode-karya],[data-mode-sampul]').forEach(b => b.addEventListener('click', () => { clearTimeout(tDraf); tDraf = setTimeout(simpanDraf, 500); }));

/* ---------- mulai ---------- */
async function mulai() {
  // SMA/MA dan SMK dipisah karena mapelnya berbeda; fase yang disimpan tetap sama (Fase E/F).
  const opsiFase = FASE.map(f => ({ k: f.k, j: f.k === 'Fase E' ? 'SMA / MA Kelas 10' : f.k === 'Fase F' ? 'SMA / MA Kelas 11–12' : f.j, f: f.k }));
  opsiFase.splice(opsiFase.findIndex(f => f.k === 'Umum'), 0, { k: 'SMK:Fase E', j: 'SMK Kelas 10', f: 'Fase E' }, { k: 'SMK:Fase F', j: 'SMK Kelas 11–12', f: 'Fase F' });
  $('kFase').innerHTML = opsiFase.map(f => `<option value="${esc(f.k)}">${esc(f.j)}${f.k !== 'Umum' ? ' (' + esc(f.f) + ')' : ''}</option>`).join('');
  isiMapel();
  aturModeKarya('link'); aturModeSampul('url');
  pulihkanDraf();
  const cache = baca(KUNCI.games, null);
  if (Array.isArray(cache)) GAMES = cache;
  const [dataPublik, wilayah] = await Promise.all([
    fetch(API_URL).then(r => r.json()).catch(() => null),
    fetch('../assets/data/wilayah.json').then(r => r.json()).catch(() => null)
  ]);
  if (dataPublik && dataPublik.ok) { LOGIN_SERVER = !!dataPublik.loginGoogle; if (Array.isArray(dataPublik.data)) GAMES = dataPublik.data; }
  else if (!dataPublik) { $('kirimMemuat').innerHTML = '<p class="kirim-memuat">⚠️ Tidak bisa terhubung ke server. Periksa internet lalu <a href="">muat ulang</a>.</p>'; return; }
  WILAYAH = wilayah && Array.isArray(wilayah.provinsi) ? wilayah.provinsi : [];
  isiPilihanWilayah();
  $('daftarSekolah').innerHTML = sekolahPortal().map(s => `<option value="${esc(s)}">`).join('');

  if (!loginAktif()) {
    PROFIL = baca(KUNCI_PROFIL_LOKAL, {}) || {};
    keLangkah(profilLengkap(PROFIL) ? 'karya' : 'profil');
    return;
  }
  if (!AKUN) { keLangkah('masuk'); return; }
  const j = await kirimApi({ action: 'profil_saya', sesi: AKUN.sesi });
  if (!j || j.perluLogin) { simpanAkun(null); keLangkah('masuk'); if (!j) toast('Gagal memeriksa akun. Coba lagi.'); return; }
  ambilProfilDari(j);
  simpanAkun(Object.assign({}, AKUN, { nama: j.nama || AKUN.nama, sekolah: j.sekolah || AKUN.sekolah, terkunci: !!j.terkunci, karya: (j.karya || []).slice(0, 20) }));
  keLangkah(profilLengkap(PROFIL) && PARAM.get('langkah') !== 'profil' ? 'karya' : 'profil');
}
mulai();
