// Menghubungkan halaman dengan pekerja latar, pratinjau slide, dan pembuat PowerPoint.
import { TEMA, susunDek } from './dek.js';
import { gambarSlide, pakaiTema } from './pratinjau.js';
import { penulis } from './bahasa.js';
import { TEKS } from './teks.js';
import { NAMA_TOKO } from './contoh.js';

const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const ingat = { baca: (k) => { try { return localStorage.getItem(`rekap-${k}`); } catch { return null; } }, tulis: (k, v) => { try { localStorage.setItem(`rekap-${k}`, v); } catch { /* penyimpanan dimatikan, tidak apa-apa */ } } };
const pelan = matchMedia('(prefers-reduced-motion: reduce)'), URUTAN = ['tanggal', 'omzet', 'harga', 'jumlah', 'cabang', 'kategori', 'produk', 'nomor', 'banyakTransaksi'];
// Tombol di ujung tidak dimatikan sungguhan, supaya fokus papan ketik tidak hilang
const mati = (tombol, ya) => (ya ? tombol.setAttribute('aria-disabled', 'true') : tombol.removeAttribute('aria-disabled'));

const diminta = new URLSearchParams(location.search).get('lang'), K = {
  bahasa: ['id', 'en'].includes(diminta) ? diminta : ingat.baca('bahasa') === 'en' ? 'en' : 'id', tema: 'biru', toko: null, logo: null, berkas: null,      // berkas null berarti data contoh
  kenal: null, info: null, hasil: null, dek: null, ke: 0,
};
const T = () => TEKS[K.bahasa], namaToko = () => K.toko?.trim() || (K.berkas ? T().tokoKosong : NAMA_TOKO[K.bahasa]);

// ---------- pekerja latar ----------
const pekerja = new Worker(new URL('./pekerja.js', import.meta.url), { type: 'module' }), tunggu = new Map(); let nomor = 0;
pekerja.onmessage = ({ data }) => { tunggu.get(data.id)?.(data); tunggu.delete(data.id); };
pekerja.onerror = () => { for (const f of tunggu.values()) f({ galat: 'rusak' }); tunggu.clear(); };
const minta = (perintah, isi = {}, pindah = []) => new Promise((ok) => { const id = ++nomor; tunggu.set(id, ok); pekerja.postMessage({ id, perintah, isi }, pindah); });

// ---------- bahasa halaman ----------
const asli = new Map();
function pasangBahasa() {
  const h = K.bahasa === 'en' ? TEKS.en.halaman : null; document.documentElement.lang = K.bahasa; document.title = T().dokumen;
  for (const [atribut, baca, tulis] of [['data-t', (e) => e.textContent, (e, v) => { e.textContent = v; }], ['data-t-label', (e) => e.getAttribute('aria-label'), (e, v) => e.setAttribute('aria-label', v)]]) for (const e of $$(`[${atribut}]`)) { const kunci = `${atribut}|${e.getAttribute(atribut)}`; if (!asli.has(kunci)) asli.set(kunci, baca(e)); tulis(e, h?.[e.getAttribute(atribut)] ?? asli.get(kunci)); }
  for (const b of $$('[data-bahasa]')) b.setAttribute('aria-pressed', b.dataset.bahasa === K.bahasa); $('#unduh-contoh').href = T().contohExcel; $('#unduh-templat').href = T().templat; tulisLogo();
}

