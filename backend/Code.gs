/**
 * =====================================================================
 *  BACKEND PORTAL GAME EDUKASI — Google Apps Script (runtime V8)
 *  Menghubungkan website (GitHub Pages / hosting apa pun) dengan
 *  Google Spreadsheet. Kompatibel dengan struktur sheet versi lama.
 * ---------------------------------------------------------------------
 *  CARA PASANG (ringkas — lengkapnya di README.md):
 *   1. Buka Spreadsheet > Ekstensi > Apps Script. Ganti seluruh isi
 *      Code.gs dengan file ini, lalu Simpan.
 *   2. Jalankan fungsi  setupAwal  sekali (pilih di dropdown > Run),
 *      izinkan akses yang diminta. Sheet & header dibuat bila belum ada.
 *   3. Project Settings (ikon ⚙️) > Script Properties, tambahkan:
 *        ADMIN_TOKEN = sandi panel admin            (WAJIB)
 *        PORTAL_URL  = https://yukmain.id/          (disarankan)
 *        NAMA_PORTAL = Yuk Main                     (opsional)
 *   4. Deploy > Manage deployments > edit (ikon pensil) > Version: New
 *      version > Deploy.  (Execute as: Me, Who has access: Anyone)
 *      URL /exec tetap sama, jadi config.js tidak perlu diubah.
 * ---------------------------------------------------------------------
 *  STRUKTUR SHEET
 *   Sheet1     : A id | B judul | C kategori | D fase | E mapel |
 *                F creator | G sekolah | H url | I thumbnail |
 *                J deskripsi | K video | L tujuan | M clicks |
 *                N sorot | O sembunyi | P waktu | Q kontak |
 *                R status | S sumber
 *   Komentar   : id | parentId | nama | pesan | waktu
 *   Galeri     : id | judul | url | deskripsi | pengirim | status
 *   Pengaturan : kunci | nilai    (SEMUA isinya tampil publik —
 *                jangan simpan sandi di sini)
 *   Laporan    : id | gameId | judul | alasan | keterangan | waktu | status   (laporan "game tidak bisa dibuka")
 *   Harian     : tanggal | dimainkan | kunjungan | unik                        (grafik tren di dasbor)
 *   CekLink    : gameId | judul | url | kode | hasil | keterangan | waktu      (hasil cek link otomatis)
 *  Ketiga sheet terakhir dibuat otomatis. Cek link berjalan tiap pagi
 *  setelah setupAwal dijalankan sekali (pemicu harian dipasang otomatis).
 * =====================================================================
 */

/* ===================== KONFIGURASI ===================== */
const SHEET_GAME = 'Sheet1';
const SHEET_KOMENTAR = 'Komentar';
const SHEET_GALERI = 'Galeri';
const SHEET_PENGATURAN = 'Pengaturan';
const SHEET_LAPORAN = 'Laporan';
const SHEET_HARIAN = 'Harian';
const SHEET_CEK_LINK = 'CekLink';
const HEADER_LAPORAN = ['id', 'gameId', 'judul', 'alasan', 'keterangan', 'waktu', 'status'];
const HEADER_HARIAN = ['tanggal', 'dimainkan', 'kunjungan', 'unik'];
const HEADER_CEK_LINK = ['gameId', 'judul', 'url', 'kode', 'hasil', 'keterangan', 'waktu'];
const ZONA_WAKTU = 'Asia/Jakarta';
const VERSI_BACKEND = 2;              // dasbor memakai angka ini untuk tahu fitur mana yang sudah aktif
const NAMA_FOLDER_DRIVE = 'Galeri Portal Yuk Main';

const HEADER_GAME = ['id', 'judul', 'kategori', 'fase', 'mapel', 'creator', 'sekolah', 'url', 'thumbnail', 'deskripsi', 'video', 'tujuan', 'clicks', 'sorot', 'sembunyi', 'waktu', 'kontak', 'status', 'sumber'];
const HEADER_KOMENTAR = ['id', 'parentId', 'nama', 'pesan', 'waktu'];
const HEADER_GALERI = ['id', 'judul', 'url', 'deskripsi', 'pengirim', 'status'];
const PENGATURAN_AWAL = {
  nama_pengembang: 'Jamaluddin (Tretan Jamal)',
  bio_pengembang: 'Guru & pengembang media pembelajaran interaktif.',
  foto_pengembang: '', link_saweria: 'https://saweria.co',
  sosmed_instagram: '', sosmed_youtube: '', sosmed_portofolio: '',
  adsense_code: '', pengumuman: '', wa_admin: '', qris_gambar: '',
  unggulan_label: '', unggulan_judul: '', unggulan_deskripsi: '', unggulan_link: '', unggulan_tombol: '',
  peran_pengembang: 'Guru · Kreator Game Edukasi', hakcipta_gambar: '', hakcipta_sejak: '', hakcipta_teks: '', hakcipta_daftar: '',
  total_pengunjung: 0, pengunjung_unik: 0, urutan_sorot: ''
};
// Kunci yang boleh diubah dari panel admin (adsense_code & penghitung pengunjung sengaja tidak).
const PENGATURAN_BOLEH_UBAH = ['nama_pengembang', 'bio_pengembang', 'foto_pengembang', 'link_saweria', 'sosmed_instagram', 'sosmed_youtube', 'sosmed_portofolio',
  'pengumuman', 'wa_admin', 'qris_gambar', 'unggulan_label', 'unggulan_judul', 'unggulan_deskripsi', 'unggulan_link', 'unggulan_tombol',
  'peran_pengembang', 'hakcipta_gambar', 'hakcipta_sejak', 'hakcipta_teks', 'hakcipta_daftar', 'urutan_sorot'];

