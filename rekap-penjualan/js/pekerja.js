// Pekerja latar: membaca berkas dan menghitung laporan tanpa membuat halaman tersendat. Datanya tidak pernah keluar dari perangkat.
import { bacaBerkas, Tanggal } from './baca.js';
import { kenali, kenaliContoh, susun, cukup } from './kolom.js';
import { hitung, daftarBulan } from './hitung.js';
import { buatContoh } from './contoh.js';

let kenal = null, data = null;
const cuplikan = (v) => (v instanceof Tanggal ? { tanggal: v.ms } : v);
const terkenal = () => ({ lembar: kenal.lembar, judul: kenal.judul, contoh: kenal.contoh.map((a) => a.map(cuplikan)), peta: kenal.peta, adaTarget: !!kenal.target });

function siapkan(peta) {
  data = susun(kenal, peta); if (!data.n) return { kenal: terkenal(), galat: 'kosongData' }; let awal = Infinity, akhir = -Infinity; for (const h of data.hari) { if (h < awal) awal = h; if (h > akhir) akhir = h; }
  const { daftar } = daftarBulan(data); return { kenal: terkenal(), info: { baris: data.n, awal, akhir, bulan: daftar, cabang: data.cabang?.nama.length || 0, kategori: data.kategori?.nama.length || 0, produk: data.produk?.nama.length || 0, lewat: { jumlah: data.lewat.length, contoh: data.lewat.slice(0, 12) } }, hasil: hitung(data) };
}

const PERINTAH = {
  contoh({ bahasa }) { kenal = kenaliContoh(buatContoh(bahasa)); return siapkan(kenal.peta); },
  berkas({ bita, nama }) { const baru = kenali(bacaBerkas(new Uint8Array(bita), nama)); if (!baru) return { galat: 'kepala' }; kenal = baru; return cukup(kenal.peta) ? siapkan(kenal.peta) : { kenal: terkenal(), galat: 'kolom' }; },
  kolom({ peta }) { kenal.peta = peta; return siapkan(peta); },
  bulan({ kunci }) { return { hasil: hitung(data, kunci) }; },
};
onmessage = ({ data: { id, perintah, isi } }) => { let balas; try { balas = PERINTAH[perintah](isi); } catch (g) { balas = { galat: g.kode || 'rusak' }; if (!g.kode) console.error(g); } postMessage({ id, ...balas }); };