// ---------- menampilkan hasil ----------
function gambarSemua({ awal = false } = {}) {
  const P = penulis(K.bahasa), { info, hasil } = K; K.dek = susunDek(hasil, { toko: namaToko(), bahasa: K.bahasa, tema: K.tema, logo: K.logo, baris: info.baris, awal: info.awal, akhir: info.akhir }); const { slide } = K.dek; K.ke = Math.min(K.ke, slide.length - 1);
  pakaiTema(document.documentElement, TEMA[K.tema]); $('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--panggung').trim() || '#081C36';
  const rel = $('#rel'), strip = $('#strip'), fokusStrip = strip.contains(document.activeElement);
  rel.replaceChildren(...slide.map((s, i) => { const b = document.createElement('div'); b.className = 'lembar'; b.setAttribute('role', 'group'); b.setAttribute('aria-roledescription', 'slide'); b.setAttribute('aria-label', T().posisi(i + 1, slide.length, s.bagian)); b.append(gambarSlide(K.dek, s)); return b; }));
  strip.replaceChildren(...slide.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; const g = document.createElement('span'); g.className = 'mini-gambar'; g.setAttribute('aria-hidden', 'true'); g.append(gambarSlide(K.dek, s)); const n = document.createElement('span'); n.className = 'mini-nama'; const ke = document.createElement('span'); ke.className = 'tersembunyi'; ke.textContent = T().posisi(i + 1, slide.length, ''); n.append(ke, s.bagian); b.append(g, n); b.onclick = () => keSlide(i); return b; }));
  $('#tumpukan').replaceChildren(...[4, 3, 2].filter((i) => slide[i]).map((i) => { const d = document.createElement('div'); d.append(gambarSlide(K.dek, slide[i])); return d; }));
  if (awal && !pelan.matches) rel.firstElementChild?.classList.add('digambar'); keSlide(K.ke, false); if (fokusStrip) strip.children[K.ke]?.focus({ preventScroll: true });
  const pilih = $('#bulan'); pilih.replaceChildren(...[...info.bulan].reverse().map((b) => { const o = new Option(P.bulanTahun(b.kunci) + (b.penuh ? '' : ` (${T().belumPenuh(b.sampai)})`), b.kunci); o.selected = b.kunci === hasil.bulan; return o; }));
}

function tulisKartu() {
  const t = T(), P = penulis(K.bahasa), { info, kenal, berkas } = K, bidang = URUTAN.filter((k) => kenal.peta[k] >= 0); $('#nama-data').textContent = berkas || t.dataContoh; $('#ket-data').hidden = !!berkas; $('#ket-data').textContent = t.ketContoh;
  const fakta = [[t.baris, info.baris], [t.bulan, info.bulan.length], info.cabang && [t.cabang, info.cabang], info.kategori ? [t.kategori, info.kategori] : info.produk && [t.produk, info.produk]].filter(Boolean); $('#fakta-data').replaceChildren(...fakta.map(([n, v]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = n; b.textContent = P.angka(v); d.append(a, b); return d; }));
  $('#kolom-terbaca').hidden = !berkas; $('#kolom-terbaca').textContent = `${t.kolomTerbaca(bidang.map((b) => t.bidang[b]).join(', '))}${kenal.adaTarget ? ` ${t.targetAda}` : ''}`;
  const l = $('#lewat'), { jumlah, contoh } = info.lewat; l.hidden = !jumlah; if (jumlah) { $('summary', l).textContent = t.lewat(P.angka(jumlah)); $('ul', l).replaceChildren(...contoh.map((x) => t.lewatBaris[x.sebab](P.angka(x.baris))).concat(jumlah > contoh.length ? [t.lewatSisa(P.angka(jumlah - contoh.length))] : []).map((s) => { const li = document.createElement('li'); li.textContent = s; return li; })); }
  $('#tombol-kolom').hidden = $('#tombol-contoh').hidden = !berkas; $('#unduh-contoh').hidden = $('#unduh-templat').hidden = !!berkas; $('#toko').placeholder = namaToko(); if (K.toko === null) $('#toko').value = berkas ? '' : NAMA_TOKO[K.bahasa];
}
function tulisGalat(kode) { const g = $('#galat'); g.hidden = !kode; g.textContent = kode ? T().galat[kode] || T().galat.rusak : ''; }
const sibuk = (s) => { $('.hasil').toggleAttribute('data-sibuk', !!s); if (s) $('#status').textContent = s; };

/** Menerima balasan pekerja. Kalau kolomnya belum jelas, tanyakan dulu */
function terima(balas, { nama = null } = {}) {
  if (balas.galat && balas.galat !== 'kolom' && balas.galat !== 'kosongData') { tulisGalat(balas.galat); return false; }
  if (balas.galat) { K.menunggu = { nama, kenal: balas.kenal }; bukaKolom(balas.kenal, balas.galat); return false; }
  Object.assign(K, { berkas: nama, kenal: balas.kenal, info: balas.info, hasil: balas.hasil, menunggu: null }); tulisGalat(null); return true;
}

