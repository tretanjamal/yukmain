/* =====================================================================
   Portal Game Edukasi — Panel Admin
   Cara membuka: tekan lama titik kecil di pojok kanan bawah (2 detik),
   atau tambahkan #pintu di akhir alamat, atau Ctrl+Shift+M.
   Sandi diperiksa di server (Apps Script → Script Properties → ADMIN_TOKEN).
   ===================================================================== */
'use strict';

const PESAN_PERBARUI = 'Gagal. Pastikan Code.gs versi terbaru sudah di-deploy.';
let FOTO_TUNGGU = [], base64UploadGaleri = '';

/* ================= PINTU MASUK ================= */
(() => {
  const t = $('titikRahasia'); let tm = null;
  t.addEventListener('pointerdown', e => {
    e.preventDefault(); t.classList.add('tekan');
    tm = setTimeout(() => { t.classList.remove('tekan'); t.classList.add('sukses'); SoundEffects.sukses(); setTimeout(() => t.classList.remove('sukses'), 500); bukaModalLogin(); }, 2000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(v => t.addEventListener(v, () => { clearTimeout(tm); t.classList.remove('tekan'); }));
  t.addEventListener('contextmenu', e => e.preventDefault());
})();
function cekHashUrl() { if (location.hash.toLowerCase() === '#pintu') { history.replaceState(null, '', location.pathname + location.search); bukaModalLogin(); } }
addEventListener('hashchange', cekHashUrl); setTimeout(cekHashUrl, 300);
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key).toUpperCase() === 'M') { e.preventDefault(); bukaModalLogin(); } });

function bukaModalLogin() {
  if (ADMIN_TOKEN) { bukaPanelAdmin(); return; }
  SoundEffects.klik(); bukaModal('modalLogin'); setTimeout(() => $('inputSandi').focus(), 150);
}
$('formLogin').addEventListener('submit', async e => {
  e.preventDefault();
  const t = $('inputSandi').value, btn = $('btnLogin');
  btn.disabled = true; btn.textContent = 'Memeriksa…';
  let j = null;
  try {
    const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'auth', token: t }) });
    j = await r.json();
  } catch (err) {}
  btn.disabled = false; btn.textContent = 'Buka Panel Admin';
  if (j && j.ok) {
    ADMIN_TOKEN = t; $('inputSandi').value = ''; SoundEffects.sukses(); tutupModal('modalLogin');
    bukaPanelAdmin(); tampilkanToast('Selamat datang, Admin!'); muatDaftarAdmin();
    return;
  }
  SoundEffects.error(); tampilkanToast('Kata sandi salah atau server tidak terjangkau.');
});
function bukaPanelAdmin() { bukaModal('modalAdmin'); pindahTabAdmin('form'); }

const panggilAdmin = p => kirimApi(p);

// Backend baru menyembunyikan ajuan dari publik; admin memuat daftar lengkap (termasuk kontak pengaju).
async function muatDaftarAdmin() {
  const j = await panggilAdmin({ action: 'daftar_admin' });
  if (j && j.ok && Array.isArray(j.data)) {
    window.ADMIN_DATA_LENGKAP = true;
    GAMES = j.data.map(normalGame).filter(g => g.id);
    renderSemua(); renderAdminList(); badgeAjuan();
  }
}

/* ================= TAB ================= */
const TAB = { form: ['tabBtnForm', 'formGameAdmin'], kelola: ['tabBtnKelola', 'panelDaftarAdmin'], galeri: ['tabBtnGaleri', 'panelGaleriAdmin'], komentar: ['tabBtnKomentar', 'panelKomentarAdmin'], setelan: ['tabBtnSetelan', 'formPengaturan'] };
function pindahTabAdmin(t) {
  Object.keys(TAB).forEach(k => { $(TAB[k][0]).classList.toggle('aktif', k === t); $(TAB[k][1]).hidden = k !== t; });
  if (t === 'kelola') renderAdminList();
  if (t === 'galeri') renderAdminGaleriList();
  if (t === 'komentar') renderAdminKomentar();
  if (t === 'setelan') isiFormPengaturan();
  badgeAjuan();
}
function badgeAjuan() {
  const n = GAMES.filter(g => g.sembunyi).length;
  $('adminBadgeAjuan').innerHTML = n ? `<span class="badge-n" style="background:var(--rose);color:#fff">${n}</span>` : '';
}

