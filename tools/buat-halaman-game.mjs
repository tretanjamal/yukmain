/* =====================================================================
   Membuat halaman per game: yukmain.id/judul-game/
   - Judul, deskripsi, dan gambar pratinjau sendiri saat link dibagikan di WhatsApp.
   - Bisa ditemukan Google (data terstruktur + sitemap.xml berisi semua game).
   Dijalankan otomatis oleh GitHub Actions (.github/workflows/terbitkan.yml):
   setiap ada upload ke repo, setiap hari, atau manual dari tab Actions.

   Uji di komputer sendiri (butuh Node.js 18+):
     node tools/buat-halaman-game.mjs "C:/folder/keluaran"
     (opsional) DATA_JSON=data.json  → pakai file data, tidak mengambil dari Apps Script
   Aturan alamat, fase, dan mapel dibaca langsung dari assets/js/inti.js & app.js agar selalu sama dengan portal.
   ===================================================================== */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KELUAR = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'situs-yukmain'));
const DOMAIN = String(process.env.DOMAIN || 'https://yukmain.id').replace(/\/+$/, '');
const HARI_INI = new Date().toISOString().slice(0, 10);

/* ---------- 1. Salin file situs (tanpa file kerja) ---------- */
const ABAIKAN = new Set(['.git', '.github', '.claude', 'tools', 'backend', 'node_modules', '_site', '.gitignore']);
if (KELUAR === AKAR || KELUAR.startsWith(AKAR + path.sep)) throw new Error('Folder keluaran harus di luar folder portal.');
fs.rmSync(KELUAR, { recursive: true, force: true });
fs.cpSync(AKAR, KELUAR, {
  recursive: true,
  filter: src => {
    const rel = path.relative(AKAR, src); if (!rel) return true;
    const atas = rel.split(path.sep)[0];
    return !ABAIKAN.has(atas) && !(rel === atas && /\.md$/i.test(atas));
  }
});

/* ---------- 2. Baca config.js & aturan dari app.js ---------- */
const CONFIG = vm.runInNewContext(fs.readFileSync(path.join(AKAR, 'assets/js/config.js'), 'utf8') + '\n;CONFIG');
const appJs = ['inti.js', 'app.js'].map(f => fs.readFileSync(path.join(AKAR, 'assets/js', f), 'utf8')).join(String.fromCharCode(10));
const ambil = re => { const m = appJs.match(re); if (!m) throw new Error('Bagian app.js tidak ditemukan: ' + re); return m[0]; };
const L = vm.runInNewContext([
  ambil(/const KATEGORI = \[[^\n]*\];/),
  ambil(/const FASE = \[[\s\S]*?\n\];/),
  ambil(/const ALIAS_MAPEL = \{[\s\S]*?\n\};/),
  ambil(/const ALIAS_FASE = \{[\s\S]*?\};/),
  ambil(/function normFase\(f\) \{[\s\S]*?\n\}/),
  ambil(/function normMapel\(m\) \{[\s\S]*?\n\}/),
  ambil(/const normKat = [^\n]*/),
  ambil(/const SLUG_CADANGAN = [^\n]*/),
  ambil(/function slugDasar\(t\) \{[\s\S]*?\n\}/),
  ambil(/function buatPetaSlug\(list\) \{[\s\S]*?\n\}/)
].join('\n') + '\n;({ KATEGORI, FASE, normFase, normMapel, normKat, buatPetaSlug })');

const WARNA = { 'k-gim': ['#4F46E5', '#7C3AED'], 'k-mpi': ['#0E9F9A', '#0369A1'], 'k-lab': ['#EA6A12', '#D97706'] };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const amanUrl = u => {
  const t = String(u || '').trim(); if (!/^https?:\/\//i.test(t)) return '';
  // github.com/…/blob/…?raw=true → raw.githubusercontent.com/… (langsung, tanpa pengalihan; disukai WhatsApp)
  const m = t.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+?)(\?raw=true)?$/i);
  return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}` : t;
};
const rapikan = t => String(t || '').replace(/\s+/g, ' ').trim();
const ringkas = (t, n) => { t = rapikan(t); if (t.length <= n) return t; const p = t.slice(0, n - 1); return p.slice(0, Math.max(p.lastIndexOf(' '), n - 20)).replace(/[\s,.;:–-]+$/, '') + '…'; };
const faseInfo = f => L.FASE.find(x => x.k === f) || L.FASE[L.FASE.length - 1];
const katInfo = k => L.KATEGORI.find(x => x.n === k) || L.KATEGORI[0];

/* ---------- 3. Ambil data game dari Apps Script ---------- */
async function ambilData() {
  if (process.env.DATA_JSON) return JSON.parse(fs.readFileSync(process.env.DATA_JSON, 'utf8'));
  let galat;
  for (let i = 1; i <= 3; i++) {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 60000);
      const r = await fetch(CONFIG.API_URL, { redirect: 'follow', signal: ctl.signal });
      clearTimeout(t);
      const j = await r.json();
      if (j && j.ok && Array.isArray(j.data)) return j;
      galat = new Error('respons Apps Script tidak valid');
    } catch (e) { galat = e; }
    await new Promise(r => setTimeout(r, 4000 * i));
  }
  throw galat;
}

/* ---------- 4. Templat halaman ---------- */
const NAMA = CONFIG.NAMA || 'Yuk Main';
const BEACON = CONFIG.CF_ANALYTICS_TOKEN
  ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: CONFIG.CF_ANALYTICS_TOKEN, spa: false })}'></script>` : '';
