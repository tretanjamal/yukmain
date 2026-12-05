/* =====================================================================
   KONFIGURASI PORTAL
   Ubah file ini saja bila ganti nama portal, logo, atau alamat backend.
   (Nama di <title>, og:image, dan manifest.webmanifest juga perlu
    disesuaikan — lihat README.md bagian "Mengganti nama / domain".)
   ===================================================================== */
const CONFIG = {
  // URL Web App dari Google Apps Script (Deploy > Manage deployments > Web app URL)
  API_URL: 'https://script.google.com/macros/s/AKfycbx7Kd_Eat9YE2BjxBLUdI6uhHNTqsJYU04agQCUD9JUFDJR8bdWnpRkAF2zIwO6nM5EBg/exec',

  // Identitas portal
  NAMA: 'Yuk Main',
  SLOGAN: 'Belajar sambil bermain',
  LOGO: 'assets/img/logo.webp',          // ikon persegi (header, footer, layar memuat)
  LOGO_TULISAN: 'assets/img/logo-tulisan.webp',   // logo + tulisan + slogan (hero)

  // Maskot opsional (kosongkan bila belum punya). Lihat ASET-DAN-PROMPT.md
  MASKOT: {
    sapa: 'assets/img/maskot-sapa.webp',                           // mis. 'assets/img/maskot-sapa.png' → tampil di kotak "Ajukan Karya"
    cari: 'assets/img/maskot-cari.webp',                            // mis. 'assets/img/maskot-cari.png' → tampil saat hasil pencarian kosong
    hore: 'assets/img/maskot-hore.webp'                            // dipakai saat Kejutan memilih game
  },

  // Jumlah kartu yang tampil per bagian sebelum tombol "Tampilkan lagi"
  PER_HALAMAN: 12,

  // PANGGUNG: game dibuka di dalam portal (tanpa pindah tab). false = selalu tab baru.
  PANGGUNG: true,
  // Situs yang menolak ditampilkan di dalam halaman lain → selalu dibuka di tab baru.
  // "=" di depan berarti host persis (subdomainnya tetap boleh di panggung).
  HOST_TAB_BARU: [
    '=klikajar.com', '=www.klikajar.com',
    'gemini.google.com', 'github.com', 'docs.google.com', 'drive.google.com', 'forms.gle', 'sites.google.com',
    's.id', 'bit.ly', 'tinyurl.com', 'wordwall.net', 'quizizz.com', 'wayground.com', 'kahoot.it',
    'canva.com', 'liveworksheets.com', 'youtube.com', 'youtu.be', 'facebook.com', 'instagram.com', 'tiktok.com'
  ],

  // Layar memuat & sambutan: 'selalu' = tiap kali halaman dibuka/di-reload, 'sekali' = sekali per sesi browser
  PEMUAT: 'selalu',

  // Penghalang salin konten: blok klik kanan, seleksi teks, simpan gambar, Ctrl+C/A/U/S/P, F12, Ctrl+Shift+I/J/C.
  // Kotak isian, panel admin, dan tombol "Salin link" tetap berfungsi. false = matikan.
  LINDUNGI: true,

  // Statistik pengunjung Cloudflare Web Analytics (gratis, tanpa cookie, aman untuk murid).
  // Tempel token dari dasbor Cloudflare (lihat README.md bagian "Statistik pengunjung"). Kosong = mati.
  CF_ANALYTICS_TOKEN: '2b8875d8b7994e2e83e2d30bfe578e29',

  // Ilustrasi sampul sambutan layar penuh (opsional). Buat gambarnya dengan prompt di ASET-DAN-PROMPT.md,
  // simpan di assets/img/, lalu isi path-nya. Kosong = latar gradasi ungu + huruf warna-warni.
  SAMBUTAN: {
    lanskap: 'assets/img/sambutan-lanskap.webp',                        // mis. 'assets/img/sambutan-lanskap.webp' (1920×1080, untuk laptop/IFP)
    potret: 'assets/img/sambutan-potret.webp'                          // mis. 'assets/img/sambutan-potret.webp'  (1080×1920, untuk HP)
  },

  // Suara sambutan berbahasa Indonesia saat pengunjung menekan "Ayo Mulai"
  // (hanya jika perangkat punya suara Bahasa Indonesia & suara portal tidak dimatikan)
  SUARA_SAMBUTAN: true,

  // Layanan pembuat QR kode (gambar). Bisa diganti layanan lain yang menerima ?data=
  QR_API: 'https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=0&data=',

  // Login dengan akun Google (kontributor & admin). Tempel "Client ID" dari Google Cloud Console
  // (…apps.googleusercontent.com), lalu isi juga GOOGLE_CLIENT_ID yang sama di Script Properties Apps Script.
  // Kosong = login Google mati: ajuan karya tetap tanpa login, admin masuk dengan nama pengguna & sandi.
  GOOGLE_CLIENT_ID: '995158052731-lvk79r8mdur6ms94i3vcnhfrer43ddom.apps.googleusercontent.com'
};
