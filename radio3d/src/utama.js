// Radio 3D untuk bagian Projects. Model dibuat dengan Sculta, digambar dengan three.js.
import {
  BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer
} from 'three';
import { bacaModel } from './model.js';
import { buatRumput, tinggiTanah } from './rumput.js';
import { FMAX, FMIN, gambarLayar, gambarPonsel } from './layar.js';
import { buatSuara } from './suara.js';

const MATAHARI = new Vector3(-.62, 1.02, .78), RAD = Math.PI / 180, KENOP = new Vector3(.98, 1.22, 0), ANTENA = new Vector3(1.24, 3.07, .16);
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), sudutKenop = f => (135 - 270 * (f - FMIN) / (FMAX - FMIN)) * RAD;

// Studio kecil untuk pantulan: langit biru muda, lampu lembut, dan pantulan rumput biru dari bawah
function lingkungan(renderer) {
  const s = new Scene(); s.add(new Mesh(new SphereGeometry(30, 32, 20), new ShaderMaterial({ side: BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 c = mix(vec3(.80,.86,1.12), vec3(.95,.97,1.08), smoothstep(.0,.8,p.y)); c = mix(vec3(.055,.085,.62), c, smoothstep(-.16,.05,p.y)); gl_FragColor = vec4(c, 1.); }' })));
  const lampu = (x, y, z, w, h, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k, k * .985, k * .96), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lampu(-11, 12, 12, 11, 7, 9); lampu(15, 7, 8, 3, 13, 4.2); lampu(0, 18, -6, 16, 5, 3.4);
  const p = new PMREMGenerator(renderer), t = p.fromScene(s, .018).texture; p.dispose(); return t;
}
const BAHAN = {
  krem: { color: '#f2ead8', roughness: .40, clearcoat: .32, clearcoatRoughness: .28 }, krem_tombol: { color: '#f8f2e7', roughness: .36, clearcoat: .35, clearcoatRoughness: .25 },
  kuning: { color: '#ffb42a', roughness: .32, clearcoat: .6, clearcoatRoughness: .16 }, kuning_muda: { color: '#ffcf63', roughness: .4, clearcoat: .3, clearcoatRoughness: .3 },
  krom: { color: '#dfe3ea', metalness: 1, roughness: .17 }, kaca_hitam: { color: '#07080d', roughness: .14, clearcoat: 1, clearcoatRoughness: .05 }, tinta: { color: '#14161f', roughness: .5 }, hitam: { color: '#0b0c12', roughness: .9 },
  arang: { color: '#1b1d27', roughness: .42, clearcoat: .25, clearcoatRoughness: .3 }, biru: { color: '#2b3fd8', roughness: .6 },
  biru_bening: { color: '#3a5bff', roughness: .10, transparent: true, opacity: .66, clearcoat: 1, clearcoatRoughness: .06 }, bening: { color: '#dfe8ff', roughness: .08, transparent: true, opacity: .42, clearcoat: 1 }
};
// Permukaan CD: warna pelangi dari difraksi alur melingkar
const bahanCakram = () => new ShaderMaterial({
  uniforms: { uL: { value: MATAHARI.clone().normalize() }, uPusat: { value: new Vector3() } },
  vertexShader: 'varying vec3 vP, vN, vT; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec2 r = normalize(position.xy); vT = normalize(mat3(modelMatrix) * vec3(-r.y, r.x, 0.)); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */`varying vec3 vP, vN, vT; uniform vec3 uL;
vec3 bump3(vec3 x, vec3 y){ vec3 q = vec3(1.) - x * x; return clamp(q - y, 0., 1.); }
vec3 spektrum(float w){ float x = clamp((w - 400.) / 300., 0., 1.); const vec3 c1 = vec3(3.54585104, 2.93225262, 2.41593945), x1 = vec3(.69549072, .49228336, .27699880), y1 = vec3(.02312639, .15225084, .52607955), c2 = vec3(3.90307140, 3.21182957, 3.96587128), x2 = vec3(.11748627, .86755042, .66077860), y2 = vec3(.84897130, .88445281, .73949448); return bump3(c1 * (x - x1), y1) + bump3(c2 * (x - x2), y2); }
void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN), t = normalize(vT); if (dot(n, v) < 0.) n = -n; vec3 c = vec3(0.);
  for (int k = 0; k < 2; k++) { vec3 l = k == 0 ? normalize(uL) : normalize(vec3(.7, .55, .5)); float u = abs(dot(l, t) - dot(v, t)); for (int i = 1; i <= 5; i++) { float w = u * 1600. / float(i); if (w > 400. && w < 700.) c += spektrum(w) * (k == 0 ? .75 : .30); } }
  float f = pow(1. - max(dot(n, v), 0.), 4.); vec3 dasar = mix(vec3(.24, .28, .42), vec3(.80, .86, .96), smoothstep(-.35, .9, reflect(-v, n).y)); gl_FragColor = vec4(dasar * (.58 + .4 * f) + c * .58, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });

export async function pasang({ wadah, kanvas, stasiun, aktif = 0, aset, tenang = false, sentuh = false, saatPilih, saatSuara, saatSiap, saatSorot, buka }) {
  const [bagian, ao] = await Promise.all([bacaModel(aset + 'model.bin.gz'), new TextureLoader().loadAsync(aset + 'ao.webp'), document.fonts ? Promise.all(['500', '600'].map(t => document.fonts.load(t + ' 40px "Pixelify Sans"', 'Ag09'))).catch(() => 0) : 0]);
  const renderer = new WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), kamera = new PerspectiveCamera(26, 1, .1, 60), suara = buatSuara();
  scene.environment = lingkungan(renderer); scene.environmentIntensity = .74;
  const surya = new DirectionalLight('#fff4e2', 2.5); surya.position.copy(MATAHARI).multiplyScalar(8).add(new Vector3(0, 1.4, 0)); surya.target.position.set(0, 1.4, 0); surya.castShadow = true; surya.shadow.mapSize.set(sentuh ? 1024 : 2048, sentuh ? 1024 : 2048); Object.assign(surya.shadow.camera, { left: -4.6, right: 4.6, top: 4, bottom: -3, near: 1, far: 18 }); surya.shadow.bias = -.0004; surya.shadow.normalBias = .018; surya.shadow.radius = 3.5; scene.add(surya, surya.target);
  ao.flipY = true; ao.anisotropy = 4;

  /* ---------- merakit benda ---------- */
  const bahan = {}, ambilBahan = n => bahan[n] ??= n === 'pelangi' ? bahanCakram() : new (BAHAN[n].clearcoat ? MeshPhysicalMaterial : MeshStandardMaterial)({ ...BAHAN[n], aoMap: ao, aoMapIntensity: 1 });
  const grup = {}, G = n => grup[n] ??= new Group(), titik = { 'radio:kenop': KENOP, 'radio:antena': ANTENA };
  for (const b of bagian) { const p = titik[b.grup]; if (p) b.geometri.translate(-p.x, -p.y, -p.z); const m = new Mesh(b.geometri, ambilBahan(b.bahan)); m.castShadow = !['bening', 'biru_bening', 'kaca_hitam', 'tinta', 'hitam'].includes(b.bahan); m.receiveShadow = true; if (b.bahan.endsWith('bening')) m.renderOrder = 3; G(b.grup).add(m); }
  const radio = new Group(), ponsel = new Group(), disket = new Group(), cakram = new Group(), dudukCakram = new Group();
  grup['radio:kenop'].position.copy(KENOP); grup['radio:antena'].position.copy(ANTENA); radio.add(G('radio:diam'), G('radio:kenop'), G('radio:mundur'), G('radio:suara'), G('radio:maju'), G('radio:antena'));
  ponsel.add(G('ponsel:diam'), G('ponsel:tutup')); disket.add(G('disket:diam')); cakram.add(G('cakram:diam')); dudukCakram.add(cakram); scene.add(radio, ponsel, disket, dudukCakram);

  const buatLayar = (W, H) => { const k = document.createElement('canvas'); k.width = W; k.height = H; const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; return { c: k.getContext('2d'), t, W, H }; };
  const kaca = (t, kuat) => new MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveMap: t, emissiveIntensity: kuat, roughness: .22, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .38 });
  const L = buatLayar(1280, 482), LP = buatLayar(304, 352), layar = new Mesh(new PlaneGeometry(2.62, .987), kaca(L.t, 1.05)), layarPonsel = new Mesh(new PlaneGeometry(.76, .88), kaca(LP.t, 1.0));
  layar.position.set(0, 2.25, .5495); radio.add(layar); layarPonsel.position.set(0, .73, .1335); grup['ponsel:tutup'].add(layarPonsel);

  /* ---------- rumput dan bunga ---------- */
  const lebarRumput = () => { const r = wadah.clientWidth / wadah.clientHeight; return Math.min(15, Math.max(3.4, 3.35 * r + 1.4)); };
  let rumput, lebarKini = 0;
  const tanam = () => { const l = lebarRumput(); if (rumput && l <= lebarKini) return; if (rumput) { scene.remove(rumput.mesh, rumput.tanah); rumput.geometri.dispose(); rumput.bahan.dispose(); } lebarKini = l + .6; rumput = buatRumput({ jumlah: Math.round(lebarKini * (sentuh ? 5200 : 7000)), lebar: lebarKini, matahari: MATAHARI, diam: tenang }); scene.add(rumput.mesh, rumput.tanah); };
  tanam();
  const bunga = (() => {
    const n = 17, kelopak = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshStandardMaterial({ color: '#fff8ea', roughness: .55 }), n * 6), inti = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshStandardMaterial({ color: '#ffb01f', roughness: .5 }), n), o = new Object3D(), M = new Matrix4(), D = [];
    const T = [[-4.3, .9, .9], [-3.5, 2.7, 1.1], [-5.6, -.7, .8], [-1.9, 2.5, .85], [-1.35, 3.6, 1.1], [4.5, .3, .9], [1.75, 2.3, .9], [3.95, 2.6, 1.15], [5.8, 1.3, .9], [-6.9, 1.9, 1], [7.1, 2.4, 1], [6.9, -1.3, .8], [-7.9, -.9, .8], [.35, 4.2, 1.1], [2.5, 4.1, 1], [-8.8, 2.4, 1], [9.1, .8, .9]];
    T.forEach(([x, z, s], i) => D.push({ x, z, s: s * .125, y: tinggiTanah(x, z) + .44 + .08 * Math.sin(i * 7), a: i * 1.9, miring: .95 + .25 * Math.sin(i * 3.1), toleh: .5 * Math.sin(i * 5.3) }));
    const susun = t => { D.forEach((d, i) => { const g = tenang ? 0 : .07 * Math.sin(t * 1.5 + d.x * .8 + d.z); o.position.set(d.x + g * .5, d.y, d.z); o.rotation.set(d.miring + g, d.toleh, 0); o.scale.setScalar(d.s); o.updateMatrix(); const dasar = o.matrix.clone(); for (let k = 0; k < 6; k++) { const q = d.a + k * Math.PI / 3; M.makeRotationY(-q).setPosition(Math.cos(q) * .98, 0, Math.sin(q) * .98); M.scale(new Vector3(.66, .30, .50)); kelopak.setMatrixAt(i * 6 + k, M.premultiply(dasar)); } M.makeScale(.52, .40, .52).setPosition(0, .12, 0); inti.setMatrixAt(i, M.premultiply(dasar)); }); kelopak.instanceMatrix.needsUpdate = inti.instanceMatrix.needsUpdate = true; };
    kelopak.frustumCulled = inti.frustumCulled = false; susun(0); scene.add(kelopak, inti); return { susun };
  })();

  /* ---------- keadaan ---------- */
  let frek = tenang ? stasiun[aktif].frek : FMIN, laju = 0, tuju = stasiun[aktif].frek, kini = aktif, terkirim = aktif, pas = 1, seret = null, sorot = '', kotorLayar = true, kotorPonsel = true, buka_ = 0, putarCd = 0, lajuCd = 0;
  const tekan = { mundur: 0, suara: 0, maju: 0 }, arahTekan = { mundur: 0, suara: 0, maju: 0 }, lirik = new Vector2(), lirikTuju = new Vector2();
  const terdekat = f => stasiun.reduce((b, s, i) => Math.abs(s.frek - f) < Math.abs(stasiun[b].frek - f) ? i : b, 0);
  const pilih = i => { i = (i + stasiun.length) % stasiun.length; tuju = stasiun[i].frek; if (tenang) { frek = tuju; laju = 0; kotorLayar = true; } bangun(); };
  const ubahSuara = v => { suara.ubah(v); kotorLayar = true; saatSuara?.(v); bangun(); };
  const ketuk = n => { arahTekan[n] = 1; setTimeout(() => { arahTekan[n] = 0; bangun(); }, 130); if (n === 'mundur') pilih(terdekat(tuju) - 1); if (n === 'maju') pilih(terdekat(tuju) + 1); if (n === 'suara') ubahSuara(!suara.nyala); };

  /* ---------- kamera: radio selalu muat, di layar lebar maupun HP ---------- */
  const pusat = new Vector3(), dasarKamera = new Vector3(); let sempit = false;
  const susunBenda = () => {
    const rasio = wadah.clientWidth / wadah.clientHeight; sempit = rasio < 1.05; const y = (x, z) => tinggiTanah(x, z);
    radio.position.set(0, y(0, 0) + .10, 0); radio.rotation.set(-.02, 0, -.022);
    const pp = sempit ? [1.40, 3.4, .60, -.30] : [2.74, .95, 1, -.34], pd = sempit ? [-1.16, 3.0, .68, .26] : [-3.05, 1.45, 1.04, .40], pc = sempit ? [-1.74, -1.1, .96] : [-2.50, -.75, 1.28];
    ponsel.position.set(pp[0], y(pp[0], pp[1]) + (sempit ? 1.36 : 1.22) * pp[2], pp[1]); ponsel.scale.setScalar(pp[2]); ponsel.rotation.set(-.16, pp[3], -.13);
    disket.position.set(pd[0], y(pd[0], pd[1]) + (sempit ? .94 : .70) * pd[2], pd[1]); disket.scale.setScalar(pd[2] * .98); disket.rotation.set(-.30, pd[3], .17);
    dudukCakram.position.set(pc[0], y(pc[0], pc[1]) + .98 * pc[2], pc[1]); dudukCakram.scale.setScalar(pc[2]); dudukCakram.rotation.set(-.20, .46, .10);
    rumput.bahan.uniforms.uBenda.value[0].set(pp[0], pp[1], .72 * pp[2]); rumput.bahan.uniforms.uBenda.value[1].set(pd[0], pd[1], .66 * pd[2]); rumput.bahan.uniforms.uBenda.value[2].set(pc[0], pc[1], .7);
  };
  const sesuaikan = () => {
    const w = wadah.clientWidth, h = wadah.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mutu)); renderer.setSize(w, h, false); kamera.aspect = w / h; tanam(); susunBenda();
    const gaya = getComputedStyle(wadah), geser = parseFloat(gaya.getPropertyValue('--geser')) || 0, tinggi = parseFloat(gaya.getPropertyValue('--tampak')) || 6, t = Math.tan(kamera.fov / 2 * RAD), d = Math.max(tinggi / (2 * t), 4.35 / (2 * t * kamera.aspect)); pusat.set(-geser, sempit ? 1.62 : tinggi * .5 - .62, 0); dasarKamera.set(-geser * 1.12, pusat.y + 1.05, d); kamera.updateProjectionMatrix(); bangun();
  };
  let mutu = sentuh ? 1.75 : 2;

  /* ---------- menggambar ---------- */
  let id = 0, jalan = false, lalu = 0, waktu = 0, lamaLayar = 0, contoh = [], turun = 0;
  const bangun = () => { if (tenang && jalan && !id) id = requestAnimationFrame(bingkai); };
  const bingkai = ms => {
    id = 0; if (!jalan) return; const dt = Math.min(.05, (ms - lalu) / 1000 || .016); if (lalu && contoh.length < 70) { contoh.push(ms - lalu); if (contoh.length === 70 && turun < 3) { const r = contoh.slice(20).sort((a, b) => a - b)[25]; if (r > 26) { turun++; contoh = []; mutu = Math.max(1, mutu - .5); rumput.geometri.instanceCount = Math.round(rumput.geometri.instanceCount * .68); sesuaikan(); } } } lalu = ms; waktu += dt;
    // menala: pegas lembut menuju stasiun
    const sebelum = frek; if (!seret) { const k = 95, r = 15.5; laju += ((tuju - frek) * k - laju * r) * dt; frek += laju * dt; if (Math.abs(tuju - frek) < .004 && Math.abs(laju) < .01) { frek = tuju; laju = 0; } }
    kini = terdekat(frek); pas = 1 - jepit((Math.abs(stasiun[kini].frek - frek) - .05) / .85, 0, 1); suara.setel(kini, pas); if (pas > .9 && kini !== terkirim && (seret || Math.abs(tuju - frek) < .3)) { terkirim = kini; saatPilih?.(kini); }
    grup['radio:kenop'].rotation.z = sudutKenop(frek); grup['radio:antena'].rotation.z = (sempit ? .52 : .08) + .05 * Math.sin(waktu * 1.1) * (tenang ? 0 : 1) + jepit((sebelum - frek) * .25, -.12, .12);
    for (const n in tekan) { tekan[n] += (arahTekan[n] - tekan[n]) * Math.min(1, dt * 26); grup['radio:' + n].position.z = -.062 * tekan[n] + (sorot === n ? .008 : 0); }
    // ponsel membuka sedikit saat disorot, CD berputar saat musik menyala
    buka_ += ((sorot === 'ponsel' ? 1 : 0) - buka_) * Math.min(1, dt * 9); grup['ponsel:tutup'].rotation.x = .62 - .44 * buka_; lajuCd += ((suara.nyala ? 3.4 : sorot === 'cakram' ? 1.6 : .18) - lajuCd) * Math.min(1, dt * 2); if (!tenang) putarCd -= lajuCd * dt; cakram.rotation.z = putarCd;
    lamaLayar += dt; if (kotorLayar || sebelum !== frek || pas < .99 || (suara.nyala && lamaLayar > .08)) { gambarLayar(L.c, L.W, L.H, { frek, stasiun, aktif: kini, pas, suara: suara.nyala, waktu, tekan: sorot === 'buka' }); L.t.needsUpdate = true; kotorLayar = false; lamaLayar = 0; }
    if (kotorPonsel || buka_ > .05) { gambarPonsel(LP.c, LP.W, LP.H, { hidup: sorot === 'ponsel' && !tenang, waktu }); LP.t.needsUpdate = true; kotorPonsel = false; }
    lirik.lerp(lirikTuju, Math.min(1, dt * 4)); radio.rotation.y = .10 * lirik.x; kamera.position.set(dasarKamera.x + .7 * lirik.x, dasarKamera.y - .28 * lirik.y, dasarKamera.z); kamera.lookAt(pusat);
    if (!tenang) { rumput.bahan.uniforms.uWaktu.value = waktu; bunga.susun(waktu); } renderer.render(scene, kamera);
    if (!tenang || seret || laju || frek !== tuju || Object.values(tekan).some((v, i) => Math.abs(v) > .01) || (suara.nyala)) id = requestAnimationFrame(bingkai);
  };
  const mulai = () => { if (jalan) return; jalan = true; lalu = 0; suara.jeda(false); id = requestAnimationFrame(bingkai); }, henti = () => { jalan = false; cancelAnimationFrame(id); id = 0; suara.jeda(true); };

  /* ---------- sentuhan dan tetikus ---------- */
  const kena = new Raycaster(), bidik = [], kotak = (n, ind, x, y, z, w, h, d) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ visible: false })); m.name = n; m.position.set(x, y, z); ind.add(m); bidik.push(m); };
  kotak('kenop', radio, .98, 1.22, .62, 1.0, 1.0, .5); kotak('mundur', radio, -1.115, 1.29, .5, .56, .56, .32); kotak('suara', radio, -.485, 1.29, .5, .56, .56, .32); kotak('maju', radio, .145, 1.29, .5, .56, .56, .32); kotak('buka', radio, .89, 2.28, .5, .66, .30, .14); kotak('layar', radio, 0, 2.25, .46, 2.7, 1.0, .14); kotak('badan', radio, 0, 1.5, 0, 3.4, 3, 1.0); kotak('ponsel', ponsel, 0, .1, .1, 1.25, 3.0, .7); kotak('disket', disket, 0, 0, 0, 1.35, 1.4, .3); kotak('cakram', dudukCakram, 0, 0, 0, 1.6, 1.6, .2);
  const ndc = new Vector2(), ke = e => { const r = kanvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); return ndc; }, apa = e => { kena.setFromCamera(ke(e), kamera); return kena.intersectObjects(bidik, false)[0]?.object.name || ''; };
  const pusatLayar = v => { const r = kanvas.getBoundingClientRect(), p = radio.localToWorld(v.clone()).project(kamera); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; };
  const sorotkan = n => { if (n === sorot) return; if (n === 'buka' || sorot === 'buka') kotorLayar = true; if (n === 'ponsel' || sorot === 'ponsel') kotorPonsel = true; sorot = n; kanvas.style.cursor = n === 'kenop' ? 'grab' : ['mundur', 'suara', 'maju', 'buka', 'ponsel', 'disket', 'cakram'].includes(n) ? 'pointer' : ''; saatSorot?.(n, n ? posisi(n) : null); bangun(); };
  const posisi = n => { const t = { ponsel: [ponsel, 0, 1.52, 0], disket: [disket, 0, .78, 0], cakram: [dudukCakram, 0, .98, 0], kenop: [radio, .98, .62, .7], suara: [radio, -.485, .92, .6] }[n]; if (!t) return null; const p = t[0].localToWorld(new Vector3(t[1], t[2], t[3])).project(kamera); return { x: (p.x + 1) / 2 * kanvas.clientWidth, y: (1 - p.y) / 2 * kanvas.clientHeight, bawah: n === 'kenop' || n === 'suara' }; };
  let mulaiKetuk = null;
  kanvas.addEventListener('pointerdown', e => {
    if (e.button) return; const n = apa(e); mulaiKetuk = { n, x: e.clientX, y: e.clientY };
    if (n === 'kenop' || (n === 'layar' && e.pointerType !== 'mouse')) { const [cx, cy] = pusatLayar(KENOP); seret = { jenis: n, cx, cy, a: Math.atan2(e.clientY - cy, e.clientX - cx), x: e.clientX, geser: 0 }; laju = 0; kanvas.setPointerCapture(e.pointerId); if (n === 'kenop') kanvas.style.cursor = 'grabbing'; saatSorot?.('', null); bangun(); }
  });
  kanvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const r = wadah.getBoundingClientRect(); if (!tenang) lirikTuju.set((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); }
    if (seret) { let df; if (seret.jenis === 'kenop') { const a = Math.atan2(e.clientY - seret.cy, e.clientX - seret.cx); let d = a - seret.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; seret.a = a; df = d / RAD / 270 * (FMAX - FMIN); } else { df = (e.clientX - seret.x) / (kanvas.clientWidth * .62) * (FMAX - FMIN); seret.x = e.clientX; } seret.geser += Math.abs(df); frek = jepit(frek + df, FMIN, FMAX); tuju = frek; bangun(); return; }
    if (e.pointerType === 'mouse') sorotkan(apa(e));
  });
  const lepas = e => { if (seret) { const g = seret.geser; seret = null; tuju = stasiun[terdekat(frek)].frek; if (tenang) frek = tuju; kanvas.style.cursor = ''; if (g > .05) mulaiKetuk = null; bangun(); } if (mulaiKetuk && e.type === 'pointerup' && Math.hypot(e.clientX - mulaiKetuk.x, e.clientY - mulaiKetuk.y) < 9) { const n = mulaiKetuk.n; if (n in tekan) ketuk(n); else if (n === 'cakram') ubahSuara(!suara.nyala); else if (n === 'buka' || n === 'ponsel' || n === 'disket') buka?.(n, terkirim); } mulaiKetuk = null; };
  kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas); kanvas.addEventListener('pointerleave', () => { if (!seret) { sorotkan(''); lirikTuju.set(0, 0); } });
  kanvas.addEventListener('touchstart', e => { if (apa(e.touches[0]) === 'kenop') e.preventDefault(); }, { passive: false });                                    // memutar kenop tidak ikut menggulung halaman
  kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); henti(); wadah.classList.remove('is-3d'); });

  sesuaikan(); new ResizeObserver(sesuaikan).observe(wadah); radio.updateMatrixWorld(true); renderer.compile(scene, kamera); jalan = true; bingkai(performance.now()); jalan = false; cancelAnimationFrame(id); id = 0; saatSiap?.();
  return { pilih, ubahSuara, mulai, henti, letak: n => (seret || laju ? null : posisi(n)), get suara() { return suara.nyala; }, lihat: o => Object.assign(lirikTuju, o), scene, kamera, renderer, mutu: v => { mutu = v; contoh = new Array(70); sesuaikan(); } };
}
