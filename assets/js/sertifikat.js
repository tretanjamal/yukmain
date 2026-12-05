/* =====================================================================
   Yuk Main — Sertifikat Kontributor (sertifikat/?id=ID_KARYA)
   Dibuat dari data publik karya yang sudah tayang, jadi siapa pun bisa membuka
   tautan ini untuk memeriksa keaslian sertifikat. Cetak / simpan PDF lewat jendela cetak browser.
   Bergantung pada: config.js (CONFIG) dan inti.js.
   ===================================================================== */
'use strict';

const tglPanjang = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

async function mulaiSertifikat() {
  const wadah = $('wadah'), id = new URLSearchParams(location.search).get('id') || '';
  const pesan = t => { wadah.innerHTML = `<div class="pesan">${t}</div>`; };
  if (!/^[\w-]{3,60}$/.test(id)) { pesan('Tautan sertifikat tidak lengkap. Buka sertifikat dari <a href="../akun/">Akun Kreator</a>.'); return; }
  let pub = null;
  try { pub = await fetch(API_URL).then(r => r.json()); } catch (e) {}
  if (!pub || !Array.isArray(pub.data)) { pesan('⚠️ Tidak bisa terhubung ke server. Periksa internet lalu <a href="">muat ulang</a>.'); return; }
  const semua = pub.data.map(normalGame).filter(g => g.id && !g.sembunyi), g = semua.find(x => x.id === id);
  if (!g) { pesan('Karya ini tidak ditemukan atau belum tayang di Yuk Main, jadi sertifikatnya belum tersedia.'); return; }

  const s = pub.settings || {}, k = katInfo(g.kategori), f = faseInfo(g.fase);
  const slug = buatPetaSlug(semua)[g.id];
  const situs = location.origin.indexOf('localhost') !== -1 ? 'https://yukmain.id' : location.origin;
  const verifikasi = situs + '/sertifikat/?id=' + encodeURIComponent(g.id);
  const nomor = 'YM-' + new Date(g.waktu || Date.now()).getFullYear() + '-' + g.id.replace(/^gm-/, '').toUpperCase();
  const jenjang = g.fase === 'Umum' ? 'Semua jenjang' : labelFase(f) + ' (' + f.j + ')';
  const pengelola = String(s.nama_pengembang || 'Pengelola Yuk Main');
  document.title = 'Sertifikat — ' + g.creator + ' — ' + g.judul;

  wadah.innerHTML = `
    <article class="lembar" aria-label="Sertifikat kontributor">
      <span class="hias a"></span><span class="hias b"></span><span class="bingkai"></span>
      <span class="lencana" aria-hidden="true">🏅</span>
      <div class="isi">
        <div class="merek"><img src="../assets/img/icon-192.png" alt="">Yuk Main</div>
        <h1 class="judul">SERTIFIKAT</h1>
        <p class="sub">Kontributor Karya Pembelajaran</p>
        <p class="kepada">Diberikan kepada</p>
        <p class="nama">${esc(g.creator || 'Kreator Yuk Main')}</p>
        ${g.sekolah && !/^[-–—.\s]*$/.test(g.sekolah) ? `<p class="sekolah">${esc(g.sekolah)}</p>` : ''}
        <p class="atas">atas kontribusinya membuat dan membagikan karya pembelajaran</p>
        <p class="karya">“${esc(g.judul)}”</p>
        <p class="meta">${esc(k.n)} · ${esc(jenjang)} · ${esc(g.mapel || 'Umum')}</p>
        <p class="atas">yang telah ditinjau dan tayang di portal game edukasi Yuk Main (yukmain.id)${g.waktu ? ' sejak ' + esc(tglPanjang(g.waktu)) : ''},
          dan telah dimainkan <b>${fmt(g.clicks)} kali</b> per ${esc(tglPanjang(Date.now()))}.</p>
        <div class="kaki">
          <div class="qr-verif" id="qrVerif" title="Pindai untuk memeriksa keaslian"></div>
          <div class="nomor">No. <b>${esc(nomor)}</b><br>Periksa keaslian: <b>${esc(verifikasi.replace(/^https?:\/\//, ''))}</b>${slug ? `<br>Karya: <b>${esc((situs + '/' + slug + '/').replace(/^https?:\/\//, ''))}</b>` : ''}</div>
          <div class="ttd">
            <p class="tgl">${esc(tglPanjang(Date.now()))}</p>
            <div class="garis">Yuk Main</div>
            <b>${esc(pengelola)}</b><small>Pengelola Yuk Main</small>
          </div>
        </div>
      </div>
    </article>`;
  muatQR().then(() => { $('qrVerif').innerHTML = svgQR(verifikasi, 'Kode QR pemeriksaan keaslian sertifikat'); }).catch(() => { $('qrVerif').remove(); });
  $('btnCetak').hidden = false; $('petunjuk').hidden = false;
  $('btnCetak').addEventListener('click', () => window.print());
}
mulaiSertifikat();
