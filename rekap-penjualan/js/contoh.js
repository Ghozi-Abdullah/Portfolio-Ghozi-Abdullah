// Data contoh: tiga belas bulan penjualan sepuluh cabang toko perlengkapan rumah.
// Semuanya karangan. Angkanya dibuat dengan acakan berbenih tetap, jadi hasilnya selalu sama
// dan sama persis dengan isi contoh/penjualan-toko.xlsx (dibuat oleh alat/contoh_excel.py).

export const NAMA_TOKO = { id: 'Toko Contoh', en: 'Sample Store' };

/** nama cabang: [transaksi per hari, pertumbuhan per bulan] */
const CABANG = {
  'Bandung': [3.6, 0.022], 'Bekasi': [3.1, -0.013], 'Depok': [2.3, 0.004], 'Jakarta Selatan': [3.8, 0.006], 'Malang': [1.7, 0.012],
  'Medan': [2.0, 0.003], 'Semarang': [2.3, -0.019], 'Surabaya': [3.2, 0.008], 'Tangerang': [2.6, 0.016], 'Yogyakarta': [2.1, 0.011],
};

/** nama kategori: { minat, produk: [nama, harga, bobot] } */
const KATEGORI = {
  'Dapur': { minat: 27, produk: [['Wajan anti lengket 28 cm', 189000, 4], ['Panci set 3 ukuran', 329000, 2], ['Rak bumbu putar', 145000, 3], ['Talenan bambu', 69000, 4], ['Kotak makan 4 sekat', 79000, 6], ['Pisau dapur isi 5', 159000, 2]] },
  'Penyimpanan': { minat: 22, produk: [['Kotak simpan 30 liter', 99000, 6], ['Rak susun 4 tingkat', 279000, 3], ['Keranjang rotan', 129000, 3], ['Gantungan baju isi 10', 49000, 5], ['Lemari plastik 4 laci', 389000, 2]] },
  'Kamar tidur': { minat: 17, produk: [['Seprai katun 160x200', 249000, 5], ['Bantal tidur', 89000, 5], ['Selimut tebal', 199000, 2], ['Tirai jendela', 175000, 3]] },
  'Kebersihan': { minat: 15, produk: [['Alat pel putar', 169000, 4], ['Sapu dan pengki', 75000, 4], ['Tempat sampah pedal 12 liter', 149000, 3], ['Lap mikrofiber isi 5', 39000, 5]] },
  'Lampu': { minat: 11, produk: [['Lampu meja belajar', 159000, 4], ['Lampu tidur', 89000, 3], ['Bohlam LED isi 3', 69000, 6], ['Lampu gantung', 349000, 1]] },
  'Dekorasi': { minat: 12, produk: [['Jam dinding', 119000, 3], ['Cermin bulat 60 cm', 289000, 2], ['Vas keramik', 99000, 3], ['Karpet 120x160', 359000, 2], ['Bingkai foto isi 3', 85000, 4]] },
};

/** Nama yang sama dalam bahasa Inggris, dipakai kalau pengunjung memilih English */
const INGGRIS = {
  'Dapur': 'Kitchen', 'Penyimpanan': 'Storage', 'Kamar tidur': 'Bedroom', 'Kebersihan': 'Cleaning', 'Lampu': 'Lighting', 'Dekorasi': 'Decor',
  'Wajan anti lengket 28 cm': 'Nonstick pan 28 cm', 'Panci set 3 ukuran': '3-piece pot set', 'Rak bumbu putar': 'Rotating spice rack', 'Talenan bambu': 'Bamboo cutting board', 'Kotak makan 4 sekat': '4-section lunch box', 'Pisau dapur isi 5': '5-piece knife set',
  'Kotak simpan 30 liter': 'Storage box 30 liter', 'Rak susun 4 tingkat': '4-tier shelf', 'Keranjang rotan': 'Rattan basket', 'Gantungan baju isi 10': '10-pack hangers', 'Lemari plastik 4 laci': '4-drawer cabinet',
  'Seprai katun 160x200': 'Cotton sheet 160x200', 'Bantal tidur': 'Pillow', 'Selimut tebal': 'Thick blanket', 'Tirai jendela': 'Curtain',
  'Alat pel putar': 'Spin mop', 'Sapu dan pengki': 'Broom and dustpan', 'Tempat sampah pedal 12 liter': 'Pedal bin 12 liter', 'Lap mikrofiber isi 5': '5-pack microfiber cloths',
  'Lampu meja belajar': 'Desk lamp', 'Lampu tidur': 'Night lamp', 'Bohlam LED isi 3': '3-pack LED bulbs', 'Lampu gantung': 'Pendant lamp',
  'Jam dinding': 'Wall clock', 'Cermin bulat 60 cm': 'Round mirror 60 cm', 'Vas keramik': 'Ceramic vase', 'Karpet 120x160': 'Rug 120x160', 'Bingkai foto isi 3': '3-pack photo frames',
};

