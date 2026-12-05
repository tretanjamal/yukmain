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
 *        ADMIN_USER  = admin                        (nama pengguna dasbor; bawaan "admin")
 *        GOOGLE_CLIENT_ID = …apps.googleusercontent.com  (login Google; sama dengan config.js)
 *        ADMIN_EMAILS = a@gmail.com, b@gmail.com     (akun Google yang boleh masuk dasbor;
 *                       kosong = hanya pemilik Apps Script ini)
 *   4. Deploy > Manage deployments > edit (ikon pensil) > Version: New
 *      version > Deploy.  (Execute as: Me, Who has access: Anyone)
 *      URL /exec tetap sama, jadi config.js tidak perlu diubah.
 * ---------------------------------------------------------------------
 *  STRUKTUR SHEET
 *   Sheet1     : A id | B judul | C kategori | D fase | E mapel |
 *                F creator | G sekolah | H url | I thumbnail |
 *                J deskripsi | K video | L tujuan | M clicks |
 *                N sorot | O sembunyi | P waktu | Q kontak |
 *                R status | S sumber | T email (akun Google pengaju) | U topik
 *   Komentar   : id | parentId | nama | pesan | waktu
 *   Galeri     : id | judul | url | deskripsi | pengirim | status
 *   Pengaturan : kunci | nilai    (SEMUA isinya tampil publik —
 *                jangan simpan sandi di sini)
 *   Laporan    : id | gameId | judul | alasan | keterangan | waktu | status   (laporan "game tidak bisa dibuka")
 *   Harian     : tanggal | dimainkan | kunjungan | unik                        (grafik tren di dasbor)
 *   CekLink    : gameId | judul | url | kode | hasil | keterangan | waktu      (hasil cek link otomatis)
 *   Kontributor: email | nama | sekolah | provinsi | kabkota | jenjang | status | diperbarui | wa   (profil pengaju)
 *   Testimoni  : id | nama | peran | asal | pesan | bintang | waktu | status   (tampil setelah disetujui admin)
 *   Aktivitas  : waktu | pelaku | aksi | detail                               (catatan aktivitas di dasbor)
 *  Sheet-sheet ini dibuat otomatis. Cek link berjalan tiap pagi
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
const HEADER_HARIAN = ['tanggal', 'dimainkan', 'kunjungan', 'unik', 'sumber'];
const HEADER_CEK_LINK = ['gameId', 'judul', 'url', 'kode', 'hasil', 'keterangan', 'waktu'];
const SHEET_KONTRIBUTOR = 'Kontributor';
const SHEET_TESTIMONI = 'Testimoni';
const SHEET_AKTIVITAS = 'Aktivitas';
const HEADER_KONTRIBUTOR = ['email', 'nama', 'sekolah', 'provinsi', 'kabkota', 'jenjang', 'status', 'diperbarui', 'wa'];
const HEADER_TESTIMONI = ['id', 'nama', 'peran', 'asal', 'pesan', 'bintang', 'waktu', 'status'];
const HEADER_AKTIVITAS = ['waktu', 'pelaku', 'aksi', 'detail'];
// Lokasi pengunjung (perkiraan dari alamat IP, dicari di browser pengunjung). Hanya jumlah per bulan per kota — IP tidak disimpan.
const SHEET_LOKASI = 'Lokasi';
const HEADER_LOKASI = ['bulan', 'negara', 'kode', 'wilayah', 'kota', 'kunjungan', 'unik'];
// v6: ajuan perubahan karya dari kreator (disetujui admin) + cadangan otomatis + notifikasi admin.
const SHEET_PERUBAHAN = 'Perubahan';
const HEADER_PERUBAHAN = ['id', 'gameId', 'judul', 'email', 'creator', 'ubah', 'catatan', 'waktu', 'status', 'alasan'];
const KOLOM_UBAH = { judul: 2, url: 8, thumbnail: 9, deskripsi: 10, video: 11, tujuan: 12, topik: 21 };
const LABEL_UBAH = { judul: 'Judul', url: 'Link / file karya', thumbnail: 'Gambar sampul', deskripsi: 'Deskripsi', video: 'Video tutorial', tujuan: 'Tujuan pembelajaran', topik: 'Topik' };
const NAMA_FOLDER_CADANGAN = 'Cadangan Data Yuk Main';
const MAKS_CADANGAN = 8;              // file cadangan tertua dibuang ke Sampah (bisa dipulihkan 30 hari)
const JENJANG_SEKOLAH = ['PAUD/TK', 'SD', 'MI', 'SMP', 'MTs', 'SMA', 'SMK', 'MA', 'SLB', 'Perguruan Tinggi', 'Lainnya'];
const STATUS_SEKOLAH = ['Negeri', 'Swasta'];
const PERAN_TESTIMONI = ['Guru', 'Siswa', 'Orang tua', 'Kepala sekolah', 'Lainnya'];
const MAKS_TESTIMONI_MENUNGGU = 60;
const MAKS_BARIS_AKTIVITAS = 4000;   // lebih dari ini → catatan tertua dibuang
const ZONA_WAKTU = 'Asia/Jakarta';
const VERSI_BACKEND = 6;           // dasbor memakai angka ini untuk tahu fitur mana yang sudah aktif
const NAMA_FOLDER_DRIVE = 'Galeri Portal Yuk Main';

const HEADER_GAME = ['id', 'judul', 'kategori', 'fase', 'mapel', 'creator', 'sekolah', 'url', 'thumbnail', 'deskripsi', 'video', 'tujuan', 'clicks', 'sorot', 'sembunyi', 'waktu', 'kontak', 'status', 'sumber', 'email', 'topik'];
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
  total_pengunjung: 0, pengunjung_unik: 0, urutan_sorot: '', banner: '', notif_admin: 'ya'
};
// Kunci yang boleh diubah dari panel admin (adsense_code & penghitung pengunjung sengaja tidak).
const PENGATURAN_BOLEH_UBAH = ['nama_pengembang', 'bio_pengembang', 'foto_pengembang', 'link_saweria', 'sosmed_instagram', 'sosmed_youtube', 'sosmed_portofolio',
  'pengumuman', 'wa_admin', 'qris_gambar', 'unggulan_label', 'unggulan_judul', 'unggulan_deskripsi', 'unggulan_link', 'unggulan_tombol',
  'peran_pengembang', 'hakcipta_gambar', 'hakcipta_sejak', 'hakcipta_teks', 'hakcipta_daftar', 'urutan_sorot', 'banner', 'notif_admin'];

const CACHE_KEY = 'data_publik_v2';
const CACHE_DETIK = 45;               // data publik di-cache agar cepat saat satu kelas membuka bersamaan
const MAKS_AJUAN_MENUNGGU = 80;
const MAKS_FOTO_MENUNGGU = 40;

// Aksi yang boleh tanpa sandi admin
const AKSI_PUBLIK = ['visit', 'click', 'kirim_komentar', 'ajukan', 'kirim_galeri', 'lapor', 'masuk', 'masuk_google', 'profil_saya', 'simpan_profil', 'kirim_testimoni', 'ajukan_ubah'];
// Aksi yang tidak perlu kunci spreadsheet (lama / hanya membaca / mengirim email)
const AKSI_TANPA_KUNCI = ['cek_link', 'cadangkan', 'masuk', 'masuk_google', 'profil_saya', 'kabari_email', 'email_massal', 'aktivitas'];
// Aksi yang mengubah data publik → cache dibersihkan
const AKSI_UBAH_DATA = ['add', 'update', 'delete', 'setujui', 'kirim_komentar', 'delete_komentar', 'add_galeri', 'setujui_galeri', 'delete_galeri', 'simpan_pengaturan', 'resetCounter', 'ubah_massal', 'hapus_massal', 'rapikan_data', 'atur_testimoni', 'hapus_testimoni', 'atur_perubahan'];
// Catatan Aktivitas: aksi yang dicatat → label yang tampil di dasbor (kunjungan & klik tidak dicatat agar tidak banjir)
const LABEL_AKTIVITAS = {
  ajukan: 'Ajukan karya', masuk_google: 'Login kontributor', masuk: 'Login admin', kirim_testimoni: 'Kirim testimoni', kirim_komentar: 'Kirim pesan',
  kirim_galeri: 'Kirim foto galeri', lapor: 'Lapor game bermasalah', simpan_profil: 'Ubah profil kontributor',
  add: 'Tambah karya', update: 'Ubah karya', delete: 'Hapus karya', setujui: 'Setujui ajuan', resetCounter: 'Reset hitungan main',
  ubah_massal: 'Ubah banyak karya', hapus_massal: 'Hapus banyak karya', rapikan_data: 'Rapikan nama & sekolah', sinkron_email: 'Lengkapi email kreator',
  atur_email_kreator: 'Atur email kreator', kabari_email: 'Kirim email ke pengaju', email_massal: 'Kirim email massal', laporan_selesai: 'Tandai laporan selesai',
  add_galeri: 'Tambah foto galeri', setujui_galeri: 'Setujui foto galeri', delete_galeri: 'Hapus foto galeri', delete_komentar: 'Hapus pesan',
  simpan_pengaturan: 'Simpan pengaturan', atur_testimoni: 'Atur testimoni', hapus_testimoni: 'Hapus testimoni', impor_harian: 'Impor riwayat kunjungan', cek_link: 'Cek link manual',
  ajukan_ubah: 'Ajukan perubahan karya', atur_perubahan: 'Tinjau perubahan karya', cadangkan: 'Cadangkan data'
};

