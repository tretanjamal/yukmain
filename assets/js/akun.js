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
  ['akunMasuk', 'akunMati', 'akunProfil', 'akunIsi'].forEach(x => { $(x).hidden = x !== id; });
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
        ${k.status === 'tayang' ? `<div class="akun-karya-aksi"><a class="btn btn-sm btn-soft" href="${esc(linkKarya(k))}">Buka di portal</a><button type="button" class="btn btn-sm btn-ghost" data-salin="${esc(k.id)}">🔗 Salin link</button></div>` : ''}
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
      <p class="catatan">Ingin mengubah judul, link, atau sampul karya yang sudah tayang? Hubungi admin Yuk Main.</p>
    </section>`;
  tampil('akunIsi');
  $('btnKeluar').addEventListener('click', keluar);
  $('btnUbahProfil').addEventListener('click', () => tampilProfil());
}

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