const LINDUNGI = CONFIG.LINDUNGI === false ? '' : `<script>(function(){var b=function(e){return e&&e.closest&&e.closest('input,textarea')};document.addEventListener('contextmenu',function(e){if(!b(e.target))e.preventDefault()});document.addEventListener('dragstart',function(e){e.preventDefault()});document.addEventListener('keydown',function(e){var c=/^Key[A-Z]$/.test(e.code||'')?e.code.slice(3).toLowerCase():String(e.key||'').toLowerCase(),m=e.ctrlKey||e.metaKey;if(c==='f12'||(m&&(e.shiftKey||e.altKey)&&'ijck'.indexOf(c)>-1&&c.length===1)||(m&&!e.shiftKey&&'uspcxa'.indexOf(c)>-1&&c.length===1&&!b(document.activeElement)))e.preventDefault()},true)})();</script>`;
const GAYA = `*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;background:#E9ECF5;background-image:radial-gradient(#D3D8E8 1.4px,transparent 1.6px);background-size:22px 22px;color:#1B1A33;line-height:1.55${CONFIG.LINDUNGI === false ? '' : ';-webkit-user-select:none;user-select:none;-webkit-touch-callout:none'}}
a{color:inherit}
.atas{max-width:900px;margin:0 auto;padding:16px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.merek{display:flex;align-items:center;gap:10px;text-decoration:none}
.merek img{width:38px;height:38px}
.merek b{display:block;font-family:Fredoka,'Plus Jakarta Sans',sans-serif;font-size:1.2rem;line-height:1.1}
.merek small{font-size:.75rem;color:#55546C}
.btn-kecil{font-weight:700;font-size:.85rem;text-decoration:none;padding:9px 16px;border-radius:999px;background:#fff;border:1px solid #DCE0EB;white-space:nowrap}
.wadah{max-width:900px;margin:0 auto;padding:0 18px 28px}
.kartu{background:#fff;border-radius:26px;overflow:hidden;box-shadow:0 22px 44px -20px rgba(27,26,51,.28);border:1px solid #DCE0EB}
.media{position:relative;aspect-ratio:16/9;display:flex;flex-direction:column;justify-content:flex-end;padding:22px;color:#fff;overflow:hidden}
.media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.media .em{font-size:3rem;line-height:1}.media .jd{font-weight:800;font-size:1.6rem;line-height:1.2;margin-top:6px;max-width:80%}
.isi{padding:22px 24px 26px}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.tags span{font-size:.78rem;font-weight:700;padding:4px 11px;border-radius:999px;background:#F2F3F9;color:#3C3B57}
h1{font-family:Fredoka,'Plus Jakarta Sans',sans-serif;font-size:clamp(1.6rem,1.2rem + 2vw,2.35rem);line-height:1.15}
.oleh{color:#55546C;margin:6px 0 16px;font-size:.93rem}
.kotak{background:#F2F3F9;border-radius:14px;padding:12px 16px;margin-bottom:10px}
.kotak h2{font-size:.74rem;text-transform:uppercase;letter-spacing:.07em;color:#7A7990;margin-bottom:3px}
.kotak p{white-space:pre-wrap;font-size:.95rem}
.aksi{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 8px}
.btn-main,.btn-wa{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:0 24px;border-radius:999px;font-weight:800;text-decoration:none}
.btn-main{background:#4F46E5;color:#fff;flex:1 1 240px;font-size:1.08rem;box-shadow:0 12px 22px -12px #4F46E5}
.btn-wa{background:#E7F8EE;color:#11803F;flex:0 1 auto}
.catatan{font-size:.8rem;color:#7A7990}
.lain{margin-top:28px}
.lain h2{font-size:1.15rem;margin-bottom:12px}
.lain ul{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.lain a{display:block;height:100%;text-decoration:none;background:#fff;border:1px solid #DCE0EB;border-radius:16px;overflow:hidden}
.mini{position:relative;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;font-size:1.9rem;color:#fff}
.mini img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.lain b{display:block;padding:10px 12px 2px;font-size:.92rem;line-height:1.3}
.lain small{display:block;padding:0 12px 12px;font-size:.76rem;color:#7A7990}
.kaki{text-align:center;font-size:.8rem;color:#7A7990;padding:6px 18px 30px}
@media (prefers-color-scheme:dark){body{background-color:#0F1020;background-image:radial-gradient(#1E2038 1.4px,transparent 1.6px);color:#EDEDF7}.kartu,.lain a,.btn-kecil{background:#17182B;border-color:#2A2C48}.tags span,.kotak{background:#1F2038;color:#D6D6E8}.oleh,.merek small{color:#AEADC6}.btn-wa{background:#12301F;color:#4ADE80}}`;

