// Membaca .xlsx dan .csv menjadi lembar berisi baris-baris nilai. Berkas .xlsx adalah zip berisi XML, jadi cukup dibongkar
// dan dipindai sekali jalan. Tidak memakai DOMParser supaya bisa dijalankan di pekerja latar dan tetap cepat untuk ratusan ribu baris.
import { unzipSync, strFromU8 } from '../vendor/fflate.js';

export class GalatBaca extends Error { constructor(kode) { super(kode); this.kode = kode; } }

/** Tanggal dari Excel dibungkus supaya bisa dibedakan dari angka biasa. ms = milidetik UTC. */
export class Tanggal { constructor(ms) { this.ms = ms; } }

const HARI_MS = 86400000;
export const dariSerial = (n, sejak1904 = false) => new Tanggal(Math.round((n + (sejak1904 ? 1462 : 0) - 25569) * HARI_MS));

/** @returns {{ nama: string, baris: any[][] }[]} */
export function bacaBerkas(bita, nama = '') {
  if (!bita.length) throw new GalatBaca('kosong');
  if (bita[0] === 0x50 && bita[1] === 0x4B) return bacaXlsx(bita);
  if (bita[0] === 0xD0 && bita[1] === 0xCF) throw new GalatBaca(/\.xlsx$/i.test(nama) ? 'sandi' : 'xls');      // wadah lama: .xls, atau .xlsx yang dikunci kata sandi
  if (/\.(xlsx|xlsm|xls|ods|numbers|pdf|docx?|pptx?|png|jpe?g)$/i.test(nama) || bita.subarray(0, 2000).includes(0)) throw new GalatBaca('jenis');
  return [{ nama: nama.replace(/\.[^.]+$/, '') || 'CSV', baris: bacaCsv(bita) }];
}

