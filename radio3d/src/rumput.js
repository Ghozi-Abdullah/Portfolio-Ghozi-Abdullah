// Bukit berumput: ribuan helai dalam satu panggilan gambar, warnanya dihitung di shader.
import { BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, ShaderMaterial, Vector3 } from 'three';

// Bentuk tanah. Dipakai di JavaScript (menaruh benda) dan di GLSL (menaruh helai), jadi rumusnya harus sama.
const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const tinggiTanah = (x, z) => {
  const sisi = 1 - Math.exp(-(x * x) / 30);
  return 1.15 * sisi * halus(3.2, -4.5, z) + .38 * halus(1.5, -4.2, z) - .55 * halus(1.4, 6.5, z) - 1.5 * halus(-4.6, -9, z) + .10 * Math.sin(x * .9 + 1.3) * Math.sin(z * .8 + .4);
};
const GLSL_TANAH = /* glsl */`
float tanah(vec2 p) {
  float x = p.x, z = p.y, sisi = 1. - exp(-(x * x) / 30.);
  return 1.15 * sisi * smoothstep(3.2, -4.5, z) + .38 * smoothstep(1.5, -4.2, z) - .55 * smoothstep(1.4, 6.5, z) - 1.5 * smoothstep(-4.6, -9., z) + .10 * sin(x * .9 + 1.3) * sin(z * .8 + .4);
}
float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1, 0)), f.x), mix(acak(i + vec2(0, 1)), acak(i + vec2(1, 1)), f.x), f.y); }
// bayangan radio: sinar dari titik p ke arah matahari memotong bidang radio (z = 0) di dalam kotaknya atau tidak
float bayang(vec3 p, vec3 m) {
  if (p.z > -.45 || m.z <= 0.) return 1.;
  float t = -p.z / m.z; vec2 q = p.xy + m.xy * t; float pudar = .10 + .10 * t;
  vec2 d = abs(q - vec2(0., 1.55)) - vec2(1.72, 1.52); float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.);
  return mix(.34, 1., smoothstep(-pudar, pudar, s));
}`;
// smoothstep dengan batas terbalik tidak dijamin di GLSL, jadi ditulis ulang
const GLSL = GLSL_TANAH.replace(/smoothstep\(([-\d.]+), ([-\d.]+), z\)/g, (s, a, b) => +a > +b ? `(1. - smoothstep(${b}, ${a}, z))` : s);

export function buatRumput({ jumlah, lebar, matahari, diam }) {
  const g = new InstancedBufferGeometry();
  // satu helai: tiga tingkat, melancip ke ujung
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -.82, .42, 0, .82, .42, 0, -.46, .78, 0, .46, .78, 0, 0, 1, 0]), 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  const data = new Float32Array(jumlah * 4);
  let benih = 7; const r = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
  for (let i = 0; i < jumlah; i++) {
    // lebih rapat di depan; baris terjauh hanya perlu siluet di puncak bukit
    const k = r(), z = k < .80 ? 6.4 - 9.0 * Math.pow(r(), .86) : -2.4 - 3.1 * r();
    const x = (r() * 2 - 1) * (lebar + Math.max(0, -z) * .32 - Math.max(0, z) * .22);
    data.set([x, z, r(), r()], i * 4);
  }
  g.setAttribute('a', new InstancedBufferAttribute(data, 4)); g.instanceCount = jumlah;
  const m = new ShaderMaterial({
    uniforms: { uWaktu: { value: 0 }, uMatahari: { value: matahari.clone().normalize() }, uAngin: { value: diam ? 0 : 1 }, uGelap: { value: new Color('#0a1290') }, uTengah: { value: new Color('#1d31dd') }, uTerang: { value: new Color('#5c78ff') }, uLangit: { value: new Color('#9db0ff') }, uBenda: { value: [new Vector3(3, 1.2, .7), new Vector3(-2.75, 1.5, .62), new Vector3(0, -50, .1)] } },
    vertexShader: GLSL + /* glsl */`
attribute vec4 a; uniform float uWaktu, uAngin; uniform vec3 uMatahari, uGelap, uTengah, uTerang, uLangit; uniform vec3 uBenda[3]; varying vec3 vWarna;
void main() {
  vec2 p = a.xy; float y0 = tanah(p), alir = derau(p * .55 + 3.), alir2 = derau(p * 1.7 + 11.);
  float tinggi = mix(.30, .56, a.z) * mix(.82, 1.18, alir2), lebarH = mix(.021, .036, a.w) * (1. + max(0., -p.y) * .09);
  // arah rebah mengikuti aliran supaya bukit terlihat seperti disisir
  float sudut = alir * 5.2 + (a.w - .5) * 1.5; vec2 rebah = vec2(cos(sudut), sin(sudut) * .55 + .35) * mix(.10, .34, a.w);
  float hembus = (derau(p * .42 + vec2(uWaktu * .55, uWaktu * .18)) - .45) * 1.25 + .16 * sin(uWaktu * 2.3 + a.z * 6.28 + p.x); rebah += vec2(.17, .05) * hembus * uAngin;
  // radio menekan rumput di bawahnya
  vec2 dk = abs(p) - vec2(1.62, .46); float dekat = length(max(dk, 0.)) + min(max(dk.x, dk.y), 0.); tinggi *= mix(.25, 1., smoothstep(-.12, .05, dekat));
  float h = position.y, putar = a.z * 2.4 - 1.2; vec3 q = vec3(position.x * lebarH * cos(putar), h * tinggi * (1. - .25 * h * length(rebah)), position.x * lebarH * sin(putar) * .6); q.xz += rebah * h * h * tinggi * 1.9;
  vec3 w = vec3(p.x, y0, p.y) + q;
  float teduh = smoothstep(.0, .75, dekat); teduh = mix(.50, 1., teduh);
  for (int i = 0; i < 3; i++) teduh *= mix(.58, 1., smoothstep(uBenda[i].z * .35, uBenda[i].z * 1.25, length(p - uBenda[i].xy)));
  float by = bayang(w, uMatahari), terang = h * h * mix(.55, 1.05, a.z) + .12 * hembus * h * uAngin + (alir - .5) * .34;
  vec3 c = mix(uGelap, uTengah, smoothstep(0., .62, h)); c = mix(c, uTerang, clamp(terang * .78, 0., 1.)); c *= mix(.80, 1.16, alir2) * mix(.90, 1.08, a.w); c *= teduh * mix(1., by, .86);
  // makin jauh makin menyatu dengan langit
  c = mix(c, uLangit, (1. - smoothstep(-6.2, -1.6, p.y)) * .30 * h); vWarna = c;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.);
}`,
    fragmentShader: /* glsl */`varying vec3 vWarna;
void main() {
  gl_FragColor = vec4(vWarna, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, side: 2 });
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1;
  // tanah di bawah helai, warnanya sama dengan pangkal rumput
  const nx = 48, nz = 40, P = new Float32Array((nx + 1) * (nz + 1) * 3), I = [];
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { const x = (i / nx * 2 - 1) * (lebar + 4), z = 7.5 - j / nz * 16; P[k] = x; P[k + 1] = tinggiTanah(x, z) - .015; P[k + 2] = z; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const gt = new BufferGeometry(); gt.setAttribute('position', new BufferAttribute(P, 3)); gt.setIndex(I);
  const tanah = new Mesh(gt, new MeshBasicMaterial({ color: '#0c16a0' })); tanah.frustumCulled = false;
  return { mesh, tanah, bahan: m, geometri: g };
}
