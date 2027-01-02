"""Menggabungkan model Sculta (.glb) menjadi satu berkas kecil untuk halaman web:
   normal yang halus di tepi membulat, peta bayangan lipatan (AO) hasil bake, dan data terkuantisasi.
   Pakai: pip install bpy numpy pillow, lalu python3 siapkan_model.py
   Hasil: ../assets/3d/model.bin.gz dan ../assets/3d/ao.webp (TANPA_BAKE=1 hanya memperbarui modelnya)"""
import bpy, numpy as np, json, gzip, math, time, os, sys
from mathutils import Matrix, Vector
D = os.path.dirname(os.path.abspath(__file__)); KELUAR = os.environ.get('KELUAR', f'{D}/../assets/3d'); SUMBER = [('radio', (0, 0, 0)), ('ponsel', (12, 0, 0)), ('disket', (20, 0, 0)), ('cakram', (28, 0, 0))]; UK = 1536; t0 = time.time()
# bagian yang bergerak sendiri di halaman
GERAK = {'radio': {'kenop': 'kenop', 'tombol_mundur': 'mundur', 'ikon_mundur': 'mundur', 'tombol_suara': 'suara', 'ikon_suara': 'suara', 'tombol_maju': 'maju', 'ikon_maju': 'maju', 'antena': 'antena'}, 'ponsel': {'tutup_badan': 'tutup', 'tutup_bingkai': 'tutup', 'tutup_suara': 'tutup'}}
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 160; s.cycles.use_denoising = False
semua = []
for nama, geser in SUMBER:
    ada = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{D}/model/{nama}.glb')
    for o in [o for o in bpy.data.objects if o not in ada]:
        if o.type != 'MESH': continue
        o.data = o.data.copy() if o.data.users > 1 else o.data; bagian = o.name.split('.')[0]; W = o.matrix_world.copy(); o.parent = None; o.data.transform(W); o.matrix_world = Matrix(); o['sumber'] = nama; o['bagian'] = bagian; o['grup'] = nama+':'+GERAK.get(nama, {}).get(bagian, 'diam'); o['geser'] = geser; o.location = Vector(geser); semua.append(o)
