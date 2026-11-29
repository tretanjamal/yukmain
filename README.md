# Yuk Main — Portal Game Edukasi (yukmain.id)

Portal gim edukasi, MPI, dan lab maya untuk **PAUD sampai SMA**.
Website statis (cocok untuk **GitHub Pages**) yang mengambil data dari **Google Spreadsheet** lewat **Google Apps Script**.

---

## 📁 Isi folder

```
index.html              ← halaman utama
404.html                ← halaman "tidak ditemukan"
manifest.webmanifest    ← agar bisa dipasang seperti aplikasi (PWA)
sw.js                   ← service worker (cepat dibuka & tetap tampil saat sinyal hilang)
robots.txt, .nojekyll   ← pendukung GitHub Pages
assets/
  css/style.css         ← seluruh tampilan
  js/config.js          ← ⚙️ PENGATURAN UTAMA (nama portal, URL backend, logo, dll.)
  js/app.js             ← logika halaman publik
  js/fitur.js           ← panggung game, kejutan, alat kelas, bantuan
  js/admin.js           ← panel admin
  img/                  ← logo, ikon aplikasi, gambar pratinjau link (og-image)
backend/Code.gs         ← kode Google Apps Script (penghubung ke spreadsheet)
tools/buat-aset.py      ← pembuat ulang ikon & og-image bila nama portal diganti
IDE-DOMAIN.md           ← ide nama domain + hasil cek ketersediaan
ASET-DAN-PROMPT.md      ← daftar gambar opsional + prompt AI siap pakai
```

---

## 1️⃣ Perbarui backend (Google Apps Script)

> Lakukan ini **bersamaan** dengan meng-upload website baru. Struktur spreadsheet lama tetap dipakai, jadi data Anda aman.

1. Buka spreadsheet portal → **Ekstensi → Apps Script**.
2. Hapus seluruh isi `Code.gs`, lalu tempel isi file **`backend/Code.gs`** dari folder ini. Simpan (ikon 💾).
3. Di dropdown fungsi (sebelah tombol ▶ Run), pilih **`setupAwal`** → klik **Run**. Izinkan akses bila diminta.
   Fungsi ini **tidak menghapus data**. Ia hanya melengkapi sheet/kolom/baris yang belum ada, termasuk baris `total_pengunjung` yang selama ini hilang (penyebab jumlah pengunjung selalu 0).
4. Klik **⚙️ Project Settings → Script Properties**, pastikan ada:

   | Properti | Isi | Wajib |
   |---|---|---|
   | `ADMIN_TOKEN` | sandi panel admin | ✅ |
   | `PORTAL_URL` | alamat website, mis. `https://yukmain.id/` | disarankan (dipakai di email notifikasi) |
   | `NAMA_PORTAL` | nama portal di email, mis. `Yuk Main` | opsional |

5. **Deploy → Manage deployments** → pilih deployment yang aktif → ikon ✏️ **Edit** → **Version: New version** → **Deploy**.
   Dengan cara ini **URL `/exec` tetap sama**, jadi `config.js` tidak perlu diubah.
   (Kalau Anda membuat *New deployment*, URL-nya berubah → salin ke `API_URL` di `assets/js/config.js`.)
   Pastikan: *Execute as* = **Me**, *Who has access* = **Anyone**.

**Yang baru di backend:** ajuan yang belum disetujui tidak lagi terlihat publik; penghitung pengunjung & pengunjung unik; moderasi/hapus pesan; pengaturan portal dari panel admin; unggah gambar sampul ke Google Drive; sampul boleh kosong (dibuatkan otomatis); filter tautan/nomor HP di papan masukan; anti-spam; kunci 15 menit setelah 10x salah sandi; data publik di-cache 45 detik agar cepat saat satu kelas membuka bersamaan.

---

## 2️⃣ Upload ke GitHub Pages

