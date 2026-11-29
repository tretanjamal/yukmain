/* =====================================================================
   Portal Game Edukasi — fitur tambahan
   • Panggung   : main game di dalam portal (iframe) + cadangan tab baru
   • Kejutan    : undian game acak dengan animasi
   • Konfeti    : perayaan kecil saat kiriman berhasil
   • Alat Kelas : undian nama, bagi kelompok, timer, dadu, papan skor
   • Bantuan, Menu (HP/tablet), Maskot interaktif (opsional)
   Bergantung pada app.js.
   ===================================================================== */
'use strict';

const kurangGerak = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const jalankanJanji = p => { if (p && p.catch) p.catch(() => {}); };

/* ================= PANGGUNG ================= */
const Panggung = (() => {
  const el = $('panggung'), fr = $('panggungFrame');
  let urlAktif = '', tBantuan = null;
  // Situs yang menolak ditampilkan di dalam halaman lain → langsung tab baru.
  // Awali dengan "=" untuk host persis (subdomainnya tetap boleh di panggung).
  const BLOKIR = (CONFIG.HOST_TAB_BARU || []).map(x => String(x).toLowerCase());
  function bisa(u) {
    if (!CONFIG.PANGGUNG) return false;
    let h;
    try { h = new URL(u).hostname.toLowerCase(); } catch (e) { return false; }
    if (location.protocol === 'https:' && /^http:/i.test(u)) return false;   // konten http diblokir browser
    return !BLOKIR.some(b => b.charAt(0) === '=' ? h === b.slice(1) : (h === b || h.slice(-(b.length + 1)) === '.' + b));
  }
  function buka(g, u) {
    urlAktif = u;
    $('panggungJudul').textContent = g.judul;
    $('panggungMuat').hidden = false;
    $('panggungBantuan').hidden = true;
    fr.src = u;
    el.hidden = false; document.body.style.overflow = 'hidden';
    dorongRiwayat();
    clearTimeout(tBantuan); tBantuan = setTimeout(() => { if (!el.hidden) $('panggungBantuan').hidden = false; }, 6000);
  }
  function tutup(dariRiwayat) {
    if (el.hidden) return;
    el.hidden = true; fr.src = 'about:blank'; clearTimeout(tBantuan);
    if (document.fullscreenElement && document.exitFullscreen) jalankanJanji(document.exitFullscreen());
    if (!document.querySelector('.overlay.buka')) document.body.style.overflow = '';
    if (!dariRiwayat) mundurRiwayat();
  }
  fr.addEventListener('load', () => { if (fr.getAttribute('src') !== 'about:blank') $('panggungMuat').hidden = true; });
  function tabBaru() { if (urlAktif) window.open(urlAktif, '_blank', 'noopener,noreferrer'); tutup(); }
  function layarPenuh() {
    if (!document.fullscreenElement) { if (el.requestFullscreen) jalankanJanji(el.requestFullscreen()); }
    else if (document.exitFullscreen) jalankanJanji(document.exitFullscreen());
  }
  return { bisa, buka, tutup, tabBaru, layarPenuh, get terbuka() { return !el.hidden; } };
})();

/* ================= KEJUTAN (undian game acak) ================= */
const Kejutan = (() => {
  let pilihan = null, timer = null;
  function tampilkan(g, akhir) {
    const k = katInfo(g.kategori), f = faseInfo(g.fase);
    $('kejutanEmoji').textContent = k.i;
    $('kejutanJudul').textContent = g.judul;
    $('kejutanMeta').textContent = k.n + ' · ' + f.j + ' · ' + g.mapel;
    const img = $('kejutanImg');
    if (akhir) { img.onerror = function () { this.onerror = null; this.src = sampulCadangan(g.id); }; img.src = sampul(g); img.hidden = false; }
    else img.hidden = true;
  }
  function putar() {
    const daftar = hasilFilter();
    if (!daftar.length) { tampilkanToast('Tidak ada game yang cocok dengan filter.'); return; }
    clearTimeout(timer);
    const kotak = $('kejutanKotak');
    kotak.classList.remove('menang'); $('kejutanAksi').hidden = true; $('kejutanMaskot').hidden = true;
    $('kejutanKet').textContent = 'Mengacak ' + fmt(daftar.length) + ' game' + (S.fase !== 'Semua' || S.mapel !== 'Semua' || S.kategori !== 'Semua' ? ' sesuai filter' : '') + '…';
    const akhir = daftar[Math.floor(Math.random() * daftar.length)];
    const langkah = kurangGerak() ? 0 : 16;                   // ±2,4 detik total, melambat di akhir
    let i = 0;
    (function jalan() {
      if (i >= langkah) {
        pilihan = akhir; tampilkan(akhir, true);
        kotak.classList.add('menang'); $('kejutanKet').textContent = '🎉 Terpilih untukmu!';
        $('kejutanAksi').hidden = false; SoundEffects.sukses();
        const mh = (CONFIG.MASKOT || {}).hore;
        if (mh) { const km = $('kejutanMaskot'); km.onerror = () => { km.hidden = true; }; km.src = mh; km.hidden = false; }
        return;
      }
      tampilkan(daftar[Math.floor(Math.random() * daftar.length)], false); SoundEffects.klik(); i++;
      timer = setTimeout(jalan, 40 + i * i * 1.2);
    })();
  }
  function mulai() { bukaModal('modalKejutan'); putar(); }
  return { mulai, putar, get pilihan() { return pilihan; } };
})();

