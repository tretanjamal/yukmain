# Aset Gambar & Prompt Siap Pakai

Portal **sudah bisa dipakai tanpa gambar tambahan apa pun**: logo, ikon aplikasi, gambar pratinjau link, sampul otomatis untuk game tanpa gambar, dan layar sambutan sudah tersedia.
Gambar di bawah ini **opsional**, untuk membuat portal makin hidup dan khas.

## Ringkasan

| # | Aset | Status | Simpan sebagai | Aktifkan di |
|---|---|---|---|---|
| 1 | Sampul sambutan — lanskap | opsional ⭐ | `assets/img/sambutan-lanskap.webp` (1920×1080) | `config.js` → `SAMBUTAN.lanskap` |
| 2 | Sampul sambutan — potret | opsional ⭐ | `assets/img/sambutan-potret.webp` (1080×1920) | `config.js` → `SAMBUTAN.potret` |
| 3 | Maskot "menyapa" | opsional | `assets/img/maskot-sapa.png` (transparan, ±800 px) | `config.js` → `MASKOT.sapa` |
| 4 | Maskot "mencari" | opsional | `assets/img/maskot-cari.png` (transparan) | `config.js` → `MASKOT.cari` |
| 5 | Logo / ikon aplikasi | ✅ sudah ada (bisa diganti) | `assets/img/logo.svg` atau `logo.png` (512×512) | `config.js` → `LOGO` |
| 6 | Gambar pratinjau link WhatsApp | ✅ sudah ada (`og-image.png`) | `assets/img/og-image.png` (1200×630) | otomatis |
| 7 | **QRIS** apresiasi | dari aplikasi pembayaran Anda | upload ke Google Drive/hosting gambar | Panel Admin → Pengaturan → *Link gambar QRIS* |
| 8 | Foto pengembang | foto asli Anda (persegi) | upload ke hosting gambar | Panel Admin → Pengaturan → *Link foto pengembang* |
| 9 | Sertifikat hak cipta | pindaian sertifikat (bila ada) | upload ke hosting gambar | Panel Admin → Pengaturan → *Hak cipta & karya* |

> Untuk QRIS, foto, dan sertifikat, **jangan pakai AI**. Gunakan file asli Anda. QRIS biasanya bisa diunduh dari aplikasi merchant (mis. GoPay/OVO/DANA/bank).

---

## 🎨 Gaya visual (pakai untuk semua gambar agar seragam)

**Soft 3D clay** (seperti mainan lempung yang lucu), sudut membulat, cahaya studio lembut, latar krem hangat.
Palet portal: indigo `#4F46E5`, ungu `#7C3AED`, kuning cerah `#FFB020`, toska `#0E9F9A`, oranye `#EA6A12`.
Tokoh: siswa Indonesia **dari berbagai jenjang**, seragam sekolah yang sopan, ekspresi ceria.

**Tips:**
- Generator yang bisa dipakai: ChatGPT (gambar), Gemini, Ideogram, Leonardo, Midjourney, Bing Image Creator.
- **Jangan minta teks di dalam gambar.** Teks sambutan dibuat oleh website (agar ejaannya rapi & bisa berubah sesuai jam/nama).
- Buat gambar lanskap dulu. Setelah cocok, unggah sebagai *referensi gaya* untuk versi potret & maskot agar tokohnya konsisten.
- Periksa wajah & jari tokoh. Ulangi bila ada yang aneh.
- Kecilkan ukuran file sebelum upload (mis. di **squoosh.app** → format WebP, kualitas 75–80). Target < 400 KB.

---

## 1️⃣ Sampul sambutan — LANSKAP (1920×1080, 16:9)

```
A cheerful soft 3D clay-style illustration, wide 16:9 composition, warm cream background.
A bright, cozy Indonesian classroom that feels like a playful learning world.
LEFT SIDE: a kindergarten child happily holding giant crayons, and an elementary school boy
in a red-and-white Indonesian school uniform holding a tablet that shows a colorful game.
RIGHT SIDE: a junior high school girl wearing a white hijab with a white-and-navy uniform,
looking amazed at a glowing science flask, and a senior high school boy in a white-and-grey
uniform holding a book and a small globe.
Floating learning objects around the edges: a game controller, alphabet blocks, numbers 1 2 3,
puzzle pieces, a small planet, stars, pencils, a paper airplane.
IMPORTANT: keep the CENTER of the image EMPTY — a soft, clean, light cream-to-lavender area
covering about half of the width, reserved for title text overlay.
Color palette: indigo #4F46E5, violet #7C3AED, sunny yellow #FFB020, teal #0E9F9A, orange #EA6A12.
Soft studio lighting, rounded shapes, gentle shadows, high detail, friendly expressions,
modest age-appropriate clothing, joyful atmosphere.
No text, no letters, no logo, no watermark.
```