/* ================= DAFTAR GAME ================= */
$('adminCari').addEventListener('input', () => renderAdminList());
function renderAdminList() {
  const w = $('listGameAdmin'), q = $('adminCari').value.toLowerCase().trim();
  const list = GAMES.slice().sort((a, b) => ((b.sembunyi ? 1 : 0) - (a.sembunyi ? 1 : 0)) || (b.waktu - a.waktu))
    .filter(g => !q || (g.judul + ' ' + g.creator + ' ' + g.sekolah).toLowerCase().indexOf(q) !== -1);
  if (!list.length) { w.innerHTML = '<p class="catatan" style="text-align:center;padding:20px">Tidak ada data.</p>'; return; }
  w.innerHTML = list.map(g => {
    const id = esc(g.id), url = amanUrl(g.url);
    return `<div class="admin-item${g.sembunyi ? ' menunggu' : ''}">
      <div class="admin-item-kiri"><img class="admin-thumb" src="${esc(sampul(g))}" alt="" loading="lazy" ${imgErrG(g.id)}>
        <div class="admin-item-info"><b>${esc(g.judul)} ${g.sorot ? '⭐' : ''} ${g.sembunyi ? '· ⏳ Menunggu / draft' : ''}</b>
        <small>${g.sumber === 'kontributor' ? '🌱 Kontributor' : '⭐ Kurator'} · ${esc(g.creator)} · ${esc(g.sekolah || '-')} · ${esc(faseInfo(g.fase).s)} · ${esc(g.mapel)} · <b>${fmt(g.clicks)} klik</b>${g.kontak ? ' · 📞 ' + esc(g.kontak) : ''}</small></div></div>
      <div class="admin-aksi">
        ${g.sembunyi ? `<button class="btn btn-sm btn-success" data-act="adm-setujui" data-id="${id}">✅ Setujui</button>` : ''}
        ${url ? `<a class="btn btn-sm btn-ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Coba buka game">↗</a>` : ''}
        <button class="btn btn-sm btn-ghost" data-act="adm-reset" data-id="${id}" title="Reset hitungan klik">🔄</button>
        <button class="btn btn-sm btn-ghost" data-act="adm-edit" data-id="${id}" title="Ubah">✏️</button>
        <button class="btn btn-sm btn-danger" data-act="adm-hapus" data-id="${id}" title="Hapus">🗑️</button>
      </div></div>`;
  }).join('');
}