// ---------- .xlsx ----------
const ENTITAS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const teksXml = (s) => (s.includes('&') ? s.replace(/&(#x?[\da-f]+|\w+);/gi, (u, k) => (k[0] === '#' ? String.fromCodePoint(k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : +k.slice(1)) : ENTITAS[k] ?? u)) : s).replace(/_x([\dA-F]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const atribut = (tag, nama) => { const m = new RegExp(`(?:^|\\s)(?:\\w+:)?${nama}="([^"]*)"`).exec(tag); return m ? teksXml(m[1]) : null; };
const gabungT = (s) => { let u = ''; for (const m of s.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) u += teksXml(m[1]); return u; };

function bacaXlsx(bita) {
  let isi; try { isi = unzipSync(bita, { filter: (f) => /^xl\/(workbook\.xml|sharedStrings\.xml|styles\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/i.test(f.name.replace(/^\//, '')) }); } catch { throw new GalatBaca('rusak'); }
  const cari = Object.fromEntries(Object.keys(isi).map((k) => [k.replace(/^\//, '').toLowerCase(), k]));
  // Beberapa pembuat berkas memberi awalan pada nama tag (<x:row>), jadi awalannya dibuang
  const buka = (jalur) => { const k = cari[jalur.toLowerCase()]; if (!k) return ''; const s = strFromU8(isi[k]); return /<\w+:(workbook|worksheet|sst|styleSheet)\b/.test(s.slice(0, 2000)) ? s.replace(/<(\/?)\w+:/g, '<$1') : s; };
  const buku = buka('xl/workbook.xml'); if (!buku) throw new GalatBaca('jenis');
  const sejak1904 = /<workbookPr[^>]*date1904="(1|true)"/.test(buku), teks = [], gayaTanggal = bacaGaya(buka('xl/styles.xml')), hub = {};
  for (const m of buka('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]*)>/g)) hub[atribut(m[1], 'Id')] = atribut(m[1], 'Target');
  for (const m of buka('xl/sharedStrings.xml').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>|<si\s*\/>/g)) teks.push(m[1] ? gabungT(m[1]) : '');
  const lembar = [];
  for (const m of buku.matchAll(/<sheet\b([^>]*)>/g)) {
    const tuju = hub[atribut(m[1], 'id')] || ''; if (!tuju || atribut(m[1], 'state') === 'veryHidden') continue;
    const xml = buka(tuju[0] === '/' ? tuju.slice(1) : `xl/${tuju.replace(/^\.\//, '')}`); if (xml) lembar.push({ nama: atribut(m[1], 'name') || '', baris: bacaLembar(xml, teks, gayaTanggal, sejak1904) });
  }
  if (!lembar.length) throw new GalatBaca('rusak'); return lembar;
}

/** Nomor gaya mana saja yang berarti tanggal */
function bacaGaya(xml) {
  const bentuk = {}, hasil = []; for (const m of xml.matchAll(/<numFmt\b([^>]*)>/g)) bentuk[atribut(m[1], 'numFmtId')] = atribut(m[1], 'formatCode') || '';
  const tanggal = (id) => { const k = bentuk[id]; if (k !== undefined) return /[dmyh]/i.test(k.replace(/"[^"]*"|\\.|\[[^\]]*\]|general/gi, '')); const n = +id; return (n >= 14 && n <= 22) || (n >= 27 && n <= 36) || (n >= 45 && n <= 47) || (n >= 50 && n <= 58); };
  const xf = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml); if (xf) for (const m of xf[1].matchAll(/<xf\b([^>]*)>/g)) hasil.push(tanggal(atribut(m[1], 'numFmtId') || '0')); return hasil;
}

function bacaLembar(xml, teks, gayaTanggal, sejak1904) {
  const hasil = []; let p = xml.indexOf('<sheetData');
  while (p >= 0 && (p = xml.indexOf('<row', p)) >= 0) {
    const buka = xml.indexOf('>', p); if (xml[buka - 1] === '/') { p = buka; hasil.push([]); continue; }
    const tutup = xml.indexOf('</row>', buka); if (tutup < 0) break; const baris = []; let q = buka + 1, kolom = -1;
    while ((q = xml.indexOf('<c', q)) >= 0 && q < tutup) {
      const e = xml.indexOf('>', q), kosong = xml[e - 1] === '/', tag = xml.slice(q + 2, kosong ? e - 1 : e), r = /\sr="([A-Z]+)\d+"/.exec(tag);
      if (r) { kolom = 0; for (let i = 0; i < r[1].length; i++) kolom = kolom * 26 + r[1].charCodeAt(i) - 64; kolom--; } else kolom++;
      if (kosong) { q = e + 1; continue; }
      const z = xml.indexOf('</c>', e), dalam = xml.slice(e + 1, z), jenis = /\st="(\w+)"/.exec(tag)?.[1], v = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(dalam)?.[1]; q = z + 4; let x = null;
      if (jenis === 's') x = teks[+v] ?? null; else if (jenis === 'inlineStr') x = gabungT(dalam); else if (v === undefined || jenis === 'e') x = null; else if (jenis === 'str') x = teksXml(v); else if (jenis === 'b') x = v === '1'; else if (jenis === 'd') x = bacaTanggal(v);
      else { x = Number(v); if (Number.isNaN(x)) x = null; else if (gayaTanggal[+(/\ss="(\d+)"/.exec(tag)?.[1] || 0)] && x > 0) x = dariSerial(x, sejak1904); }
      if (x !== null && x !== '') baris[kolom] = x;
    }
    hasil.push(baris); p = tutup;
  }
  return hasil;
}

// ---------- .csv ----------
function bacaCsv(bita) {
  let s; try { s = new TextDecoder('utf-8', { fatal: true }).decode(bita); } catch { s = new TextDecoder(bita[0] === 0xFF && bita[1] === 0xFE ? 'utf-16le' : 'windows-1252').decode(bita); }
  s = s.replace(/^\uFEFF/, ''); const awal = s.slice(0, 5000).replace(/"[^"]*"/g, ''), pisah = [',', ';', '\t', '|'].map((x) => [awal.split(x).length, x]).sort((a, b) => b[0] - a[0])[0][1];
  const hasil = []; let baris = [], sel = '', kutip = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) { if (c === '"') { if (s[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c; } else if (c === '"' && !sel) kutip = true;
    else if (c === pisah) { baris.push(sel.trim() || undefined); sel = ''; } else if (c === '\n') { baris.push(sel.trim() || undefined); hasil.push(baris); baris = []; sel = ''; } else if (c !== '\r') sel += c;
  }
  if (sel || baris.length) { baris.push(sel.trim() || undefined); hasil.push(baris); } return hasil;
}

// ---------- mengubah teks menjadi angka dan tanggal ----------
/** "Rp1.250.000,50", "1,250,000.50", "(2.000)" menjadi angka. Titik atau koma yang diikuti tepat tiga angka dianggap pemisah ribuan. */
export function bacaAngka(v) {
  if (typeof v === 'number') return v; if (typeof v !== 'string') return NaN;
  let s = v.replace(/rp|idr|usd|\$|\s|\u00a0/gi, '').replace(/,-$/, ''), minus = 1; if (/^\(.*\)$/.test(s)) { minus = -1; s = s.slice(1, -1); } if (s[0] === '-') { minus = -minus; s = s.slice(1); }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return NaN; const t = s.lastIndexOf('.'), k = s.lastIndexOf(',');
  if (t >= 0 && k >= 0) s = t > k ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else { const x = t >= 0 ? '.' : k >= 0 ? ',' : ''; if (x) s = new RegExp(`^\\d{1,3}(\\${x}\\d{3})+$`).test(s) ? s.split(x).join('') : s.replace(',', '.'); }
  return minus * Number(s);
}

const BULAN = { jan: 1, feb: 2, peb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, agu: 8, ags: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, des: 12 };
const bulat = (y, m, d) => { if (y < 100) y += 2000; const ms = Date.UTC(y, m - 1, d), x = new Date(ms); return m >= 1 && m <= 12 && x.getUTCDate() === d && y > 1950 && y < 2100 ? new Tanggal(ms) : null; };
/** urutan: 'dmy' (lazim di Indonesia) atau 'mdy' */
export function bacaTanggal(v, urutan = 'dmy') {
  if (v instanceof Tanggal) return v; if (typeof v === 'number') return v > 19000100 && v < 21000000 ? bulat(Math.floor(v / 10000), Math.floor(v / 100) % 100, v % 100) : v > 20000 && v < 80000 ? dariSerial(Math.floor(v)) : null;
  if (typeof v !== 'string') return null; const s = v.trim(); let m;
  if ((m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?:[T\s].*)?$/.exec(s))) return bulat(+m[1], +m[2], +(m[3] || 1));
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[T\s,].*)?$/.exec(s))) return urutan === 'mdy' ? bulat(+m[3], +m[1], +m[2]) : bulat(+m[3], +m[2], +m[1]);
  if ((m = /^(?:\p{L}+,?\s+)?(\d{1,2})[\s-]+(\p{L}{3})\p{L}*\.?[\s-]+(\d{2,4})/u.exec(s)) && BULAN[m[2].toLowerCase()]) return bulat(+m[3], BULAN[m[2].toLowerCase()], +m[1]);
  if ((m = /^(\p{L}{3})\p{L}*\.?\s+(\d{1,2}),?\s+(\d{4})/u.exec(s)) && BULAN[m[1].toLowerCase()]) return bulat(+m[3], BULAN[m[1].toLowerCase()], +m[2]);
  if ((m = /^(\p{L}{3})\p{L}*\.?[\s-]+(\d{2,4})$/u.exec(s)) && BULAN[m[1].toLowerCase()]) return bulat(+m[2], BULAN[m[1].toLowerCase()], 1);
  return null;
}
/** Menebak urutan tanggal satu kolom: kalau ada angka pertama di atas 12 berarti hari dulu, dan sebaliknya */
export function tebakUrutan(nilai) { let d = 0, m = 0; for (const v of nilai) { const x = typeof v === 'string' && /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(v.trim()); if (x) { if (+x[1] > 12) d++; if (+x[2] > 12) m++; } } return m > d ? 'mdy' : 'dmy'; }