const RE_TAUTAN = /(https?:\/\/|www\.|\b[\w-]+\.(com|id|net|org|co|xyz|me|io|info|biz|site|online|link|ly)\b)/i;
const RE_TELEPON = /(\+?\d[\s.-]?){9,}/;

/* ===================== GET: data publik ===================== */
function doGet(e) {
  if (e && e.parameter && e.parameter.berkas) return responJSON(ambilHtml_(e.parameter.berkas));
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

  // Testimoni: hanya yang sudah disetujui admin, terbaru dulu.
  const testimoni = ambilBaris_(ss.getSheetByName(SHEET_TESTIMONI)).filter(r => r[0] && String(r[7]) === 'tampil')
    .map(r => ({ id: String(r[0]), nama: String(r[1]), peran: String(r[2]), asal: String(r[3]), pesan: String(r[4]), bintang: Number(r[5]) || 5, waktu: Number(r[6]) || 0 }))
    .sort((a, b) => b.waktu - a.waktu).slice(0, 40);

  return { ok: true, data: games, komentar: komentar, galeri: galeri, testimoni: testimoni, settings: ambilPengaturan_(ss),
    loginGoogle: !!PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') };
}

/* ===================== POST: aksi ===================== */
function doPost(e) {
  let p;
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return responJSON({ ok: false, error: 'Format permintaan tidak valid.' }); }

  const aksi = String(p.action || '');
  if (AKSI_PUBLIK.indexOf(aksi) === -1 && !cekToken_(p.token)) return responJSON({ ok: false, error: 'unauthorized' });
  if (aksi === 'auth') return responJSON({ ok: true });

  if (AKSI_TANPA_KUNCI.indexOf(aksi) !== -1) {                // bisa makan waktu / hanya membaca → jangan tahan kunci
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const hasil = aksi === 'cek_link' ? cekSemuaLink_() : HANDLER[aksi](p, ss);
      catatAksi_(ss, aksi, p, hasil, '');
      return responJSON(hasil);
    }
    catch (err) { console.error(aksi, err); return responJSON({ ok: false, error: String(err) }); }
  }
  const handler = HANDLER[aksi];
  if (!handler) return responJSON({ ok: false, error: 'aksi tidak dikenal' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return responJSON({ ok: false, error: 'Server sedang sibuk. Coba lagi sebentar.' });
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const judulLama = LABEL_AKTIVITAS[aksi] && p.gameId ? judulGame_(ss, p.gameId) : '';   // judul dicatat sebelum barisnya hilang
    const hasil = handler(p, ss) || { ok: false };
    if (hasil.ok && AKSI_UBAH_DATA.indexOf(aksi) !== -1) hapusCache_();
    catatAksi_(ss, aksi, p, hasil, judulLama);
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
    if (p.lokasi) { try { catatLokasi_(ss, p.lokasi, p.unik === true); } catch (err) { console.error('lokasi', err); } }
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
    let email = '';
    if (PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID')) {   // login Google aktif → ajuan wajib dari akun yang masuk
      const s = bacaSesi_(p.sesi);
      if (!s || !s.email) return { ok: false, error: 'Silakan masuk dengan akun Google dulu.', perluLogin: true };
      email = s.email;
    }
    if (!batasLaju_('ajukan', 20, 3600)) return { ok: false, error: 'Terlalu banyak pengajuan. Coba lagi nanti.' };
    const sh = sheetGame_(ss), semua = ambilBaris_(sh);
    const menunggu = semua.filter(r => String(r[17]) === 'menunggu').length;
    if (menunggu >= MAKS_AJUAN_MENUNGGU) return { ok: false, error: 'Antrean peninjauan sedang penuh. Coba lagi nanti.' };

    // Nama mengikuti karya sebelumnya dari akun yang sama (cegah nama dobel); sekolah ditulis rapi & disamakan dengan ejaan yang sudah ada.
    const prof = email ? profilDariBaris_(semua, email) : {};
    const judul = bersih_(g.judul, 80), creator = prof.creator || rapikanNama(bersih_(g.creator, 60)), kontak = bersih_(g.kontak, 80) || (email ? bacaProfil_(ss, email).wa || '' : '');
    if (!bersih_(g.tujuan, 600)) return { ok: false, error: 'Tujuan pembelajaran wajib diisi.' };
    if (!String(g.thumbnail || '').trim()) return { ok: false, error: 'Gambar sampul wajib diisi (link https atau unggah file).' };
    let url = urlAman_(g.url);
    if (g.berkasHtml && judul) {                                 // karya berupa satu file HTML → disimpan di Drive, dimainkan lewat yukmain.id/main/?f=…
      url = simpanHtmlDrive_(g.berkasHtml, judul);
      if (!url) return { ok: false, error: 'File HTML tidak valid atau lebih dari 3 MB.' };
    }
    const sekolah = cocokkanSekolah_(semua, rapikanSekolah(bersih_(g.sekolah, 80)));
    if (!judul || !creator || !url || (!kontak && !email)) return { ok: false, error: email ? 'Judul, nama pembuat, dan link game wajib diisi dengan benar.' : 'Judul, nama pembuat, kontak, dan link game wajib diisi dengan benar.' };

    const thumb = sampulAdmin_(g.thumbnail);                  // wajib (v5); unggahan disimpan ke Drive
    if (!thumb) return { ok: false, error: 'Gambar sampul tidak valid atau terlalu besar.' };

    const id = 'gm-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    // Nomor HP disimpan sebagai teks berawalan "WA " agar Sheets tidak membuang angka 0 di depan.
    const kontakSimpan = !kontak ? email : /^[+\d][\d\s.-]{6,}$/.test(kontak) ? 'WA ' + kontak : kontak;
    pastikanKolomEmail_(sh);
    sh.appendRow([id, judul, kategoriAman_(g.kategori), bersih_(g.fase, 20) || 'Umum', bersih_(g.mapel, 40) || 'Umum', creator, sekolah,
      url, thumb, bersih_(g.deskripsi, 600), urlAman_(g.video), bersih_(g.tujuan, 600), 0, false, true, Date.now(), kontakSimpan, 'menunggu', 'kontributor', email, bersih_(g.topik, 80)].map(amanSel_));
    simpanProfil_(ss, email || kontakSimpan, { nama: creator, sekolah: sekolah, provinsi: g.provinsi, kabkota: g.kabkota, jenjang: g.jenjang, status: g.statusSekolah });
    kabariAdmin_(ss, 'Karya baru menunggu ditinjau: ' + judul,
      'Ada karya baru yang menunggu peninjauan.\n\nJudul: ' + judul + '\nPembuat: ' + creator + (sekolah ? ' (' + sekolah + ')' : '') +
      '\nJenis: ' + kategoriAman_(g.kategori) + ' · ' + (bersih_(g.fase, 20) || 'Umum') + ' · ' + (bersih_(g.mapel, 40) || 'Umum') + '\nLink: ' + url);
    return { ok: true, id: id, creator: creator, sekolah: sekolah, judul: judul };
  },

  /* ---------- MASUK (admin & kontributor) ---------- */
  // Admin: nama pengguna + sandi → sesi bertanda tangan (sandi tidak disimpan di perangkat).
  masuk: function (p) {
    const c = CacheService.getScriptCache(), gagal = Number(c.get('gagal_login') || 0);
    if (gagal >= 10) return { ok: false, error: 'Terlalu banyak percobaan salah. Tunggu 15 menit.' };
    const props = PropertiesService.getScriptProperties(), sandi = props.getProperty('ADMIN_TOKEN') || '';
    const user = String(props.getProperty('ADMIN_USER') || 'admin').trim().toLowerCase();
    if (!sandi || String(p.sandi || '') !== sandi || String(p.user || '').trim().toLowerCase() !== user) {
      c.put('gagal_login', String(gagal + 1), 900);
      return { ok: false, error: 'Nama pengguna atau kata sandi salah.' };
    }
    c.remove('gagal_login');
    return { ok: true, peran: 'admin', sesi: buatSesi_({ peran: 'admin', cara: 'sandi' }, p.ingat ? 720 : 12), nama: user };
  },

  // Login Google: token dari tombol "Sign in with Google" diperiksa ke server Google.
  masuk_google: function (p, ss) {
    const u = verifikasiGoogle_(p.credential);
    if (u.error) return { ok: false, error: u.error };
    if (p.untuk === 'admin') {
      if (!emailAdmin_(u.email)) return { ok: false, error: 'Akun ' + u.email + ' tidak terdaftar sebagai admin.' };
      return { ok: true, peran: 'admin', sesi: buatSesi_({ peran: 'admin', cara: 'google', email: u.email }, p.ingat ? 720 : 12), nama: u.nama || u.email, email: u.email };
    }
    const prof = profilDariBaris_(ambilBaris_(sheetGame_(ss)), u.email), w = bacaProfil_(ss, u.email);
    return Object.assign({ ok: true, peran: 'kontributor', sesi: buatSesi_({ peran: 'kontributor', email: u.email }, 720), email: u.email, foto: u.foto,
      nama: prof.creator || w.nama || rapikanNama(u.nama), terkunci: !!prof.creator, sekolah: prof.sekolah || w.sekolah, karya: prof.karya }, wilayahProfil_(w));
  },

  profil_saya: function (p, ss) {
    const s = bacaSesi_(p.sesi);
    if (!s || !s.email) return { ok: false, error: 'Sesi berakhir. Silakan masuk lagi.', perluLogin: true };
    const prof = profilDariBaris_(ambilBaris_(sheetGame_(ss)), s.email), w = bacaProfil_(ss, s.email);
    const ubah = {};
    ambilBaris_(ss.getSheetByName(SHEET_PERUBAHAN)).forEach(r => { if (String(r[3]).toLowerCase() === s.email && r[0]) ubah[String(r[1])] = { status: String(r[8]), waktu: Number(r[7]) || 0, alasan: String(r[9] || '') }; });
    prof.karya.forEach(k => { if (ubah[k.id]) k.perubahan = ubah[k.id]; });
    return Object.assign({ ok: true, email: s.email, nama: prof.creator || w.nama, terkunci: !!prof.creator, sekolah: prof.sekolah || w.sekolah, karya: prof.karya }, wilayahProfil_(w));
  },

  // Kontributor memperbarui profil sekolahnya (provinsi, kab/kota, jenjang, status) tanpa mengajukan karya.
  simpan_profil: function (p, ss) {
    const s = bacaSesi_(p.sesi);
    if (!s || !s.email) return { ok: false, error: 'Sesi berakhir. Silakan masuk lagi.', perluLogin: true };
    if (!batasLaju_('profil', 60, 3600)) return { ok: false, error: 'Terlalu sering. Coba lagi nanti.' };
    const d = p.profil || {}, prof = profilDariBaris_(ambilBaris_(sheetGame_(ss)), s.email);
    const sekolah = prof.sekolah || rapikanSekolah(bersih_(d.sekolah, 80));
    const nama = prof.creator || rapikanNama(bersih_(d.nama, 60));
    if (!nama || !sekolah || !d.provinsi || !d.kabkota || JENJANG_SEKOLAH.indexOf(String(d.jenjang)) === -1 || STATUS_SEKOLAH.indexOf(String(d.statusSekolah)) === -1)
      return { ok: false, error: 'Lengkapi nama, sekolah, provinsi, kabupaten/kota, jenjang, dan status sekolah.' };
    simpanProfil_(ss, s.email, { nama: nama, sekolah: cocokkanSekolah_(ambilBaris_(sheetGame_(ss)), sekolah), provinsi: d.provinsi, kabkota: d.kabkota, jenjang: d.jenjang, status: d.statusSekolah, wa: d.wa });
    const w = bacaProfil_(ss, s.email);
    return Object.assign({ ok: true, nama: w.nama, sekolah: w.sekolah, terkunci: !!prof.creator }, wilayahProfil_(w));
  },

  // Kreator mengajukan perubahan karyanya sendiri. Tidak langsung diterapkan: admin meninjau di dasbor (Ajuan).
  ajukan_ubah: function (p, ss) {
    const s = bacaSesi_(p.sesi);
    if (!s || !s.email) return { ok: false, error: 'Sesi berakhir. Silakan masuk lagi.', perluLogin: true };
    if (!batasLaju_('ubah', 30, 3600)) return { ok: false, error: 'Terlalu banyak ajuan perubahan. Coba lagi nanti.' };
    const sh = sheetGame_(ss), r = barisId_(sh, p.gameId);
    if (!r) return { ok: false, error: 'Karya tidak ditemukan.' };
    const b = sh.getRange(r, 1, 1, Math.max(21, sh.getLastColumn())).getValues()[0];
    if (emailBaris_(b) !== s.email) return { ok: false, error: 'Karya ini tidak terhubung dengan akun Anda. Hubungi admin.' };
    const u = p.ubah || {}, ubah = {}, baru = {};
    const teks = (k, maks, wajib, nama) => {
      if (!(k in u)) return '';
      const v = bersih_(u[k], maks);
      if (wajib && !v) return nama + ' tidak boleh kosong.';
      if (v !== String(b[KOLOM_UBAH[k] - 1] || '').trim()) ubah[k] = v;
      return '';
    };
    const salah = teks('judul', 80, true, 'Judul') || teks('topik', 80, false) || teks('tujuan', 600, true, 'Tujuan pembelajaran') || teks('deskripsi', 600, false);
    if (salah) return { ok: false, error: salah };
    if ('video' in u) {
      const v = String(u.video || '').trim() ? urlAman_(u.video) : '';
      if (String(u.video || '').trim() && !v) return { ok: false, error: 'Link video harus diawali https://' };
      if (v !== String(b[10] || '').trim()) ubah.video = v;
    }
    if (u.url && !u.berkasHtml) {
      const v = urlAman_(u.url);
      if (!v) return { ok: false, error: 'Link karya harus diawali https://' };
      if (v !== String(b[7] || '').trim()) ubah.url = v;
    }
    if (u.thumbnail && String(u.thumbnail).indexOf('data:image') !== 0) {
      const v = urlAman_(u.thumbnail);
      if (!v) return { ok: false, error: 'Link gambar sampul harus diawali https://' };
      if (v !== String(b[8] || '').trim()) ubah.thumbnail = v;
    }
    if (!Object.keys(ubah).length && !u.berkasHtml && String(u.thumbnail || '').indexOf('data:image') !== 0) return { ok: false, error: 'Belum ada yang diubah.' };
    // File baru disimpan terakhir, setelah semua isian lolos (supaya tidak ada file yatim di Drive).
    if (String(u.thumbnail || '').indexOf('data:image') === 0) {
      const v = simpanFotoDrive_(u.thumbnail);
      if (!v) return { ok: false, error: 'Gambar sampul tidak valid atau terlalu besar.' };
      ubah.thumbnail = v; baru.thumbnail = true;
    }
    if (u.berkasHtml) {
      const v = simpanHtmlDrive_(u.berkasHtml, ubah.judul || b[1]);
      if (!v) { if (baru.thumbnail) hapusFileDrive_(ubah.thumbnail); return { ok: false, error: 'File HTML tidak valid atau lebih dari 3 MB.' }; }
      ubah.url = v; baru.url = true;
    }
    const pr = sheetPerubahan_(ss), rows = ambilBaris_(pr);
    for (let i = rows.length - 1; i >= 0; i--) {             // satu ajuan aktif per karya: yang lama diganti
      if (String(rows[i][1]) === String(b[0]) && String(rows[i][8]) === 'menunggu') { buangBerkasUbah_(rows[i][5]); pr.deleteRow(i + 2); }
    }
    const id = 'ub-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    const bagian = Object.keys(ubah).map(k => LABEL_UBAH[k] || k);
    pr.appendRow([id, String(b[0]), String(b[1]), s.email, String(b[5]), JSON.stringify(Object.assign({}, ubah, { _baru: baru })), bersih_(p.catatan, 300), Date.now(), 'menunggu', ''].map(amanSel_));
    kabariAdmin_(ss, 'Ajuan perubahan karya: ' + b[1], String(b[5]) + ' mengajukan perubahan untuk karya "' + b[1] + '".\n\nYang diubah: ' + bagian.join(', ') +
      (bersih_(p.catatan, 300) ? '\nCatatan: ' + bersih_(p.catatan, 300) : ''));
    return { ok: true, id: id, judul: String(b[1]), bagian: bagian, email: s.email };
  },

  kirim_testimoni: function (p, ss) {
    const t = p.testimoni || {};
    if (t.website) return { ok: true };                       // honeypot
    const nama = rapikanNama(bersih_(t.nama, 40)) || bersih_(t.nama, 40), pesan = bersih_(t.pesan, 400), asal = bersih_(t.asal, 80);
    const peran = PERAN_TESTIMONI.indexOf(String(t.peran)) !== -1 ? String(t.peran) : 'Lainnya';
    const bintang = Math.min(5, Math.max(1, Math.round(Number(t.bintang) || 5)));
    if (!nama || pesan.length < 10) return { ok: false, error: 'Nama wajib diisi dan testimoni minimal 10 huruf.' };
    if ([nama, pesan, asal].some(x => RE_TAUTAN.test(x) || RE_TELEPON.test(x))) return { ok: false, error: 'Demi keamanan, testimoni tidak boleh berisi tautan atau nomor telepon.' };
    if (!batasLaju_('testimoni', 15, 3600)) return { ok: false, error: 'Terlalu banyak testimoni masuk. Coba lagi nanti.' };
    const sh = sheetTestimoni_(ss);
    if (ambilBaris_(sh).filter(r => String(r[7]) === 'menunggu').length >= MAKS_TESTIMONI_MENUNGGU) return { ok: false, error: 'Antrean testimoni sedang penuh. Coba lagi nanti.' };
    sh.appendRow(['ts-' + Date.now().toString(36), nama, peran, asal, pesan, bintang, Date.now(), 'menunggu'].map(amanSel_));
    return { ok: true, nama: nama };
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
    // Riwayat harian (maks. ±1 tahun). Baris hasil impor boleh kosong → null (bukan 0) agar grafik tidak menggambar angka palsu.
    const angka = (v, impor) => impor && (v === '' || v === null) ? null : Number(v) || 0;
    const harian = ambilBaris_(sheetHarian_(ss)).slice(-400).map(r => {
      const impor = String(r[4] || '') === 'impor';
      return { tanggal: teksTanggal_(r[0]), dimainkan: angka(r[1], impor), kunjungan: angka(r[2], impor), unik: angka(r[3], impor), impor: impor };
    });
    const ceklink = ambilBaris_(sheetCekLink_(ss)).filter(r => r[0])
      .map(r => ({ gameId: String(r[0]), judul: String(r[1]), url: String(r[2]), kode: Number(r[3]) || 0, hasil: String(r[4]), keterangan: String(r[5]), waktu: Number(r[6]) || 0 }));
    const kontributor = ambilBaris_(ss.getSheetByName(SHEET_KONTRIBUTOR)).filter(r => r[0])
      .map(r => ({ kunci: String(r[0]).toLowerCase(), nama: String(r[1]), sekolah: String(r[2]), provinsi: String(r[3]), kabkota: String(r[4]), jenjang: String(r[5]), status: String(r[6]), waktu: Number(r[7]) || 0 }));
    const testimoni = ambilBaris_(ss.getSheetByName(SHEET_TESTIMONI)).filter(r => r[0])
      .map(r => ({ id: String(r[0]), nama: String(r[1]), peran: String(r[2]), asal: String(r[3]), pesan: String(r[4]), bintang: Number(r[5]) || 5, waktu: Number(r[6]) || 0, status: String(r[7] || 'menunggu') }));
    const lokasi = ambilBaris_(ss.getSheetByName(SHEET_LOKASI)).slice(-6000).filter(r => r[0])
      .map(r => ({ bulan: String(r[0]).slice(0, 7), negara: String(r[1]), kode: String(r[2]), wilayah: String(r[3]), kota: String(r[4]), n: Number(r[5]) || 0, unik: Number(r[6]) || 0 }));
    const batasUbah = Date.now() - 60 * 864e5;
    const perubahan = ambilBaris_(ss.getSheetByName(SHEET_PERUBAHAN)).filter(r => r[0] && (String(r[8]) === 'menunggu' || Number(r[7]) > batasUbah)).map(r => {
      let u = {}; try { u = JSON.parse(String(r[5] || '{}')); } catch (e) {}
      delete u._baru;
      return { id: String(r[0]), gameId: String(r[1]), judul: String(r[2]), email: String(r[3]), creator: String(r[4]), ubah: u, catatan: String(r[6] || ''), waktu: Number(r[7]) || 0, status: String(r[8]), alasan: String(r[9] || '') };
    });
    let cadangan = null; try { cadangan = JSON.parse(PropertiesService.getScriptProperties().getProperty('CADANGAN_TERAKHIR') || 'null'); } catch (e) {}
    let kuota = -1; try { kuota = MailApp.getRemainingDailyQuota(); } catch (e) {}
    return { ok: true, versi: VERSI_BACKEND, lokasi: lokasi, perubahan: perubahan, cadangan: cadangan, data: ambilBaris_(sheetGame_(ss)).map(r => barisKeGame_(r, true)).filter(g => g.id), laporan: laporan, harian: harian, ceklink: ceklink,
      kontributor: kontributor, testimoni: testimoni,
      googleAktif: !!PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID'), kuotaEmail: kuota };
  },

  // Catatan Aktivitas (terbaru dulu). Hanya dibaca → tanpa kunci.
  aktivitas: function (p, ss) {
    const sh = ss.getSheetByName(SHEET_AKTIVITAS);
    if (!sh || sh.getLastRow() < 2) return { ok: true, data: [] };
    const n = Math.min(sh.getLastRow() - 1, Math.max(50, Math.min(2000, Number(p.batas) || 1000)));
    const data = sh.getRange(sh.getLastRow() - n + 1, 1, n, 4).getValues().reverse()
      .map(r => ({ waktu: Number(r[0]) || 0, pelaku: String(r[1]), aksi: String(r[2]), detail: String(r[3]) }));
    return { ok: true, data: data };
  },

  /* ---------- ADMIN: PERUBAHAN KARYA & CADANGAN ---------- */
  atur_perubahan: function (p, ss) {
    const pr = sheetPerubahan_(ss), r = barisId_(pr, p.perubahanId);
    if (!r) return { ok: false, error: 'Ajuan perubahan tidak ditemukan.' };
    const b = pr.getRange(r, 1, 1, HEADER_PERUBAHAN.length).getValues()[0];
    if (String(b[8]) !== 'menunggu') return { ok: false, error: 'Ajuan ini sudah diproses.' };
    let ubah = {}; try { ubah = JSON.parse(String(b[5] || '{}')); } catch (e) {}
    delete ubah._baru;
    const alasan = bersih_(p.alasan, 300);
    let status = 'ditolak';
    if (p.setujui) {
      const sh = sheetGame_(ss), rg = barisId_(sh, b[1]);
      if (!rg) return { ok: false, error: 'Karyanya sudah tidak ada.' };
      pastikanKolomEmail_(sh);
      Object.keys(ubah).forEach(k => {
        const kol = KOLOM_UBAH[k]; if (!kol) return;
        const lama = String(sh.getRange(rg, kol).getValue() || '');
        if (lama === String(ubah[k])) return;
        if (k === 'thumbnail') hapusFileDrive_(lama);           // sampul unggahan lama dibuang
        if (k === 'url') hapusHtml_(lama);                      // file HTML lama dibuang
        sh.getRange(rg, kol).setValue(amanSel_(String(ubah[k])));
      });
      status = 'disetujui';
    } else buangBerkasUbah_(b[5]);
    pr.getRange(r, 9, 1, 2).setValues([[status, amanSel_(alasan)]]);
    let emailTerkirim = false;
    const ke = String(b[3] || '');
    if (RE_EMAIL.test(ke)) {
      const portal = (PropertiesService.getScriptProperties().getProperty('PORTAL_URL') || 'https://yukmain.id/').replace(/\/?$/, '/');
      try {
        kirimEmail_(ke, (status === 'disetujui' ? 'Perubahan karya disetujui: ' : 'Perubahan karya belum bisa diterapkan: ') + b[2],
          'Halo ' + b[4] + ',\n\n' + (status === 'disetujui'
            ? 'Perubahan yang Anda ajukan untuk karya "' + b[2] + '" sudah kami terapkan.'
            : 'Mohon maaf, perubahan yang Anda ajukan untuk karya "' + b[2] + '" belum bisa kami terapkan.' + (alasan ? '\n\nAlasan: ' + alasan : '')) +
          '\n\nLihat karya Anda di: ' + portal + 'akun/\n\nSalam,\nTim Yuk Main');
        emailTerkirim = true;
      } catch (e) { console.error('email perubahan', e); }
    }
    return { ok: true, status: status, judul: String(b[2]), emailTerkirim: emailTerkirim };
  },

  cadangkan: function () { return cadangkanData_(); },

  /* ---------- ADMIN: TESTIMONI ---------- */
  atur_testimoni: function (p, ss) {
    const sh = sheetTestimoni_(ss), r = barisId_(sh, p.testimoniId);
    if (!r) return { ok: false, error: 'testimoni tidak ditemukan' };
    const status = p.status === 'tampil' ? 'tampil' : 'menunggu';
    sh.getRange(r, 8).setValue(status);
    return { ok: true, status: status, nama: String(sh.getRange(r, 2).getValue()) };
  },

  hapus_testimoni: function (p, ss) {
    const sh = sheetTestimoni_(ss), r = barisId_(sh, p.testimoniId);
    if (!r) return { ok: false, error: 'testimoni tidak ditemukan' };
    const nama = String(sh.getRange(r, 2).getValue());
    sh.deleteRow(r);
    return { ok: true, nama: nama };
  },

  /* ---------- ADMIN: RIWAYAT KUNJUNGAN LAMA ---------- */
  // baris: [{tanggal:'yyyy-MM-dd', kunjungan, unik, dimainkan}] (angka boleh null). Hanya tanggal SEBELUM catatan server
  // pertama yang diterima, jadi angka hitungan server tidak pernah tertimpa. Impor ulang mengganti hasil impor sebelumnya.
  impor_harian: function (p, ss) {
    const sh = sheetHarian_(ss);
    if (String(sh.getRange(1, 5).getValue()).trim() === '') sh.getRange(1, 5).setValue('sumber');
    const semua = ambilBaris_(sh).map(r => [teksTanggal_(r[0]), r[1], r[2], r[3], String(r[4] || '')]);
    const server = semua.filter(r => r[4] !== 'impor' && /^\d{4}-\d{2}-\d{2}$/.test(r[0]));
    const batas = server.length ? server.map(r => r[0]).sort()[0] : tanggalIni_();
    const nilai = v => v === null || v === undefined || v === '' || !isFinite(Number(v)) || Number(v) < 0 ? '' : Math.round(Number(v));
    const peta = {};
    [].concat(p.baris || []).slice(0, 2000).forEach(b => {
      const t = String(b && b.tanggal || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || t >= batas) return;
      const x = [nilai(b.dimainkan), nilai(b.kunjungan), nilai(b.unik)];
      if (x.every(v => v === '')) return;
      peta[t] = x;
    });
    const impor = Object.keys(peta).sort().map(t => ["'" + t, peta[t][0], peta[t][1], peta[t][2], 'impor']);
    const sisa = semua.filter(r => r[4] !== 'impor').map(r => ["'" + r[0], r[1], r[2], r[3], r[4]]);
    const baru = impor.concat(sisa);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(5, sh.getLastColumn())).clearContent();
    if (baru.length) sh.getRange(2, 1, baru.length, 5).setValues(baru);
    return { ok: true, jumlah: impor.length, sebelum: batas };
  },

  /* ---------- ADMIN: KREATOR, SEKOLAH & EMAIL ---------- */
  // Ganti ejaan nama/sekolah sekaligus. ganti: [{kolom:'creator'|'sekolah', dari, ke, creator?}]; dari '' = sel kosong / "-".
  rapikan_data: function (p, ss) {
    const sh = sheetGame_(ss), n = sh.getLastRow() - 1;
    if (n < 1) return { ok: true, jumlah: 0 };
    const rng = sh.getRange(2, 6, n, 2), v = rng.getValues();  // F creator, G sekolah
    const kosong = s => /^[-–—.\s]*$/.test(String(s));
    const daftar = [].concat(p.ganti || []).slice(0, 500).sort((a, b) => (a.kolom === 'sekolah' ? 0 : 1) - (b.kolom === 'sekolah' ? 0 : 1));
    let jumlah = 0;
    daftar.forEach(gt => {
      const i = gt.kolom === 'sekolah' ? 1 : gt.kolom === 'creator' ? 0 : -1;
      if (i < 0) return;
      const dari = String(gt.dari === undefined || gt.dari === null ? '' : gt.dari).trim(), ke = bersih_(gt.ke, i ? 80 : 60);
      const siapa = gt.creator === undefined || gt.creator === null ? null : String(gt.creator).trim();
      if (!ke) return;
      v.forEach(row => {
        const cocok = dari === '' ? kosong(row[i]) : String(row[i]).trim() === dari;
        if (cocok && (siapa === null || String(row[0]).trim() === siapa) && String(row[i]) !== ke) { row[i] = ke; jumlah++; }
      });
    });
    if (jumlah) rng.setValues(v.map(r => r.map(amanSel_)));
    return { ok: true, jumlah: jumlah };
  },

  // Isi kolom email (T) dari kontak berupa email, lalu ke semua karya kreator yang sama.
  sinkron_email: function (p, ss) {
    const sh = sheetGame_(ss), rows = ambilBaris_(sh);
    if (!rows.length) return { ok: true, diisi: 0, kreator: 0 };
    pastikanKolomEmail_(sh);
    const emailOrang = {};
    rows.forEach(r => { const e = emailBaris_(r), k = kunciOrang(r[5]); if (e && k && !emailOrang[k]) emailOrang[k] = e; });
    let n = 0;
    const kolom = rows.map(r => {
      const ada = String(r[19] || '').trim();
      if (RE_EMAIL.test(ada)) return [ada.toLowerCase()];
      const e = emailBaris_(r) || emailOrang[kunciOrang(r[5])] || '';
      if (e) n++;
      return [e];
    });
    sh.getRange(2, 20, kolom.length, 1).setValues(kolom);
    return { ok: true, diisi: n, kreator: Object.keys(emailOrang).length };
  },

  // Pasang / ganti email satu kreator di semua karyanya (untuk kreator lama yang dulu mengisi WhatsApp).
  atur_email_kreator: function (p, ss) {
    const e = String(p.email || '').trim().toLowerCase(), k = kunciOrang(p.creator);
    if (e && !RE_EMAIL.test(e)) return { ok: false, error: 'Alamat email tidak valid.' };
    if (!k) return { ok: false, error: 'Nama kreator kosong.' };
    const sh = sheetGame_(ss), rows = ambilBaris_(sh);
    pastikanKolomEmail_(sh);
    let n = 0;
    const kolom = rows.map(r => { if (kunciOrang(r[5]) === k) { n++; return [e]; } return [String(r[19] || '')]; });
    if (rows.length) sh.getRange(2, 20, kolom.length, 1).setValues(kolom);
    return { ok: true, jumlah: n };
  },

  // Kabari satu pengaju lewat email (teks bisa diubah admin).
  kabari_email: function (p, ss) {
    const sh = sheetGame_(ss), r = barisId_(sh, p.gameId);
    if (!r) return { ok: false, error: 'game tidak ditemukan' };
    const ke = emailBaris_(sh.getRange(r, 1, 1, sh.getLastColumn()).getValues()[0]);
    if (!ke) return { ok: false, error: 'Pengaju tidak punya alamat email.' };
    const subjek = bersih_(p.subjek, 150), isi = String(p.isi || '').slice(0, 5000);
    if (!subjek || !isi.trim()) return { ok: false, error: 'Subjek dan isi email wajib diisi.' };
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: 'Kuota email hari ini habis. Coba besok.' };
    kirimEmail_(ke, subjek, isi);
    return { ok: true, ke: ke, sisaKuota: MailApp.getRemainingDailyQuota() };
  },

  // Email massal ke kreator (hanya alamat yang memang tercatat di spreadsheet). {nama} {email} {jumlah} {portal} diganti otomatis.
  email_massal: function (p, ss) {
    const subjek = bersih_(p.subjek, 150), isi = String(p.isi || '').slice(0, 5000);
    if (!subjek || !isi.trim()) return { ok: false, error: 'Subjek dan isi email wajib diisi.' };
    const peta = petaEmailKreator_(ambilBaris_(sheetGame_(ss)));
    const minta = [].concat(p.kepada || []).map(e => String(e).trim().toLowerCase()).filter(e => peta[e]);
    const unik = minta.filter((e, i) => minta.indexOf(e) === i).slice(0, 400);
    let kuota = MailApp.getRemainingDailyQuota(), terkirim = 0;
    const gagal = [], mulai = Date.now();
    unik.forEach(e => {
      if (kuota < 1 || Date.now() - mulai > 280000) { gagal.push(e); return; }        // kuota habis / hampir batas waktu 6 menit
      try { kirimEmail_(e, isiTemplate_(subjek, peta[e], e), isiTemplate_(isi, peta[e], e)); terkirim++; kuota--; } catch (er) { gagal.push(e); }
    });
    return { ok: true, terkirim: terkirim, gagal: gagal, sisaKuota: MailApp.getRemainingDailyQuota() };
  },

  // Unggah gambar (banner, dll.) ke folder Drive portal → URL publik.
  unggah_gambar: function (p) {
    const url = simpanFotoDrive_(p.gambar);
    return url ? { ok: true, url: url } : { ok: false, error: 'Gambar tidak valid atau terlalu besar.' };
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
    baris.forEach(r => { hapusFileDrive_(sh.getRange(r, 9).getValue()); hapusHtml_(sh.getRange(r, 8).getValue()); sh.deleteRow(r); });
    return { ok: true, jumlah: baris.length };
  },

  add: function (p, ss) {
    const g = p.game || {}, sh = sheetGame_(ss);
    const thumb = sampulAdmin_(g.thumbnail);
    if (thumb === null) return { ok: false, error: 'Gambar sampul tidak valid atau terlalu besar.' };
    const id = /^gm-[\w-]{1,30}$/.test(String(g.id)) && !barisId_(sh, g.id) ? String(g.id) : 'gm-' + Date.now().toString(36);
    sh.appendRow([id, g.judul, kategoriAman_(g.kategori), g.fase || 'Umum', g.mapel || 'Umum', g.creator, g.sekolah || '', g.url, thumb,
      g.deskripsi || '', g.video || '', g.tujuan || '', 0, !!g.sorot, !!g.sembunyi, Number(g.waktu) || Date.now(), '', '',
      g.sumber === 'kontributor' ? 'kontributor' : 'kurator', '', bersih_(g.topik, 80)].map(amanSel_));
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
    if ('topik' in g) { pastikanKolomEmail_(sh); sh.getRange(r, 21).setValue(amanSel_(bersih_(g.topik, 80))); }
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
    hapusHtml_(sh.getRange(r, 8).getValue());                 // begitu juga file HTML unggahan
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
      sh.getRange(r, 2).setValue(amanSel_(bersih_(data[k], k === 'pengumuman' ? 300 : k === 'urutan_sorot' ? 3000 : k === 'banner' ? 8000 : 400)));
    });
    return { ok: true };
  }
};

