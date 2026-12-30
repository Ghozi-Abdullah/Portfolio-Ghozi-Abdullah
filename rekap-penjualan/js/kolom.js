// Mengenali kolom dari judulnya dan dari isinya, lalu menyusun data yang siap dihitung.
import { Tanggal, bacaAngka, bacaTanggal, tebakUrutan } from './baca.js';

/** Bidang yang dikenal. `kata` diurutkan dari yang paling meyakinkan. */
export const BIDANG = {
  tanggal: { kata: ['tanggal', 'tgl', 'tanggal transaksi', 'tanggal penjualan', 'tgl transaksi', 'waktu', 'date', 'order date', 'transaction date', 'sale date', 'invoice date', 'bulan', 'periode', 'month', 'period'], isi: 'tanggal' },
  omzet: { kata: ['total penjualan', 'omzet', 'omset', 'total', 'total harga', 'total rp', 'nilai penjualan', 'penjualan', 'subtotal', 'grand total', 'pendapatan', 'total bayar', 'nominal', 'nilai', 'revenue', 'sales', 'total sales', 'net sales', 'sales amount', 'amount', 'total amount', 'line total', 'jumlah rp'], isi: 'angka' },
  cabang: { kata: ['cabang', 'nama cabang', 'toko', 'nama toko', 'outlet', 'nama outlet', 'gerai', 'lokasi', 'kota', 'wilayah', 'store', 'store name', 'branch', 'location', 'city', 'region'], isi: 'teks' },
  kategori: { kata: ['kategori', 'kategori produk', 'nama kategori', 'kelompok', 'departemen', 'divisi', 'jenis', 'jenis produk', 'category', 'product category', 'department', 'product line', 'product type'], isi: 'teks' },
  produk: { kata: ['produk', 'nama produk', 'barang', 'nama barang', 'item', 'nama item', 'menu', 'sku', 'product', 'product name', 'item name', 'description', 'deskripsi'], isi: 'teks' },
  jumlah: { kata: ['jumlah', 'qty', 'kuantitas', 'jumlah barang', 'banyak', 'jumlah terjual', 'terjual', 'unit', 'pcs', 'quantity', 'units sold', 'units', 'quantity ordered'], isi: 'angka' },
  harga: { kata: ['harga', 'harga satuan', 'harga jual', 'harga unit', 'unit price', 'price', 'selling price', 'price each'], isi: 'angka' },
  nomor: { kata: ['no transaksi', 'nomor transaksi', 'id transaksi', 'kode transaksi', 'no nota', 'nota', 'nomor nota', 'no struk', 'struk', 'no invoice', 'invoice', 'invoice id', 'invoice no', 'no faktur', 'faktur', 'order id', 'order number', 'transaction id', 'transaction no', 'receipt no', 'receipt', 'no order', 'id pesanan'], isi: 'apa saja' },
  banyakTransaksi: { kata: ['jumlah transaksi', 'total transaksi', 'transaksi', 'banyak transaksi', 'transactions', 'number of transactions', 'orders', 'transaction count'], isi: 'angka' },
};
export const WAJIB = ['tanggal', 'omzet'];

const rapikan = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** 0 sampai 1: seberapa mirip judul kolom dengan sebuah bidang */
function mirip(judul, kata) {
  let n = 0; kata.forEach((k, i) => { const u = 1 - i / kata.length * .2; if (judul === k) n = Math.max(n, u); else if (judul.startsWith(k + ' ') || judul.endsWith(' ' + k)) n = Math.max(n, u * .75); else if (k.length > 4 && ` ${judul} `.includes(` ${k} `)) n = Math.max(n, u * .55); }); return n;
}

/** Mencari baris judul: di antara lima belas baris pertama, yang paling banyak judulnya dikenal */
function cariKepala(baris, bidang = BIDANG) {
  let terbaik = { baris: -1, nilai: 0 };
  for (let i = 0; i < Math.min(15, baris.length); i++) { const b = baris[i] || [], n = Object.values(bidang).reduce((a, f) => a + Math.max(0, ...Array.from(b, (x) => (typeof x === 'string' ? mirip(rapikan(x), f.kata) : 0))), 0); if (n > terbaik.nilai + .01) terbaik = { baris: i, nilai: n }; }
  return terbaik;
}