/* ================= KONFETI ================= */
function konfeti() {
  if (kurangGerak()) return;
  const c = document.createElement('canvas'); c.className = 'konfeti'; document.body.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const warna = ['#4F46E5', '#FFB020', '#0E9F9A', '#EA6A12', '#E11D48', '#7C3AED', '#16A34A'];
  const P = [];
  for (let i = 0; i < 160; i++) P.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.4, y: H * 0.38, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 15 - 4, r: 5 + Math.random() * 6, w: warna[i % warna.length], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.35 });
  const t0 = performance.now();
  (function f(t) {
    x.clearRect(0, 0, W, H);
    P.forEach(p => {
      p.vy += 0.36; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.w; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore();
    });
    if (t - t0 < 2400) requestAnimationFrame(f); else c.remove();
  })(t0);
}

/* ================= ALAT KELAS ================= */
const Alat = (() => {
  const KN = 'eduplay_alat_nama', KS = 'eduplay_alat_skor';
  const WARNA = ['#4F46E5', '#E11D48', '#0E9F9A', '#EA6A12', '#7C3AED', '#16A34A', '#0284C7', '#CA8A04'];
  let tabAktif = 'undian';

  /* --- Undian nama --- */
  let terpilih = [];
  const daftarNama = () => $('alatNama').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  function perbaruiInfoNama() {
    const n = daftarNama().length;
    $('alatJumlahNama').textContent = n + ' nama' + (terpilih.length ? ' · ' + terpilih.length + ' terpilih' : '');
    perbaruiKelompok();
    $('alatRiwayatKartu').hidden = !terpilih.length;
    $('alatRiwayat').innerHTML = terpilih.map((x, i) => `<span class="tag"><b>${i + 1}.</b> ${esc(x)}</span>`).join('');
  }
  function undi() {
    let n = daftarNama();
    if ($('alatTanpaUlang').checked) n = n.filter(x => terpilih.indexOf(x) === -1);
    if (!n.length) { tampilkanToast(daftarNama().length ? 'Semua nama sudah terpilih. Tekan “Ulang”.' : 'Tulis daftar siswa dulu, satu nama per baris.'); if (!daftarNama().length) $('alatNama').focus(); return; }
    const out = $('alatHasilUndian'), akhir = n[Math.floor(Math.random() * n.length)];
    $('undianPanggung').classList.remove('menang'); $('undianPanggung').classList.add('mengundi');
    let i = 0; const langkah = kurangGerak() || n.length === 1 ? 0 : 16;
    (function jalan() {
      if (i >= langkah) {
        out.textContent = akhir;
        $('undianPanggung').classList.remove('mengundi'); $('undianPanggung').classList.add('menang');
        SoundEffects.sukses(); konfeti();
        if (terpilih.indexOf(akhir) === -1) terpilih.push(akhir);
        perbaruiInfoNama(); return;
      }
      out.textContent = n[Math.floor(Math.random() * n.length)]; SoundEffects.klik(); i++;
      setTimeout(jalan, 40 + i * i * 1.1);
    })();
  }
  function ulangUndian() { terpilih = []; $('alatHasilUndian').textContent = '—'; $('undianPanggung').classList.remove('menang'); perbaruiInfoNama(); }

  /* --- Bagi kelompok --- */
  // Dua cara: tentukan jumlah kelompok, atau jumlah anggota per kelompok.
  let modeKelompok = 'jumlah', nilaiKelompok = { jumlah: 4, anggota: 4 }, hasilKelompok = null;
  function jumlahKelompokUntuk(n) {
    return modeKelompok === 'jumlah' ? Math.max(1, Math.min(nilaiKelompok.jumlah, n)) : Math.max(1, Math.ceil(n / nilaiKelompok.anggota));
  }
  function teksPratinjau(n) {
    if (!n) return '';
    const k = jumlahKelompokUntuk(n), kecil = Math.floor(n / k), besar = Math.ceil(n / k), nBesar = n % k;
    if (k < 2) return 'Terlalu sedikit siswa untuk dibagi';
    return '→ ' + k + ' kelompok · ' + (kecil === besar ? besar + ' siswa per kelompok' : nBesar + ' kelompok berisi ' + besar + ', ' + (k - nBesar) + ' berisi ' + kecil);
  }
  const inisialSiswa = s => { const k = String(s).trim().split(/\s+/); return ((k[0] || '?').charAt(0) + (k.length > 1 ? k[1].charAt(0) : '')).toUpperCase(); };
  function perbaruiKelompok() {
    const n = daftarNama().length;
    $('kelompokInfo').textContent = n ? n + ' siswa dari Daftar siswa' : 'Daftar siswa masih kosong';
    $('kelompokPratinjau').textContent = teksPratinjau(n);
    $('alatJmlKelompok').textContent = nilaiKelompok[modeKelompok];
    $('kelompokSatuan').textContent = modeKelompok === 'jumlah' ? 'kelompok' : 'siswa/kelompok';
    document.querySelectorAll('[data-act="kelompok-mode"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === modeKelompok));
    if (!hasilKelompok) gambarKelompok();
  }
  function kosongKelompokHTML() {
    const n = daftarNama().length;
    if (!n) return `<div class="alat-kosong kk-kosong"><span class="kk-ikon">${ic('users')}</span><b>Belum ada daftar siswa</b>
      <p>Tulis nama siswa sekali saja, lalu pakai untuk undian maupun bagi kelompok.</p>
      <button class="btn btn-primary" data-act="kelompok-ubah-daftar">${ic('plus')}Isi daftar siswa</button></div>`;
    return `<div class="alat-kosong kk-kosong"><span class="kk-ikon">${ic('users')}</span><b>${n} siswa siap dibagi</b>
      <p>${esc(teksPratinjau(n).replace(/^→\s*/, 'Akan menjadi '))}. Atur jumlahnya bila perlu, lalu tekan <b>Bagi acak</b>.</p></div>`;
  }
  // Pilih jumlah kolom yang paling seimbang (tidak ada kelompok yang "menyendiri" di baris terakhir).
  function aturKolom() {
    const w = $('alatKelompok'), n = hasilKelompok ? hasilKelompok.length : 1;
    const besar = $('modalAlat').querySelector('.modal').classList.contains('layar-penuh');
    const maks = Math.max(1, Math.floor(((w.clientWidth || 600) + 14) / (besar ? 270 : 215)));
    let kolom = Math.min(n, maks), skor = Infinity;
    for (let c = Math.min(n, maks); c >= 1; c--) {
      const baris = Math.ceil(n / c), s = (baris * c - n) + baris * 1.5;
      if (s < skor) { skor = s; kolom = c; }
    }
    w.style.setProperty('--kolom', kolom);
  }
  function gambarKelompok() {
    const w = $('alatKelompok');
    if (!hasilKelompok) { $('kelompokBar').hidden = true; w.classList.add('kosong'); w.innerHTML = kosongKelompokHTML(); return; }
    const total = hasilKelompok.reduce((a, g) => a + g.anggota.length, 0);
    $('kelompokBar').hidden = false; w.classList.remove('kosong');
    $('kelompokJudul').textContent = total + ' siswa dalam ' + hasilKelompok.length + ' kelompok';
    w.innerHTML = hasilKelompok.map((g, i) => `<div class="kelompok" style="--k:${WARNA[i % WARNA.length]};--d:${i * 70}ms">
      <div class="kelompok-head"><span class="kelompok-no">${i + 1}</span><b>Kelompok ${i + 1}</b><span class="kelompok-jml">${g.anggota.length} siswa</span></div>
      <ul>${g.anggota.map((a, j) => `<li${j === g.ketua ? ' class="ketua"' : ''}><span class="kel-av">${esc(inisialSiswa(a))}</span><span class="kel-nama">${esc(a)}</span>${j === g.ketua ? '<span class="kel-ketua">⭐ Ketua</span>' : ''}</li>`).join('')}</ul>
    </div>`).join('');
    aturKolom();
  }
  function bagiKelompok() {
    const n = daftarNama().slice();
    if (!n.length) { tampilkanToast('Isi daftar siswa dulu.'); keDaftarSiswa(); return; }
    const k = jumlahKelompokUntuk(n.length);
    if (k < 2) { tampilkanToast('Jumlah siswa terlalu sedikit untuk dibagi menjadi kelompok.'); return; }
    for (let i = n.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = n[i]; n[i] = n[j]; n[j] = t; }
    const g = []; for (let i = 0; i < k; i++) g.push({ anggota: [], ketua: -1 });
    n.forEach((x, i) => g[i % k].anggota.push(x));
    if ($('kelompokKetua').checked) g.forEach(x => {               // ketua acak dipindah ke urutan teratas
      const idx = Math.floor(Math.random() * x.anggota.length), nama = x.anggota.splice(idx, 1)[0];
      x.anggota.unshift(nama); x.ketua = 0;
    });
    // Jeda singkat "mengacak" agar terasa seperti diundi
    const tombol = $('kelompokTombol'), w = $('alatKelompok');
    tombol.disabled = true; w.classList.remove('kosong');
    w.innerHTML = g.map(() => '<div class="kelompok kelompok-skel"></div>').join('');
    hasilKelompok = g; aturKolom();
    SoundEffects.klik();
    setTimeout(() => { tombol.disabled = false; gambarKelompok(); SoundEffects.sukses(); }, kurangGerak() ? 0 : 450);
  }
  async function salinKelompok() {
    if (!hasilKelompok) return;
    const total = hasilKelompok.reduce((a, g) => a + g.anggota.length, 0);
    const teks = 'Pembagian kelompok (' + total + ' siswa)\n\n' + hasilKelompok.map((g, i) =>
      'Kelompok ' + (i + 1) + ':\n' + g.anggota.map((a, j) => (j + 1) + '. ' + a + (j === g.ketua ? ' (ketua)' : '')).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(teks); tampilkanToast('📋 Hasil disalin. Tempel di grup WhatsApp kelas.'); }
    catch (e) { window.prompt('Salin hasil ini:', teks); }
  }
  function keDaftarSiswa() { pindah('undian'); setTimeout(() => { $('alatNama').focus(); }, 80); }
  addEventListener('resize', () => { if (tabAktif === 'kelompok' && hasilKelompok) aturKolom(); });

  /* --- Timer --- */
  // Bunyi timer punya sakelar sendiri (tidak ikut tombol suara portal) agar alarm kelas tetap terdengar.
  const KB = 'eduplay_timer_bunyi';
  const Nada = (() => {
    let ctx = null;
    function siap() {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function bunyi(f, mulai, lama, tipe, vol) {
      const c = siap(); if (!c) return;
      try {
        const t = c.currentTime + mulai, o = c.createOscillator(), g = c.createGain();
        o.type = tipe; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + lama + 0.03);
      } catch (e) {}
    }
    return {
      siap,
      detik: () => bunyi(1046.5, 0, 0.1, 'square', 0.09),                                           // 5…1
      peringatan: () => { bunyi(880, 0, 0.2, 'triangle', 0.3); bunyi(880, 0.26, 0.2, 'triangle', 0.3); },  // 10 detik lagi
      semenit: () => { bunyi(659.25, 0, 0.4, 'sine', 0.22); bunyi(987.77, 0.2, 0.6, 'sine', 0.2); },        // 1 menit lagi
      alarm: () => { for (let i = 0; i < 4; i++) { bunyi(988, i * 0.17, 0.13, 'square', 0.16); bunyi(1318.5, i * 0.17, 0.13, 'sine', 0.1); } }
    };
  })();
  let bunyiAktif = localStorage.getItem(KB) !== '0';
  let durasi = 300, sisa = 300, akhir = 0, jalan = false, tick = null;
  let tanda60 = false, tanda10 = false, detikBunyi = 0, dering = false, tAlarm = null;
  const fmtW = s => { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function aturTanda() { tanda60 = sisa <= 60; tanda10 = sisa <= 10; detikBunyi = 0; }   // tanda yang sudah lewat tidak dibunyikan lagi
  function gambarTimer() {
    const pct = durasi ? Math.max(0, Math.min(1, sisa / durasi)) : 0, layar = $('timerLayar');
    $('timerAngka').textContent = fmtW(sisa);
    $('timerCincin').style.strokeDashoffset = String(100 - pct * 100);
    layar.classList.toggle('kritis', jalan && sisa <= 10);
    $('timerStatus').textContent = dering || sisa <= 0 ? 'Waktu habis!'
      : jalan ? (sisa <= 10 ? 'Segera habis!' : (durasi >= 120 && sisa <= 60 ? 'Kurang 1 menit' : 'Berjalan'))
      : (sisa < durasi ? 'Dijeda' : 'Siap');
    const b = $('timerMulai');
    b.classList.toggle('dering', dering);
    b.innerHTML = ic(dering ? 'stop' : jalan ? 'pause' : 'play');
    b.setAttribute('aria-label', dering ? 'Matikan alarm' : jalan ? 'Jeda' : (sisa < durasi && sisa > 0 ? 'Lanjutkan' : 'Mulai'));
  }
  function berhenti() { jalan = false; clearInterval(tick); }
  function hentikanAlarm() {
    if (!dering) return;
    dering = false; clearInterval(tAlarm);
    if (navigator.vibrate) navigator.vibrate(0);
    gambarTimer();
  }
  function mulaiAlarm() {
    dering = true; let putaran = 0;
    const satu = () => { if (bunyiAktif) Nada.alarm(); if (++putaran >= 9) hentikanAlarm(); };
    satu(); tAlarm = setInterval(satu, 1150);                // ±10 detik, atau sampai tombol "Matikan alarm" ditekan
    if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
    gambarTimer();
  }
  function aturTimer(detik) { hentikanAlarm(); berhenti(); durasi = sisa = Math.max(5, Math.min(5999, Math.round(detik))); aturTanda(); $('timerLayar').classList.remove('habis'); gambarTimer(); }
  function cekBunyi() {
    if (!bunyiAktif) return;
    if (!tanda60 && durasi >= 120 && sisa <= 60) { tanda60 = true; if (sisa > 55) Nada.semenit(); }
    if (!tanda10 && sisa <= 10) { tanda10 = true; if (sisa > 6) Nada.peringatan(); }
    const d = Math.ceil(sisa);
    if (d >= 1 && d <= 5 && d !== detikBunyi) { detikBunyi = d; Nada.detik(); }
  }
  function mulaiJeda() {
    if (dering) { hentikanAlarm(); return; }
    if (jalan) { sisa = (akhir - Date.now()) / 1000; berhenti(); gambarTimer(); return; }
    if (sisa <= 0) { sisa = durasi; aturTanda(); }
    if (bunyiAktif) Nada.siap();                             // membuka izin audio lewat ketukan pengguna (wajib di iPhone)
    $('timerLayar').classList.remove('habis');
    akhir = Date.now() + sisa * 1000; jalan = true;
    tick = setInterval(() => {
      sisa = (akhir - Date.now()) / 1000;
      if (sisa <= 0) {
        sisa = 0; berhenti(); $('timerLayar').classList.add('habis');
        mulaiAlarm();
        tampilkanToast('⏰ Waktu habis!');
        return;
      }
      cekBunyi();
      gambarTimer();
    }, 200);
    gambarTimer();
  }
  function geserWaktu(d) {
    hentikanAlarm();
    if (jalan) { akhir += d * 1000; sisa = Math.max(0, (akhir - Date.now()) / 1000); }
    else sisa = Math.max(0, sisa + d);
    if (sisa > durasi) durasi = sisa;
    if (sisa > 60) tanda60 = false;                          // waktu ditambah → peringatan bisa berbunyi lagi
    if (sisa > 10) tanda10 = false;
    if (sisa > 5) detikBunyi = 0;
    gambarTimer();
  }
  function tesBunyi() {
    Nada.siap(); Nada.peringatan();
    setTimeout(() => Nada.detik(), 700);
    setTimeout(() => Nada.alarm(), 1100);
    if (!bunyiAktif) tampilkanToast('Bunyi timer sedang mati. Nyalakan sakelarnya agar alarm terdengar.');
  }
  $('timerBunyi').checked = bunyiAktif;
  $('timerBunyi').addEventListener('change', e => {
    bunyiAktif = e.target.checked;
    try { localStorage.setItem(KB, bunyiAktif ? '1' : '0'); } catch (err) {}
    if (bunyiAktif) Nada.siap(); else if (dering) hentikanAlarm();
    tampilkanToast(bunyiAktif ? '🔔 Bunyi timer menyala' : '🔕 Bunyi timer dimatikan');
  });

  /* --- Dadu --- */
  let jmlDadu = 1, riwayatDadu = [];
  const TITIK = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[29, 29], [50, 50], [71, 71]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[29, 29], [71, 29], [50, 50], [29, 71], [71, 71]], 6: [[30, 27], [70, 27], [30, 50], [70, 50], [30, 73], [70, 73]] };
  const muka = n => `<svg viewBox="0 0 100 100" class="dadu" role="img" aria-label="Dadu ${n}"><defs><linearGradient id="dg${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#ECE9F7"/></linearGradient></defs><rect x="5" y="5" width="90" height="90" rx="22" fill="url(#dg${n})" stroke="#D9D5EC" stroke-width="2"/>${TITIK[n].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="8.5" fill="#26224F"/>`).join('')}</svg>`;
  function lemparDadu() {
    let i = 0; const langkah = kurangGerak() ? 0 : 10;
    $('daduWadah').classList.remove('berhenti');
    (function jalan2() {
      const hasil = []; for (let k = 0; k < jmlDadu; k++) hasil.push(1 + Math.floor(Math.random() * 6));
      $('daduWadah').innerHTML = hasil.map(muka).join('');
      if (i >= langkah) {
        $('daduWadah').classList.add('berhenti');
        const total = hasil.reduce((a, b) => a + b, 0);
        $('daduTotal').textContent = jmlDadu > 1 ? 'Jumlah: ' + total : 'Hasil: ' + total;
        riwayatDadu.unshift(jmlDadu > 1 ? hasil.join(' + ') + ' = ' + total : String(total));
        riwayatDadu = riwayatDadu.slice(0, 8);
        $('daduRiwayat').innerHTML = '<span class="catatan">Riwayat:</span>' + riwayatDadu.map(r => `<span class="tag">${esc(r)}</span>`).join('');
        SoundEffects.sukses(); return;
      }
      SoundEffects.klik(); i++;
      setTimeout(jalan2, 55 + i * 12);
    })();
  }

  /* --- Papan skor --- */
  let tim = baca(KS, null);
  if (!Array.isArray(tim) || tim.length < 2) tim = [{ n: 'Tim A', s: 0 }, { n: 'Tim B', s: 0 }];
  const simpanSkor = () => simpan(KS, tim);
  function gambarSkor() {
    const maks = Math.max.apply(null, tim.map(t => t.s));
    const unggul = maks > 0 && tim.filter(t => t.s === maks).length === 1 ? maks : -1;
    $('skorGrid').innerHTML = tim.map((t, i) => `<div class="tim${t.s === unggul ? ' unggul' : ''}" style="--w:${WARNA[i % WARNA.length]}">
      ${t.s === unggul ? `<span class="tim-mahkota" title="Unggul">${ic('crown')}</span>` : ''}
      ${tim.length > 2 ? `<button class="icon-btn kecil tim-hapus" data-act="skor-hapus" data-i="${i}" aria-label="Hapus ${esc(t.n)}">${ic('x')}</button>` : ''}
      <input class="tim-nama" data-i="${i}" value="${esc(t.n)}" maxlength="20" aria-label="Nama tim ${i + 1}">
      <div class="tim-skor" aria-live="polite">${t.s}</div>
      <div class="tim-aksi">
        <button class="bulat-btn" data-act="skor-ubah" data-i="${i}" data-v="-1" aria-label="Kurangi 1 poin">${ic('minus')}</button>
        <button class="bulat-btn tim-tambah" data-act="skor-ubah" data-i="${i}" data-v="1" aria-label="Tambah 1 poin">${ic('plus')}</button>
        <button class="bulat-btn" data-act="skor-ubah" data-i="${i}" data-v="5" aria-label="Tambah 5 poin">+5</button>
      </div>
    </div>`).join('');
  }
  $('skorGrid').addEventListener('input', e => { const i = e.target.dataset.i; if (i !== undefined && e.target.classList.contains('tim-nama')) { tim[i].n = e.target.value; simpanSkor(); } });

  /* --- Tab --- */
  function pindah(t) {
    tabAktif = t;
    document.querySelectorAll('#modalAlat [data-act="alat-tab"]').forEach(b => { const on = b.dataset.v === t; b.classList.toggle('aktif', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('#modalAlat [data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t; });
    $('modalAlat').querySelector('.alat-isi').scrollTop = 0;
    if (t === 'kelompok') { perbaruiKelompok(); requestAnimationFrame(aturKolom); }
  }

  // Samakan kelas .layar-penuh dengan status layar penuh asli (tampilan membesar & seimbang)
  document.addEventListener('fullscreenchange', () => {
    const m = $('modalAlat').querySelector('.modal');
    m.classList.toggle('layar-penuh', document.fullscreenElement === m);
    setTimeout(() => { if (tabAktif === 'kelompok' && hasilKelompok) aturKolom(); }, 120);
  });

  $('alatNama').value = localStorage.getItem(KN) || '';
  $('alatNama').addEventListener('input', () => { try { localStorage.setItem(KN, $('alatNama').value); } catch (e) {} perbaruiInfoNama(); });
  perbaruiInfoNama(); gambarTimer(); gambarSkor(); $('daduWadah').innerHTML = muka(6);

  function aksi(a, el) {
    switch (a) {
      case 'alat-tab': pindah(el.dataset.v); SoundEffects.klik(); break;
      case 'alat-undi': undi(); break;
      case 'alat-ulang': ulangUndian(); break;
      case 'alat-kelompok': bagiKelompok(); break;
      case 'kelompok-geser': nilaiKelompok[modeKelompok] = Math.max(2, Math.min(20, nilaiKelompok[modeKelompok] + Number(el.dataset.v))); perbaruiKelompok(); SoundEffects.klik(); break;
      case 'kelompok-mode': modeKelompok = el.dataset.v; perbaruiKelompok(); SoundEffects.klik(); break;
      case 'kelompok-salin': salinKelompok(); break;
      case 'kelompok-ubah-daftar': keDaftarSiswa(); break;
      case 'timer-set': aturTimer(Number(el.dataset.v)); break;
      case 'timer-mulai': mulaiJeda(); break;
      case 'timer-ulang': aturTimer(durasi); break;
      case 'timer-geser': geserWaktu(Number(el.dataset.v)); break;
      case 'timer-custom': { const m = Number($('timerMenit').value) || 0; if (m > 0) aturTimer(m * 60); break; }
      case 'timer-tes': tesBunyi(); break;
      case 'dadu-geser': jmlDadu = Math.max(1, Math.min(4, jmlDadu + Number(el.dataset.v))); $('daduJumlah').textContent = jmlDadu; break;
      case 'dadu-lempar': lemparDadu(); break;
      case 'skor-ubah': { const t = tim[Number(el.dataset.i)]; t.s = Math.max(0, t.s + Number(el.dataset.v)); simpanSkor(); gambarSkor(); SoundEffects.klik(); break; }
      case 'skor-tambah': if (tim.length < 6) { tim.push({ n: 'Tim ' + String.fromCharCode(65 + tim.length), s: 0 }); simpanSkor(); gambarSkor(); } else tampilkanToast('Maksimal 6 tim.'); break;
      case 'skor-hapus': tim.splice(Number(el.dataset.i), 1); simpanSkor(); gambarSkor(); break;
      case 'skor-nol': if (confirm('Jadikan semua skor 0?')) { tim.forEach(t => { t.s = 0; }); simpanSkor(); gambarSkor(); } break;
      case 'alat-layar': {
        const m = $('modalAlat').querySelector('.modal');
        if (document.fullscreenElement) { jalankanJanji(document.exitFullscreen()); break; }
        const tataUlang = () => setTimeout(() => { if (tabAktif === 'kelompok' && hasilKelompok) aturKolom(); }, 120);
        if (m.classList.contains('layar-penuh')) { m.classList.remove('layar-penuh'); tataUlang(); break; }   // keluar dari mode cadangan
        if (m.requestFullscreen) jalankanJanji(m.requestFullscreen());
        else { m.classList.add('layar-penuh'); tataUlang(); }   // iPhone/iPad: bentangkan modal memenuhi layar
        break;
      }
    }
  }
  return { buka(t) { pindah(t || tabAktif); bukaModal('modalAlat'); }, aksi };
})();

/* ================= BANTUAN & HUBUNGI ADMIN ================= */
function nomorWA(n) { let d = String(n || '').replace(/\D/g, ''); if (d.indexOf('0') === 0) d = '62' + d.slice(1); else if (d.indexOf('8') === 0) d = '62' + d; return d.length >= 9 ? d : ''; }
function hubungiAdmin() {
  const n = nomorWA(SETTINGS.wa_admin);
  if (!n) { tutupSemuaModal(); $('diskusi').scrollIntoView({ behavior: 'smooth' }); tampilkanToast('Tulis pertanyaanmu di Papan Masukan, ya.'); return; }
  window.open('https://wa.me/' + n + '?text=' + encodeURIComponent('Halo admin ' + CONFIG.NAMA + ', saya mau bertanya tentang portal.'), '_blank', 'noopener,noreferrer');
}
function bukaBantuan() {
  $('bantuanPasang').hidden = !promptPasang;
  $('bantuanWA').textContent = nomorWA(SETTINGS.wa_admin) ? '💬 Hubungi Admin lewat WhatsApp' : '💬 Tanya di Papan Masukan';
  bukaModal('modalBantuan');
}

/* ================= MASKOT INTERAKTIF (aktif bila CONFIG.MASKOT.sapa diisi) ================= */
(() => {
  const m = CONFIG.MASKOT || {}; if (!m.sapa) return;
  const tombol = $('maskot'), img = $('maskotImg'), balon = $('maskotBalon');
  const PESAN = ['Ayo belajar sambil bermain! 🎮', 'Kamu hebat! ⭐', 'Coba tombol Acak, yuk! 🎲', 'Jangan lupa minum air ya 💧', 'Bingung? Tanya guru dulu 🙋', 'Satu game lagi? 😄', 'Belajar itu seru! 📚'];
  img.onerror = () => { tombol.hidden = true; };
  img.src = m.sapa; tombol.hidden = false;
  // Maskot setinggi logo bertulisan: kepala sejajar tepi atas, kaki sejajar tepi bawah
  function aturUkuran() {
    const lk = $('heroLockup'); if (tombol.hidden || !lk) return;
    const L = lk.getBoundingClientRect(), kiri = tombol.previousElementSibling.getBoundingClientRect();
    if (L.height > 40) { img.style.height = Math.round(L.height) + 'px'; tombol.style.marginTop = Math.round(L.top - kiri.top) + 'px'; }
  }
  $('heroLockup').addEventListener('load', aturUkuran);
  img.addEventListener('load', aturUkuran);
  addEventListener('resize', aturUkuran);
  if (window.ResizeObserver) new ResizeObserver(() => aturUkuran()).observe(tombol.previousElementSibling);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(aturUkuran);
  setTimeout(aturUkuran, 300);
  let i = -1;
  tombol.addEventListener('click', () => {
    i = (i + 1 + Math.floor(Math.random() * (PESAN.length - 1))) % PESAN.length;
    balon.textContent = PESAN[i];
    tombol.classList.remove('lompat'); void tombol.offsetWidth; tombol.classList.add('lompat');
    SoundEffects.sukses();
  });
})();

/* ================= KLIK FITUR ================= */
const AKSI_ALAT = /^(alat-(?!$)|kelompok-|timer-|dadu-|skor-)/;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a !== 'alat' && AKSI_ALAT.test(a)) { Alat.aksi(a, el); return; }
  switch (a) {
    case 'alat': e.preventDefault(); tutupSemuaModal(); SoundEffects.klik(); Alat.buka(el.dataset.v); break;
    case 'bantuan': e.preventDefault(); tutupSemuaModal(); SoundEffects.klik(); bukaBantuan(); break;
    case 'hubungi-admin': hubungiAdmin(); break;
    case 'panggung-tutup': Panggung.tutup(); break;
    case 'panggung-tab': Panggung.tabBaru(); break;
    case 'panggung-layar': Panggung.layarPenuh(); break;
    case 'kejutan-lagi': Kejutan.putar(); break;
    case 'kejutan-main': if (Kejutan.pilihan) { tutupModal('modalKejutan'); mainkanGame(Kejutan.pilihan.id); } break;
    case 'kejutan-detail': if (Kejutan.pilihan) { const id = Kejutan.pilihan.id; tutupModal('modalKejutan'); setTimeout(() => bukaDetail(id), 50); } break;
    case 'menu-toggle': { const t = $(el.dataset.v); if (t) t.click(); perbaruiMenu(); break; }
  }
});
function perbaruiMenu() {
  const root = document.documentElement;
  $('menuKelas').setAttribute('aria-pressed', root.classList.contains('mode-kelas'));
  $('menuTema').setAttribute('aria-pressed', root.getAttribute('data-tema') === 'dark');
  $('menuSuara').setAttribute('aria-pressed', SoundEffects.isAktif);
}

/* ================= PENGHALANG SALIN KONTEN =================
   Penghalang ringan: mencegah salin teks, klik kanan, seret/simpan gambar, dan pintasan lihat kode (Ctrl+U, F12, dll.).
   Kotak isian, panel admin, teks link QR, dan tombol "Salin link" tetap normal. Atur di config.js → LINDUNGI. */
(() => {
  if (CONFIG.LINDUNGI === false) return;
  document.documentElement.classList.add('terlindungi');
  const BEBAS = 'input, textarea, select, [contenteditable="true"], .boleh-salin, .qr-link, #modalAdmin, #modalLogin';
  const bebas = el => !!(el && el.closest && el.closest(BEBAS));
  let terakhir = 0;
  const tolak = e => {
    e.preventDefault(); e.stopPropagation();
    const t = Date.now(); if (t - terakhir > 4000) { terakhir = t; tampilkanToast('🔒 Konten ' + CONFIG.NAMA + ' dilindungi hak cipta.'); }
  };
  addEventListener('contextmenu', e => { if (!bebas(e.target)) tolak(e); }, true);
  addEventListener('dragstart', e => { if (!bebas(e.target)) e.preventDefault(); }, true);
  addEventListener('selectstart', e => { if (!bebas(e.target)) e.preventDefault(); }, true);
  ['copy', 'cut'].forEach(n => addEventListener(n, e => { if (!bebas(e.target) && !bebas(document.activeElement)) tolak(e); }, true));
  addEventListener('keydown', e => {
    const h = /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : String(e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    const lihatKode = h === 'f12' || String(e.key) === 'F12'
      || (mod && (e.shiftKey || e.altKey) && 'ijck'.indexOf(h) !== -1 && h.length === 1)
      || (mod && 'usp'.indexOf(h) !== -1 && h.length === 1);
    const salin = mod && !e.shiftKey && !e.altKey && 'cxa'.indexOf(h) !== -1 && h.length === 1 && !bebas(document.activeElement);
    if (lihatKode || salin) tolak(e);
  }, true);
})();