/* ===================== SETUP (jalankan sekali) ===================== */
function setupAwal() {
  // Google kini memakai centang per izin. Paksa SEMUA izin disetujui (Spreadsheet, kirim email,
  // akses internet untuk login Google & cek link, pemicu), kalau tidak sebagian fitur gagal diam-diam.
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);     // kalau ada izin yang belum dicentang, Google menampilkan lagi layar izin
  UrlFetchApp.fetch('https://www.googleapis.com/generate_204', { muteHttpExceptions: true });   // pastikan akses internet benar-benar aktif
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
  [sheetLaporan_(ss), sheetHarian_(ss), sheetCekLink_(ss), sheetKontributor_(ss), sheetTestimoni_(ss), sheetAktivitas_(ss), sheetLokasi_(ss), sheetPerubahan_(ss)].forEach(sh => sh.setFrozenRows(1));
  const har = sheetHarian_(ss);
  if (String(har.getRange(1, 5).getValue()).trim() === '') har.getRange(1, 5).setValue('sumber');
  hapusCache_();
  pasangPemicuCekLink_();
  pasangPemicuCadangan_();

  const props = PropertiesService.getScriptProperties();
  const games = ambilBaris_(g).filter(r => r[0]);
  console.log('✅ Setup selesai. Jumlah game: ' + games.length + ' (menunggu ditinjau: ' + games.filter(r => String(r[17]) === 'menunggu').length + ')');
  if (!props.getProperty('ADMIN_TOKEN')) console.warn('⚠️ ADMIN_TOKEN belum diatur. Project Settings > Script Properties > Add: ADMIN_TOKEN');
  if (!props.getProperty('PORTAL_URL')) console.warn('ℹ️ PORTAL_URL belum diatur (dipakai untuk link di email notifikasi).');
  pastikanKolomEmail_(g);
  if (!props.getProperty('GOOGLE_CLIENT_ID')) console.warn('ℹ️ GOOGLE_CLIENT_ID belum diatur → login Google mati; ajuan karya tetap tanpa login.');
  try { console.log('📧 Sisa kuota email hari ini: ' + MailApp.getRemainingDailyQuota() + ' | Admin Google: ' + (props.getProperty('ADMIN_EMAILS') || Session.getEffectiveUser().getEmail())); } catch (e) {}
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
function sheetKontributor_(ss) { return siapkanSheet_(ss, SHEET_KONTRIBUTOR, HEADER_KONTRIBUTOR); }
function sheetTestimoni_(ss) { return siapkanSheet_(ss, SHEET_TESTIMONI, HEADER_TESTIMONI); }
function sheetAktivitas_(ss) { return siapkanSheet_(ss, SHEET_AKTIVITAS, HEADER_AKTIVITAS); }
function sheetLokasi_(ss) { return siapkanSheet_(ss, SHEET_LOKASI, HEADER_LOKASI); }
function sheetPerubahan_(ss) { return siapkanSheet_(ss, SHEET_PERUBAHAN, HEADER_PERUBAHAN); }
/** File yang dibuat khusus untuk sebuah ajuan perubahan (sampul / HTML baru) dibuang bila ajuan ditolak atau diganti. */
function buangBerkasUbah_(json) {
  let u = {}; try { u = JSON.parse(String(json || '{}')); } catch (e) { return; }
  const baru = u._baru || {};
  if (baru.thumbnail) hapusFileDrive_(u.thumbnail);
  if (baru.url) hapusHtml_(u.url);
}
/** Email ke admin (ADMIN_EMAILS pertama, atau pemilik skrip). Bisa dimatikan di dasbor: Pengaturan → notif_admin. */
function kabariAdmin_(ss, subjek, isi) {
  try {
    if (String(ambilPengaturan_(ss).notif_admin || 'ya') === 'tidak') return;
    const props = PropertiesService.getScriptProperties();
    let ke = String(props.getProperty('ADMIN_EMAILS') || '').split(/[,;\s]+/).filter(x => RE_EMAIL.test(x))[0] || '';
    if (!ke) ke = Session.getEffectiveUser().getEmail();
    if (!ke) return;
    const portal = (props.getProperty('PORTAL_URL') || 'https://yukmain.id/').replace(/\/?$/, '/');
    kirimEmail_(ke, subjek, isi + '\n\nTinjau di dasbor: ' + portal + 'admin/#ajuan');
  } catch (e) { console.error('kabariAdmin', e); }
}
/** Tambah 1 kunjungan pada baris (bulan ini, negara, wilayah, kota); baris baru bila belum ada. */
function catatLokasi_(ss, l, unik) {
  const kode = String(l.kode || '').trim().toUpperCase(); if (!/^[A-Z]{2}$/.test(kode)) return;
  const negara = bersih_(l.negara, 60) || kode, wilayah = bersih_(l.wilayah, 80), kota = bersih_(l.kota, 80);
  const bulan = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM');
  const sh = sheetLokasi_(ss), n = sh.getLastRow() - 1;
  if (n > 0) {
    const v = sh.getRange(2, 1, n, 5).getDisplayValues();
    for (let i = v.length - 1; i >= 0; i--) {                 // baris bulan ini ada di bagian bawah
      const r = v[i];
      if (r[0] < bulan) break;
      if (r[0] === bulan && r[2].toUpperCase() === kode && r[3] === wilayah && r[4] === kota) {
        const sel = sh.getRange(i + 2, 6, 1, 2), x = sel.getValues()[0];
        sel.setValues([[(Number(x[0]) || 0) + 1, (Number(x[1]) || 0) + (unik ? 1 : 0)]]);
        return;
      }
    }
  }
  const baris = sh.getLastRow() + 1;
  sh.getRange(baris, 1, 1, 7).setNumberFormats([['@', '@', '@', '@', '@', '0', '0']])
    .setValues([[bulan, negara, kode, wilayah, kota, 1, unik ? 1 : 0].map(amanSel_)]);
}
function judulGame_(ss, id) {
  try { const sh = sheetGame_(ss), r = barisId_(sh, id); return r ? String(sh.getRange(r, 2).getValue()) : ''; } catch (e) { return ''; }
}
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
    sumber: String(r[18] || 'kurator').toLowerCase() === 'kontributor' ? 'kontributor' : 'kurator', topik: String(r[20] || '')
  };
  if (privat) { g.kontak = String(r[16] || ''); g.status = String(r[17] || ''); g.email = emailBaris_(r); }
  return g;
}