const CACHE_KEY = 'data_publik_v2';
const CACHE_DETIK = 45;               // data publik di-cache agar cepat saat satu kelas membuka bersamaan
const MAKS_AJUAN_MENUNGGU = 80;
const MAKS_FOTO_MENUNGGU = 40;

// Aksi yang boleh tanpa sandi admin
const AKSI_PUBLIK = ['visit', 'click', 'kirim_komentar', 'ajukan', 'kirim_galeri', 'lapor'];
// Aksi yang mengubah data publik → cache dibersihkan
const AKSI_UBAH_DATA = ['add', 'update', 'delete', 'setujui', 'kirim_komentar', 'delete_komentar', 'add_galeri', 'setujui_galeri', 'delete_galeri', 'simpan_pengaturan', 'resetCounter', 'ubah_massal', 'hapus_massal'];

const RE_TAUTAN = /(https?:\/\/|www\.|\b[\w-]+\.(com|id|net|org|co|xyz|me|io|info|biz|site|online|link|ly)\b)/i;
const RE_TELEPON = /(\+?\d[\s.-]?){9,}/;

/* ===================== GET: data publik ===================== */
function doGet(e) {
  const cache = CacheService.getScriptCache();
  let data = null;
  const tersimpan = cache.get(CACHE_KEY);
  if (tersimpan) { try { data = JSON.parse(tersimpan); } catch (err) { data = null; } }
  if (!data) {
    data = bangunDataPublik_();
    const json = JSON.stringify(data);
    if (json.length < 90000) { try { cache.put(CACHE_KEY, json, CACHE_DETIK); } catch (err) {} }   // batas CacheService 100KB
  }
  data.online = Math.max(1, Number(cache.get('online_users') || 0));
  return responJSON(data);
}

function bangunDataPublik_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  // Hanya game yang sudah tayang. Ajuan yang belum disetujui tidak dikirim ke publik.
  const games = ambilBaris_(sheetGame_(ss)).map(r => barisKeGame_(r, false)).filter(g => g.id && !g.sembunyi);

  const komentar = ambilBaris_(ss.getSheetByName(SHEET_KOMENTAR)).map(r => ({
    id: String(r[0] || ''), parentId: String(r[1] || ''), nama: String(r[2] || 'Anonim'),
    pesan: String(r[3] || ''), waktu: Number(r[4]) || 0
  })).filter(k => k.id);

  const galeri = ambilBaris_(ss.getSheetByName(SHEET_GALERI))
    .filter(r => String(r[5] || 'tampil') !== 'menunggu')
    .map(r => ({ id: String(r[0] || ''), judul: String(r[1] || ''), url: String(r[2] || ''), deskripsi: String(r[3] || ''), pengirim: String(r[4] || '') }))
    .filter(g => g.url);

  return { ok: true, data: games, komentar: komentar, galeri: galeri, settings: ambilPengaturan_(ss) };
}

