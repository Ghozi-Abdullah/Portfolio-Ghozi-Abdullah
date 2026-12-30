// Menggambar daftar slide dari dek.js menjadi berkas PowerPoint. Grafik dan tabelnya asli, jadi angkanya masih bisa diubah di PowerPoint.
import { TEPI, KANAN } from './dek.js';
import { unzipSync, zipSync, strFromU8, strToU8 } from '../vendor/fflate.js';

const SKEMA = { dk1: 'tx1', lt1: 'bg1', dk2: 'tx2', lt2: 'bg2', a1: 'accent1', a2: 'accent2', a3: 'accent3', a4: 'accent4', a5: 'accent5', a6: 'accent6' }, W = (k) => SKEMA[k];
const RATA = { kiri: 'left', kanan: 'right', tengah: 'center' }, TEGAK = { atas: 'top', tengah: 'middle', bawah: 'bottom' };
const aman = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Paragraf menjadi potongan tulisan pptxgenjs. Di tempat yang sudah punya gaya dari tata letak, gayanya tidak ditulis ulang */
const potongan = (par, warisi) => par.flatMap((p, i) => p.map((r, j) => ({ text: r.t, options: { ...(warisi ? (r.u !== warisi ? { fontSize: r.u } : {}) : { fontSize: r.u, bold: r.b, color: W(r.w) }), ...(r.baris ? { softBreakBefore: true } : {}), ...(j === p.length - 1 && i < par.length - 1 ? { breakLine: true } : {}) } })));

/** @param PptxGenJS pustaka yang sudah dimuat. @returns {Promise<Uint8Array>} */
export async function buatPptx(dek, PptxGenJS) {
  const { tema, info, kaki } = dek, pres = new PptxGenJS(), en = info.bahasa === 'en', hex = (k) => tema[k];
  pres.layout = 'LAYOUT_WIDE'; pres.theme = { headFontFace: 'Georgia', bodyFontFace: 'Arial' }; pres.title = dek.judul; pres.author = info.toko; pres.company = aman(info.toko); pres.subject = dek.judul;

  // Tata letak. Judul, baris sumber, dan nomor slide ada di sini, jadi cukup diubah sekali di Slide Master
  const tempat = (s, nama) => s.benda.find((b) => b.ph === nama), ph = (name, type, b) => { const r = b.par[0][0]; return { placeholder: { options: { name, type, x: b.x, y: b.y, w: b.w, h: b.h, margin: 0, align: 'left', valign: 'top', fontSize: name === 'judul' && type === 'title' && b.w > 11.5 ? 28 : r.u, bold: false, color: W(r.w), ...(b.spasi ? { lineSpacing: b.spasi } : {}) }, text: '' } }; }, [sampul, isi] = dek.slide, NAMA = [en ? 'Cover' : 'Sampul', en ? 'Title and content' : 'Judul dan isi'];
  pres.defineSlideMaster({ title: NAMA[0], background: { color: W('dk2') }, objects: [ph('judul', 'title', tempat(sampul, 'judul')), ph('anak', 'body', tempat(sampul, 'anak'))] });
  if (isi) pres.defineSlideMaster({ title: NAMA[1], background: { color: W('lt1') }, objects: [ph('judul', 'title', tempat(isi, 'judul')), { text: { text: kaki, options: { x: TEPI, y: 6.88, w: KANAN - TEPI - 1, h: .22, margin: 0, fontSize: 10, color: W('a5'), align: 'left', valign: 'middle', objectName: en ? 'Source' : 'Sumber', isTextBox: true } } }], slideNumber: { x: KANAN - .6, y: 6.88, w: .6, h: .22, margin: 0, fontSize: 10, color: W('a5'), align: 'right', valign: 'middle' } });

  const bagian = new Set();
  for (const s of dek.slide) {
    if (!bagian.has(s.bagian)) { pres.addSection({ title: s.bagian }); bagian.add(s.bagian); } const slide = pres.addSlide({ masterName: NAMA[s.sampul ? 0 : 1], sectionTitle: s.bagian });
    for (const b of s.benda) {
      const kotak = { x: b.x, y: b.y, w: b.w, h: b.h, objectName: b.nama };
      if (b.jenis === 'teks') slide.addText(potongan(b.par, b.ph && (b.ph === 'judul' && !s.sampul ? 28 : b.par[0][0].u)), b.ph ? { placeholder: b.ph } : { ...kotak, isTextBox: true, margin: 0, align: RATA[b.rata], valign: TEGAK[b.tegak], ...(b.jarak ? { paraSpaceAfter: b.jarak } : {}) });
      else if (b.jenis === 'kotak') slide.addShape(pres.shapes.RECTANGLE, { ...kotak, fill: { color: W(b.warna) } });
      else if (b.jenis === 'elips') slide.addText(potongan(b.par), { ...kotak, shape: pres.shapes.OVAL, margin: 0, align: 'center', valign: 'middle', fill: { color: W(b.latar) }, ...(b.tepi ? { line: { color: W(b.tepi), width: 1 } } : {}) });
      else if (b.jenis === 'garis') slide.addShape(pres.shapes.LINE, { ...kotak, line: { color: W(b.warna), width: b.tebal, ...(b.panah ? { endArrowType: 'triangle' } : {}) } });
      else if (b.jenis === 'kurva') slide.addShape(pres.shapes.CUSTOM_GEOMETRY, { ...kotak, line: { color: W(b.warna), width: b.tebal }, points: b.jalur.map(([, ...a]) => (a.length === 2 ? { x: a[0], y: a[1], moveTo: true } : { x: a[4], y: a[5], curve: { type: 'cubic', x1: a[0], y1: a[1], x2: a[2], y2: a[3] } })) });
      else if (b.jenis === 'gambar') slide.addImage({ ...kotak, data: b.data.replace(/^data:/, ''), altText: b.alt });
      else if (b.jenis === 'tabel') slide.addTable(b.baris.map((r) => r.map((c) => ({ text: potongan(c.par), options: { align: RATA[c.rata], valign: TEGAK[c.tegak || 'tengah'], margin: c.rapat ? [0, 0, 0, 0] : [0, c.keluar ?? .09, c.tegak === 'bawah' ? .06 : 0, c.masuk ?? .09], ...(c.jarak ? { paraSpaceAfter: c.jarak } : {}), border: [{ type: 'none' }, { type: 'none' }, c.garis ? { type: 'solid', pt: .75, color: hex(c.garis) } : { type: 'none' }, { type: 'none' }] } }))), { x: b.x, y: b.y, w: b.w, colW: b.kolom, rowH: b.tinggi, objectName: b.nama });
      else if (b.jenis === 'grafik') grafik(pres, slide, b, kotak, hex);
    }
    slide.addNotes(s.catatan);
  }
  return rapikan(new Uint8Array(await pres.write({ outputType: 'arraybuffer' })), tema, en ? 'en-US' : 'id-ID');
}

