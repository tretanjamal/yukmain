"""
Membuat ikon aplikasi (PWA) dan gambar pratinjau link (og-image.png) portal.

Pakai (dari folder proyek):
    python tools/buat-aset.py
    python tools/buat-aset.py "Yuk Main" "Gim edukasi, MPI & Lab Maya untuk PAUD sampai SMA"

Butuh Python 3 + Pillow:  pip install pillow
Hasil disimpan ke assets/img/ (menimpa file lama dengan nama yang sama).
Jika Anda sudah punya logo/banner sendiri dari generator gambar AI,
cukup timpa file di assets/img/ dan tidak perlu menjalankan skrip ini.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "img")
NAMA = sys.argv[1] if len(sys.argv) > 1 else "Yuk Main"
SLOGAN = sys.argv[2] if len(sys.argv) > 2 else "Gim edukasi, MPI & Lab Maya untuk PAUD sampai SMA"

UNGU_A, UNGU_B = (91, 80, 240), (124, 58, 237)
KUNING, PUTIH = (255, 176, 32), (255, 255, 255)
TINTA, TINTA_2, KERTAS = (27, 26, 51), (85, 84, 108), (247, 246, 242)
WARNA_KARTU = [(79, 70, 229), (14, 159, 154), (234, 106, 18)]

FONT_DIR = [os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts"), "/usr/share/fonts/truetype/dejavu", "/Library/Fonts", "/System/Library/Fonts"]


def font(kandidat, ukuran):
    for d in FONT_DIR:
        for nama in kandidat:
            p = os.path.join(d, nama)
            if os.path.exists(p):
                return ImageFont.truetype(p, ukuran)
    return ImageFont.load_default()


F_HITAM = ["seguibl.ttf", "segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "Arial Bold.ttf"]
F_TEBAL = ["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "Arial Bold.ttf"]
F_SEDANG = ["seguisb.ttf", "segoeui.ttf", "arial.ttf", "DejaVuSans.ttf", "Arial.ttf"]


def gradien(w, h, c1, c2):
    """Gradien diagonal kiri-atas → kanan-bawah."""
    kecil = Image.new("RGB", (64, 64))
    px = kecil.load()
    for y in range(64):
        for x in range(64):
            t = (x + y) / 126
            px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    return kecil.resize((w, h), Image.BICUBIC)


def gambar_mark(ukuran, bulat=True, skala=1.0, latar_penuh=False):
    """Logo: kotak ungu + segitiga 'play' putih + kilau kuning (koordinat sama dengan logo.svg, satuan 64)."""
    S = ukuran * 4                       # supersampling agar tepi halus
    k = S / 64.0
    img = gradien(S, S, UNGU_A, UNGU_B).convert("RGBA")
    if bulat and not latar_penuh:
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(16 * k), fill=255)
        img.putalpha(mask)
    d = ImageDraw.Draw(img)

    def T(x, y):                          # skala isi terhadap pusat (untuk ikon maskable)
        return ((32 + (x - 32) * skala) * k, (32 + (y - 32) * skala) * k)

    tri = [T(24, 20.5), T(24, 43.5), T(43.5, 32)]
    d.polygon(tri, fill=PUTIH)
    lebar = 7 * k * skala
    for i in range(3):
        d.line([tri[i], tri[(i + 1) % 3]], fill=PUTIH, width=int(lebar))
    for (x, y) in tri:
        r = lebar / 2
        d.ellipse([x - r, y - r, x + r, y + r], fill=PUTIH)
    kilau = [(50, 7.5), (52.1, 12.4), (57, 14.5), (52.1, 16.6), (50, 21.5), (47.9, 16.6), (43, 14.5), (47.9, 12.4)]
    d.polygon([T(x, y) for (x, y) in kilau], fill=KUNING)
    cx, cy = T(13, 51)
    r = 2.6 * k * skala
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=KUNING + (230,))
    return img.resize((ukuran, ukuran), Image.LANCZOS)


def bungkus_teks(d, teks, f, maks):
    kata, baris, cur = teks.split(), [], ""
    for w in kata:
        coba = (cur + " " + w).strip()
        if d.textlength(coba, font=f) <= maks:
            cur = coba
        else:
            if cur:
                baris.append(cur)
            cur = w
    if cur:
        baris.append(cur)
    return baris


def kartu_miring(w, h, warna, sudut, gambar_isi):
    pad = 60
    lap = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    bayang = Image.new("RGBA", lap.size, (0, 0, 0, 0))
    ImageDraw.Draw(bayang).rounded_rectangle([pad + 6, pad + 18, pad + w + 6, pad + h + 18], radius=34, fill=(27, 26, 51, 70))
    bayang = bayang.filter(ImageFilter.GaussianBlur(16))
    lap.alpha_composite(bayang)
    d = ImageDraw.Draw(lap)
    d.rounded_rectangle([pad, pad, pad + w, pad + h], radius=34, fill=warna + (255,))
    d.rounded_rectangle([pad + 22, pad + h - 46, pad + 22 + w * 0.45, pad + h - 30], radius=8, fill=(255, 255, 255, 110))
    d.rounded_rectangle([pad + 22, pad + h - 24, pad + 22 + w * 0.28, pad + h - 12], radius=6, fill=(255, 255, 255, 70))
    gambar_isi(d, pad, w, h)
    return lap.rotate(sudut, resample=Image.BICUBIC, expand=True)


def isi_play(d, pad, w, h):
    cx, cy = pad + w / 2, pad + h / 2 - 16
    d.polygon([(cx - 28, cy - 36), (cx - 28, cy + 36), (cx + 38, cy)], fill=PUTIH)


def isi_teks(teks, dx=0, uk=78):
    def f(d, pad, w, h):
        ft = font(F_HITAM, uk)
        d.text((pad + w / 2 + dx, pad + h / 2 - 16), teks, font=ft, fill=PUTIH, anchor="mm")
    return f


def buat_og():
    W, H = 1200, 630
    img = Image.new("RGBA", (W, H), KERTAS + (255,))
    d = ImageDraw.Draw(img)
    for y in range(13, H, 26):                         # pola titik halus
        for x in range(13, W, 26):
            d.ellipse([x - 1.6, y - 1.6, x + 1.6, y + 1.6], fill=(230, 226, 216, 255))
    lingkar = Image.new("RGBA", (W, H), (0, 0, 0, 0))   # bidang warna lembut di kanan
    ImageDraw.Draw(lingkar).ellipse([700, -120, 1420, 600], fill=(238, 240, 255, 255))
    img.alpha_composite(lingkar)

    for (lap, pos) in [
        (kartu_miring(300, 210, WARNA_KARTU[1], 9, isi_teks("Aa")), (850, 40)),
        (kartu_miring(300, 210, WARNA_KARTU[2], -6, isi_teks("1+2", 30, 64)), (860, 300)),
        (kartu_miring(330, 230, WARNA_KARTU[0], -10, isi_play), (650, 150)),
    ]:
        img.alpha_composite(lap, pos)
    for (x, y, r) in [(690, 90, 16), (1130, 560, 12), (672, 452, 9)]:
        d = ImageDraw.Draw(img)
        d.polygon([(x, y - r * 2), (x + r * .5, y - r * .5), (x + r * 2, y), (x + r * .5, y + r * .5), (x, y + r * 2), (x - r * .5, y + r * .5), (x - r * 2, y), (x - r * .5, y - r * .5)], fill=KUNING)

    d = ImageDraw.Draw(img)
    img.alpha_composite(gambar_mark(104), (80, 78))
    maks = 560
    uk = 84
    f_nama = font(F_HITAM, uk)
    while d.textlength(NAMA, font=f_nama) > maks and uk > 52:
        uk -= 4
        f_nama = font(F_HITAM, uk)
    baris_nama = bungkus_teks(d, NAMA, f_nama, maks)[:2]
    y = 250
    for b in baris_nama:
        lw = d.textlength(b, font=f_nama)
        d.rounded_rectangle([76, y + uk * 0.52, 84 + lw, y + uk * 0.92], radius=6, fill=KUNING)
        d.text((80, y), b, font=f_nama, fill=TINTA)
        y += int(uk * 1.08)
    f_slogan = font(F_SEDANG, 32)
    y += 10
    for b in bungkus_teks(d, SLOGAN, f_slogan, maks)[:2]:
        d.text((80, y), b, font=f_slogan, fill=TINTA_2)
        y += 44
    f_pill = font(F_TEBAL, 24)
    x, y = 80, max(y + 22, 510)
    for teks, warna in [("Gratis", (22, 163, 74)), ("Tanpa login", WARNA_KARTU[0]), ("HP · Laptop · Papan interaktif", WARNA_KARTU[2])]:
        lw = d.textlength(teks, font=f_pill)
        d.rounded_rectangle([x, y, x + lw + 56, y + 48], radius=24, fill=PUTIH, outline=(228, 225, 216), width=2)
        d.ellipse([x + 18, y + 18, x + 30, y + 30], fill=warna)
        d.text((x + 40, y + 24), teks, font=f_pill, fill=TINTA, anchor="lm")
        x += lw + 70
    img.convert("RGB").save(os.path.join(OUT, "og-image.png"), optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    gambar_mark(192).save(os.path.join(OUT, "icon-192.png"), optimize=True)
    gambar_mark(512).save(os.path.join(OUT, "icon-512.png"), optimize=True)
    gambar_mark(512, skala=0.74, latar_penuh=True).convert("RGB").save(os.path.join(OUT, "icon-maskable-512.png"), optimize=True)
    gambar_mark(180, skala=0.86, latar_penuh=True).convert("RGB").save(os.path.join(OUT, "apple-touch-icon.png"), optimize=True)
    buat_og()
    print("Selesai -> " + OUT)
    for f in ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "og-image.png"]:
        print("  - %s (%d KB)" % (f, os.path.getsize(os.path.join(OUT, f)) // 1024))


if __name__ == "__main__":
    main()
