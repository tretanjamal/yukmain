/* =====================================================================
   Yuk Main — laman Akun Kreator (akun/)
   Kreator masuk dengan Google → lihat data diri, semua karya + status + berapa kali dimainkan.
   Sesi login sama dengan laman Ajukan Karya (localStorage "yukmain_kontributor").
   Bergantung pada: config.js (CONFIG) dan inti.js.
   ===================================================================== */
'use strict';

const KUNCI_AKUN = 'yukmain_kontributor';
const JENJANG = ['PAUD/TK', 'SD', 'MI', 'SMP', 'MTs', 'SMA', 'SMK', 'MA', 'SLB', 'Perguruan Tinggi', 'Lainnya'];
const RE_WA_K = /^[+\d][\d\s.-]{6,20}$/;
const PARAM = new URLSearchParams(location.search);
const LANJUT_KIRIM = PARAM.get('lanjut') === 'kirim';           // datang dari tombol "Ajukan Karya" → setelah data diri lengkap, lanjut ke form karya
let GAMES = [], KARYA = [], LOGIN_SERVER = false, WILAYAH = [], DATA = {};
let AKUN = (() => { const a = baca(KUNCI_AKUN, null); return a && a.sesi && a.exp > Date.now() ? a : null; })();
// sampulCadangan() di inti.js mencari judul & kategori lewat cariGame()
const cariGame = id => KARYA.find(k => k.id === id) || GAMES.find(g => g.id === id);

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
function tampil(id) {
  $('akunMemuat').hidden = true;
  ['akunMasuk', 'akunMati', 'akunProfil', 'akunIsi', 'akunUbah'].forEach(x => { $(x).hidden = x !== id; });
  scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- masuk / keluar ---------- */
function tampilMasuk() {
  tampil('akunMasuk');
  if (LANJUT_KIRIM) { $('akunMasukJudul').textContent = 'Masuk dulu untuk mengajukan karya'; $('akunMasukTeks').textContent = 'Langkahnya: masuk dengan Google → isi data diri (sekali saja) → isi data karya. Kabar peninjauan langsung masuk ke email Anda.'; }
  pasangTombolGoogle($('tombolGoogleAkun'), masukGoogle, 'signin_with').then(ok => {
    if (!ok) $('tombolGoogleAkun').innerHTML = '<p class="catatan">Tombol Google belum termuat. Periksa internet, lalu muat ulang halaman.</p>';
  });
}
async function masukGoogle(resp) {
  $('tombolGoogleAkun').innerHTML = '<p class="catatan">⏳ Memeriksa akun…</p>';
  const j = await kirimApi({ action: 'masuk_google', credential: resp && resp.credential });
  if (!j || !j.ok) { toast(j && j.error && j.error !== 'unauthorized' ? j.error : 'Login gagal. Coba lagi.'); tampilMasuk(); return; }
  simpanAkun({ sesi: j.sesi, email: j.email, nama: j.nama, sekolah: j.sekolah, terkunci: !!j.terkunci, foto: j.foto, karya: (j.karya || []).slice(0, 20), exp: Date.now() + 29 * 864e5 });
  toast('👋 Halo, ' + (j.nama || j.email) + '!');
  lanjutkan(Object.assign({ foto: j.foto }, j));
}
function keluar() {
  simpanAkun(null); KARYA = [];
  try { google.accounts.id.disableAutoSelect(); } catch (e) {}
  toast('Anda sudah keluar.');
  tampilMasuk();
}

/* ---------- tampilan akun ---------- */
const STATUS = { tayang: ['✅ Tayang', 'st-tayang'], menunggu: ['⏳ Sedang ditinjau', 'st-menunggu'], disembunyikan: ['🙈 Disembunyikan', 'st-disembunyikan'] };
const profilLengkap = j => !!(j.nama && j.sekolah && j.provinsi && j.kabkota && j.jenjang && j.statusSekolah);
function linkKarya(k) {
  const s = buatPetaSlug(GAMES.filter(g => g.id && !g.sembunyi).map(normalGame))[k.id];
  return s ? '../' + s + '/' : '../?game=' + encodeURIComponent(k.id);
}
function render(j) {
  KARYA = (j.karya || []).map(k => Object.assign({}, k, { kategori: normKat(k.kategori), fase: normFase(k.fase), clicks: Number(k.clicks) || 0 }));
  const tayang = KARYA.filter(k => k.status === 'tayang'), tunggu = KARYA.filter(k => k.status === 'menunggu');
  const main = tayang.reduce((s, k) => s + k.clicks, 0), terlaris = tayang.slice().sort((a, b) => b.clicks - a.clicks)[0];
  const av = avatar(j.nama || j.email || '?'), foto = amanUrl(j.foto || (AKUN && AKUN.foto));
  const wilayah = [[j.jenjang, j.statusSekolah].filter(Boolean).join(' '), j.kabkota, j.provinsi].filter(Boolean).join(' · ');
  const kartuAngka = (ik, n, l) => `<div class="akun-angka"><span aria-hidden="true">${ik}</span><b>${n}</b><small>${esc(l)}</small></div>`;
  const kartuKarya = k => {
    const st = STATUS[k.status] || STATUS.disembunyikan, sampul = amanUrl(k.thumbnail) || sampulCadangan(k.id), f = faseInfo(k.fase);
    return `<article class="akun-karya">
      <img src="${esc(sampul)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=sampulCadangan('${esc(k.id)}')">
      <div class="akun-karya-isi">
        <span class="akun-status ${st[1]}">${st[0]}</span>
        <h3>${esc(k.judul)}</h3>
        <p class="akun-karya-meta">${katInfo(k.kategori).i} ${esc(k.kategori)} · ${esc(f ? f.j : k.fase)} · ${esc(k.mapel || '-')}${k.topik ? ' · 🏷️ ' + esc(k.topik) : ''}</p>
        <p class="akun-karya-meta">${k.status === 'tayang' ? `▶️ <b>${fmt(k.clicks)}</b> kali dimainkan · ` : ''}${k.status === 'menunggu' ? 'dikirim' : 'sejak'} ${esc(new Date(k.waktu || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))}</p>
        ${infoPerubahan(k)}
        ${k.status !== 'disembunyikan' ? `<div class="akun-karya-aksi">${k.status === 'tayang' ? `<a class="btn btn-sm btn-soft" href="${esc(linkKarya(k))}">Buka di portal</a><button type="button" class="btn btn-sm btn-ghost" data-salin="${esc(k.id)}">🔗 Salin link</button><a class="btn btn-sm btn-ghost" href="../sertifikat/?id=${encodeURIComponent(k.id)}" target="_blank" rel="noopener">🏅 Sertifikat</a>` : ''}<button type="button" class="btn btn-sm btn-ghost" data-ubah="${esc(k.id)}">✏️ Ajukan perubahan</button></div>` : ''}
      </div></article>`;
  };
  $('akunIsi').innerHTML = `
    <section class="kirim-kartu akun-profil">
      <div class="akun-kepala">
        ${foto ? `<img class="akun-foto" src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="akun-foto" style="background:${av.warna}">${esc(av.huruf)}</span>`}
        <div class="akun-nama"><h2>${esc(j.nama || 'Kreator')}</h2><p>${esc(j.sekolah || 'Sekolah belum diisi')}</p>${wilayah ? `<small>${esc(wilayah)}</small>` : ''}<small>${esc(j.email || '')}</small></div>
      </div>
      ${profilLengkap(j) ? '' : '<p class="info-box akun-peringatan">⚠️ Data diri belum lengkap (provinsi, kab/kota, jenjang, status sekolah). Lengkapi agar karya Anda tercatat dengan benar.</p>'}
      <div class="akun-tombol">
        <a class="btn btn-primary" href="../kirim/">🚀 Ajukan karya baru</a>
        <button type="button" class="btn btn-ghost" id="btnUbahProfil">✏️ Ubah data diri</button>
        <button type="button" class="btn btn-ghost" id="btnKeluar">Keluar</button>
      </div>
    </section>
    <section class="akun-angka-grid" aria-label="Ringkasan">
      ${kartuAngka('📚', fmt(KARYA.length), 'Karya diajukan')}
      ${kartuAngka('✅', fmt(tayang.length), 'Tayang di portal')}
      ${kartuAngka('⏳', fmt(tunggu.length), 'Sedang ditinjau')}
      ${kartuAngka('▶️', fmt(main), 'Total dimainkan')}
    </section>
    ${terlaris && terlaris.clicks ? `<p class="akun-sorot">🔥 Karya paling sering dimainkan: <b>${esc(terlaris.judul)}</b> (${fmt(terlaris.clicks)} kali)</p>` : ''}
    <section class="kirim-kartu">
      <h2>📚 Karya saya</h2>
      ${KARYA.length ? `<div class="akun-karya-daftar">${KARYA.map(kartuKarya).join('')}</div>`
        : `<div class="kosong"><div class="em">🌱</div><p>Belum ada karya yang tercatat dengan email ini.</p><p class="catatan">Dulu mengirim karya lewat WhatsApp? Minta admin memasang email <b>${esc(j.email || '')}</b> ke karya lama Anda, lalu muat ulang laman ini.</p><a class="btn btn-primary btn-sm" href="../kirim/">Ajukan karya pertama</a></div>`}
      <p class="catatan">Perlu mengganti judul, link, sampul, atau keterangan? Tekan <b>✏️ Ajukan perubahan</b> pada karyanya. Karya yang tayang juga punya <b>🏅 Sertifikat</b> yang bisa dicetak atau disimpan sebagai PDF.</p>
    </section>`;
  tampil('akunIsi');
  $('btnKeluar').addEventListener('click', keluar);
  $('btnUbahProfil').addEventListener('click', () => tampilProfil());
}

/* ---------- ajukan perubahan karya (Code.gs v6) ---------- */
let UBAH = null, ubahKarya = 'link', ubahSampul = 'url', ubahSampulData = '', ubahHtml = '';
const RE_HTML_PORTAL = /\/main\/\?f=/;
function infoPerubahan(k) {
  const p = k.perubahan; if (!p) return '';
  if (p.status === 'menunggu') return '<p class="akun-ubah-info">✏️ Perubahan sedang ditinjau admin.</p>';
  if (Date.now() - (p.waktu || 0) > 30 * 864e5) return '';
  return p.status === 'disetujui' ? '<p class="akun-ubah-info ok">✅ Perubahan terakhir sudah diterapkan.</p>'
    : `<p class="akun-ubah-info tolak">✖ Perubahan terakhir belum bisa diterapkan${p.alasan ? ': ' + esc(p.alasan) : '.'}</p>`;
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
function aturUbahKarya(m) {
  ubahKarya = m;
  document.querySelectorAll('[data-ubah-karya]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ubahKarya === m));
  $('uKaryaLink').hidden = m !== 'link'; $('uKaryaHtml').hidden = m !== 'html';
}
function aturUbahSampul(m) {
  ubahSampul = m;
  document.querySelectorAll('[data-ubah-sampul]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ubahSampul === m));
  $('uThumb').hidden = m !== 'url'; $('uThumbFile').hidden = m !== 'file';
  const src = m === 'file' ? ubahSampulData : amanUrl($('uThumb').value);
  $('uThumbPreview').hidden = !src; if (src) $('uThumbPreview').src = src;
}
function bukaUbah(id) {
  const k = KARYA.find(x => x.id === id); if (!k) return;
  UBAH = k; ubahSampulData = ''; ubahHtml = '';
  const html = RE_HTML_PORTAL.test(k.url || '');
  $('ubahSub').textContent = '“' + k.judul + '” · ubah bagian yang perlu saja.';
  $('uJudul').value = k.judul || ''; $('uTopik').value = k.topik || '';
  $('uUrl').value = html ? '' : (k.url || ''); $('uUrl').placeholder = html ? 'Karya ini berupa file HTML. Isi link hanya bila ingin menggantinya dengan link.' : 'https://…';
  $('uHtml').value = ''; $('uInfoHtml').hidden = true;
  $('uThumb').value = k.thumbnail || ''; $('uThumbFile').value = '';
  $('uVideo').value = k.video || ''; $('uTujuan').value = k.tujuan || ''; $('uDeskripsi').value = k.deskripsi || ''; $('uCatatan').value = '';
  aturUbahKarya(html ? 'html' : 'link'); aturUbahSampul('url');
  tampil('akunUbah');
}
document.querySelectorAll('[data-ubah-karya]').forEach(b => b.addEventListener('click', () => aturUbahKarya(b.dataset.ubahKarya)));
document.querySelectorAll('[data-ubah-sampul]').forEach(b => b.addEventListener('click', () => aturUbahSampul(b.dataset.ubahSampul)));
$('uThumb').addEventListener('change', () => aturUbahSampul('url'));
$('uThumbFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { ubahSampulData = await kompresFoto(f, 960, 0.78); aturUbahSampul('file'); }
  catch (err) { ubahSampulData = ''; toast('Gambar tidak bisa dibaca.'); }
});
$('uHtml').addEventListener('change', async e => {
  const f = e.target.files[0], info = $('uInfoHtml');
  ubahHtml = ''; info.hidden = true;
  if (!f) return;
  if (!/\.html?$/i.test(f.name)) { toast('Pilih file berakhiran .html'); e.target.value = ''; return; }
  if (f.size > 3000000) { toast('File terlalu besar (maks. 3 MB).'); e.target.value = ''; return; }
  const t = await f.text();
  if (!/<(html|body|script|canvas|div|svg)\b/i.test(t)) { toast('Isi file tidak tampak seperti halaman HTML.'); e.target.value = ''; return; }
  ubahHtml = t; info.hidden = false; info.innerHTML = `📄 <b>${esc(f.name)}</b> · ${(f.size / 1024).toFixed(0)} KB · ✅ siap diunggah`;
});
$('btnBatalUbah').addEventListener('click', () => { UBAH = null; render(DATA); });
$('formUbah').addEventListener('submit', async e => {
  e.preventDefault();
  const k = UBAH; if (!k) return;
  const v = id => $(id).value.trim(), ubah = {};
  if (!v('uJudul')) { toast('Judul tidak boleh kosong.'); $('uJudul').focus(); return; }
  if (!v('uTujuan')) { toast('Tujuan pembelajaran tidak boleh kosong.'); $('uTujuan').focus(); return; }
  [['judul', 'uJudul'], ['topik', 'uTopik'], ['tujuan', 'uTujuan'], ['deskripsi', 'uDeskripsi'], ['video', 'uVideo']].forEach(([n, id]) => { if (v(id) !== String(k[n] || '').trim()) ubah[n] = v(id); });
  if (ubah.video && !/^https?:\/\//i.test(ubah.video)) { toast('Link video harus diawali https://'); $('uVideo').focus(); return; }
  if (ubahKarya === 'link' && v('uUrl') && v('uUrl') !== String(k.url || '').trim()) {
    if (!/^https?:\/\/\S{3,}$/i.test(v('uUrl'))) { toast('Link karya harus diawali https://'); $('uUrl').focus(); return; }
    ubah.url = v('uUrl');
  }
  if (ubahKarya === 'html' && ubahHtml) ubah.berkasHtml = ubahHtml;
  if (ubahSampul === 'file' && ubahSampulData) ubah.thumbnail = ubahSampulData;
  else if (ubahSampul === 'url' && v('uThumb') && v('uThumb') !== String(k.thumbnail || '').trim()) {
    if (!/^https?:\/\//i.test(v('uThumb'))) { toast('Link gambar sampul harus diawali https://'); $('uThumb').focus(); return; }
    ubah.thumbnail = v('uThumb');
  }
  if (!Object.keys(ubah).length) { toast('Belum ada yang diubah.'); return; }
  const btn = $('btnKirimUbah'); btn.disabled = true; btn.textContent = ubah.berkasHtml ? 'Mengunggah file…' : 'Mengirim…';
  const j = await kirimApi({ action: 'ajukan_ubah', sesi: AKUN && AKUN.sesi, gameId: k.id, ubah: ubah, catatan: v('uCatatan') });
  btn.disabled = false; btn.textContent = 'Kirim ajuan perubahan';
  if (j && j.perluLogin) { simpanAkun(null); toast('Sesi login berakhir. Silakan masuk lagi.'); tampilMasuk(); return; }
  if (j && j.error === 'unauthorized') { toast('Fitur ini belum aktif. Hubungi admin Yuk Main.'); return; }
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal mengirim. Periksa internet lalu coba lagi.'); return; }
  k.perubahan = { status: 'menunggu', waktu: Date.now() };
  DATA.karya = KARYA;
  UBAH = null;
  toast('✅ Ajuan perubahan terkirim. Admin akan meninjaunya.');
  render(DATA);
});
document.addEventListener('click', e => { const b = e.target.closest('[data-ubah]'); if (b) bukaUbah(b.dataset.ubah); });

/* ---------- data diri ---------- */
// Setelah masuk: data diri belum lengkap → form data diri dulu; lengkap → lanjut ke form karya (bila datang dari "Ajukan Karya") atau ringkasan akun.
function lanjutkan(j) {
  DATA = j;
  if (!profilLengkap(j) || PARAM.get('ubah') === 'profil') { tampilProfil(); return; }
  if (LANJUT_KIRIM) { location.href = '../kirim/'; return; }
  render(j);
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
function sekolahPortal() {
  const peta = {};
  GAMES.forEach(g => { const s = rapikanSekolah(g.sekolah); if (s) { const k = kunciSekolah(s); peta[k] = peta[k] || {}; peta[k][s] = (peta[k][s] || 0) + 1; } });
  return Object.keys(peta).map(k => Object.keys(peta[k]).sort((a, b) => peta[k][b] - peta[k][a])[0]).sort();
}
function tampilProfil() {
  const j = DATA, lengkap = profilLengkap(j), av = avatar(j.nama || j.email || '?'), foto = amanUrl(j.foto || (AKUN && AKUN.foto));
  $('akunRingkas').innerHTML = `<div class="ajukan-akun-baris">${foto ? `<img class="ajukan-akun-foto" src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="ajukan-akun-foto" style="background:${av.warna}">${esc(av.huruf)}</span>`}
    <span class="ajukan-akun-teks"><small>Masuk sebagai</small><b>${esc(j.nama || 'Kreator')}</b><small>${esc(j.email || '')}</small></span>
    <span class="ajukan-akun-aksi"><button type="button" class="link-btn" id="btnGantiAkun">Ganti akun</button></span></div>`;
  $('btnGantiAkun').addEventListener('click', keluar);
  $('profilJudul').textContent = lengkap ? '✏️ Ubah data diri' : '📝 Lengkapi data diri';
  $('profilPesan').hidden = lengkap;
  $('profilPesan').innerHTML = LANJUT_KIRIM ? '👋 Satu langkah lagi! Isi data diri dulu (sekali saja). Setelah disimpan, Anda langsung diarahkan ke form <b>Ajukan Karya</b>.'
    : '👋 Selamat datang! Isi data diri dulu (sekali saja). Data ini dipakai saat Anda mengajukan karya.';
  $('pNama').value = j.nama || ''; $('pNama').readOnly = !!j.terkunci; $('pNamaCatatan').hidden = !j.terkunci;
  $('pSekolah').value = j.sekolah || '';
  $('pProvinsi').value = j.provinsi || ''; isiKabkota(j.provinsi, j.kabkota);
  $('pJenjang').value = j.jenjang || '';
  aturStatus(j.statusSekolah);
  $('pWa').value = j.wa || '';
  $('btnSimpanProfil').textContent = LANJUT_KIRIM ? 'Simpan & lanjut ajukan karya →' : lengkap ? 'Simpan perubahan' : 'Simpan data diri';
  $('btnBatalProfil').hidden = !lengkap;
  tampil('akunProfil');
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
$('btnBatalProfil').addEventListener('click', () => { if (LANJUT_KIRIM) location.href = '../kirim/'; else { history.replaceState(null, '', location.pathname); render(DATA); } });
$('formProfil').addEventListener('submit', async e => {
  e.preventDefault();
  const d = { nama: $('pNama').value.trim(), sekolah: $('pSekolah').value.trim(), provinsi: $('pProvinsi').value, kabkota: $('pKabkota').value,
    jenjang: $('pJenjang').value, statusSekolah: $('pStatus').dataset.v || '', wa: $('pWa').value.trim() };
  const kurang = [['nama', 'nama', 'pNama'], ['sekolah', 'sekolah', 'pSekolah'], ['provinsi', 'provinsi', 'pProvinsi'], ['kabkota', 'kabupaten/kota', 'pKabkota'],
    ['jenjang', 'jenjang sekolah', 'pJenjang'], ['statusSekolah', 'status sekolah', 'pStatus']].filter(x => !d[x[0]]);
  if (kurang.length) { toast('Lengkapi ' + kurang.map(x => x[1]).join(', ') + '.'); const el = $(kurang[0][2]); if (el.focus) el.focus(); return; }
  if (d.wa && !RE_WA_K.test(d.wa)) { toast('Nomor WhatsApp belum benar. Boleh dikosongkan.'); $('pWa').focus(); return; }
  const btn = $('btnSimpanProfil'), teks = btn.textContent; btn.disabled = true; btn.textContent = 'Menyimpan…';
  const j = await kirimApi({ action: 'simpan_profil', sesi: AKUN && AKUN.sesi, profil: d });
  btn.disabled = false; btn.textContent = teks;
  if (j && j.perluLogin) { simpanAkun(null); toast('Sesi login berakhir. Silakan masuk lagi.'); tampilMasuk(); return; }
  if (!j || !j.ok) { toast((j && j.error) || 'Gagal menyimpan. Periksa internet lalu coba lagi.'); return; }
  DATA = Object.assign({}, DATA, d, { nama: j.nama || d.nama, sekolah: j.sekolah || d.sekolah, terkunci: !!j.terkunci || DATA.terkunci,
    provinsi: j.provinsi || d.provinsi, kabkota: j.kabkota || d.kabkota, jenjang: j.jenjang || d.jenjang, statusSekolah: j.statusSekolah || d.statusSekolah });
  simpanAkun(Object.assign({}, AKUN, { nama: DATA.nama, sekolah: DATA.sekolah }));
  toast('✅ Data diri tersimpan.');
  if (LANJUT_KIRIM) { setTimeout(() => { location.href = '../kirim/'; }, 500); return; }
  history.replaceState(null, '', location.pathname);
  render(DATA);
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-salin]'); if (!b) return;
  const k = KARYA.find(x => x.id === b.dataset.salin); if (!k) return;
  const url = new URL(linkKarya(k), location.href).href;
  try { await navigator.clipboard.writeText(url); toast('🔗 Link disalin. Bagikan ke murid & rekan guru!'); }
  catch (err) { prompt('Salin link ini:', url); }
});

/* ---------- mulai ---------- */
async function mulai() {
  const [pub, wilayah] = await Promise.all([
    fetch(API_URL).then(r => r.json()).catch(() => null),
    fetch('../assets/data/wilayah.json').then(r => r.json()).catch(() => null)
  ]);
  WILAYAH = wilayah && Array.isArray(wilayah.provinsi) ? wilayah.provinsi : [];
  $('pProvinsi').innerHTML = '<option value="">Pilih provinsi…</option>' + WILAYAH.map(p => `<option>${esc(p[0])}</option>`).join('');
  $('pJenjang').innerHTML = '<option value="">Pilih jenjang…</option>' + JENJANG.map(j => `<option>${esc(j)}</option>`).join('');
  if (!pub) { $('akunMemuat').innerHTML = '<p class="kirim-memuat">⚠️ Tidak bisa terhubung ke server. Periksa internet lalu <a href="">muat ulang</a>.</p>'; return; }
  LOGIN_SERVER = !!pub.loginGoogle; if (Array.isArray(pub.data)) GAMES = pub.data;
  $('daftarSekolah').innerHTML = sekolahPortal().map(s => `<option value="${esc(s)}">`).join('');
  if (!CONFIG.GOOGLE_CLIENT_ID || !LOGIN_SERVER) { tampil('akunMati'); return; }
  if (!AKUN) { tampilMasuk(); return; }
  const j = await kirimApi({ action: 'profil_saya', sesi: AKUN.sesi });
  if (!j || j.perluLogin || !j.ok) { simpanAkun(null); if (!j) toast('Gagal memeriksa akun. Coba lagi.'); tampilMasuk(); return; }
  simpanAkun(Object.assign({}, AKUN, { nama: j.nama || AKUN.nama, sekolah: j.sekolah || AKUN.sekolah, terkunci: !!j.terkunci, karya: (j.karya || []).slice(0, 20) }));
  lanjutkan(Object.assign({ foto: AKUN.foto }, j));
}
mulai();