**Cara termudah (tanpa aplikasi tambahan):**
1. Buat akun di [github.com](https://github.com) → **New repository** → beri nama (mis. `portal-game`) → **Public** → *Create repository*.
2. Klik **uploading an existing file** → seret **semua isi folder `VERSI BARU`** (kecuali folder `.claude` bila ada) → **Commit changes**.
   File `.nojekyll` diawali titik. Bila tidak ikut terseret, buat manual: *Add file → Create new file* → nama `.nojekyll` → kosongkan → *Commit*.
3. Buka **Settings → Pages** → *Source*: **Deploy from a branch** → Branch: **main** / **(root)** → **Save**.
4. Tunggu ±1 menit. Website tampil di `https://NAMA-AKUN.github.io/portal-game/`.

**Memperbarui website:** upload ulang file yang berubah ke repository yang sama.

---

## 3️⃣ Memakai domain sendiri

Lihat ide nama di **`IDE-DOMAIN.md`**. Setelah domain dibeli, atur DNS di panel registrar:

**A. Subdomain** (mis. `game.klikajar.com` — gratis bila domainnya sudah Anda miliki)
| Tipe | Nama | Nilai |
|---|---|---|
| CNAME | `game` | `NAMA-AKUN.github.io` |

**B. Domain utama** (mis. `yukmain.id`)
| Tipe | Nama | Nilai |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `NAMA-AKUN.github.io` |

Lalu di GitHub: **Settings → Pages → Custom domain** → ketik domainnya → **Save** → centang **Enforce HTTPS** (aktif setelah sertifikat siap, bisa sampai 24 jam).

Setelah domain aktif:
- `og:image` dan `og:url` di `index.html` **sudah mengarah ke `https://yukmain.id/`**. Ubah hanya bila Anda memakai domain lain (wajib alamat lengkap agar gambar muncul saat link dibagikan di WhatsApp).
- Di Apps Script → Script Properties, isi `PORTAL_URL` = `https://yukmain.id/`.

---

## ✏️ Mengganti nama / logo portal

1. `assets/js/config.js` → `NAMA`, `SLOGAN`, `LOGO`.
2. `index.html` → isi `<title>` dan semua `og:*` di bagian `<head>`.
3. `manifest.webmanifest` → `name` dan `short_name`.
4. Buat ulang ikon & gambar pratinjau link:
   ```
   python tools/buat-aset.py "Yuk Main" "Gim edukasi, MPI & Lab Maya untuk PAUD sampai SMA"
   ```
   (butuh Python + `pip install pillow`), atau timpa gambar di `assets/img/` dengan desain Anda sendiri.

---

## 🛠️ Panel admin

Buka dengan salah satu cara: tambahkan **`#pintu`** di akhir alamat, **tekan lama 2 detik** titik kecil di pojok kanan bawah, atau **Ctrl+Shift+M**. Sandi = `ADMIN_TOKEN`.

| Tab | Fungsi |
|---|---|
| ✏️ Tambah / Edit | tambah/ubah game, unggah sampul atau pakai link, jadikan sorotan |
| 📋 Daftar Game | ajuan menunggu tampil paling atas (bertanda merah) + kontak pengaju → **Setujui** (email otomatis / tombol kabari via WA), reset klik, hapus, unduh cadangan JSON |
| 📸 Galeri | setujui/tolak foto kiriman pengunjung, tambah foto sendiri |
| 💬 Pesan | hapus pesan papan masukan yang tidak pantas |
| ⚙️ Pengaturan | pengumuman, profil pengembang (foto, peran, bio), sosial media, link Saweria, **gambar QRIS**, nomor WA admin, hak cipta & karya, kartu program unggulan |

Semua pengaturan juga tersimpan di sheet **Pengaturan** (kolom A = kunci, B = nilai). **Isinya tampil publik**, jadi jangan menaruh sandi di sana.

---

## ⚙️ Opsi di `assets/js/config.js`

| Opsi | Kegunaan |
|---|---|
| `PEMUAT` | `'selalu'` = layar memuat & sambutan tiap kali dibuka/reload, `'sekali'` = sekali per sesi |
| `SAMBUTAN.lanskap / .potret` | ilustrasi sampul sambutan layar penuh (lihat ASET-DAN-PROMPT.md) |
| `MASKOT.sapa / .cari` | maskot di kotak "Ajukan Karya", layar sambutan, dan hasil pencarian kosong |
| `SUARA_SAMBUTAN` | suara "Selamat pagi…" berbahasa Indonesia saat menekan *Ayo Mulai* |
| `PANGGUNG` | `true` = game dimainkan di dalam portal bila situsnya mengizinkan |
| `HOST_TAB_BARU` | daftar situs yang selalu dibuka di tab baru (situs yang menolak di-embed) |
| `PER_HALAMAN` | jumlah kartu sebelum tombol "Tampilkan lagi" |

---

## 🔄 Setelah mengubah CSS/JS

Agar pengunjung langsung mendapat versi terbaru (bukan salinan lama di HP mereka):
1. Di `index.html`, naikkan angka `?v=1` → `?v=2` pada file yang diubah.
2. Di `sw.js`, ubah `VERSI = 'portal-v1'` → `'portal-v2'` dan sesuaikan `?v=` di daftar `INTI`.

---

## 🧪 Mencoba di komputer sendiri

```
cd "VERSI BARU"
python -m http.server 8080
```
Buka `http://localhost:8080`. Catatan: versi lokal tetap memakai backend & spreadsheet **asli** (kunjungan dan klik ikut tercatat).

---

## ❓ Masalah umum

- **Data tidak muncul** → cek `API_URL` di `config.js`; deployment Apps Script harus *Who has access: Anyone*; buka URL `/exec` di browser, harus tampil teks JSON berisi `"ok":true`.
- **Pengunjung masih 0** → backend lama masih aktif. Jalankan langkah 1 (atau tambahkan baris `total_pengunjung` | `0` di sheet Pengaturan).
- **Sandi admin ditolak** → cek `ADMIN_TOKEN` di Script Properties. Setelah 10x salah, login dikunci 15 menit.
- **Game layarnya kosong di panggung** → situs game menolak dibuka di dalam halaman lain. Tekan *Buka di tab baru*, atau tambahkan domainnya ke `HOST_TAB_BARU` di `config.js`.
- **Tampilan tidak berubah setelah update** → lihat bagian "Setelah mengubah CSS/JS", lalu muat ulang paksa (Ctrl+F5).