function media(g, kelas) {
  const k = katInfo(g.kategori), w = WARNA[k.c] || WARNA['k-gim'], img = amanUrl(g.thumbnail);
  return `<div class="${kelas}" style="background:linear-gradient(135deg,${w[0]},${w[1]})">${kelas === 'media' ? `<span class="em">${k.i}</span><span class="jd">${esc(g.judul)}</span>` : k.i}${img ? `<img src="${esc(img)}" alt="${kelas === 'media' ? esc(g.judul) : ''}" loading="${kelas === 'media' ? 'eager' : 'lazy'}" onerror="this.remove()">` : ''}</div>`;
}

function halaman(g, slug, lain, slugOf) {
  const k = katInfo(g.kategori), f = faseInfo(g.fase), url = `${DOMAIN}/${slug}/`;
  const desk = rapikan(g.deskripsi), tuj = rapikan(g.tujuan);
  const jenjang = g.fase === 'Umum' ? 'semua jenjang' : `${f.j} (${g.fase})`;
  const umum = `${k.n} "${g.judul}" untuk ${jenjang}${g.mapel && g.mapel !== 'Umum' ? ', mapel ' + g.mapel : ''}. Gratis, tanpa login, langsung main di HP, laptop, dan papan interaktif.`;
  const deskripsiMeta = ringkas(desk.length >= 60 ? desk : (desk ? desk + ' — ' : '') + umum, 158);
  const gambar = amanUrl(g.thumbnail) || `${DOMAIN}/assets/img/og-image.jpg?v=2`;
  const judulHal = `${g.judul} — ${k.n === 'Gim Edukasi' ? 'Game Edukasi' : k.n} ${g.fase === 'Umum' ? 'Semua Jenjang' : f.s}${g.mapel && g.mapel !== 'Umum' ? ' · ' + g.mapel : ''} | ${NAMA}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'LearningResource', name: g.judul, description: deskripsiMeta, url, image: gambar,
    inLanguage: 'id-ID', isAccessibleForFree: true, learningResourceType: k.n, educationalLevel: g.fase === 'Umum' ? 'PAUD–SMA' : `${f.j} (${g.fase})`,
    about: g.mapel || 'Umum', author: { '@type': 'Person', name: g.creator || '-' }, provider: { '@type': 'Organization', name: NAMA, url: DOMAIN + '/' }
  };
  if (tuj) ld.teaches = ringkas(tuj, 300);
  const wa = `${url}\n\n🎮 *${g.judul}*\n${k.n} · ${g.fase === 'Umum' ? 'Semua jenjang' : f.j} · ${g.mapel}`;
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(judulHal)}</title>
<meta name="description" content="${esc(deskripsiMeta)}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#4F46E5">
<link rel="icon" href="/assets/img/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(NAMA)}">
<meta property="og:title" content="${esc(g.judul + ' — ' + NAMA)}">
<meta property="og:description" content="${esc(deskripsiMeta)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(gambar)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>${GAYA}</style>
</head>
<body>
<header class="atas">
  <a class="merek" href="/"><img src="/assets/img/logo.webp" alt="" width="38" height="38"><span><b>${esc(NAMA)}</b><small>${esc(CONFIG.SLOGAN || '')}</small></span></a>
  <a class="btn-kecil" href="/">Semua game</a>
</header>
<main class="wadah">
  <article class="kartu">
    ${media(g, 'media')}
    <div class="isi">
      <div class="tags"><span>${k.i} ${esc(k.n)}</span><span>${f.i} ${esc(g.fase === 'Umum' ? 'Semua jenjang' : f.j + ' · ' + g.fase)}</span><span>📘 ${esc(g.mapel)}</span></div>
      <h1>${esc(g.judul)}</h1>
      <p class="oleh">Oleh <b>${esc(g.creator || '-')}</b>${rapikan(g.sekolah).replace(/^-$/, '') ? ' · ' + esc(g.sekolah) : ''}</p>
      ${desk ? `<div class="kotak"><h2>Tentang game ini</h2><p>${esc(String(g.deskripsi).trim())}</p></div>` : ''}
      ${tuj.length >= 3 ? `<div class="kotak"><h2>🎯 Tujuan pembelajaran</h2><p>${esc(String(g.tujuan).trim())}</p></div>` : ''}
      <div class="aksi">
        <a class="btn-main" href="/?game=${encodeURIComponent(g.id)}&amp;main=1">▶ Mainkan sekarang</a>
        <a class="btn-wa" href="https://wa.me/?text=${encodeURIComponent(wa)}" target="_blank" rel="noopener">Bagikan ke WhatsApp</a>
      </div>
      <p class="catatan">Gratis, tanpa login. Bisa dimainkan di HP, laptop, dan papan interaktif. Hak cipta game milik kreatornya.</p>
    </div>
  </article>
  ${lain.length ? `<section class="lain"><h2>Game lain ${g.fase === 'Umum' ? 'yang populer' : 'untuk ' + esc(f.j)}</h2><ul>${lain.map(x => {
    const fx = faseInfo(x.fase);
    return `<li><a href="/${slugOf[x.id]}/">${media(x, 'mini')}<b>${esc(x.judul)}</b><small>${fx.i} ${esc(x.fase === 'Umum' ? 'Semua jenjang' : fx.s)} · ${esc(x.mapel)}</small></a></li>`;
  }).join('')}</ul></section>` : ''}
</main>
<footer class="kaki">© ${new Date().getFullYear()} <a href="/">${esc(NAMA)}</a> — game edukasi gratis untuk PAUD, SD, SMP, dan SMA</footer>
${BEACON}
${LINDUNGI}
</body>
</html>
`;
}