print(len(semua), 'bagian'); bpy.ops.object.select_all(action='DESELECT')
for o in semua:
    bpy.context.view_layer.objects.active = o; o.select_set(True); me = o.data
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.dissolve_limit(b, angle_limit=math.radians(.4), verts=b.verts, edges=b.edges); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(me); b.free(); me.update()
    for a in ('custom_normal', 'sharp_face', 'sharp_edge'):
        if a in me.attributes: me.attributes.remove(me.attributes[a])                # normal bawaan glTF dibuang, dihitung ulang
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38)); m = o.modifiers.new('n', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; bpy.ops.object.modifier_apply(modifier=m.name); o.select_set(False)
# satu atlas UV untuk semua bagian; sisi belakang diperkecil
for o in semua: o.select_set(True); [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]; o.data.uv_layers.new(name='ao')
bpy.context.view_layer.objects.active = semua[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0, area_weight=.2); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
KECIL = {'dasar_lubang': .3, 'cakram': .25, 'bibir': .3, 'cincin_dalam': .3, 'ikon_maju': .5, 'ikon_mundur': .5, 'ikon_suara': .5, 'garis_skala': .3, 'tulisan': .3, 'garis_a': .3, 'garis_b': .3, 'antena': .4, 'pelindung': .55, 'pegangan': .6, 'bingkai': .5}
for o in semua:
    k = KECIL.get(o['bagian'], 1.); uv = o.data.uv_layers['ao'].data
    for p in o.data.polygons:
        f = k*(.35 if p.normal.y > .55 else 1.)
        if f != 1.:
            for li in p.loop_indices: uv[li].uv = uv[li].uv*f
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0028); bpy.ops.object.mode_set(mode='OBJECT'); print('uv', round(time.time()-t0, 1))
# bake AO; radio berdiri di rumput, jadi bagian bawahnya ikut teduh
im = bpy.data.images.new('ao', UK, UK, float_buffer=False); m = bpy.data.materials.new('bake'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; asal = {}
for o in semua: asal[o.name] = o.data.materials[0].name.split('.')[0] if o.data.materials else 'krem'; o.data.materials.clear(); o.data.materials.append(m)
def bidang(x, y, z, r): me = bpy.data.meshes.new('b'); me.from_pydata([(x-r, y-r, z), (x+r, y-r, z), (x+r, y+r, z), (x-r, y+r, z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('bidang', me); s.collection.objects.link(o); return o
bidang(0, 0, .18, 3.2); w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = 1.1; s.render.bake.margin = 6; s.render.bake.use_clear = True
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in semua]; bpy.context.view_layer.objects.active = semua[0]; bake = not os.environ.get('TANPA_BAKE')
if bake: bpy.ops.object.bake(type='AO'); print('bake', round(time.time()-t0, 1))
if bake: A = np.empty(UK*UK*4, 'f4'); im.pixels.foreach_get(A); from PIL import Image; A = (np.clip(A.reshape(UK, UK, 4)[::-1, :, 0], 0, 1)*255+.5).astype(np.uint8); Image.fromarray(A).resize((1280, 1280), Image.LANCZOS).save(f'{KELUAR}/ao.webp', quality=62, method=6)
# ekspor: satu geometri per (grup, bahan)
G = {}
for o in semua:
    me = o.data; me.calc_loop_triangles(); L = len(me.loops); co = np.empty(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(L, 'i4'); me.loops.foreach_get('vertex_index', vi); nr = np.empty(L*3, 'f4'); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3); uv = np.empty(L*2, 'f4'); me.uv_layers['ao'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); tr = np.empty(len(me.loop_triangles)*3, 'i4'); me.loop_triangles.foreach_get('loops', tr)
    P = co[vi]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); N = np.stack([nr[:, 0], nr[:, 2], -nr[:, 1]], 1); K = np.c_[np.round(P*8192), np.round(N*100), np.round(uv*16384)].astype('i8'); _, i, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); G.setdefault((o['grup'], asal[o.name]), []).append((P[i], N[i], uv[i], inv[tr]))
def urut(T, n):
    """Urutkan ulang titik menurut pemakaian pertama supaya hasil gzip lebih kecil"""
    u, i = np.unique(T, return_index=True); baru = np.empty(n, 'i4'); q = u[np.argsort(i)]; baru[q] = np.arange(len(q)); return q, baru[T]
blok, daftar, off = [], [], 0
def simpan(b):
    global off
    b = b.tobytes(); blok.append(b); o = off; off += len(b); return o
def selisih(A, bit=16):
    """Selisih antar-titik per kanal, lalu byte rendah dan tinggi dipisah: jauh lebih mudah dimampatkan"""
    A = np.atleast_2d(A).astype('i8'); d = np.diff(A, axis=1, prepend=0) & (0xffff if bit == 16 else 0xff); return d.astype('u1') if bit == 8 else np.concatenate([(d & 255).astype('u1'), (d >> 8).astype('u1')], 1)
def kode_indeks(T):
    """Indeks ditulis sebagai jarak dari titik tertinggi yang sudah dipakai"""
    out = np.empty(len(T), 'i8'); tinggi = 0
    for k, v in enumerate(T.tolist()):
        out[k] = tinggi-v
        if v == tinggi: tinggi += 1
    return np.concatenate([(out & 255).astype('u1'), (out >> 8).astype('u1')])
for (g, bh), D_ in sorted(G.items()):
    P, N, U, T, o = [], [], [], [], 0
    for p, nn, u, tt in D_: P.append(p); N.append(nn); U.append(u); T.append(tt+o); o += len(p)
    P, N, U, T = np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(T); q, T = urut(T, len(P)); P, N, U = P[q], N[q], U[q]; lo, hi = P.min(0), P.max(0); sk = float(max(hi-lo))/16383 or 1e-6; assert len(P) < 65536
    N = N/np.linalg.norm(N, axis=1, keepdims=True); daftar.append(dict(g=g, b=bh, n=len(P), t=len(T), lo=[round(float(v), 5) for v in lo], s=sk, p=simpan(selisih(np.round((P-lo)/sk).T)), m=simpan(selisih(np.round(N*127).T, 8)), u=simpan(selisih(np.round(np.clip(U, 0, 1)*4095).T)), i=simpan(kode_indeks(T))))
kep = json.dumps(daftar, separators=(',', ':')).encode(); kep += b' '*((-len(kep)) % 4); mentah = np.array([len(kep)], '<u4').tobytes()+kep+b''.join(blok); open(f'{KELUAR}/model.bin.gz', 'wb').write(gzip.compress(mentah, 9, mtime=0))
print('grup', len(daftar), 'titik', sum(d['n'] for d in daftar), 'segitiga', sum(d['t'] for d in daftar)//3, '| mentah', len(mentah), 'gz', os.path.getsize(f'{KELUAR}/model.bin.gz'), round(time.time()-t0, 1), 'dtk')