async function muatContoh(awal = false) { const balas = await minta('contoh', { bahasa: K.bahasa }); if (terima(balas)) { gambarSemua({ awal }); tulisKartu(); } }

async function muatBerkas(berkas) {
  tulisGalat(null); sibuk(T().membaca(berkas.name)); const bita = await berkas.arrayBuffer().catch(() => null); if (!bita) { sibuk(''); tulisGalat('rusak'); return; }
  const balas = await minta('berkas', { bita, nama: berkas.name }, [bita]); sibuk(''); $('#status').textContent = '';
  if (terima(balas, { nama: berkas.name })) selesaiBaca();
}
function selesaiBaca() { K.ke = 0; gambarSemua(); tulisKartu(); $('#status').textContent = T().berhasil(K.berkas, K.dek.slide.length); }

// ---------- korsel ----------
const rel = $('#rel'); let tujuan = null, jeda;
function keSlide(i, halus = true) { const n = K.dek.slide.length; i = Math.max(0, Math.min(n - 1, i)); tujuan = i; rel.scrollTo({ left: i * rel.clientWidth, behavior: halus && !pelan.matches ? 'smooth' : 'instant' }); tandai(i); }
function tandai(i) {
  K.ke = i; const { slide } = K.dek, n = slide.length; $('#posisi').textContent = T().posisi(i + 1, n, slide[i].bagian); mati($('#sebelum'), i === 0); mati($('#sesudah'), i === n - 1);
  $$('.mini').forEach((m, j) => { if (j === i) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); }); $$('.lembar').forEach((l, j) => { l.inert = j !== i; });
  const m = $('#strip').children[i], s = $('#strip'); if (m && s.scrollWidth > s.clientWidth) s.scrollTo({ left: m.offsetLeft - (s.clientWidth - m.offsetWidth) / 2, behavior: pelan.matches ? 'instant' : 'smooth' });
}
const berhenti = () => { if (!K.dek) return; const i = Math.round(rel.scrollLeft / rel.clientWidth); tujuan = null; if (i !== K.ke) tandai(Math.max(0, Math.min(K.dek.slide.length - 1, i))); };
rel.addEventListener('scroll', () => { clearTimeout(jeda); jeda = setTimeout(berhenti, 140); }, { passive: true }); rel.addEventListener('scrollend', () => { clearTimeout(jeda); berhenti(); });
rel.addEventListener('keydown', (e) => { const g = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (g) { e.preventDefault(); keSlide((tujuan ?? K.ke) + g); } });
$('#sebelum').onclick = () => keSlide((tujuan ?? K.ke) - 1); $('#sesudah').onclick = () => keSlide((tujuan ?? K.ke) + 1);
new ResizeObserver(() => { if (K.dek) rel.scrollTo({ left: K.ke * rel.clientWidth, behavior: 'instant' }); }).observe(rel);

// ---------- layar penuh ----------
const layar = $('#layar'), keLayar = (i) => { const { slide } = K.dek; i = Math.max(0, Math.min(slide.length - 1, i)); $('#layar-slide').replaceChildren(gambarSlide(K.dek, slide[i])); $('#layar-posisi').textContent = T().posisi(i + 1, slide.length, slide[i].bagian); mati($('#layar-sebelum'), i === 0); mati($('#layar-sesudah'), i === slide.length - 1); keSlide(i, false); };
$('#buka-layar').onclick = () => { if (!K.dek) return; keLayar(K.ke); layar.showModal(); layar.requestFullscreen?.().catch(() => {}); };
layar.addEventListener('close', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('#layar-slide').replaceChildren(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && layar.open) layar.close(); });
document.addEventListener('keydown', (e) => { if (!layar.open) return; const g = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1, Home: -99, End: 99 }[e.key] ?? (e.key === ' ' && e.target.tagName !== 'BUTTON' ? 1 : 0); if (g) { e.preventDefault(); keLayar(K.ke + g); } });
$('#layar-slide').onclick = (e) => keLayar(K.ke + (e.clientX < innerWidth * .25 && innerWidth > innerHeight ? -1 : 1)); $('#layar-sebelum').onclick = () => keLayar(K.ke - 1); $('#layar-sesudah').onclick = () => keLayar(K.ke + 1);