**Negative prompt** (bila alatnya menyediakan):
```
text, letters, words, numbers on signs, logo, watermark, signature, cluttered center,
distorted face, extra fingers, deformed hands, scary, dark mood, photorealistic
```

## 2️⃣ Sampul sambutan — POTRET (1080×1920, 9:16)

```
Same style, characters and palette as the reference image, but VERTICAL 9:16 for phones.
TOP THIRD: the kindergarten child with crayons and the elementary student with a tablet,
peeking down cheerfully. BOTTOM THIRD: the junior high girl in white hijab with a science flask
and the senior high student with a book and globe, sitting on colorful clay blocks.
MIDDLE 40% of the image must stay EMPTY: soft cream-to-lavender gradient for text overlay.
Floating stars, puzzle pieces, numbers and a small game controller near the edges only.
Soft 3D clay style, warm lighting. No text, no letters, no logo, no watermark.
```

Setelah jadi, isi di `assets/js/config.js`:
```js
SAMBUTAN: {
  lanskap: 'assets/img/sambutan-lanskap.webp',
  potret: 'assets/img/sambutan-potret.webp'
},
```

---

## 3️⃣ Maskot — "Si Cil" si kancil cerdik (opsional)

Kancil adalah tokoh dongeng Indonesia yang terkenal **cerdik**, sehingga cocok menjadi teman belajar. Buat dengan latar **transparan** (atau putih polos, lalu hapus latarnya di **remove.bg**).

**Pose menyapa** → `maskot-sapa.png`
```
Original mascot character: a small, cute Indonesian mouse-deer (kancil) child, big shiny friendly eyes,
soft round body, wearing a sunny-yellow #FFB020 backpack and a tiny indigo #4F46E5 cap,
waving hello with one hand and smiling. Soft 3D clay style, full body, centered,
plain transparent background, gentle soft shadow under the feet.
No text, no logo, no watermark.
```

**Pose mencari** → `maskot-cari.png`
```
The same kancil mascot character (same outfit, same colors and proportions as the reference),
holding a big magnifying glass with a curious, thinking expression, one hand on the chin.
Soft 3D clay style, full body, centered, plain transparent background. No text.
```

*(Opsional untuk nanti)* **Pose bersorak** → `maskot-hore.png`
```
The same kancil mascot jumping with joy, both arms up, small confetti around it.
Soft 3D clay style, full body, transparent background. No text.
```

Aktifkan di `config.js`:
```js
MASKOT: {
  sapa: 'assets/img/maskot-sapa.png',
  cari: 'assets/img/maskot-cari.png'
},
```
Maskot "sapa" otomatis muncul di layar sambutan (bila belum ada sampul), di kotak "Ajukan Karya", dan di dekat banner sorotan. Ketuk maskotnya untuk pesan semangat. Maskot "cari" muncul saat hasil pencarian kosong.

---

## 4️⃣ Logo / ikon aplikasi (opsional, bila ingin mengganti)

```
Minimal modern app icon, rounded square, smooth indigo-to-violet gradient (#4F46E5 → #7C3AED),
a white rounded "play" triangle in the center, a small sunny-yellow four-point sparkle
at the top right, flat vector style, crisp edges, no text, centered, 1024×1024.
```
Simpan sebagai `assets/img/logo.png`, isi `LOGO: 'assets/img/logo.png'` di `config.js`, lalu buat ulang ikon aplikasi dengan logo baru (atau ganti `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` secara manual dengan ukuran yang sama).

## 5️⃣ Gambar pratinjau link WhatsApp (sudah ada)

`og-image.png` dibuat oleh `tools/buat-aset.py` dan **sudah berisi nama portal**. Bila nama portal diganti, cukup jalankan:
```
python tools/buat-aset.py "Nama Baru" "Slogan baru"
```
Ingin desain sendiri? Buat 1200×630 di Canva memakai sampul sambutan sebagai latar + nama portal, lalu timpa file `assets/img/og-image.png`.