/* ================= TAMBAH / EDIT GAME ================= */
let thumbAdmin = '';
$('inThumbFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { thumbAdmin = await kompresFoto(f, 1280, 0.8); $('inThumbPreview').src = thumbAdmin; $('inThumbPreview').hidden = false; }
  catch (err) { thumbAdmin = ''; tampilkanToast('Gambar tidak bisa dibaca.'); }
});
$('inThumb').addEventListener('input', () => { if ($('inThumb').value.trim()) { thumbAdmin = ''; $('inThumbFile').value = ''; $('inThumbPreview').hidden = true; } });
$('formGameAdmin').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('editGameId').value, lama = id ? cariGame(id) : null;
  const thumb = thumbAdmin || $('inThumb').value.trim();     // kosong = sampul otomatis dari judul & kategori
  const p = {
    id: id || 'gm-' + Date.now().toString(36), judul: $('inJudul').value.trim(), kategori: $('inKategori').value, sumber: $('inSumber').value,
    fase: $('inFase').value, mapel: normMapel($('inMapel').value), creator: $('inCreator').value.trim(), sekolah: $('inSekolah').value.trim(),
    url: $('inUrl').value.trim(), thumbnail: thumb, video: $('inVideo').value.trim(), tujuan: $('inTujuan').value.trim(),
    deskripsi: $('inDeskripsi').value.trim(), sorot: $('inSorotan').checked, sembunyi: $('inSembunyi').checked,
    clicks: lama ? lama.clicks : 0, waktu: lama && lama.waktu ? lama.waktu : Date.now()
  };
  const btn = $('btnSimpanGame'); btn.disabled = true;
  const j = await panggilAdmin({ action: id ? 'update' : 'add', game: p });
  btn.disabled = false;
  if (!j || !j.ok) { SoundEffects.error(); tampilkanToast((j && j.error) || 'Gagal menyimpan ke server. Coba lagi.'); return; }
  if (j.id) p.id = j.id;
  if (j.thumbnail) p.thumbnail = j.thumbnail;                 // sampul unggahan → link Google Drive
  const baru = normalGame(Object.assign({}, lama || {}, p));
  if (id) { const i = GAMES.findIndex(g => g.id === id); if (i !== -1) GAMES[i] = baru; } else GAMES.unshift(baru);
  simpanCache(); renderSemua(); bersihkanFormAdmin(); pindahTabAdmin('kelola');
  SoundEffects.sukses(); tampilkanToast(id ? 'Game diperbarui.' : 'Game ditambahkan.');
});
function editGame(id) {
  const g = cariGame(id); if (!g) return;
  $('editGameId').value = g.id; $('inJudul').value = g.judul; $('inKategori').value = g.kategori; $('inSumber').value = g.sumber;
  $('inFase').value = g.fase; $('inMapel').value = g.mapel; $('inCreator').value = g.creator; $('inSekolah').value = g.sekolah || '';
  $('inUrl').value = g.url || ''; $('inThumb').value = g.thumbnail || ''; $('inVideo').value = g.video || '';
  $('inTujuan').value = g.tujuan || ''; $('inDeskripsi').value = g.deskripsi || '';
  $('inSorotan').checked = !!g.sorot; $('inSembunyi').checked = !!g.sembunyi; $('btnSimpanGame').textContent = 'Perbarui Game';
  thumbAdmin = ''; $('inThumbFile').value = ''; $('inThumbPreview').hidden = true;
  pindahTabAdmin('form');
}
function bersihkanFormAdmin() { $('formGameAdmin').reset(); $('editGameId').value = ''; $('btnSimpanGame').textContent = 'Simpan Game'; thumbAdmin = ''; $('inThumbPreview').hidden = true; }

