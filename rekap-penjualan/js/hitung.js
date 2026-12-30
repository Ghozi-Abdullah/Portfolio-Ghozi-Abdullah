// Semua angka laporan dihitung di sini. Tidak ada teks dan tidak ada gambar, jadi mudah dicocokkan dengan Excel.

const kunciBulan = (hari) => { const d = new Date(hari * 86400000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const tahunBulan = (k) => [Math.floor(k / 12), k % 12];
const hariDalamBulan = (k) => new Date(Date.UTC(Math.floor(k / 12), k % 12 + 1, 0)).getUTCDate();
const ubah = (kini, lalu) => (lalu > 0 ? kini / lalu - 1 : null);
const BATAS_TREN = 13;

/** Daftar bulan yang ada di data, dan mana yang paling pantas dilaporkan: bulan terakhir yang datanya sudah penuh */
export function daftarBulan(data) {
  const b = new Map(); let seragam = true; const tglAwal = data.n ? new Date(data.hari[0] * 86400000).getUTCDate() : 1;
  for (let i = 0; i < data.n; i++) { const k = kunciBulan(data.hari[i]), t = new Date(data.hari[i] * 86400000).getUTCDate(); if (t !== tglAwal) seragam = false; const x = b.get(k); if (x) { if (t > x.sampai) x.sampai = t; } else b.set(k, { kunci: k, sampai: t }); }
  const daftar = [...b.values()].sort((a, c) => a.kunci - c.kunci); for (const x of daftar) x.penuh = seragam || x !== daftar.at(-1) || x.sampai >= hariDalamBulan(x.kunci) - 1;      // seragam: datanya sudah berupa rekap bulanan
  return { daftar, saran: (daftar.findLast((x) => x.penuh) || daftar.at(-1))?.kunci };
}

/**
 * Kalau bulan yang dilaporkan belum penuh, pembandingnya hanya tanggal yang sama di bulan lain.
 * Misalnya data baru sampai tanggal 16, berarti dibandingkan dengan tanggal 1 sampai 16 bulan sebelumnya.
 */
export function hitung(data, bulan) {
  const { daftar, saran } = daftarBulan(data), kini = bulan ?? saran, awal = daftar[0].kunci, N = kini - awal + 1, punyaNomor = !!data.nomor, punyaTransaksi = punyaNomor || !!data.banyakTransaksi, info = daftar.find((x) => x.kunci === kini), penuh = info ? info.penuh : true, sampai = info?.sampai ?? 31;
  const bulanan = Array.from({ length: N }, (_, i) => ({ kunci: awal + i, omzet: 0, transaksi: 0, barang: 0, target: null })), kosong = (f) => (data[f] ? data[f].nama.map((nama) => ({ nama, kini: 0, lalu: 0, transaksi: 0, target: null })) : []), banding = { [kini - 1]: { kunci: kini - 1, omzet: 0, transaksi: 0, barang: 0 }, [kini - 12]: { kunci: kini - 12, omzet: 0, transaksi: 0, barang: 0 } };
  const cabang = kosong('cabang'), kategori = kosong('kategori'), produk = kosong('produk'), silang = cabang.map(() => kategori.map(() => [0, 0])), produkKategori = new Int32Array(produk.length).fill(-1), pekan = Array.from({ length: 7 }, () => ({ omzet: 0, hari: new Set() })), harian = new Float64Array(sampai), sudah = new Set(), deretan = (a) => a.map(() => new Float64Array(N)), deretCabang = deretan(cabang), deretKategori = deretan(kategori);
  for (let i = 0; i < data.n; i++) {
    const h = data.hari[i], k = kunciBulan(h), b = k - awal; if (b >= N) continue; const o = data.omzet[i], m = bulanan[b], c = data.cabang?.idx[i], g = data.kategori?.idx[i], p = data.produk?.idx[i], q = data.jumlah ? data.jumlah[i] : 0; m.omzet += o; m.barang += q; if (c !== undefined) deretCabang[c][b] += o; if (g !== undefined) deretKategori[g][b] += o;
    let t = 0; if (punyaNomor) { const s = `${h}|${c}|${data.nomor.idx[i]}`; if (!sudah.has(s)) { sudah.add(s); t = 1; } } else if (data.banyakTransaksi) t = data.banyakTransaksi[i]; m.transaksi += t;      // nomor yang sama di hari atau cabang lain dihitung transaksi lain
    const tanggal = new Date(h * 86400000).getUTCDate(), x = penuh || tanggal <= sampai ? banding[k] : null; if (x) { x.omzet += o; x.transaksi += t; x.barang += q; }
    const apa = k === kini ? 'kini' : k === kini - 1 && x ? 'lalu' : null; if (!apa) continue; if (c !== undefined) { cabang[c][apa] += o; if (apa === 'kini') cabang[c].transaksi += t; } if (g !== undefined) kategori[g][apa] += o; if (p !== undefined) { produk[p][apa] += o; if (g !== undefined) produkKategori[p] = g; } if (c !== undefined && g !== undefined) silang[c][g][apa === 'kini' ? 0 : 1] += o;
    if (apa === 'kini') { const w = pekan[new Date(h * 86400000).getUTCDay()]; w.omzet += o; w.hari.add(h); harian[tanggal - 1] += o; }
  }
  // Target
  for (const [ms, nama, nilai] of data.target || []) { const k = kunciBulan(Math.floor(ms / 86400000)), b = k - awal; if (b >= 0 && b < N) bulanan[b].target = (bulanan[b].target || 0) + nilai; if (k === kini && nama) { const c = cabang.find((x) => x.nama.toLowerCase() === nama.toLowerCase()); if (c) c.target = (c.target || 0) + nilai; } }
  const m = bulanan[N - 1], adaLalu = banding[kini - 1].omzet > 0, total = m.omzet || 1;
  for (const x of cabang) { x.capaian = x.target ? x.kini / x.target : null; x.ubah = adaLalu ? ubah(x.kini, x.lalu) : null; } for (const x of [...kategori, ...produk]) { x.porsi = x.kini / total; x.ubah = adaLalu ? ubah(x.kini, x.lalu) : null; }
  const beriTurunan = (x) => ({ ...x, belanja: punyaTransaksi && x.transaksi ? x.omzet / x.transaksi : null, capaian: x.target ? x.omzet / x.target : null }), tren = bulanan.slice(-BATAS_TREN).map(beriTurunan), sekarang = tren.at(-1), lalu = adaLalu ? beriTurunan(banding[kini - 1]) : null, tahunLalu = banding[kini - 12].omzet > 0 ? beriTurunan(banding[kini - 12]) : null;
  const urut = (a) => a.map((x, i) => ({ ...x, i })).filter((x) => x.kini || x.lalu).sort((x, y) => y.kini - x.kini);
  const R = {
    bulan: kini, penuh, sampai, punyaNomor, punyaTransaksi, harian, tren, kini: sekarang, lalu, tahunLalu, ubahLalu: lalu && ubah(sekarang.omzet, lalu.omzet), ubahTahun: tahunLalu && ubah(sekarang.omzet, tahunLalu.omzet),
    deret: cabang.length > 1 ? { apa: 'cabang', nilai: deretCabang.map((x) => x.slice(-BATAS_TREN)) } : kategori.length > 1 ? { apa: 'kategori', nilai: deretKategori.map((x) => x.slice(-BATAS_TREN)) } : null,
    cabang: urut(cabang), kategori: urut(kategori), produk: urut(produk), silang, produkKategori, pekan: pekan.map((x) => ({ omzet: x.omzet, hari: x.hari.size })),
  };
  // Dari mana perubahan omzet datang: banyaknya transaksi atau besarnya belanja. Memakai logaritma supaya kedua bagiannya pas menjumlah
  if (lalu && punyaTransaksi && lalu.transaksi && sekarang.transaksi && lalu.belanja) { const t = Math.log(sekarang.transaksi / lalu.transaksi), b = Math.log(sekarang.belanja / lalu.belanja); R.sebab = { transaksi: ubah(sekarang.transaksi, lalu.transaksi), belanja: ubah(sekarang.belanja, lalu.belanja), utama: Math.abs(t) >= Math.abs(b) ? 'transaksi' : 'belanja', porsi: Math.abs(t) + Math.abs(b) ? Math.max(Math.abs(t), Math.abs(b)) / (Math.abs(t) + Math.abs(b)) : 0 }; }
  R.temuan = temuan(R); return R;
}

/** Hal yang paling perlu diketahui, diurutkan dari yang paling besar dampaknya dalam rupiah */
function temuan(R) {
  const hasil = [], { cabang, kategori, lalu, kini } = R, layak = kini.omzet * .01;      // perubahan di bawah satu persen omzet tidak dilaporkan
  const turunDi = (c) => { const s = R.silang[c.i] || []; let t = null; s.forEach(([a, b], g) => { if (b > 0 && a - b < (t ? t.beda : 0)) t = { nama: kategori.find((x) => x.i === g)?.nama, beda: a - b, ubah: a / b - 1 }; }); return t; };
  const tertinggal = cabang.filter((c) => c.capaian !== null && c.capaian < .95).sort((a, b) => (a.kini - a.target) - (b.kini - b.target))[0]; if (tertinggal) hasil.push({ jenis: 'target', arah: -1, dampak: tertinggal.target - tertinggal.kini, cabang: tertinggal, kategori: turunDi(tertinggal) });
  if (lalu) {
    const turun = [...kategori].filter((x) => x.ubah !== null).sort((a, b) => (a.kini - a.lalu) - (b.kini - b.lalu))[0]; if (turun && turun.lalu - turun.kini > layak) { const p = R.produk.filter((x) => R.produkKategori[x.i] === turun.i).sort((a, b) => (a.kini - a.lalu) - (b.kini - b.lalu))[0]; hasil.push({ jenis: 'kategoriTurun', arah: -1, dampak: turun.lalu - turun.kini, sendiri: kategori.length > 2 && kategori.filter((x) => x.kini < x.lalu).length === 1, kategori: turun, produk: p && p.lalu > p.kini ? p : null }); }
    const jatuh = [...cabang].filter((c) => c.ubah !== null && c.i !== tertinggal?.i).sort((a, b) => (a.kini - a.lalu) - (b.kini - b.lalu))[0]; if (jatuh && jatuh.lalu - jatuh.kini > layak) hasil.push({ jenis: 'cabangTurun', arah: -1, dampak: jatuh.lalu - jatuh.kini, cabang: jatuh, kategori: turunDi(jatuh) });
    if (R.sebab && R.sebab.belanja < -.02) hasil.push({ jenis: 'belanjaTurun', arah: -1, dampak: -R.sebab.belanja * kini.omzet * .5, ubah: R.sebab.belanja });
    const naik = [...kategori].filter((x) => x.ubah !== null).sort((a, b) => (b.kini - b.lalu) - (a.kini - a.lalu))[0]; if (naik && naik.kini - naik.lalu > layak) hasil.push({ jenis: 'kategoriNaik', arah: 1, dampak: (naik.kini - naik.lalu) * .5, kategori: naik, produk: R.produk.find((p) => R.produkKategori[p.i] === naik.i) || null });
  }
  const juara = cabang.filter((c) => c.capaian > 1.05).sort((a, b) => b.capaian - a.capaian)[0]; if (juara) hasil.push({ jenis: 'cabangJuara', arah: 1, dampak: (juara.kini - juara.target) * .4, cabang: juara });
  const akhir = [0, 6].reduce((a, i) => a + R.pekan[i].omzet, 0), hariAkhir = R.pekan[0].hari + R.pekan[6].hari, hariBiasa = R.pekan.slice(1, 6).reduce((a, x) => a + x.hari, 0); if (hariAkhir >= 6 && hariBiasa >= 15) { const kali = (akhir / hariAkhir) / ((kini.omzet - akhir) / hariBiasa); if (kali > 1.25) hasil.push({ jenis: 'akhirPekan', arah: 1, dampak: layak * .5, kali, porsi: akhir / kini.omzet }); }
  hasil.sort((a, b) => b.dampak - a.dampak); const naik = hasil.filter((x) => x.arah > 0), turun = hasil.filter((x) => x.arah < 0), ambil = [...turun.slice(0, 2)]; for (const x of [...naik, ...turun.slice(2)]) if (ambil.length < 3) ambil.push(x); return ambil;      // paling banyak dua hal buruk, sisanya hal baik
}