// Naik turunnya permintaan tiap bulan, Nov 2025 sampai Nov 2026: Desember, Lebaran (Maret), tahun ajaran baru (Juli), dan promo 11.11
const MUSIM = [1.06, 1.17, 0.88, 1.01, 1.30, 0.86, 0.94, 0.98, 1.07, 1.01, 0.96, 1.03, 1.14];
const GESER = {
  'Dapur': [1, 1.1, .95, 1.2, 1.25, .9, .95, 1, .95, 1, 1, 1, 1.05], 'Kamar tidur': [1, 1, .95, 1.1, 1.35, .9, .95, 1, 1.05, .95, .95, 1, 1.02],
  'Kebersihan': [1.1, 1.1, 1.2, 1.1, 1, .95, .9, .85, .9, .9, .95, 1.05, 1.22], 'Lampu': [1, 1, 1, .95, .9, .95, 1, 1.05, 1.3, 1.1, 1, 1, 1],
  'Dekorasi': [1.15, 1.3, 1.05, .95, 1.1, 1, .98, .95, .92, .9, .88, .86, .70], 'Penyimpanan': [1, .95, 1.1, .95, .9, 1.05, 1.05, 1, 1.1, 1.05, 1.05, 1.02, 1.06],
};
// Target ditetapkan di awal tahun, jadi tidak selalu pas dengan musimnya
const SESUAI = [1, .93, .96, .97, .93, 1, 1, .96, .98, .98, 1, .985, 1];
const HARI = [1.45, .78, .80, .84, .90, 1.05, 1.52];      // Minggu sampai Sabtu

const HARI_MS = 86400000, MULAI = Date.UTC(2025, 10, 1), JUMLAH_BULAN = 13;

function acakan(benih) {      // mulberry32
  return () => { benih = (benih + 0x6D2B79F5) | 0; let t = Math.imul(benih ^ (benih >>> 15), 1 | benih); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pilih = (acak, daftar, bobot) => { let r = acak() * bobot.reduce((a, b) => a + b, 0); for (let i = 0; i < daftar.length; i++) if ((r -= bobot[i]) < 0) return daftar[i]; return daftar.at(-1); };
// Pembulatan yang meneruskan sisanya ke hari berikut, supaya jumlah sebulan tidak melonjak-lonjak seperti acakan murni
function pembulat(acak) { const sisa = {}; return (kunci, rata) => { const x = rata * (.75 + acak() * .5) + (sisa[kunci] ?? acak()), n = Math.floor(x); sisa[kunci] = x - n; return n; }; }

/** Mengembalikan { kepala, baris, target } seperti isi lembar Excel. Tanggal berupa milidetik UTC. */
export function buatContoh(bahasa = 'id') {
  const acak = acakan(20261130), banyak = pembulat(acak), baris = [], target = [], namaCabang = Object.keys(CABANG), namaKategori = Object.keys(KATEGORI); let nomor = 0;
  for (let b = 0; b < JUMLAH_BULAN; b++) {
    const awal = Date.UTC(2025, 10 + b, 1), akhir = Date.UTC(2025, 11 + b, 1);
    for (let t = awal; t < akhir; t += HARI_MS) {
      const d = new Date(t), tgl = d.getUTCDate(), gajian = tgl >= 26 || tgl <= 4 ? 1.12 : 1, promo = d.getUTCMonth() === 10 && tgl >= 9 && tgl <= 12 ? 1.6 : 1;
      for (const c of namaCabang) {
        const [per, naik] = CABANG[c], n = banyak(c, per * (1 + naik) ** b * MUSIM[b] * HARI[d.getUTCDay()] * gajian * promo);
        for (let i = 0; i < n; i++) {
          const id = `TC${String(++nomor).padStart(6, '0')}`, macam = pilih(acak, [1, 2, 3, 4], [56, 28, 11, 5]), sudah = new Set();
          for (let m = 0; m < macam; m++) {
            const k = pilih(acak, namaKategori, namaKategori.map((x) => KATEGORI[x].minat * GESER[x][b] * (c === 'Bekasi' && x === 'Dekorasi' && b > 10 ? .6 : 1))), p = KATEGORI[k].produk, [produk, harga] = pilih(acak, p, p.map((x) => x[2]));
            if (sudah.has(produk)) continue; sudah.add(produk);
            const jumlah = harga > 200000 ? 1 : pilih(acak, [1, 2, 3], [74, 20, 6]); baris.push([id, t, c, k, produk, jumlah, harga, jumlah * harga]);
          }
        }
      }
    }
    // Target tiap cabang: transaksi yang diharapkan dikali rata-rata belanja, dibulatkan ke lima ratus ribu
    for (const c of namaCabang) { const [per] = CABANG[c], hari = (akhir - awal) / HARI_MS; target.push([awal, c, Math.round(per * 1.004 ** b * MUSIM[b] * SESUAI[b] * 1.02 * hari * 1.13 * 272000 / 500000) * 500000]); }
  }
  if (bahasa === 'en') { for (const r of baris) { r[3] = INGGRIS[r[3]]; r[4] = INGGRIS[r[4]]; } return { kepala: ['Transaction No', 'Date', 'Branch', 'Category', 'Product', 'Quantity', 'Price', 'Total'], baris, target: { kepala: ['Month', 'Branch', 'Target'], baris: target } }; }
  return { kepala: ['No Transaksi', 'Tanggal', 'Cabang', 'Kategori', 'Produk', 'Jumlah', 'Harga', 'Total'], baris, target: { kepala: ['Bulan', 'Cabang', 'Target'], baris: target } };
}
export { MULAI };