/* ===================== HELPER KEAMANAN ===================== */
function cekToken_(tok) {
  const sesi = bacaSesi_(tok);                                  // sesi bertanda tangan (login sandi / Google)
  if (sesi) return sesi.peran === 'admin' && (sesi.cara !== 'google' || emailAdmin_(sesi.email));
  const c = CacheService.getScriptCache(), gagal = Number(c.get('gagal_login') || 0);
  if (gagal >= 10) return false;                              // terlalu banyak percobaan salah: kunci 15 menit
  const t = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
  const ok = !!t && String(tok || '') === t;
  if (!ok && tok && !RE_SESI.test(String(tok))) c.put('gagal_login', String(gagal + 1), 900);   // sesi kedaluwarsa tidak dihitung salah sandi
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
  const b = sh.getRange(r, 1, 1, sh.getLastColumn()).getValues()[0];
  if (String(b[17] || '') !== 'menunggu') return { ok: true, dilewati: true };
  const props = PropertiesService.getScriptProperties();
  const namaPortal = props.getProperty('NAMA_PORTAL') || 'Yuk Main';
  const portal = props.getProperty('PORTAL_URL') || '';
  const kontak = String(b[16] || '').trim(), email = emailBaris_(b);
  const wa = !RE_EMAIL.test(kontak) && kontak.replace(/\D/g, '').length >= 8 ? kontak : '';
  const info = { ok: true, judul: String(b[1]), creator: String(b[5]), kontak: kontak, email: email, wa: wa, tipe: email ? 'email' : wa ? 'wa' : 'lain', emailTerkirim: false };
  const link = portal ? portal + (portal.indexOf('?') === -1 ? '?' : '&') + 'game=' + encodeURIComponent(b[0]) : '';
  if (email) {
    try {
      kirimEmail_(email, 'Karya Anda disetujui: ' + info.judul,
        'Halo ' + info.creator + ',\n\nKabar baik! Karya Anda "' + info.judul + '" sudah ditinjau, disetujui, dan kini tayang di ' + namaPortal + '.' +
        (link ? '\n\nLihat di sini: ' + link : '') + '\n\nTerima kasih sudah berkontribusi.\n\nSalam,\nTim ' + namaPortal);
      info.emailTerkirim = true;
    } catch (err) { info.error = String(err); }
  }
  sh.getRange(r, 18).setValue(info.emailTerkirim ? 'disetujui-email-terkirim' : 'disetujui');
  return info;
}