// ---------- mencocokkan kolom ----------
const dialog = $('#dialog-kolom');
function bukaKolom(kenal, galat) {
  const t = T(), P = penulis(K.bahasa), huruf = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }, isi = (a) => a.map((v) => (v?.tanggal !== undefined ? P.tanggal(Math.floor(v.tanggal / 864e5)) : typeof v === 'number' ? P.angka(v) : String(v).slice(0, 24))).join(', ');
  $('#pilihan-kolom').replaceChildren(...URUTAN.map((b) => {
    const d = document.createElement('div'), l = document.createElement('label'), s = document.createElement('select'), c = document.createElement('p'); s.id = `kolom-${b}`; s.name = b; l.htmlFor = s.id; l.textContent = t.bidang[b]; if (b === 'tanggal' || b === 'omzet') { const w = document.createElement('span'); w.textContent = ` (${t.wajib})`; l.append(w); }
    s.append(new Option(t.tidakAda, -1)); kenal.judul.forEach((j, i) => { if (j || kenal.contoh[i].length) s.append(new Option(t.kolomKe(huruf(i), j), i)); }); s.value = kenal.peta[b] ?? -1; c.id = `isi-${b}`; c.className = 'kecil'; s.setAttribute('aria-describedby', c.id);
    const tulis = () => { const a = s.value >= 0 ? kenal.contoh[s.value] : []; c.textContent = a.length ? t.misal(isi(a)) : ''; }; s.onchange = tulis; tulis(); d.append(l, s, c); return d;
  }));
  const g = $('#galat-kolom'); g.hidden = !galat; g.textContent = galat ? t.galat[galat] : ''; if (!dialog.open) dialog.showModal();
}
$('#tombol-kolom').onclick = () => bukaKolom(K.kenal);
$('#form-kolom').addEventListener('submit', async (e) => {
  e.preventDefault(); const peta = {}; for (const s of $$('#pilihan-kolom select')) if (+s.value >= 0) peta[s.name] = +s.value; const g = $('#galat-kolom');
  if (!('tanggal' in peta) || !('omzet' in peta || ('harga' in peta && 'jumlah' in peta))) { g.hidden = false; g.textContent = T().perluKolom; $(`#kolom-${'tanggal' in peta ? 'omzet' : 'tanggal'}`).focus(); return; }
  const nama = K.menunggu?.nama ?? K.berkas, balas = await minta('kolom', { peta }); if (balas.galat) { g.hidden = false; g.textContent = T().galat[balas.galat] || T().galat.rusak; return; } const selesai = terima(balas, { nama }); dialog.close(); if (selesai) selesaiBaca();
});
dialog.addEventListener('close', async () => { if (!K.menunggu) return; K.menunggu = null; if (K.berkas) { K.berkas = null; K.toko = null; } await muatContoh(); });      // batal mencocokkan: kembali ke data contoh, karena data di pekerja sudah berganti
for (const b of $$('[data-tutup]')) b.onclick = () => b.closest('dialog').close(); for (const d of [dialog, layar]) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });

// ---------- masukan ----------
$('#berkas').onchange = (e) => { const [b] = e.target.files; e.target.value = ''; if (b) muatBerkas(b); };
$('#tombol-contoh').onclick = () => { K.toko = null; K.berkas = null; K.ke = 0; muatContoh(); };
const lepas = $('#lepas'); let masuk = 0; const bawaFile = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', (e) => { if (bawaFile(e)) { masuk++; lepas.hidden = false; } }); addEventListener('dragleave', (e) => { if (bawaFile(e) && --masuk <= 0) { masuk = 0; lepas.hidden = true; } }); addEventListener('dragover', (e) => { if (bawaFile(e)) e.preventDefault(); }); addEventListener('drop', (e) => { if (!bawaFile(e)) return; e.preventDefault(); masuk = 0; lepas.hidden = true; const [b] = e.dataTransfer.files; if (b) muatBerkas(b); });
let ketik; $('#toko').oninput = (e) => { K.toko = e.target.value; clearTimeout(ketik); ketik = setTimeout(() => { if (K.dek) gambarSemua(); }, 250); };
$('#bulan').onchange = async (e) => { const balas = await minta('bulan', { kunci: +e.target.value }); if (balas.hasil) { K.hasil = balas.hasil; gambarSemua(); } };
for (const r of $$('[name="tema"]')) r.onchange = () => { K.tema = r.value; if (K.dek) gambarSemua(); };
for (const b of $$('[data-bahasa]')) b.onclick = async () => { if (K.bahasa === b.dataset.bahasa) return; K.bahasa = b.dataset.bahasa; ingat.tulis('bahasa', K.bahasa); pasangBahasa(); const bulan = K.hasil?.bulan; if (K.berkas) { gambarSemua(); tulisKartu(); } else { const lama = K.ke; await muatContoh(); if (bulan && bulan !== K.hasil.bulan) { K.hasil = (await minta('bulan', { kunci: bulan })).hasil; gambarSemua(); } keSlide(lama, false); } $('#status').textContent = ''; };

// ---------- logo ----------
function tulisLogo() { $('#label-logo').textContent = T().tambahLogo; $('#hapus-logo').textContent = T().hapusLogo; $('#label-logo').hidden = !!K.logo; $('#hapus-logo').hidden = !K.logo; }
$('#logo').onchange = async (e) => {
  const [b] = e.target.files; e.target.value = ''; if (!b) return; const url = URL.createObjectURL(b), g = new Image();
  try {
    g.src = url; await g.decode(); const lebar = g.naturalWidth || 600, tinggi = g.naturalHeight || 300, s = Math.min(1, 800 / Math.max(lebar, tinggi)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(lebar * s)); c.height = Math.max(1, Math.round(tinggi * s)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0, c.width, c.height);
    // Logo gelap di atas latar tembus pandang tidak akan terlihat di sampul yang gelap, jadi diberi alas putih
    const p = x.getImageData(0, 0, c.width, c.height).data; let isi = 0, terang = 0, tembus = 0; for (let i = 0; i < p.length; i += 4 * 7) { if (p[i + 3] < 40) tembus++; else { isi++; terang += (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114) / 255; } } K.logo = { data: c.toDataURL('image/png'), w: c.width, h: c.height, alas: tembus > (isi + tembus) * .04 && terang / (isi || 1) < .72 }; $('#status').textContent = '';
  } catch { $('#status').textContent = T().gagalLogo; } finally { URL.revokeObjectURL(url); } tulisLogo(); if (K.dek) gambarSemua();
};
$('#hapus-logo').onclick = () => { K.logo = null; tulisLogo(); gambarSemua(); $('#logo').focus(); };

// ---------- mengunduh ----------
let pustaka; const muatPustaka = () => pustaka ??= Promise.all([import('./pptx.js'), new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = 'vendor/pptxgen.bundle.js'; s.onload = () => ok(window.PptxGenJS); s.onerror = gagal; document.head.append(s); })]).catch((g) => { pustaka = null; throw g; });
const tombol = $('#unduh'); for (const e of ['pointerenter', 'focus', 'touchstart']) tombol.addEventListener(e, () => muatPustaka().catch(() => {}), { once: true, passive: true });
$('#pengaturan').addEventListener('submit', async (e) => {
  e.preventDefault(); if (!K.dek || tombol.getAttribute('aria-busy') === 'true') return; const status = $('#status'), tulisan = $('span', tombol); tombol.setAttribute('aria-busy', 'true'); tulisan.textContent = T().menyusun; status.textContent = '';
  try { const [{ buatPptx }, Pptx] = await muatPustaka(), bita = await buatPptx(K.dek, Pptx), nama = `${K.dek.judul.replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim()}.pptx`, url = URL.createObjectURL(new Blob([bita], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })), a = document.createElement('a'); a.href = url; a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); status.textContent = T().terunduh(nama); } catch (g) { console.error(g); status.textContent = T().gagalUnduh; } finally { tombol.removeAttribute('aria-busy'); tulisan.textContent = T().unduh; }
});

pasangBahasa(); muatContoh(true);