/** Contoh isi sebuah kolom cocok tidak dengan jenis bidangnya */
function cocokIsi(nilai, isi) {
  if (!nilai.length) return 0; const n = (f) => nilai.filter(f).length / nilai.length;
  if (isi === 'tanggal') return n((v) => bacaTanggal(v) || bacaTanggal(v, 'mdy')); if (isi === 'angka') return n((v) => !(v instanceof Tanggal) && !Number.isNaN(bacaAngka(v))); if (isi === 'teks') return n((v) => typeof v === 'string' || typeof v === 'number'); return 1;
}

/**
 * Memilih lembar penjualan, lembar target, dan pasangan kolomnya.
 * @returns {{ lembar, kepala, judul: string[], contoh: any[][], peta: Record<string, number>, target }}
 */
export function kenali(lembar) {
  const calon = lembar.map((l) => ({ l, k: cariKepala(l.baris), t: bacaTarget(l) })), biasa = calon.filter((c) => c.k.baris >= 0 && !c.t).sort((a, b) => b.k.nilai - a.k.nilai || b.l.baris.length - a.l.baris.length)[0] || calon.filter((c) => c.k.baris >= 0)[0];
  if (!biasa) return null; const { l, k } = biasa, judul = Array.from(l.baris[k.baris], (x) => (x == null ? '' : String(x instanceof Tanggal ? '' : x))), isi = l.baris.slice(k.baris + 1), contoh = judul.map((_, i) => { const u = []; for (const b of isi) { if (b?.[i] != null) u.push(b[i]); if (u.length >= 200) break; } return u; });
  const nilai = []; for (const [f, { kata, isi: jenis }] of Object.entries(BIDANG)) judul.forEach((j, i) => { const m = j && mirip(rapikan(j), kata); if (m) { const c = cocokIsi(contoh[i], jenis); if (c > .5) nilai.push([m * c, f, i]); } });
  const peta = {}, terpakai = new Set(); for (const [, f, i] of nilai.sort((a, b) => b[0] - a[0])) if (!(f in peta) && !terpakai.has(i)) { peta[f] = i; terpakai.add(i); }
  // "Jumlah" kadang berarti rupiah. Kalau omzet belum ketemu dan angkanya besar-besar, anggap itu omzetnya
  if (!('omzet' in peta) && 'jumlah' in peta && !('harga' in peta)) { const u = contoh[peta.jumlah].map(bacaAngka).filter((x) => x > 0).sort((a, b) => a - b); if (u[u.length >> 1] > 1000) { peta.omzet = peta.jumlah; delete peta.jumlah; } }
  if (!('tanggal' in peta)) { const i = contoh.findIndex((u, j) => !terpakai.has(j) && u.length > 3 && u.every((v) => v instanceof Tanggal)); if (i >= 0) peta.tanggal = i; }
  return { lembar: l.nama, kepala: k.baris, judul, contoh: contoh.map((u) => u.slice(0, 3)), peta, baris: isi, target: calon.map((c) => c.t).find(Boolean) || null };
}

/** Lembar target: Bulan, Cabang (boleh tidak ada), Target */
function bacaTarget(l) {
  for (let i = 0; i < Math.min(10, l.baris.length); i++) {
    const j = Array.from(l.baris[i] || [], (x) => (typeof x === 'string' ? rapikan(x) : '')), t = j.findIndex((x) => /^(target|target omzet|target penjualan|sales target|target rp|target bulanan)$/.test(x)); if (t < 0) continue;
    const b = j.findIndex((x) => /^(bulan|periode|tanggal|month|period|date)$/.test(x)), c = j.findIndex((x) => BIDANG.cabang.kata.includes(x)); if (b < 0) return null; if (j.some((x) => /^(total|omzet|qty|jumlah|harga)$/.test(x))) return null;
    const hasil = []; for (const r of l.baris.slice(i + 1)) { const w = bacaTanggal(r?.[b]), n = bacaAngka(r?.[t]); if (w && n > 0) hasil.push([w.ms, c >= 0 && r[c] != null ? String(r[c]).trim() : null, n]); } return hasil.length ? hasil : null;
  }
  return null;
}