/* ===================== EMAIL ===================== */
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Email pengaju sebuah baris: kolom T, atau kolom kontak bila berupa email. */
function emailBaris_(r) {
  const t = String(r[19] || '').trim(), k = String(r[16] || '').trim();
  return RE_EMAIL.test(t) ? t.toLowerCase() : RE_EMAIL.test(k) ? k.toLowerCase() : '';
}
function kirimEmail_(ke, subjek, isi) {
  const nama = PropertiesService.getScriptProperties().getProperty('NAMA_PORTAL') || 'Yuk Main';
  MailApp.sendEmail({ to: ke, name: nama, subject: subjek, body: isi, htmlBody: htmlEmail_(isi, nama) });
}
function htmlEmail_(teks, nama) {
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isi = e(teks).replace(/https?:\/\/[^\s<]+/g, u => '<a href="' + u + '" style="color:#6D28D9;font-weight:bold">' + u + '</a>').replace(/\n/g, '<br>');
  return '<div style="font-family:Arial,Helvetica,sans-serif;background:#F5F3FF;padding:24px 12px"><div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #E9E5FF">' +
    '<div style="background:#6D28D9;background:linear-gradient(135deg,#6D28D9,#A855F7);color:#ffffff;padding:18px 24px;font-size:20px;font-weight:bold">' + e(nama) + '</div>' +
    '<div style="padding:24px;color:#1F2937;font-size:15px;line-height:1.65">' + isi + '</div>' +
    '<div style="padding:14px 24px;background:#FAF9FF;color:#6B7280;font-size:12px">Email ini dikirim oleh admin ' + e(nama) + '.</div></div></div>';
}
/** email → { nama (paling sering dipakai), jumlah karya tayang } */
function petaEmailKreator_(rows) {
  const p = {};
  rows.forEach(r => {
    const e = emailBaris_(r); if (!e || !r[0]) return;
    const x = p[e] || (p[e] = { nama: {}, jumlah: 0 }), n = String(r[5] || '').trim();
    if (n) x.nama[n] = (x.nama[n] || 0) + 1;
    if (!benar_(r[14])) x.jumlah++;
  });
  Object.keys(p).forEach(e => { const o = p[e].nama; p[e].nama = Object.keys(o).sort((a, b) => o[b] - o[a])[0] || 'Bapak/Ibu'; });
  return p;
}
function isiTemplate_(t, x, e) {
  const portal = PropertiesService.getScriptProperties().getProperty('PORTAL_URL') || 'https://yukmain.id/';
  return String(t).replace(/\{nama\}/g, x.nama).replace(/\{email\}/g, e).replace(/\{jumlah\}/g, String(x.jumlah)).replace(/\{portal\}/g, portal);
}
function pastikanKolomEmail_(sh) {                         // kolom T email & U topik
  if (sh.getMaxColumns() < 21) sh.insertColumnsAfter(sh.getMaxColumns(), 21 - sh.getMaxColumns());
  const h = sh.getRange(1, 20, 1, 2).getValues()[0];
  if (String(h[0]).trim() === '') sh.getRange(1, 20).setValue('email');
  if (String(h[1]).trim() === '') sh.getRange(1, 21).setValue('topik');
}
const benar_ = v => v === true || String(v).toLowerCase() === 'true';