function grafik(pres, slide, b, kotak, hex) {
  const d = b.angka?.desimal || 0, dasar = `#,##0${d ? `.${'0'.repeat(d)}` : ''}`, umum = {
    ...kotak, altText: b.alt, layout: b.plot, barDir: b.bentuk === 'kolom' ? 'col' : 'bar', barGapWidthPct: Math.round(b.celah), showLegend: false, showTitle: false, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, valAxisLineShow: false, ...(b.bentuk === 'kolom' ? {} : { catAxisOrientation: 'maxMin' }),
    catAxisHidden: !b.sumbu && !b.alas, catAxisLabelPos: b.sumbu ? 'low' : 'none', catAxisLineShow: !!b.alas, catAxisLineColor: hex('a5'), catAxisLineSize: .75, catAxisMajorTickMark: 'none', catAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: b.sumbu?.u || 12, catAxisLabelColor: W(b.sumbu?.w || 'dk1'),
    showValue: !!b.angka, ...(b.angka ? { dataLabelPosition: 'outEnd', dataLabelFormatCode: b.angka.tanda ? `+${dasar};-${dasar};${dasar}` : dasar, dataLabelFontFace: '+mn-lt', dataLabelFontSize: b.angka.u, dataLabelFontBold: b.angka.b, dataLabelColor: W(b.angka.w) } : {}),
  };
  if (!b.apung) { const warna = b.warna.map(hex); slide.addChart(pres.charts.BAR, [{ name: b.seri, labels: b.label, values: b.nilai }], { ...umum, chartColors: warna, invertedColors: warna, valAxisMinVal: b.min ?? 0, valAxisMaxVal: b.maks }); return; }
  // Grafik tangga: batang bertumpuk dengan bagian bawah tak terlihat. Kalau ada yang di bawah nol, semuanya digeser naik supaya tumpukannya tetap benar
  const geser = -Math.min(0, ...b.apung.flat()), kelompok = [...new Set(b.warna)], bulat = (n) => Number(n.toFixed(6)), nama = { a1: '+', a4: '-', dk2: '=' };
  slide.addChart(pres.charts.BAR, [{ name: 'x', labels: b.label, values: b.apung.map((x) => bulat(Math.min(...x) + geser)) }, ...kelompok.map((k) => ({ name: nama[k] || k, labels: b.label, values: b.apung.map((x, i) => (b.warna[i] === k ? bulat(Math.abs(x[1] - x[0])) : 0)) }))], { ...umum, barGrouping: 'stacked', chartColors: ['transparent', ...kelompok.map(hex)], valAxisMinVal: bulat(b.min + geser), valAxisMaxVal: bulat(b.maks + geser) });
}