async function setujuiGame(id) {
  const g = cariGame(id); if (!g) return;
  if (!confirm(`Setujui & tayangkan "${g.judul}"?\nPengaju akan diberi tahu (email otomatis / WhatsApp).`)) return;
  const j = await panggilAdmin({ action: 'setujui', gameId: id });
  if (!j || !j.ok) { tampilkanToast('Gagal terhubung ke server. Coba lagi.'); return; }
  g.sembunyi = false; simpanCache(); renderSemua(); renderAdminList(); badgeAjuan(); SoundEffects.sukses();
  const box = $('hasilSetuju'), kotak = (bg, warna, isi) => `<div class="info-box" style="background:${bg};color:${warna};margin-bottom:12px">${isi}</div>`;
  if (j.dilewati) { box.innerHTML = ''; tampilkanToast('Game ditayangkan.'); return; }
  if (j.tipe === 'email') {
    box.innerHTML = j.emailTerkirim ? kotak('var(--green-soft)', 'var(--green)', `✅ Disetujui. Email terkirim ke <b>${esc(j.kontak)}</b>.`)
      : kotak('var(--rose-soft)', 'var(--rose)', `⚠️ Disetujui, tetapi email ke <b>${esc(j.kontak)}</b> gagal terkirim.`);
  } else if (j.tipe === 'wa') {
    let n = String(j.kontak).replace(/\D/g, ''); if (n.indexOf('0') === 0) n = '62' + n.slice(1); else if (n.indexOf('8') === 0) n = '62' + n;
    const teks = `Halo ${j.creator}, kabar baik! Karya Anda "${j.judul}" sudah disetujui dan tayang di ${CONFIG.NAMA}: ${linkGame(id)}\n\nTerima kasih sudah berkontribusi.`;
    box.innerHTML = kotak('var(--green-soft)', 'var(--green)', `✅ Disetujui. Kontak pengaju berupa WhatsApp.<br><a class="btn btn-sm btn-wa" style="margin-top:8px" target="_blank" rel="noopener noreferrer" href="https://wa.me/${n}?text=${encodeURIComponent(teks)}">${ic('wa')} Kabari ${esc(j.creator)}</a>`);
  } else {
    box.innerHTML = kotak('var(--accent-soft)', 'var(--ink)', `✅ Disetujui. Kontak pengaju: <b>${esc(j.kontak || '-')}</b>`);
  }
}
async function resetCounterGame(id) {
  const g = cariGame(id); if (!g || !confirm('Reset hitungan klik game ini ke 0?')) return;
  const j = await panggilAdmin({ action: 'resetCounter', gameId: id });
  if (!j || !j.ok) { tampilkanToast('Gagal mereset di server.'); return; }
  g.clicks = 0; simpanCache(); renderSemua(); renderAdminList(); tampilkanToast('Hitungan direset.');
}
async function hapusGame(id) {
  const g = cariGame(id); if (!g || !confirm(`Hapus "${g.judul}" secara permanen dari spreadsheet?`)) return;
  const j = await panggilAdmin({ action: 'delete', gameId: id });
  if (!j || !j.ok) { tampilkanToast('Gagal menghapus di server.'); return; }
  GAMES = GAMES.filter(x => x.id !== id); simpanCache(); renderSemua(); renderAdminList(); badgeAjuan(); tampilkanToast('Game dihapus.');
}
function unduhBackupJson() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(GAMES, null, 2)], { type: 'application/json' }));
  a.download = 'games_backup_' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove(); tampilkanToast('File cadangan diunduh.');
}

