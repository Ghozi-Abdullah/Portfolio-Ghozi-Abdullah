// Membaca model.bin.gz (dibuat oleh siapkan_model.py) menjadi geometri three.js.
import { BufferAttribute, BufferGeometry } from 'three';

const pulih16 = (b, off, n, kanal) => {
  const out = new Uint16Array(n * kanal);
  for (let c = 0; c < kanal; c++) {
    const lo = off + c * n * 2, hi = lo + n;
    for (let i = 0, v = 0; i < n; i++) { v = (v + b[lo + i] + (b[hi + i] << 8)) & 0xffff; out[i * kanal + c] = v; }
  }
  return out;
};

export async function bacaModel(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('model ' + res.status);
  let buf = new Uint8Array(await res.arrayBuffer());
  // sebagian server sudah membuka gzip-nya sendiri, jadi lihat dua bita pertamanya
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const panjang = new DataView(buf.buffer).getUint32(0, true);
  const daftar = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + panjang)));
  const dasar = 4 + panjang;
  return daftar.map(d => {
    const q = pulih16(buf, dasar + d.p, d.n, 3), uq = pulih16(buf, dasar + d.u, d.n, 2);
    const pos = new Float32Array(d.n * 3), nor = new Int8Array(d.n * 3), uv = new Float32Array(d.n * 2);
    for (let i = 0; i < pos.length; i++) pos[i] = q[i] * d.s + d.lo[i % 3];
    for (let c = 0; c < 3; c++) for (let i = 0, v = 0, o = dasar + d.m + c * d.n; i < d.n; i++) { v = (v + buf[o + i]) & 255; nor[i * 3 + c] = v > 127 ? v - 256 : v; }
    for (let i = 0; i < uv.length; i++) uv[i] = uq[i] / 4095;
    const idx = new Uint16Array(d.t), lo = dasar + d.i, hi = lo + d.t;
    for (let i = 0, atas = 0; i < d.t; i++) { const k = buf[lo + i] + (buf[hi + i] << 8); idx[i] = atas - k; if (!k) atas++; }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3, true));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setIndex(new BufferAttribute(idx, 1));
    return { grup: d.g, bahan: d.b, geometri: g };
  });
}
