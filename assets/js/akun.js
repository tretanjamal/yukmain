/* =====================================================================
   Yuk Main — laman Akun Kreator (akun/)
   Kreator masuk dengan Google → lihat data diri, semua karya + status + berapa kali dimainkan.
   Sesi login sama dengan laman Ajukan Karya (localStorage "yukmain_kontributor").
   Bergantung pada: config.js (CONFIG) dan inti.js.
   ===================================================================== */
'use strict';

const KUNCI_AKUN = 'yukmain_kontributor';
let GAMES = [], KARYA = [], LOGIN_SERVER = false;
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
  ['akunMasuk', 'akunMati', 'akunIsi'].forEach(x => { $(x).hidden = x !== id; });
}

/* ---------- masuk / keluar ---------- */
function tampilMasuk() {
  tampil('akunMasuk');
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
  render(j);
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
        <a class="btn btn-ghost" href="../kirim/?langkah=profil&kembali=akun">✏️ ${profilLengkap(j) ? 'Ubah data diri' : 'Lengkapi data diri'}</a>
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
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-salin]'); if (!b) return;
  const k = KARYA.find(x => x.id === b.dataset.salin); if (!k) return;
  const url = new URL(linkKarya(k), location.href).href;
  try { await navigator.clipboard.writeText(url); toast('🔗 Link disalin. Bagikan ke murid & rekan guru!'); }
  catch (err) { prompt('Salin link ini:', url); }
});

/* ---------- mulai ---------- */
async function mulai() {
  const pub = await fetch(API_URL).then(r => r.json()).catch(() => null);
  if (!pub) { $('akunMemuat').innerHTML = '<p class="kirim-memuat">⚠️ Tidak bisa terhubung ke server. Periksa internet lalu <a href="">muat ulang</a>.</p>'; return; }
  LOGIN_SERVER = !!pub.loginGoogle; if (Array.isArray(pub.data)) GAMES = pub.data;
  if (!CONFIG.GOOGLE_CLIENT_ID || !LOGIN_SERVER) { tampil('akunMati'); return; }
  if (!AKUN) { tampilMasuk(); return; }
  const j = await kirimApi({ action: 'profil_saya', sesi: AKUN.sesi });
  if (!j || j.perluLogin || !j.ok) { simpanAkun(null); if (!j) toast('Gagal memeriksa akun. Coba lagi.'); tampilMasuk(); return; }
  simpanAkun(Object.assign({}, AKUN, { nama: j.nama || AKUN.nama, sekolah: j.sekolah || AKUN.sekolah, terkunci: !!j.terkunci, karya: (j.karya || []).slice(0, 20) }));
  render(Object.assign({ foto: AKUN.foto }, j));
}
mulai();