/** Merapikan hasil pustaka: warna tema sendiri, urutan tag grafik sesuai standar, dan bahasa tulisan supaya pemeriksa ejaan tidak salah menandai */
function rapikan(bita, tema, bahasa) {
  const isi = unzipSync(bita), ganti = (jalur, f) => { isi[jalur] = strToU8(f(strFromU8(isi[jalur]))); }, balik = Object.fromEntries(Object.entries(SKEMA).map(([k, v]) => [tema[k], v]).reverse());
  const pakaiSkema = (s) => s.replace(/<a:srgbClr val="([\dA-F]{6})"(\/>|>([\s\S]*?)<\/a:srgbClr>)/g, (u, h, _, dalam) => (balik[h] ? (dalam === undefined ? `<a:schemeClr val="${balik[h]}"/>` : `<a:schemeClr val="${balik[h]}">${dalam}</a:schemeClr>`) : u));
  ganti('ppt/theme/theme1.xml', (s) => { const w = (t, k) => `<a:${t}><a:srgbClr val="${tema[k]}"/></a:${t}>`; return s.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, `<a:clrScheme name="${tema.nama}">${w('dk1', 'dk1')}${w('lt1', 'lt1')}${w('dk2', 'dk2')}${w('lt2', 'lt2')}${[1, 2, 3, 4, 5, 6].map((i) => w(`accent${i}`, `a${i}`)).join('')}${w('hlink', 'a1')}${w('folHlink', 'a5')}</a:clrScheme>`).replace(/(<a:theme [^>]*name=")[^"]*"/, `$1${tema.nama}"`); });
  /** Urutan standar satu seri: titik berwarna dulu, baru angka. Label kategorinya satu tingkat, jadi cukup daftar biasa. Grafik batang juga hanya boleh menyebut dua sumbu */
  const seri = (s) => { const titik = s.match(/<c:dPt>[\s\S]*?<\/c:dPt>/g) || []; let h = s; for (const t of titik) h = h.replace(t, ''); return h.replace('<c:dLbls>', `${titik.join('')}<c:dLbls>`).replace(/<(\/?)c:multiLvlStrRef>/g, '<$1c:strRef>').replace(/<(\/?)c:multiLvlStrCache>/g, '<$1c:strCache>').replace(/<\/?c:lvl>/g, '').replace(/<c:pt idx="\d+"><c:v><\/c:v><\/c:pt>/g, ''); };      // titik kosong tidak ditulis sama sekali
  /** Sifat paragraf hanya boleh ditulis sekali di awal paragraf, sedangkan pustakanya menulis ulang di tiap potongan tulisan */
  const paragraf = (s) => s.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (u, dalam) => { const sifat = dalam.match(/<a:pPr\b[^>]*\/>|<a:pPr\b[\s\S]*?<\/a:pPr>/g); if (!sifat) return u; for (const x of sifat) dalam = dalam.replace(x, ''); return `<a:p>${sifat[0]}${dalam}</a:p>`; });
  for (const jalur of Object.keys(isi)) {
    if (jalur.endsWith('/')) { delete isi[jalur]; continue; }      // entri folder kosong bisa membuat berkas ditolak penyimpanan awan
    if (/^ppt\/charts\/chart\d+\.xml$/.test(jalur)) ganti(jalur, (s) => pakaiSkema(s).replace(/<c:ser>[\s\S]*?<\/c:ser>/g, seri).replace(/(<c:axId val="\d+"\/>\s*<c:axId val="\d+"\/>)\s*<c:axId val="\d+"\/>/g, '$1').replace(/<c:dLbls>[\s\S]*?<\/c:dLbls>/g, (x) => x.replace('<a:bodyPr/>', '<a:bodyPr wrap="none" lIns="38100" tIns="19050" rIns="38100" bIns="19050" anchor="ctr"><a:spAutoFit/></a:bodyPr>')));
    if (/^ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/.test(jalur)) ganti(jalur, pakaiSkema);
    if (/^ppt\/(slides|slideLayouts|slideMasters|notesSlides|notesMasters|charts)\/[^/]+\.xml$/.test(jalur)) ganti(jalur, (s) => paragraf(s).replace(/lang="en-US"/g, `lang="${bahasa}"`));
  }
  return zipSync(isi, { level: 6 });
}