/* ================= GALERI ================= */
async function muatGaleriMenunggu() {
  const box = $('galeriMenunggu'); if (!ADMIN_TOKEN) return;
  const j = await panggilAdmin({ action: 'galeri_menunggu' });
  if (!j || !j.ok) return;
  FOTO_TUNGGU = j.data || [];
  box.innerHTML = FOTO_TUNGGU.length ? `<h4 style="margin-bottom:10px;color:var(--rose)">⏳ Menunggu persetujuan (${FOTO_TUNGGU.length})</h4>` + FOTO_TUNGGU.map(g => `<div class="admin-item">
      <div class="admin-item-kiri"><img class="admin-thumb" src="${esc(amanUrl(g.url) || PH)}" alt="" data-act="adm-zoom" data-url="${esc(amanUrl(g.url))}" style="cursor:zoom-in"><div class="admin-item-info"><b>${esc(g.judul)}</b><small>Dari: ${esc(g.pengirim)} · ${esc(g.deskripsi || '-')}</small></div></div>
      <div class="admin-aksi"><button class="btn btn-sm btn-success" data-act="adm-foto-ok" data-id="${esc(g.id)}" title="Setujui">✅</button><button class="btn btn-sm btn-danger" data-act="adm-foto-tolak" data-id="${esc(g.id)}" title="Tolak">🗑️</button></div></div>`).join('') +
    '<hr style="margin:16px 0;border:0;border-top:1px dashed var(--line-2)">' : '';
}
async function setujuiFoto(id) {
  const g = FOTO_TUNGGU.find(x => x.id === id); if (!g) return;
  const j = await panggilAdmin({ action: 'setujui_galeri', galeriId: id });
  if (!j || !j.ok) { tampilkanToast('Gagal menyetujui foto.'); return; }
  GALERI.unshift({ id: g.id, judul: g.judul, url: g.url, deskripsi: g.deskripsi, pengirim: g.pengirim });
  renderGaleri(); renderAdminGaleriList(); tampilkanToast('Foto tayang di galeri.');
}
async function tolakFoto(id) {
  if (!confirm('Tolak dan hapus foto ini?')) return;
  const j = await panggilAdmin({ action: 'delete_galeri', galeriId: id });
  tampilkanToast(j && j.ok ? 'Foto dihapus.' : 'Gagal menghapus.'); muatGaleriMenunggu();
}
function renderAdminGaleriList() {
  muatGaleriMenunggu();
  $('listGaleriAdmin').innerHTML = GALERI.length ? GALERI.map(g => `<div class="admin-item"><div class="admin-item-kiri"><img class="admin-thumb" src="${esc(amanUrl(g.url) || PH)}" alt="" ${imgErr}><div class="admin-item-info"><b>${esc(g.judul || 'Dokumentasi')}</b><small>${esc(g.deskripsi || '-')}${g.pengirim && g.pengirim !== 'Admin' ? ' · ' + esc(g.pengirim) : ''}</small></div></div><button class="btn btn-sm btn-danger" data-act="adm-foto-hapus" data-id="${esc(g.id)}" title="Hapus">🗑️</button></div>`).join('')
    : '<p class="catatan" style="text-align:center;padding:14px">Belum ada foto.</p>';
}
async function hapusGaleri(id) {
  if (!confirm('Hapus foto ini dari galeri?')) return;
  const j = await panggilAdmin({ action: 'delete_galeri', galeriId: id });
  if (!j || !j.ok) { tampilkanToast('Gagal menghapus foto.'); return; }
  GALERI = GALERI.filter(x => x.id !== id); renderGaleri(); renderAdminGaleriList(); tampilkanToast('Foto dihapus.');
}
$('inGaleriFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { base64UploadGaleri = await kompresFoto(f, 1200, 0.82); $('imgGaleriPreview').src = base64UploadGaleri; $('imgGaleriPreview').hidden = false; $('inGaleriUrl').value = ''; }
  catch (err) { tampilkanToast('Gambar tidak bisa dibaca.'); }
});
$('formTambahGaleri').addEventListener('submit', async e => {
  e.preventDefault();
  const url = base64UploadGaleri || $('inGaleriUrl').value.trim();
  if (!url) { tampilkanToast('Pilih file atau isi link gambar.'); return; }
  const btn = $('btnSimpanGaleri'); btn.disabled = true; btn.textContent = 'Menyimpan…';
  const p = { id: 'gl-' + Date.now().toString(36), judul: $('inGaleriJudul').value.trim(), url: url, deskripsi: $('inGaleriDeskripsi').value.trim() };
  const j = await panggilAdmin({ action: 'add_galeri', galeri: p });
  btn.disabled = false; btn.textContent = 'Simpan ke Galeri';
  if (!j || !j.ok) { tampilkanToast('Server menolak foto: ' + ((j && j.error) || 'periksa koneksi')); return; }
  if (j.url) p.url = j.url;
  GALERI.unshift(p); renderGaleri(); renderAdminGaleriList();
  $('formTambahGaleri').reset(); base64UploadGaleri = ''; $('imgGaleriPreview').hidden = true;
  SoundEffects.sukses(); tampilkanToast('Foto disimpan.');
});