/** Cukup lengkap untuk langsung dibuatkan laporan? */
export const cukup = (peta) => 'tanggal' in peta && ('omzet' in peta || ('harga' in peta && 'jumlah' in peta));

/**
 * Menyusun data per kolom (lebih hemat memori daripada satu objek per baris).
 * Baris yang tanggal atau omzetnya tidak terbaca dilewati dan dicatat.
 */
export function susun(kenal, peta = kenal.peta) {
  const { baris } = kenal, n = baris.length, hari = new Int32Array(n), omzet = new Float64Array(n), jumlah = new Float64Array(n), kamus = {}, idx = {}, lewat = []; let i = 0;
  const urutan = tebakUrutan(baris.slice(0, 2000).map((b) => b?.[peta.tanggal])), nama = (f, v) => { const s = v == null || v === '' ? '(kosong)' : String(v instanceof Tanggal ? v.ms : v).trim(), k = kamus[f].peta; let x = k.get(s); if (x === undefined) { x = kamus[f].nama.length; k.set(s, x); kamus[f].nama.push(s); } return x; };
  for (const f of ['cabang', 'kategori', 'produk', 'nomor']) if (f in peta) { kamus[f] = { nama: [], peta: new Map() }; idx[f] = new Int32Array(n); }
  const banyak = 'banyakTransaksi' in peta ? new Float64Array(n) : null;
  baris.forEach((b, r) => {
    if (!b || !b.length || b.every((x) => x == null)) return; const t = bacaTanggal(b[peta.tanggal], urutan), q = 'jumlah' in peta ? bacaAngka(b[peta.jumlah]) : NaN, kali = 'harga' in peta ? bacaAngka(b[peta.harga]) * q : NaN, tertulis = 'omzet' in peta ? bacaAngka(b[peta.omzet]) : NaN, o = Number.isNaN(tertulis) ? kali : tertulis;      // sel total kosong atau galat: pakai harga dikali jumlah
    if (!t || Number.isNaN(o)) { const jumlahan = Array.from(b).some((x) => typeof x === 'string' && /^(grand )?total\b|^jumlah\b/i.test(x.trim())); if (!jumlahan) lewat.push({ baris: kenal.kepala + 2 + r, sebab: t ? 'omzet' : 'tanggal' }); return; }
    hari[i] = Math.floor(t.ms / 86400000); omzet[i] = o; jumlah[i] = Number.isNaN(q) ? 0 : q; for (const f in idx) idx[f][i] = nama(f, b[peta[f]]); if (banyak) banyak[i] = bacaAngka(b[peta.banyakTransaksi]) || 0; i++;
  });
  const potong = (a) => a && a.subarray(0, i); return { n: i, hari: potong(hari), omzet: potong(omzet), jumlah: 'jumlah' in peta ? potong(jumlah) : null, banyakTransaksi: potong(banyak), ...Object.fromEntries(Object.keys(idx).map((f) => [f, { nama: kamus[f].nama, idx: potong(idx[f]) }])), target: kenal.target, lewat };
}

/** Data contoh disusun lewat jalan yang sama dengan berkas unggahan */
export const kenaliContoh = ({ kepala, baris, target }) => kenali([{ nama: 'Penjualan', baris: [kepala, ...baris.map((r) => [r[0], new Tanggal(r[1]), ...r.slice(2)])] }, { nama: 'Target', baris: [target.kepala, ...target.baris.map((r) => [new Tanggal(r[0]), r[1], r[2]])] }]);
