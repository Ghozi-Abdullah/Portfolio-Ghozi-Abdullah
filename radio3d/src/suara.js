// Suara radio: desis saat mencari gelombang, dan satu putaran akor lembut untuk tiap stasiun. Semuanya disintesis, tanpa berkas audio.
const AKOR = [[[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 20]], [[0, 4, 7, 9], [5, 9, 12, 14], [0, 4, 7, 9], [7, 11, 14, 16]]];
const nada = n => 220 * Math.pow(2, n / 12);
export function buatSuara() {
  let ctx, induk, desis, musik, jam, langkah = 0, stasiun = 0, pas = 1, nyala = false, berikut = 0;
  const siapkan = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); induk = ctx.createGain(); induk.gain.value = 0;
    const lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), k = ctx.createDynamicsCompressor(); lp.type = 'lowpass'; lp.frequency.value = 3400; hp.type = 'highpass'; hp.frequency.value = 210; induk.connect(hp).connect(lp).connect(k).connect(ctx.destination);
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(); src.buffer = b; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = .5; desis = ctx.createGain(); desis.gain.value = 0; src.connect(bp).connect(desis).connect(induk); src.start();
    musik = ctx.createGain(); musik.gain.value = 1; musik.connect(induk);
  };
  const bunyi = (n, t, lama, jenis, kuat) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = jenis; o.frequency.value = nada(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + lama); o.connect(g).connect(musik); o.start(t); o.stop(t + lama + .05); };
  const putar = () => {
    if (ctx.currentTime > berikut + .5) berikut = ctx.currentTime + .05;
    while (berikut < ctx.currentTime + .25) {
      const A = AKOR[stasiun % AKOR.length], akor = A[Math.floor(langkah / 8) % A.length], dasar = [0, -3, 2, -5, 4, -1, -7][stasiun % 7], i = langkah % 8, t = berikut, ketuk = [.27, .30, .25, .32, .28, .24, .34][stasiun % 7];
      if (i === 0) akor.forEach(n => bunyi(n + dasar, t, ketuk * 8, 'triangle', .035)); if (i % 4 === 0) bunyi(akor[0] + dasar - 12, t, ketuk * 3, 'sine', .11); bunyi(akor[[0, 2, 1, 3, 2, 1, 3, 2][i]] + dasar + 12, t + (i % 2 ? .02 : 0), .55, 'sine', .055);
      langkah++; berikut += ketuk;
    }
  };
  const campur = () => { if (!ctx) return; const t = ctx.currentTime; desis.gain.setTargetAtTime(.20 * (1 - pas), t, .04); musik.gain.setTargetAtTime(Math.pow(pas, 2), t, .06); };
  return {
    get nyala() { return nyala; },
    ubah(v) { if (v && !ctx) siapkan(); nyala = v; if (!ctx) return; if (v) { ctx.resume(); berikut = ctx.currentTime + .1; clearInterval(jam); jam = setInterval(putar, 60); campur(); induk.gain.setTargetAtTime(.9, ctx.currentTime, .08); } else { induk.gain.setTargetAtTime(0, ctx.currentTime, .05); clearInterval(jam); setTimeout(() => !nyala && ctx.suspend(), 400); } },
    setel(i, p) { if (i !== stasiun) { stasiun = i; langkah = 0; } pas = p; campur(); },
    jeda(v) { if (ctx && nyala) { if (v) { clearInterval(jam); ctx.suspend(); } else { ctx.resume(); berikut = ctx.currentTime + .1; clearInterval(jam); jam = setInterval(putar, 60); } } }
  };
}
