// Menggambar daftar slide dari dek.js ke layar. Semua ukuran memakai cqi (persen lebar slide), jadi slide yang sama tajam di ponsel maupun layar besar.
import { LEBAR, TINGGI, TEPI, KANAN } from './dek.js';

const I = 100 / LEBAR, PT = I / 72;      // satu inci dan satu poin dalam cqi
const c = (n) => `${+(n * I).toFixed(3)}cqi`, pt = (n) => `${+(n * PT).toFixed(4)}cqi`, w = (k) => `var(--${k})`, X = 'http://www.w3.org/2000/svg';
const el = (tag, kelas, gaya, isi) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (gaya) Object.assign(e.style, gaya); if (isi !== undefined) e.textContent = isi; return e; };
const svg = (tag, a, isi) => { const e = document.createElementNS(X, tag); for (const k in a) if (a[k] !== undefined) e.setAttribute(k, a[k]); if (isi !== undefined) e.textContent = isi; return e; };
const letak = (b) => ({ left: c(b.x), top: c(b.y), width: c(b.w), height: c(b.h) }), RATA = { kiri: 'left', kanan: 'right', tengah: 'center' };
const tajam = (n) => `max(1px, ${pt(n)})`;

/** Memasang warna tema di sebuah elemen */
export function pakaiTema(elemen, tema) { for (const k in tema) if (k !== 'nama') elemen.style.setProperty(`--${k}`, `#${tema[k]}`); }

export function gambarSlide(dek, s) {
  const kertas = el('div', s.sampul ? 'slide slide-sampul' : 'slide'); pakaiTema(kertas, dek.tema); kertas.lang = dek.info.bahasa;
  for (const b of s.benda) kertas.append(GAMBAR[b.jenis](b, dek));
  if (!s.sampul) for (const [x, lebar, isi, rata] of [[TEPI, KANAN - TEPI - 1, dek.kaki, 'left'], [KANAN - .6, .6, String(s.nomor), 'right']]) kertas.append(el('p', '', { left: c(x), top: c(6.88), width: c(lebar), lineHeight: c(.22), fontSize: pt(10), color: w('a5'), textAlign: rata }, isi));
  return kertas;
}

/** Paragraf berisi potongan tulisan bergaya. Dengan jarak baris tetap, PowerPoint menaruh garis dasar huruf di 80% tinggi baris, sedangkan browser menengahkannya, jadi digeser sedikit */
function paragraf(par, { spasi, jarak, tag = 'p' } = {}) {
  return par.map((p, i) => {
    const { u, f } = p[0], q = el(tag, f || '', { fontSize: pt(u), ...(spasi ? { lineHeight: pt(spasi), top: pt(.8 * spasi - ((spasi - (f ? 1.136 : 1.149) * u) / 2 + (f ? .917 : .905) * u)) } : {}), marginBottom: jarak && i < par.length - 1 ? pt(jarak) : '' });
    for (const r of p) { if (r.baris) q.append(el('br')); q.append(el('span', '', { ...(r.u === u ? {} : { fontSize: pt(r.u) }), color: w(r.w), fontWeight: r.b ? 700 : 400 }, r.t)); } return q;
  });
}