/* ===================== AKUN KONTRIBUTOR ===================== */
/** Nama, sekolah, dan daftar karya milik sebuah email (dari kolom email / kontak). */
function profilDariBaris_(rows, email) {
  const e = String(email || '').trim().toLowerCase(), nama = {}, sekolah = {}, karya = [];
  const hitung = (o, k) => { k = String(k || '').trim(); if (k && !/^[-–—.\s]*$/.test(k)) o[k] = (o[k] || 0) + 1; };
  rows.forEach(r => {
    if (!r[0] || !e || emailBaris_(r) !== e) return;
    hitung(nama, r[5]); hitung(sekolah, r[6]);
    const st = benar_(r[14]) ? (String(r[17]) === 'menunggu' ? 'menunggu' : 'disembunyikan') : 'tayang';
    karya.push({ id: String(r[0]), judul: String(r[1]), status: st, waktu: Number(r[15]) || 0, kategori: String(r[2] || ''), fase: String(r[3] || ''), mapel: String(r[4] || ''),
      topik: String(r[20] || ''), thumbnail: /^https?:\/\//i.test(String(r[8] || '')) ? String(r[8]).slice(0, 600) : '', clicks: st === 'tayang' ? Number(r[12]) || 0 : 0,
      url: String(r[7] || '').slice(0, 1000), video: String(r[10] || '').slice(0, 1000), tujuan: String(r[11] || ''), deskripsi: String(r[9] || ''), creator: String(r[5] || ''), sekolah: String(r[6] || '') });
  });
  const teratas = o => Object.keys(o).sort((a, b) => o[b] - o[a])[0] || '';
  return { creator: teratas(nama), sekolah: teratas(sekolah), karya: karya.sort((a, b) => b.waktu - a.waktu).slice(0, 100) };
}
/** Profil sekolah kontributor (sheet Kontributor), dicari dengan email (atau kontak bila tanpa login). */
function bacaProfil_(ss, kunci) {
  const k = String(kunci || '').trim().toLowerCase();
  if (!k) return {};
  const r = ambilBaris_(ss.getSheetByName(SHEET_KONTRIBUTOR)).filter(x => String(x[0]).trim().toLowerCase() === k)[0];
  return r ? { nama: String(r[1]), sekolah: String(r[2]), provinsi: String(r[3]), kabkota: String(r[4]), jenjang: String(r[5]), status: String(r[6]), wa: String(r[8] || '').replace(/^WAs*/i, '') } : {};
}
function wilayahProfil_(w) {
  return { provinsi: w.provinsi || '', kabkota: w.kabkota || '', jenjang: w.jenjang || '', statusSekolah: w.status || '', wa: w.wa || '',
    profilLengkap: !!(w.provinsi && w.kabkota && w.jenjang && w.status) };
}
/** Simpan / perbarui profil. Isian kosong tidak menghapus isian lama. */
function simpanProfil_(ss, kunci, d) {
  try {
    const k = String(kunci || '').trim().toLowerCase();
    if (!k) return;
    const teks = (v, n) => { const s = bersih_(v, n); return RE_TAUTAN.test(s) || RE_TELEPON.test(s) ? '' : s; };
    const baru = {
      nama: teks(d.nama, 60), sekolah: teks(d.sekolah, 80), provinsi: teks(d.provinsi, 60), kabkota: teks(d.kabkota, 70),
      jenjang: JENJANG_SEKOLAH.indexOf(String(d.jenjang)) !== -1 ? String(d.jenjang) : '',
      status: STATUS_SEKOLAH.indexOf(String(d.status)) !== -1 ? String(d.status) : '',
      wa: /^[+d][ds.-]{6,20}$/.test(String(d.wa || '').trim()) ? 'WA ' + String(d.wa).trim() : ''
    };
    const sh = sheetKontributor_(ss), rows = ambilBaris_(sh);
    let i = -1;
    rows.forEach((r, j) => { if (String(r[0]).trim().toLowerCase() === k) i = j; });
    const lama = i >= 0 ? rows[i] : [];
    const isi = [k, baru.nama || lama[1] || '', baru.sekolah || lama[2] || '', baru.provinsi || lama[3] || '', baru.kabkota || lama[4] || '',
      baru.jenjang || lama[5] || '', baru.status || lama[6] || '', Date.now(), d.wa === '' ? '' : baru.wa || lama[8] || ''].map(amanSel_);
    if (i >= 0) sh.getRange(i + 2, 1, 1, 9).setValues([isi]); else sh.appendRow(isi);
  } catch (e) { console.error('profil', e); }
}