/* ===================== POST: aksi ===================== */
function doPost(e) {
  let p;
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return responJSON({ ok: false, error: 'Format permintaan tidak valid.' }); }

  const aksi = String(p.action || '');
  if (AKSI_PUBLIK.indexOf(aksi) === -1 && !cekToken_(p.token)) return responJSON({ ok: false, error: 'unauthorized' });
  if (aksi === 'auth') return responJSON({ ok: true });

  if (aksi === 'cek_link') {                                  // bisa makan waktu → jangan tahan kunci selama mengecek
    try { return responJSON(cekSemuaLink_()); } catch (err) { console.error(err); return responJSON({ ok: false, error: String(err) }); }
  }
  const handler = HANDLER[aksi];
  if (!handler) return responJSON({ ok: false, error: 'aksi tidak dikenal' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return responJSON({ ok: false, error: 'Server sedang sibuk. Coba lagi sebentar.' });
  try {
    const hasil = handler(p, SpreadsheetApp.getActiveSpreadsheet()) || { ok: false };
    if (hasil.ok && AKSI_UBAH_DATA.indexOf(aksi) !== -1) hapusCache_();
    return responJSON(hasil);
  } catch (err) {
    console.error(aksi, err);
    return responJSON({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

const HANDLER = {
  /* ---------- PUBLIK ---------- */
  visit: function (p, ss) {
    const c = CacheService.getScriptCache();
    const online = Number(c.get('online_users') || 0) + 1;
    c.put('online_users', String(online), 180);
    const sh = sheetPengaturan_(ss), tambah = kunci => {
      const b = barisKunci_(sh, kunci), n = (Number(sh.getRange(b, 2).getValue()) || 0) + 1;
      sh.getRange(b, 2).setValue(n); return n;
    };
    const total = tambah('total_pengunjung');
    if (p.unik === true) tambah('pengunjung_unik');            // kunjungan pertama dari sebuah perangkat
    tambahHarian_(ss, p.unik === true ? [3, 4] : [3]);
    return { ok: true, total: total, online: online };
  },

  click: function (p, ss) {
    const sh = sheetGame_(ss), r = barisId_(sh, p.gameId);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    const sel = sh.getRange(r, 13);
    sel.setValue((Number(sel.getValue()) || 0) + 1);
    tambahHarian_(ss, [2]);
    return { ok: true };
  },

  // Laporan "game tidak bisa dibuka" dari jendela detail game → hanya terlihat admin.
  lapor: function (p, ss) {
    if (p.website) return { ok: true };                       // honeypot
    if (!batasLaju_('lapor', 60, 3600)) return { ok: false, error: 'Terlalu banyak laporan. Coba lagi nanti.' };
    const g = sheetGame_(ss), r = barisId_(g, p.gameId);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    const alasan = ['tidak-bisa-dibuka', 'macet', 'isi-salah', 'lainnya'].indexOf(String(p.alasan)) !== -1 ? String(p.alasan) : 'lainnya';
    const ket = bersih_(p.keterangan, 300);
    if (RE_TAUTAN.test(ket) || RE_TELEPON.test(ket)) return { ok: false, error: 'Keterangan tidak boleh berisi tautan atau nomor telepon.' };
    sheetLaporan_(ss).appendRow(['lp-' + Date.now().toString(36), String(p.gameId), amanSel_(String(g.getRange(r, 2).getValue())), alasan, amanSel_(ket), Date.now(), 'baru']);
    return { ok: true };
  },

  kirim_komentar: function (p, ss) {
    const k = p.komentar || {};
    if (k.website) return { ok: true };                       // honeypot: bot dianggap sukses
    const nama = bersih_(k.nama, 40), pesan = bersih_(k.pesan, 620);
    if (!nama || !pesan) return { ok: false, error: 'Nama dan pesan wajib diisi.' };
    if (RE_TAUTAN.test(pesan) || RE_TELEPON.test(pesan) || RE_TAUTAN.test(nama)) return { ok: false, error: 'Demi keamanan anak, pesan tidak boleh berisi tautan atau nomor telepon.' };
    if (!batasLaju_('komentar', 25, 600)) return { ok: false, error: 'Terlalu banyak pesan masuk. Coba beberapa menit lagi.' };
    const sh = sheetKomentar_(ss);
    const polaId = /^msg-[\w-]{1,30}$/;
    const id = polaId.test(String(k.id)) && !barisId_(sh, k.id) ? String(k.id) : 'msg-' + Date.now().toString(36);
    const parent = polaId.test(String(k.parentId || '')) ? String(k.parentId) : '';
    sh.appendRow([id, parent, amanSel_(nama), amanSel_(pesan), Date.now()]);
    return { ok: true, id: id };
  },

  ajukan: function (p, ss) {
    const g = p.game || {};
    if (g.website) return { ok: true };                       // honeypot
    if (!batasLaju_('ajukan', 20, 3600)) return { ok: false, error: 'Terlalu banyak pengajuan. Coba lagi nanti.' };
    const sh = sheetGame_(ss);
    const menunggu = ambilBaris_(sh).filter(r => String(r[17]) === 'menunggu').length;
    if (menunggu >= MAKS_AJUAN_MENUNGGU) return { ok: false, error: 'Antrean peninjauan sedang penuh. Coba lagi nanti.' };

    const judul = bersih_(g.judul, 80), creator = bersih_(g.creator, 60), kontak = bersih_(g.kontak, 80), url = urlAman_(g.url);
    if (!judul || !creator || !kontak || !url) return { ok: false, error: 'Judul, nama pembuat, kontak, dan link game wajib diisi dengan benar.' };

    const thumb = sampulAdmin_(g.thumbnail);                  // opsional; unggahan disimpan ke Drive
    if (thumb === null) return { ok: false, error: 'Gambar sampul tidak valid atau terlalu besar.' };

    const id = 'gm-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    // Nomor HP disimpan sebagai teks berawalan "WA " agar Sheets tidak membuang angka 0 di depan.
    const kontakSimpan = /^[+\d][\d\s.-]{6,}$/.test(kontak) ? 'WA ' + kontak : kontak;
    sh.appendRow([id, judul, kategoriAman_(g.kategori), bersih_(g.fase, 20) || 'Umum', bersih_(g.mapel, 40) || 'Umum', creator, bersih_(g.sekolah, 80),
      url, thumb, bersih_(g.deskripsi, 600), urlAman_(g.video), bersih_(g.tujuan, 600), 0, false, true, Date.now(), kontakSimpan, 'menunggu', 'kontributor'].map(amanSel_));
    return { ok: true, id: id };
  },

  kirim_galeri: function (p, ss) {
    const k = p.galeri || {};
    if (k.website) return { ok: true };
    const nama = bersih_(k.pengirim, 40), judul = bersih_(k.judul, 80), desk = bersih_(k.deskripsi, 160);
    if (!nama || !judul) return { ok: false, error: 'Nama dan judul wajib diisi.' };
    const sh = sheetGaleri_(ss);
    const menunggu = ambilBaris_(sh).filter(r => String(r[5]) === 'menunggu').length;
    if (menunggu >= MAKS_FOTO_MENUNGGU) return { ok: false, error: 'Antrean kiriman sedang penuh. Coba lagi nanti.' };
    const url = simpanFotoDrive_(k.foto);
    if (!url) return { ok: false, error: 'Foto tidak valid atau terlalu besar.' };
    sh.appendRow(['gl-' + Date.now().toString(36), amanSel_(judul), url, amanSel_(desk), amanSel_(nama), 'menunggu']);
    return { ok: true };
  },

  /* ---------- ADMIN: GAME ---------- */
  // Daftar lengkap untuk dasbor: semua game (termasuk ajuan & kontak), laporan, tren harian, hasil cek link.
  daftar_admin: function (p, ss) {
    const batasLaporan = Date.now() - 90 * 864e5;
    const laporan = ambilBaris_(sheetLaporan_(ss)).filter(r => r[0] && (String(r[6]) === 'baru' || Number(r[5]) > batasLaporan))
      .map(r => ({ id: String(r[0]), gameId: String(r[1]), judul: String(r[2]), alasan: String(r[3]), keterangan: String(r[4]), waktu: Number(r[5]) || 0, status: String(r[6]) }));
    const harian = ambilBaris_(sheetHarian_(ss)).slice(-90).map(r => ({ tanggal: teksTanggal_(r[0]), dimainkan: Number(r[1]) || 0, kunjungan: Number(r[2]) || 0, unik: Number(r[3]) || 0 }));
    const ceklink = ambilBaris_(sheetCekLink_(ss)).filter(r => r[0])
      .map(r => ({ gameId: String(r[0]), judul: String(r[1]), url: String(r[2]), kode: Number(r[3]) || 0, hasil: String(r[4]), keterangan: String(r[5]), waktu: Number(r[6]) || 0 }));
    return { ok: true, versi: VERSI_BACKEND, data: ambilBaris_(sheetGame_(ss)).map(r => barisKeGame_(r, true)).filter(g => g.id), laporan: laporan, harian: harian, ceklink: ceklink };
  },

  laporan_selesai: function (p, ss) {
    const sh = sheetLaporan_(ss), ids = [].concat(p.laporanIds || []).map(String), gameId = String(p.gameId || '');
    const b = ambilBaris_(sh); let n = 0;
    b.forEach((r, i) => { if ((ids.indexOf(String(r[0])) !== -1 || (gameId && String(r[1]) === gameId)) && String(r[6]) !== 'selesai') { sh.getRange(i + 2, 7).setValue('selesai'); n++; } });
    return { ok: true, jumlah: n };
  },

  // Ubah banyak game sekaligus: sembunyi, sorot, fase, kategori, sumber.
  ubah_massal: function (p, ss) {
    const sh = sheetGame_(ss), u = p.ubah || {}, ids = [].concat(p.gameIds || []).map(String).slice(0, 300);
    const kol = { sorot: 14, sembunyi: 15 };
    let n = 0, email = 0;
    ids.forEach(id => {
      const r = barisId_(sh, id); if (!r) return;
      if ('sembunyi' in u) sh.getRange(r, kol.sembunyi).setValue(!!u.sembunyi);
      if ('sorot' in u) sh.getRange(r, kol.sorot).setValue(!!u.sorot);
      if (u.fase) sh.getRange(r, 4).setValue(bersih_(u.fase, 20));
      if (u.kategori) sh.getRange(r, 3).setValue(kategoriAman_(u.kategori));
      if (u.sumber) sh.getRange(r, 19).setValue(u.sumber === 'kontributor' ? 'kontributor' : 'kurator');
      if (u.sembunyi === false) { const h = kirimNotifikasi_(sh, r); if (h.emailTerkirim) email++; }
      n++;
    });
    return { ok: true, jumlah: n, email: email };
  },

  hapus_massal: function (p, ss) {
    const sh = sheetGame_(ss), ids = [].concat(p.gameIds || []).map(String);
    const baris = ids.map(id => barisId_(sh, id)).filter(Boolean).sort((a, b) => b - a);   // dari bawah agar nomor baris tidak bergeser
    baris.forEach(r => { hapusFileDrive_(sh.getRange(r, 9).getValue()); sh.deleteRow(r); });
    return { ok: true, jumlah: baris.length };
  },

  add: function (p, ss) {
    const g = p.game || {}, sh = sheetGame_(ss);
    const thumb = sampulAdmin_(g.thumbnail);
    if (thumb === null) return { ok: false, error: 'Gambar sampul tidak valid atau terlalu besar.' };
    const id = /^gm-[\w-]{1,30}$/.test(String(g.id)) && !barisId_(sh, g.id) ? String(g.id) : 'gm-' + Date.now().toString(36);
    sh.appendRow([id, g.judul, kategoriAman_(g.kategori), g.fase || 'Umum', g.mapel || 'Umum', g.creator, g.sekolah || '', g.url, thumb,
      g.deskripsi || '', g.video || '', g.tujuan || '', 0, !!g.sorot, !!g.sembunyi, Number(g.waktu) || Date.now(), '', '',
      g.sumber === 'kontributor' ? 'kontributor' : 'kurator'].map(amanSel_));
    return { ok: true, id: id, thumbnail: thumb };
  },

  update: function (p, ss) {
    const g = p.game || {}, sh = sheetGame_(ss), r = barisId_(sh, g.id);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    const lama = sh.getRange(r, 1, 1, 19).getValues()[0];
    const thumb = sampulAdmin_(g.thumbnail);
    if (thumb === null) return { ok: false, error: 'Gambar sampul tidak valid atau terlalu besar.' };
    if (thumb !== String(lama[8])) hapusFileDrive_(lama[8]);  // sampul lama hasil unggahan dibuang bila diganti
    sh.getRange(r, 2, 1, 15).setValues([[g.judul, kategoriAman_(g.kategori), g.fase || 'Umum', g.mapel || 'Umum', g.creator, g.sekolah || '',
      g.url, thumb, g.deskripsi || '', g.video || '', g.tujuan || '', lama[12], !!g.sorot, !!g.sembunyi, Number(g.waktu) || lama[15] || Date.now()].map(amanSel_)]);
    if (g.sumber) sh.getRange(r, 19).setValue(g.sumber === 'kontributor' ? 'kontributor' : 'kurator');
    if (!g.sembunyi) kirimNotifikasi_(sh, r);                 // ajuan yang ditayangkan lewat form edit
    return { ok: true, thumbnail: thumb };
  },

  setujui: function (p, ss) {
    const sh = sheetGame_(ss), r = barisId_(sh, p.gameId);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    sh.getRange(r, 15).setValue(false);
    return kirimNotifikasi_(sh, r);
  },

  delete: function (p, ss) {
    const sh = sheetGame_(ss), r = barisId_(sh, p.gameId);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    hapusFileDrive_(sh.getRange(r, 9).getValue());            // sampul hasil unggahan ikut dibuang
    sh.deleteRow(r);
    return { ok: true };
  },

  resetCounter: function (p, ss) {
    const sh = sheetGame_(ss), r = barisId_(sh, p.gameId);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    sh.getRange(r, 13).setValue(0);
    return { ok: true };
  },

  /* ---------- ADMIN: GALERI ---------- */
  add_galeri: function (p, ss) {
    const g = p.galeri || {}, sh = sheetGaleri_(ss);
    let url = String(g.url || '');
    if (url.indexOf('data:image') === 0) {                    // batas sel Sheet 50.000 karakter → simpan ke Drive
      url = simpanFotoDrive_(url);
      if (!url) return { ok: false, error: 'Foto tidak valid atau terlalu besar.' };
    } else url = urlAman_(url);
    if (!url) return { ok: false, error: 'Link gambar tidak valid.' };
    sh.appendRow([g.id || 'gl-' + Date.now().toString(36), amanSel_(g.judul || ''), url, amanSel_(g.deskripsi || ''), 'Admin', 'tampil']);
    return { ok: true, url: url };
  },

  galeri_menunggu: function (p, ss) {
    const data = ambilBaris_(sheetGaleri_(ss)).filter(r => String(r[5]) === 'menunggu')
      .map(r => ({ id: String(r[0]), judul: String(r[1]), url: String(r[2]), deskripsi: String(r[3]), pengirim: String(r[4]) }));
    return { ok: true, data: data };
  },

  setujui_galeri: function (p, ss) {
    const sh = sheetGaleri_(ss), r = barisId_(sh, p.galeriId);
    if (!r) return { ok: false, error: 'foto tidak ditemukan' };
    sh.getRange(r, 6).setValue('tampil');
    return { ok: true };
  },

  delete_galeri: function (p, ss) {
    const sh = sheetGaleri_(ss), r = barisId_(sh, p.galeriId);
    if (!r) return { ok: false, error: 'foto tidak ditemukan' };
    hapusFileDrive_(sh.getRange(r, 3).getValue());
    sh.deleteRow(r);
    return { ok: true };
  },

  /* ---------- ADMIN: MODERASI & PENGATURAN ---------- */
  delete_komentar: function (p, ss) {
    const sh = sheetKomentar_(ss), id = String(p.komentarId || '');
    if (!id) return { ok: false, error: 'id kosong' };
    const baris = sh.getDataRange().getValues();
    let n = 0;
    for (let i = baris.length - 1; i >= 1; i--) {             // dari bawah agar indeks tidak bergeser
      if (String(baris[i][0]) === id || String(baris[i][1]) === id) { sh.deleteRow(i + 1); n++; }
    }
    return n ? { ok: true, terhapus: n } : { ok: false, error: 'pesan tidak ditemukan' };
  },

  simpan_pengaturan: function (p, ss) {
    const data = p.settings || {}, sh = sheetPengaturan_(ss);
    PENGATURAN_BOLEH_UBAH.forEach(k => {
      if (!(k in data)) return;
      const r = barisKunci_(sh, k);
      sh.getRange(r, 2).setValue(amanSel_(bersih_(data[k], k === 'pengumuman' ? 300 : k === 'urutan_sorot' ? 3000 : 400)));
    });
    return { ok: true };
  }
};

/* ===================== SETUP (jalankan sekali) ===================== */
function setupAwal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const g = sheetGame_(ss);
  if (g.getMaxColumns() < HEADER_GAME.length) g.insertColumnsAfter(g.getMaxColumns(), HEADER_GAME.length - g.getMaxColumns());
  if (g.getLastRow() === 0) g.appendRow(HEADER_GAME);
  else {                                                      // lengkapi header kolom baru tanpa menyentuh data
    const h = g.getRange(1, 1, 1, HEADER_GAME.length).getValues()[0];
    HEADER_GAME.forEach((nama, i) => { if (String(h[i] || '').trim() === '') g.getRange(1, i + 1).setValue(nama); });
  }
  g.setFrozenRows(1);
  sheetKomentar_(ss).setFrozenRows(1);
  sheetGaleri_(ss).setFrozenRows(1);
  const set = sheetPengaturan_(ss);
  Object.keys(PENGATURAN_AWAL).forEach(k => barisKunci_(set, k, PENGATURAN_AWAL[k]));
  set.setFrozenRows(1);
  [sheetLaporan_(ss), sheetHarian_(ss), sheetCekLink_(ss)].forEach(sh => sh.setFrozenRows(1));
  hapusCache_();
  pasangPemicuCekLink_();

  const props = PropertiesService.getScriptProperties();
  const games = ambilBaris_(g).filter(r => r[0]);
  console.log('✅ Setup selesai. Jumlah game: ' + games.length + ' (menunggu ditinjau: ' + games.filter(r => String(r[17]) === 'menunggu').length + ')');
  if (!props.getProperty('ADMIN_TOKEN')) console.warn('⚠️ ADMIN_TOKEN belum diatur. Project Settings > Script Properties > Add: ADMIN_TOKEN');
  if (!props.getProperty('PORTAL_URL')) console.warn('ℹ️ PORTAL_URL belum diatur (dipakai untuk link di email notifikasi).');
}

/** Uji cepat dari editor: menampilkan ringkasan data publik di log. */
function tesDataPublik() {
  hapusCache_();
  const d = bangunDataPublik_();
  console.log('Game tayang: ' + d.data.length + ' | Komentar: ' + d.komentar.length + ' | Foto galeri: ' + d.galeri.length + ' | Ukuran JSON: ' + JSON.stringify(d).length + ' karakter');
}

/* ===================== HELPER SHEET ===================== */
function sheetGame_(ss) { return ss.getSheetByName(SHEET_GAME) || ss.getSheets()[0]; }
function sheetKomentar_(ss) { return siapkanSheet_(ss, SHEET_KOMENTAR, HEADER_KOMENTAR); }
function sheetGaleri_(ss) {
  const sh = siapkanSheet_(ss, SHEET_GALERI, HEADER_GALERI);
  if (String(sh.getRange(1, 5).getValue()) === '') sh.getRange(1, 5, 1, 2).setValues([['pengirim', 'status']]);  // sheet lama
  return sh;
}
function sheetPengaturan_(ss) { return siapkanSheet_(ss, SHEET_PENGATURAN, ['kunci', 'nilai']); }
function sheetLaporan_(ss) { return siapkanSheet_(ss, SHEET_LAPORAN, HEADER_LAPORAN); }
function sheetHarian_(ss) { return siapkanSheet_(ss, SHEET_HARIAN, HEADER_HARIAN); }
function sheetCekLink_(ss) { return siapkanSheet_(ss, SHEET_CEK_LINK, HEADER_CEK_LINK); }
function siapkanSheet_(ss, nama, header) {
  let sh = ss.getSheetByName(nama);
  if (!sh) { sh = ss.insertSheet(nama); sh.appendRow(header); }
  else if (sh.getLastRow() === 0) sh.appendRow(header);
  return sh;
}
/** Semua baris data (tanpa header). Aman untuk sheet kosong / tidak ada. */
function ambilBaris_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
}
/** Nomor baris (1-based) berdasarkan id di kolom A, atau 0 bila tidak ada. */
function barisId_(sh, id) {
  id = String(id || '').trim();
  if (!id || sh.getLastRow() < 2) return 0;
  const sel = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).matchCase(true).findNext();
  return sel ? sel.getRow() : 0;
}
/** Nomor baris sebuah kunci di sheet Pengaturan; dibuat bila belum ada. */
function barisKunci_(sh, kunci, nilaiAwal) {
  const n = sh.getLastRow();
  if (n >= 2) {
    const kol = sh.getRange(2, 1, n - 1, 1).getValues();
    for (let i = 0; i < kol.length; i++) if (String(kol[i][0]).trim() === kunci) return i + 2;
  }
  sh.appendRow([kunci, nilaiAwal === undefined ? '' : nilaiAwal]);
  return sh.getLastRow();
}
function ambilPengaturan_(ss) {
  const hasil = Object.assign({}, PENGATURAN_AWAL);
  const sh = ss.getSheetByName(SHEET_PENGATURAN);
  ambilBaris_(sh).forEach(r => { const k = String(r[0]).trim(); if (k) hasil[k] = r[1]; });
  return hasil;
}
function barisKeGame_(r, privat) {
  const bool = v => v === true || String(v).toLowerCase() === 'true';
  const g = {
    id: String(r[0] || ''), judul: String(r[1] || ''), kategori: String(r[2] || ''), fase: String(r[3] || 'Umum'),
    mapel: String(r[4] || 'Umum'), creator: String(r[5] || ''), sekolah: String(r[6] || ''), url: String(r[7] || ''),
    thumbnail: String(r[8] || ''), deskripsi: String(r[9] || ''), video: String(r[10] || ''), tujuan: String(r[11] || ''),
    clicks: Number(r[12]) || 0, sorot: bool(r[13]), sembunyi: bool(r[14]), waktu: Number(r[15]) || 0,
    sumber: String(r[18] || 'kurator').toLowerCase() === 'kontributor' ? 'kontributor' : 'kurator'
  };
  if (privat) { g.kontak = String(r[16] || ''); g.status = String(r[17] || ''); }
  return g;
}

/* ===================== HELPER KEAMANAN ===================== */
function cekToken_(tok) {
  const c = CacheService.getScriptCache(), gagal = Number(c.get('gagal_login') || 0);
  if (gagal >= 10) return false;                              // terlalu banyak percobaan salah: kunci 15 menit
  const t = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
  const ok = !!t && String(tok || '') === t;
  if (!ok && tok) c.put('gagal_login', String(gagal + 1), 900);
  return ok;
}
/** Rapikan teks masukan publik: buang karakter kontrol, potong panjang. */
function bersih_(s, maks) {
  return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maks || 200);
}
/** Cegah formula injection: teks yang diawali = + - @ diberi spasi di depan. */
function amanSel_(v) { return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? ' ' + v : v; }
/** Sampul: unggahan (data:image) disimpan ke Drive (null bila gagal); link http(s) dipakai apa adanya;
 *  selain itu '' → website membuat sampul otomatis dari judul & kategori. */
function sampulAdmin_(t) {
  const s = String(t || '').trim();
  if (s.indexOf('data:image') === 0) return simpanFotoDrive_(s) || null;
  return urlAman_(s);
}
function urlAman_(u) { const s = String(u || '').trim(); return /^https?:\/\/[^\s"'<>]{3,}$/i.test(s) ? s.slice(0, 1000) : ''; }
function kategoriAman_(k) { const s = String(k || '').trim(); return ['Gim Edukasi', 'MPI', 'Lab Maya'].indexOf(s) !== -1 ? s : 'Gim Edukasi'; }
/** Penghitung sederhana per jendela waktu (global) untuk meredam spam. */
function batasLaju_(kunci, maks, detik) {
  const c = CacheService.getScriptCache(), k = 'laju_' + kunci, n = Number(c.get(k) || 0);
  if (n >= maks) return false;
  c.put(k, String(n + 1), detik);
  return true;
}
function hapusCache_() { try { CacheService.getScriptCache().remove(CACHE_KEY); } catch (e) {} }
function responJSON(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }

/* ===================== NOTIFIKASI PENGAJU ===================== */
// Email dikirim otomatis; nomor WA dikembalikan ke panel admin untuk dikirim manual.
function kirimNotifikasi_(sh, r) {
  const b = sh.getRange(r, 1, 1, 18).getValues()[0];
  if (String(b[17] || '') !== 'menunggu') return { ok: true, dilewati: true };
  const props = PropertiesService.getScriptProperties();
  const namaPortal = props.getProperty('NAMA_PORTAL') || 'Yuk Main';
  const portal = props.getProperty('PORTAL_URL') || '';
  const kontak = String(b[16] || '').trim();
  const info = { ok: true, judul: String(b[1]), creator: String(b[5]), kontak: kontak, tipe: 'lain', emailTerkirim: false };
  const link = portal ? portal + (portal.indexOf('?') === -1 ? '?' : '&') + 'game=' + encodeURIComponent(b[0]) : '';

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kontak)) {
    info.tipe = 'email';
    try {
      MailApp.sendEmail({
        to: kontak, name: namaPortal, subject: 'Karya Anda disetujui: ' + info.judul,
        body: 'Halo ' + info.creator + ',\n\nKabar baik! Karya Anda "' + info.judul + '" sudah ditinjau, disetujui, dan kini tayang di ' + namaPortal + '.' +
          (link ? '\n\nLihat di sini: ' + link : '') + '\n\nTerima kasih sudah berkontribusi.\n\nSalam,\nTim ' + namaPortal
      });
      info.emailTerkirim = true;
    } catch (err) { info.error = String(err); }
  } else if (kontak.replace(/\D/g, '').length >= 8) {
    info.tipe = 'wa';
  }
  sh.getRange(r, 18).setValue(info.emailTerkirim ? 'disetujui-email-terkirim' : 'disetujui');
  return info;
}

/* ===================== DRIVE: penyimpanan foto ===================== */
function ambilFolderGaleri_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('GALERI_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(NAMA_FOLDER_DRIVE);
  props.setProperty('GALERI_FOLDER_ID', f.getId());
  return f;
}
/** Simpan data URL gambar (jpeg/png/webp) ke Drive; mengembalikan URL tampilan atau '' bila gagal. */
function simpanFotoDrive_(dataUrl) {
  const s = String(dataUrl || ''), koma = s.indexOf(',');
  if (koma < 0) return '';
  const m = /^data:(image\/(?:jpeg|png|webp));base64$/.exec(s.substring(0, koma));
  const isi = s.substring(koma + 1);
  if (!m || !isi || isi.length > 2800000) return '';
  try {
    const ext = m[1].split('/')[1];
    const blob = Utilities.newBlob(Utilities.base64Decode(isi), m[1], 'portal-' + Date.now() + '.' + ext);
    const file = ambilFolderGaleri_().createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
  } catch (e) { console.error(e); return ''; }
}
/** Buang file Drive HANYA jika file itu ada di folder galeri portal (tidak menyentuh file lain). */
function hapusFileDrive_(url) {
  const m = /drive\.google\.com\/thumbnail\?id=([\w-]+)/.exec(String(url || ''));
  if (!m) return;
  try {
    const folderId = PropertiesService.getScriptProperties().getProperty('GALERI_FOLDER_ID');
    if (!folderId) return;
    const f = DriveApp.getFileById(m[1]), parents = f.getParents();
    while (parents.hasNext()) { if (parents.next().getId() === folderId) { f.setTrashed(true); return; } }
  } catch (e) {}
}

/* ===================== TREN HARIAN ===================== */
const tanggalIni_ = () => Utilities.formatDate(new Date(), ZONA_WAKTU, 'yyyy-MM-dd');
function teksTanggal_(v) { return v instanceof Date ? Utilities.formatDate(v, ZONA_WAKTU, 'yyyy-MM-dd') : String(v || '').replace(/^'/, ''); }
/** Tambah 1 pada kolom tertentu (2 = dimainkan, 3 = kunjungan, 4 = unik) di baris hari ini. */
function tambahHarian_(ss, kolom) {
  try {
    const sh = sheetHarian_(ss), n = sh.getLastRow(), hari = tanggalIni_();
    if (n >= 2 && teksTanggal_(sh.getRange(n, 1).getValue()) === hari) {
      const sel = sh.getRange(n, 1, 1, 4), v = sel.getValues()[0];
      kolom.forEach(k => { v[k - 1] = (Number(v[k - 1]) || 0) + 1; });
      sh.getRange(n, 2, 1, 3).setValues([[v[1], v[2], v[3]]]);
    } else {
      const baris = ["'" + hari, 0, 0, 0];
      kolom.forEach(k => { baris[k - 1] = 1; });
      sh.appendRow(baris);
    }
  } catch (e) { console.error('harian', e); }
}

/* ===================== CEK LINK OTOMATIS ===================== */
/** Membuka link setiap game (yang tayang maupun ajuan) dan mencatat hasilnya di sheet CekLink. */
function cekSemuaLink_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const games = ambilBaris_(sheetGame_(ss)).filter(r => r[0] && urlAman_(r[7]));
  const hasil = [], waktu = Date.now();
  for (let i = 0; i < games.length; i += 20) {                // 20 link sekaligus
    const potong = games.slice(i, i + 20);
    let jawab = [];
    try {
      jawab = UrlFetchApp.fetchAll(potong.map(r => ({ url: String(r[7]).trim(), muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: false,
        headers: { 'User-Agent': 'Mozilla/5.0 (cek link Yuk Main)' } })));
    } catch (e) {                                              // satu link error membuat fetchAll gagal → cek satu per satu
      jawab = potong.map(r => { try { return UrlFetchApp.fetch(String(r[7]).trim(), { muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: false }); } catch (er) { return er; } });
    }
    potong.forEach((r, j) => {
      const x = jawab[j];
      let kode = 0, status = 'rusak', ket = '';
      if (x && typeof x.getResponseCode === 'function') {
        kode = x.getResponseCode();
        if (kode < 400) status = 'ok';
        else if ([401, 403, 429].indexOf(kode) !== -1) { status = 'cek'; ket = 'Situs menolak dicek otomatis; coba buka sendiri.'; }
        else ket = kode === 404 || kode === 410 ? 'Halaman tidak ditemukan (404).' : 'Server game sedang error (' + kode + ').';
      } else ket = 'Tidak bisa dihubungi: ' + String(x && x.message || x || 'tidak diketahui').slice(0, 120);
      hasil.push([String(r[0]), String(r[1]), String(r[7]), kode, status, ket, waktu].map(amanSel_));
    });
  }
  const lock = LockService.getScriptLock();
  if (lock.tryLock(20000)) {
    try {
      const sh = sheetCekLink_(ss);
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, HEADER_CEK_LINK.length).clearContent();
      if (hasil.length) sh.getRange(2, 1, hasil.length, HEADER_CEK_LINK.length).setValues(hasil);
    } finally { lock.releaseLock(); }
  }
  return { ok: true, waktu: waktu, jumlah: hasil.length, rusak: hasil.filter(h => h[4] === 'rusak').length,
    ceklink: hasil.map(h => ({ gameId: h[0], judul: h[1], url: h[2], kode: h[3], hasil: h[4], keterangan: h[5], waktu: h[6] })) };
}
/** Dijalankan pemicu harian (dipasang oleh setupAwal). */
function cekLinkTerjadwal() { cekSemuaLink_(); }
function pasangPemicuCekLink_() {
  const ada = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'cekLinkTerjadwal');
  if (!ada) ScriptApp.newTrigger('cekLinkTerjadwal').timeBased().everyDays(1).atHour(5).inTimezone(ZONA_WAKTU).create();
  console.log('✅ Cek link otomatis aktif setiap pagi sekitar pukul 05.00 WIB.');
}
