/* =====================================================================
   Service worker — membuat portal bisa dibuka cepat & tetap tampil saat
   sinyal hilang (data game diambil dari salinan terakhir di perangkat).
   Data dari Google Apps Script TIDAK disimpan di sini (selalu terbaru).
   Setiap kali mengubah CSS/JS: naikkan angka ?v= di index.html DAN
   VERSI di bawah, agar pengunjung langsung mendapat versi baru.
   ===================================================================== */
const VERSI = 'portal-v36';
const INTI = [
  './',
  './index.html',
  './404.html',
  './manifest.webmanifest',
  './assets/css/style.css?v=36',
  './assets/js/config.js?v=36',
  './assets/js/inti.js?v=36',
  './assets/js/app.js?v=36',
  './assets/js/fitur.js?v=36',
  './assets/js/vendor/qrcode.js?v=1',
  './assets/img/logo.webp',
  './assets/img/logo-tulisan.webp',
  './assets/img/icon-192.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSI).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // API, font, gambar luar → langsung ke internet
  if (url.pathname.startsWith('/papan-data-sd/')) return;    // Papan Data SD selalu dari internet, jangan disimpan
  if (url.pathname.startsWith('/presentasi-mitra/')) return; // Presentasi MITRA (klip video besar) selalu dari internet, jangan disimpan
  if (url.pathname.startsWith('/presentasi-game-edukasi/')) return; // Presentasi Diklat Game Edukasi selalu dari internet, agar perubahan langsung tampil
  if (url.pathname.startsWith('/surat-untuk-ibu/')) return; // Surat untuk Ibu selalu dari internet, agar perubahan langsung tampil
  if (url.pathname.startsWith('/cv/')) return;              // CV interaktif selalu dari internet, agar perubahan langsung tampil
  if (url.pathname.indexOf(new URL(self.registration.scope).pathname + 'admin/') === 0) return;   // laman admin selalu dari internet

  // Halaman: utamakan jaringan (selalu versi terbaru), pakai salinan bila offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const akar = new URL(self.registration.scope).pathname;
        if (res.ok && (url.pathname === akar || url.pathname === akar + 'index.html')) {
          const salin = res.clone();
          caches.open(VERSI).then(c => c.put('./index.html', salin));
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Aset statis: tampilkan salinan dulu (cepat), perbarui diam-diam di belakang.
  e.respondWith(
    caches.open(VERSI).then(c => c.match(req).then(hit => {
      const jaringan = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || jaringan;
    }))
  );
});