/* ===================== CATATAN AKTIVITAS ===================== */
function catatAktivitas_(ss, pelaku, aksi, detail) {
  try {
    const sh = sheetAktivitas_(ss);
    sh.appendRow([Date.now(), amanSel_(bersih_(pelaku, 80) || '-'), aksi, amanSel_(bersih_(detail, 300))]);
    if (sh.getLastRow() > MAKS_BARIS_AKTIVITAS + 300) sh.deleteRows(2, 300);   // buang catatan tertua
  } catch (e) { console.error('aktivitas', e); }
}
/** Ringkas satu aksi yang berhasil menjadi satu baris catatan. */
function catatAksi_(ss, aksi, p, hasil, judulLama) {
  const label = LABEL_AKTIVITAS[aksi];
  if (!label || !hasil || !hasil.ok) return;
  const umpan = (p.game || p.komentar || p.galeri || p.testimoni || {}).website || p.website;
  if (umpan) return;                                          // bot yang terjebak honeypot tidak dicatat
  const sesi = bacaSesi_(p.token) || bacaSesi_(p.sesi) || {};
  let pelaku = sesi.email || (sesi.peran === 'admin' ? 'admin' : '') || 'admin';
  let detail = '';
  const g = p.game || {};
  switch (aksi) {
    case 'ajukan': pelaku = sesi.email || hasil.creator || 'pengunjung'; detail = '"' + (hasil.judul || g.judul || '') + '" oleh ' + (hasil.creator || '') + (hasil.sekolah ? ' (' + hasil.sekolah + ')' : ''); break;
    case 'masuk_google': pelaku = hasil.email || ''; detail = hasil.peran === 'admin' ? 'Masuk dasbor dengan Google' : 'Masuk sebagai kontributor' + (hasil.nama ? ' (' + hasil.nama + ')' : ''); break;
    case 'masuk': pelaku = 'admin'; detail = 'Masuk dasbor dengan sandi'; break;
    case 'kirim_testimoni': pelaku = hasil.nama || 'pengunjung'; detail = 'Menunggu persetujuan'; break;
    case 'kirim_komentar': pelaku = bersih_((p.komentar || {}).nama, 40) || 'pengunjung'; detail = bersih_((p.komentar || {}).pesan, 120); break;
    case 'kirim_galeri': pelaku = bersih_((p.galeri || {}).pengirim, 40) || 'pengunjung'; detail = bersih_((p.galeri || {}).judul, 80); break;
    case 'lapor': pelaku = 'pengunjung'; detail = (judulLama ? '"' + judulLama + '" · ' : '') + String(p.alasan || ''); break;
    case 'simpan_profil': detail = [p.profil && p.profil.kabkota, p.profil && p.profil.jenjang].filter(Boolean).join(' · '); break;
    case 'add': case 'update': detail = '"' + bersih_(g.judul, 80) + '"' + (aksi === 'update' && !g.sembunyi ? ' · tayang' : ''); break;
    case 'delete': case 'setujui': case 'resetCounter': detail = judulLama ? '"' + judulLama + '"' : String(p.gameId || ''); break;
    case 'ubah_massal': detail = (hasil.jumlah || 0) + ' karya · ' + Object.keys(p.ubah || {}).map(k => k + '=' + p.ubah[k]).join(', '); break;
    case 'hapus_massal': detail = (hasil.jumlah || 0) + ' karya'; break;
    case 'rapikan_data': detail = (hasil.jumlah || 0) + ' sel diubah'; break;
    case 'sinkron_email': detail = (hasil.diisi || 0) + ' baris diisi'; break;
    case 'atur_email_kreator': detail = bersih_(p.creator, 60) + ' · ' + (hasil.jumlah || 0) + ' karya'; break;
    case 'kabari_email': detail = 'Ke ' + (hasil.ke || '') + ' · ' + bersih_(p.subjek, 100); break;
    case 'email_massal': detail = (hasil.terkirim || 0) + ' terkirim · ' + bersih_(p.subjek, 100); break;
    case 'laporan_selesai': detail = (hasil.jumlah || 0) + ' laporan'; break;
    case 'add_galeri': case 'setujui_galeri': case 'delete_galeri': detail = bersih_((p.galeri || {}).judul, 80) || String(p.galeriId || ''); break;
    case 'delete_komentar': detail = (hasil.terhapus || 1) + ' pesan'; break;
    case 'simpan_pengaturan': detail = Object.keys(p.settings || {}).join(', '); break;
    case 'atur_testimoni': detail = (hasil.nama || '') + ' → ' + (hasil.status === 'tampil' ? 'ditampilkan' : 'disembunyikan'); break;
    case 'hapus_testimoni': detail = hasil.nama || ''; break;
    case 'impor_harian': detail = (hasil.jumlah || 0) + ' hari (sebelum ' + (hasil.sebelum || '') + ')'; break;
    case 'cek_link': detail = (hasil.jumlah || hasil.total || '') + ' link diperiksa'; break;
    case 'ajukan_ubah': pelaku = hasil.email || 'kontributor'; detail = '"' + (hasil.judul || '') + '" · ' + (hasil.bagian || []).join(', '); break;
    case 'atur_perubahan': detail = '"' + (hasil.judul || '') + '" → ' + (hasil.status || ''); break;
    case 'cadangkan': detail = hasil.nama || ''; break;
  }
  catatAktivitas_(ss, pelaku, label, detail);
}