const GAMBAR = {
  teks(b) { const e = el('div', 'tulisan', { ...letak(b), justifyContent: { atas: 'flex-start', tengah: 'center', bawah: 'flex-end' }[b.tegak], textAlign: RATA[b.rata] }); e.append(...paragraf(b.par, { spasi: b.spasi, jarak: b.jarak, tag: b.ph === 'judul' ? 'h2' : 'p' })); return e; },
  kotak: (b) => el('div', '', { ...letak(b), background: w(b.warna) }),
  elips(b) { const e = el('div', 'tulisan elips', { ...letak(b), background: w(b.latar), border: b.tepi ? `${tajam(1)} solid ${w(b.tepi)}` : '' }); e.append(...paragraf(b.par)); return e; },
  garis(b) {
    const tegak = b.h > b.w, t = tajam(b.tebal), e = el('div', '', { left: tegak ? `calc(${c(b.x)} - ${t} / 2)` : c(b.x), top: tegak ? c(b.y) : `calc(${c(b.y)} - ${t} / 2)`, width: tegak ? t : c(b.w), height: tegak ? c(b.h) : t, background: w(b.warna) });
    if (b.panah) e.append(el('i', '', { position: 'absolute', left: '50%', bottom: '0', width: pt(5.4), height: pt(5.4), transform: 'translateX(-50%)', background: w(b.warna), clipPath: 'polygon(0 0,100% 0,50% 100%)' })); return e;
  },
  kurva(b) { const g = svg('svg', { viewBox: `0 0 ${b.w} ${b.h}`, 'aria-hidden': 'true' }); Object.assign(g.style, letak(b)); g.append(svg('path', { d: b.jalur.map(([k, ...a]) => k + a.map((n) => n.toFixed(3)).join(' ')).join(''), fill: 'none', 'stroke-width': b.tebal / 72, style: `stroke:${w(b.warna)}` })); return g; },
  gambar(b) { const e = el('img', '', letak(b)); e.src = b.data; e.alt = b.alt; return e; },
  tabel(b) {
    const t = el('table', '', { left: c(b.x), top: c(b.y), width: c(b.w) }), kepala = b.baris[0].every((s) => s.garis === 'dk2'); if (!kepala) t.setAttribute('role', 'presentation'); t.append(...b.kolom.map((k) => el('col', '', { width: `${k / b.w * 100}%` })));
    b.baris.forEach((r, i) => { const tr = el('tr', '', { height: c(b.tinggi[i]) }); for (const s of r) { const d = el(kepala && !i && s.par[0][0].t ? 'th' : 'td', '', { textAlign: RATA[s.rata], verticalAlign: s.tegak === 'bawah' ? 'bottom' : 'middle', padding: s.rapat ? '0' : `0 ${c(s.keluar ?? .09)} ${s.tegak === 'bawah' ? c(.06) : 0} ${c(s.masuk ?? .09)}`, boxShadow: s.garis ? `inset 0 calc(-1 * ${tajam(.75)}) ${w(s.garis)}` : '' }); if (s.par.some((p) => p.some((x) => x.t))) d.append(...paragraf(s.par, { jarak: s.jarak })); tr.append(d); } t.append(tr); }); return t;
  },
  grafik(b, dek) {
    const S = 100, W = b.w * S, H = b.h * S, p = { x: b.plot.x * W, y: b.plot.y * H, w: b.plot.w * W, h: b.plot.h * H }, ukur = (u) => u / 72 * S, n = b.nilai.length, kolom = b.bentuk === 'kolom', min = b.min ?? 0, pita = (kolom ? p.w : p.h) / n, tebal = pita / (1 + b.celah / 100), skala = (v) => (v - min) / (b.maks - min || 1) * (kolom ? p.h : p.w);
    const d = b.angka?.desimal || 0, tulis = (v) => (b.angka?.tanda && v > 0 ? '+' : '') + dek.P.angka(v, d), g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${b.alt}: ${b.label.map((l, i) => (b.nilai[i] === null ? '' : `${l} ${dek.P.angka(b.nilai[i], b.apung ? 1 : d)}`)).filter(Boolean).join('; ')}` }); Object.assign(g.style, letak(b));
    const teks = (x, y, isi, a, u, warna, bold) => g.append(svg('text', { x, y, 'font-size': ukur(u), 'text-anchor': a, 'font-weight': bold ? 700 : 400, style: `fill:${w(warna)}` }, isi));
    b.nilai.forEach((v, i) => {
      if (v === null) return;
      const [dari, sampai] = b.apung ? b.apung[i] : [Math.max(0, min), v], a = Math.min(skala(dari), skala(sampai)), l = Math.abs(skala(sampai) - skala(dari)), awal = i * pita + (pita - tebal) / 2, tengah = awal + tebal / 2;
      g.append(svg('rect', { ...(kolom ? { x: p.x + awal, y: p.y + p.h - a - l, width: tebal, height: l } : { x: p.x + a, y: p.y + awal, width: l, height: tebal }), style: `fill:${w(b.warna[i])}` }));
      if (b.angka) { const u = ukur(b.angka.u); if (kolom) teks(p.x + tengah, p.y + p.h - a - l - u * .38, tulis(v), 'middle', b.angka.u, b.angka.w, b.angka.b); else teks(p.x + (v < 0 ? a - u * .25 : a + l + u * .25), p.y + tengah + u * .35, tulis(v), v < 0 ? 'end' : 'start', b.angka.u, b.angka.w, b.angka.b); }
      if (b.sumbu && kolom) teks(p.x + tengah, p.y + p.h + ukur(b.sumbu.u) * 1.42, b.label[i], 'middle', b.sumbu.u, b.sumbu.w);
    });
    if (b.alas) g.append(svg('line', { x1: p.x, x2: p.x + p.w, y1: p.y + p.h, y2: p.y + p.h, style: `stroke:${w('a5')}`, 'stroke-width': ukur(.75), 'vector-effect': 'none' })); return g;
  },
};
export { TINGGI };