/* ================= MODERASI PESAN ================= */
function renderAdminKomentar() {
  const list = KOMENTAR.slice().sort((a, b) => b.waktu - a.waktu);
  $('listKomentarAdmin').innerHTML = list.length ? list.map(k => `<div class="admin-item"><div class="admin-item-info"><b>${esc(k.nama)}${k.parentId ? ' <span class="tag">↪ balasan</span>' : ''}</b><small>${esc(String(k.pesan || '').slice(0, 200))}</small><small>${esc(new Date(Number(k.waktu) || 0).toLocaleString('id-ID'))}</small></div><button class="btn btn-sm btn-danger" data-act="adm-komen-hapus" data-id="${esc(k.id)}" title="Hapus pesan">🗑️</button></div>`).join('')
    : '<p class="catatan" style="text-align:center;padding:14px">Belum ada pesan.</p>';
}
async function hapusKomentar(id) {
  if (!confirm('Hapus pesan ini (beserta balasannya)?')) return;
  const j = await panggilAdmin({ action: 'delete_komentar', komentarId: id });
  if (!j || !j.ok) { tampilkanToast(PESAN_PERBARUI); return; }
  KOMENTAR = KOMENTAR.filter(k => k.id !== id && k.parentId !== id);
  renderObrolan(); renderAdminKomentar(); tampilkanToast('Pesan dihapus.');
}

/* ================= PENGATURAN PORTAL ================= */
const KUNCI_SETELAN = ['pengumuman', 'nama_pengembang', 'foto_pengembang', 'bio_pengembang', 'link_saweria', 'sosmed_instagram', 'sosmed_youtube', 'sosmed_portofolio',
  'wa_admin', 'qris_gambar', 'unggulan_label', 'unggulan_judul', 'unggulan_deskripsi', 'unggulan_link', 'unggulan_tombol',
  'peran_pengembang', 'hakcipta_gambar', 'hakcipta_sejak', 'hakcipta_teks', 'hakcipta_daftar'];
function isiFormPengaturan() { KUNCI_SETELAN.forEach(k => { $('set_' + k).value = SETTINGS[k] || ''; }); }
$('formPengaturan').addEventListener('submit', async e => {
  e.preventDefault();
  const data = {}; KUNCI_SETELAN.forEach(k => { data[k] = $('set_' + k).value.trim(); });
  const btn = $('btnSimpanSetelan'); btn.disabled = true;
  const j = await panggilAdmin({ action: 'simpan_pengaturan', settings: data });
  btn.disabled = false;
  if (!j || !j.ok) { tampilkanToast(PESAN_PERBARUI); return; }
  try { localStorage.removeItem(KUNCI.pengumuman); } catch (err) {}
  Object.assign(SETTINGS, data); pasangDataPengaturan(); SoundEffects.sukses(); tampilkanToast('Pengaturan disimpan.');
});

/* ================= KLIK ADMIN ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const id = el.dataset.id;
  switch (el.dataset.act) {
    case 'admin-tab': pindahTabAdmin(el.dataset.v); break;
    case 'admin-reset': bersihkanFormAdmin(); break;
    case 'backup': unduhBackupJson(); break;
    case 'adm-setujui': setujuiGame(id); break;
    case 'adm-reset': resetCounterGame(id); break;
    case 'adm-edit': editGame(id); break;
    case 'adm-hapus': hapusGame(id); break;
    case 'adm-foto-ok': setujuiFoto(id); break;
    case 'adm-foto-tolak': tolakFoto(id); break;
    case 'adm-foto-hapus': hapusGaleri(id); break;
    case 'adm-zoom': bukaZoomFoto(el.dataset.url, ''); break;
    case 'adm-komen-hapus': hapusKomentar(id); break;
    case 'admin-keluar': keluarAdmin(); break;
  }
});
function keluarAdmin() {
  ADMIN_TOKEN = ''; window.ADMIN_DATA_LENGKAP = false;
  GAMES = GAMES.filter(g => !g.sembunyi).map(g => { const c = Object.assign({}, g); delete c.kontak; delete c.status; return c; });
  $('hasilSetuju').innerHTML = ''; $('galeriMenunggu').innerHTML = ''; bersihkanFormAdmin();
  tutupModal('modalAdmin'); renderSemua(); tampilkanToast('Anda sudah keluar dari panel admin.');
}