/* ---------- 5. Jalankan ---------- */
const sitemap = urls => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
try {
  const data = await ambilData();
  const games = data.data.map(r => Object.assign({}, r, {
    id: String(r.id || ''), judul: String(r.judul || 'Tanpa judul'), creator: String(r.creator || '-'), sekolah: String(r.sekolah || ''),
    kategori: L.normKat(r.kategori), fase: L.normFase(r.fase), mapel: L.normMapel(r.mapel),
    waktu: Number(r.waktu) || 0, clicks: Number(r.clicks) || 0,
    sembunyi: r.sembunyi === true || String(r.sembunyi).toLowerCase() === 'true'
  })).filter(g => g.id && !g.sembunyi);
  const slugOf = L.buatPetaSlug(games);
  const populer = games.slice().sort((a, b) => b.clicks - a.clicks);
  games.forEach(g => {
    const sama = populer.filter(x => x.id !== g.id && (g.fase === 'Umum' || x.fase === g.fase));
    const lain = (sama.length >= 3 ? sama : populer.filter(x => x.id !== g.id)).slice(0, 6);
    const dir = path.join(KELUAR, slugOf[g.id]);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), halaman(g, slugOf[g.id], lain, slugOf));
  });
  const tgl = ms => (ms ? new Date(ms) : new Date()).toISOString().slice(0, 10);
  fs.writeFileSync(path.join(KELUAR, 'sitemap.xml'), sitemap([{ loc: DOMAIN + '/', lastmod: HARI_INI }]
    .concat(games.map(g => ({ loc: `${DOMAIN}/${slugOf[g.id]}/`, lastmod: tgl(g.waktu) })))));
  console.log(`✔ ${games.length} halaman game dibuat di ${KELUAR}`);
} catch (e) {
  // Situs tetap diterbitkan tanpa halaman game; alamat pendek tetap jalan lewat 404.html.
  console.warn('⚠ Halaman game tidak dibuat (situs tetap diterbitkan):', e && e.message ? e.message : e);
}
