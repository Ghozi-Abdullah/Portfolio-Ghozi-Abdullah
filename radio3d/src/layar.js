// Layar radio dan layar ponsel, digambar ke kanvas 2D lalu dipakai sebagai tekstur.
const HURUF = '"Pixelify Sans", "Inter Tight", monospace', PUTIH = '#e4e9ff', REDUP = '#8c9ae6', KUNING = '#ffc245';
const tulis = (c, t, x, y, px, warna, tebal = 500, rata = 'left') => { c.font = `${tebal} ${px}px ${HURUF}`; c.fillStyle = warna; c.textAlign = rata; c.textBaseline = 'alphabetic'; c.fillText(t, x, y); return c.measureText(t).width; };
const muat = (c, t, px, maks, tebal) => { do { c.font = `${tebal} ${px}px ${HURUF}`; if (c.measureText(t).width <= maks) return px; px -= 2; } while (px > 20); return px; };
export const FMIN = 88, FMAX = 108;

export function gambarLayar(c, W, H, { frek, stasiun, aktif, pas, suara, waktu, tekan }) {
  c.fillStyle = '#05070f'; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W * .32, H * .2, 20, W * .32, H * .2, W * .8); g.addColorStop(0, '#111a4a'); g.addColorStop(1, '#05070f00'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const s = stasiun[aktif], kiri = 62, kanan = W - 62;
  const lebar = tulis(c, frek.toFixed(1), kiri - 4, 158, 166, PUTIH, 600); tulis(c, 'MHz', kiri + lebar + 18, 158, 50, REDUP, 500);
  // sinyal
  const kuat = Math.round(1 + 4 * pas);
  for (let i = 0; i < 5; i++) { c.fillStyle = i < kuat ? PUTIH : '#2b3470'; const h = 20 + i * 15; c.fillRect(kanan - 126 + i * 27, 132 - h, 18, h); }
  if (suara) for (let i = 0; i < 7; i++) { const h = pas > .6 ? 10 + 52 * Math.abs(Math.sin(waktu * (2.1 + i * .37) + i * 1.7)) * (.55 + .45 * Math.sin(waktu * 1.3 + i)) : 6 + 40 * Math.random(); c.fillStyle = KUNING; c.fillRect(kanan - 330 + i * 24, 132 - Math.max(8, h), 14, Math.max(8, h)); }
  if (pas > .55) {
    const px = muat(c, s.nama, 92, kanan - kiri - 318, 600); tulis(c, s.nama, kiri, 258, px, PUTIH, 600); tulis(c, s.ket, kiri, 314, 42, REDUP, 500);
    const bw = 284, bh = 82, bx = kanan - bw, by = 212; c.fillStyle = tekan ? KUNING : PUTIH; c.beginPath(); c.roundRect(bx, by, bw, bh, 20); c.fill(); tulis(c, 'Open', bx + 54, by + 57, 48, '#0a0f2c', 600); // panah
    c.fillStyle = '#0a0f2c'; const ax = bx + 196, ay = by + 24; [[0, 24], [6, 18], [12, 12], [18, 6], [24, 0], [18, 0], [12, 0], [6, 0], [0, 0], [24, 6], [24, 12], [24, 18], [24, 24]].forEach(([x, y]) => c.fillRect(ax + x * 1.25, ay + y * 1.25, 8, 8));
  } else {
    tulis(c, 'Tuning...', kiri, 250, 70, REDUP, 500); c.fillStyle = '#39458f'; for (let i = 0; i < 90; i++) c.fillRect(kiri + Math.random() * (kanan - kiri), 268 + Math.random() * 44, 8, 4);
  }
  // skala frekuensi
  const X = f => kiri + (f - FMIN) / (FMAX - FMIN) * (kanan - kiri), y = H - 46;
  for (let f = FMIN; f <= FMAX + .01; f += .5) { const besar = Math.abs(f % 4) < .01; c.fillStyle = besar ? REDUP : '#3c4896'; c.fillRect(X(f) - 2, y - (besar ? 34 : 18), 4, besar ? 34 : 18); }
  stasiun.forEach((q, i) => { c.fillStyle = i === aktif && pas > .55 ? KUNING : PUTIH; c.fillRect(X(q.frek) - 5, y - 58, 10, 58); });
  c.fillStyle = KUNING; c.fillRect(X(frek) - 3, y - 84, 6, 96); c.beginPath(); c.arc(X(frek), y - 86, 11, 0, 7); c.fill();
}

export function gambarPonsel(c, W, H, { hidup, waktu }) {
  c.fillStyle = '#dfe7ff'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3550f5'); g.addColorStop(1, '#8ea5ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) c.fillRect(22 + i * 15, 46 - i * 8, 10, 8 + i * 8); c.fillRect(W - 78, 22, 52, 24); c.fillStyle = '#3550f5'; c.fillRect(W - 73, 27, hidup ? 42 : 28, 14);
  // amplop
  const x = W / 2 - 66, y = 92 + (hidup ? Math.round(Math.sin(waktu * 7) * 2) * 4 : 0); c.fillStyle = '#ffffff'; c.fillRect(x, y, 132, 88); c.fillStyle = '#ffc245'; for (let i = 0; i < 9; i++) { c.fillRect(x + i * 7.3, y + i * 5.4, 9, 9); c.fillRect(x + 123 - i * 7.3, y + i * 5.4, 9, 9); }
  tulis(c, 'Say hi!', W / 2, 252, 64, '#ffffff', 600, 'center'); tulis(c, 'Contact', W / 2, 300, 36, '#e8edff', 500, 'center');
}