/** Pakai ejaan sekolah yang sudah ada bila sama (mis. "SMPN 2 Robatal" ↔ "UPTD SMPN 2 Robatal"). */
function cocokkanSekolah_(rows, s) {
  if (!s) return '';
  const k = kunciSekolah(s), n = {};
  rows.forEach(r => { const x = rapikanSekolah(r[6]); if (x && kunciSekolah(x) === k) n[x] = (n[x] || 0) + 1; });
  return Object.keys(n).sort((a, b) => n[b] - n[a] || b.length - a.length)[0] || s;
}

/* ===================== SESI & LOGIN GOOGLE ===================== */
const RE_SESI = /^[\w-]+=*\.[\w-]+=*$/;
function kunciSesi_() {
  const p = PropertiesService.getScriptProperties();
  let r = p.getProperty('RAHASIA_SESI');
  if (!r) { r = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('RAHASIA_SESI', r); }
  return r + '|' + (p.getProperty('ADMIN_TOKEN') || '');       // sandi admin diganti → semua sesi lama otomatis berakhir
}
function tandaSesi_(isi) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(isi, kunciSesi_())); }
function buatSesi_(data, jam) {
  const isi = Utilities.base64EncodeWebSafe(JSON.stringify(Object.assign({}, data, { exp: Date.now() + jam * 36e5 })), Utilities.Charset.UTF_8);
  return isi + '.' + tandaSesi_(isi);
}
function bacaSesi_(tok) {
  const s = String(tok || '');
  if (!RE_SESI.test(s)) return null;
  const i = s.lastIndexOf('.'), isi = s.slice(0, i);
  if (tandaSesi_(isi) !== s.slice(i + 1)) return null;
  try {
    const d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(isi, Utilities.Charset.UTF_8)).getDataAsString('UTF-8'));
    return Number(d.exp) > Date.now() ? d : null;
  } catch (e) { return null; }
}
function emailAdmin_(e) {
  e = String(e || '').trim().toLowerCase();
  if (!e) return false;
  const daftar = String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  if (!daftar.length) { try { daftar.push(String(Session.getEffectiveUser().getEmail() || '').toLowerCase()); } catch (er) {} }
  return daftar.indexOf(e) !== -1;
}
/** Periksa token "Sign in with Google" ke server Google; hasilnya email yang sudah terverifikasi. */
function verifikasiGoogle_(kred) {
  const cid = String(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || '').trim();
  if (!cid) return { error: 'Login Google belum diaktifkan di server.' };
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(String(kred || ''))) return { error: 'Data login tidak valid.' };
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(kred), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { error: 'Login Google gagal. Coba lagi.' };
  const d = JSON.parse(r.getContentText());
  if (d.aud !== cid || ['accounts.google.com', 'https://accounts.google.com'].indexOf(d.iss) === -1 || String(d.email_verified) !== 'true' || Number(d.exp) * 1000 < Date.now())
    return { error: 'Login Google tidak sah untuk portal ini.' };
  return { email: String(d.email).toLowerCase(), nama: String(d.name || ''), foto: String(d.picture || '') };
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

/* ===================== KARYA BERUPA FILE HTML ===================== */
// File disimpan PRIVAT di folder Drive khusus. Website mengambil isinya lewat doGet?berkas=ID lalu
// menjalankannya di bingkai terkunci (sandbox) di yukmain.id/main/?f=ID — bukan di halaman portal.
const NAMA_FOLDER_HTML = 'Karya HTML Yuk Main';
const MAKS_HTML = 3000000;            // ±3 MB teks
function folderHtml_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('HTML_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(NAMA_FOLDER_HTML);
  props.setProperty('HTML_FOLDER_ID', f.getId());
  return f;
}
function simpanHtmlDrive_(teks, judul) {
  const s = String(teks || '');
  if (!s || s.length > MAKS_HTML || !/<(html|body|script|canvas|div|svg)\b/i.test(s)) return '';
  try {
    const nama = String(judul || 'karya').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'karya';
    const file = folderHtml_().createFile(nama + '-' + Date.now().toString(36) + '.html', s, 'text/html');
    const portal = (PropertiesService.getScriptProperties().getProperty('PORTAL_URL') || 'https://yukmain.id/').replace(/\/?$/, '/');
    return portal + 'main/?f=' + file.getId();
  } catch (e) { console.error('html', e); return ''; }
}
function idHtml_(url) { const m = /\/main\/\?f=([\w-]{20,80})/.exec(String(url || '')); return m ? m[1] : ''; }
/** Hanya file di folder karya HTML yang boleh disajikan (file Drive lain milik pemilik tidak bisa diintip). */
function fileHtmlPortal_(id) {
  if (!/^[\w-]{20,80}$/.test(String(id || ''))) return null;
  const folderId = PropertiesService.getScriptProperties().getProperty('HTML_FOLDER_ID');
  if (!folderId) return null;
  try {
    const f = DriveApp.getFileById(id), parents = f.getParents();
    while (parents.hasNext()) if (parents.next().getId() === folderId) return f;
  } catch (e) {}
  return null;
}
function ambilHtml_(id) {
  const c = CacheService.getScriptCache(), k = 'html_' + id, ada = c.get(k);
  if (ada) return { ok: true, html: ada };
  const f = fileHtmlPortal_(id);
  if (!f || f.isTrashed()) return { ok: false, error: 'Karya tidak ditemukan.' };
  const html = f.getBlob().getDataAsString('UTF-8');
  if (html.length < 90000) { try { c.put(k, html, 600); } catch (e) {} }
  return { ok: true, html: html };
}
function hapusHtml_(url) {
  const f = fileHtmlPortal_(idHtml_(url));
  if (f) { try { f.setTrashed(true); CacheService.getScriptCache().remove('html_' + f.getId()); } catch (e) {} }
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
/* ===================== CADANGAN OTOMATIS ===================== */
// Seluruh spreadsheet diekspor sebagai file Excel (.xlsx) ke folder Drive "Cadangan Data Yuk Main", tiap Minggu dini hari.
function folderCadangan_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('CADANGAN_FOLDER_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder(NAMA_FOLDER_CADANGAN);
  props.setProperty('CADANGAN_FOLDER_ID', f.getId());
  return f;
}
function cadangkanData_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const res = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'Gagal mengekspor spreadsheet (kode ' + res.getResponseCode() + ').' };
  const nama = 'Cadangan Yuk Main ' + Utilities.formatDate(new Date(), ZONA_WAKTU, 'yyyy-MM-dd HH.mm') + '.xlsx';
  const folder = folderCadangan_();
  folder.createFile(res.getBlob().setName(nama));
  const files = [], it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf('Cadangan Yuk Main ') === 0) files.push(f); }
  files.sort((a, b) => b.getDateCreated().getTime() - a.getDateCreated().getTime());
  files.slice(MAKS_CADANGAN).forEach(f => { try { f.setTrashed(true); } catch (e) {} });
  const info = { waktu: Date.now(), nama: nama, jumlah: Math.min(files.length, MAKS_CADANGAN), folder: folder.getUrl() };
  PropertiesService.getScriptProperties().setProperty('CADANGAN_TERAKHIR', JSON.stringify(info));
  return Object.assign({ ok: true }, info);
}
/** Dijalankan pemicu mingguan (dipasang oleh setupAwal). */
function cadanganTerjadwal() { cadangkanData_(); }
function pasangPemicuCadangan_() {
  const ada = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'cadanganTerjadwal');
  if (!ada) ScriptApp.newTrigger('cadanganTerjadwal').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).inTimezone(ZONA_WAKTU).create();
  console.log('✅ Cadangan otomatis aktif setiap Minggu sekitar pukul 02.00 WIB (folder Drive "' + NAMA_FOLDER_CADANGAN + '").');
}

/** Dijalankan pemicu harian (dipasang oleh setupAwal). */
function cekLinkTerjadwal() { cekSemuaLink_(); }
function pasangPemicuCekLink_() {
  const ada = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'cekLinkTerjadwal');
  if (!ada) ScriptApp.newTrigger('cekLinkTerjadwal').timeBased().everyDays(1).atHour(5).inTimezone(ZONA_WAKTU).create();
  console.log('✅ Cek link otomatis aktif setiap pagi sekitar pukul 05.00 WIB.');
}
