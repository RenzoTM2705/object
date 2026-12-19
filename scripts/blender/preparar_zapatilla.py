"""Prepara el modelo de la zapatilla para OBJECT.

Entrada: GLB de una sola malla con color horneado (Meshy AI, CC BY 4.0).
Salida:  GLB con una malla por pieza, oclusión ambiental horneada y mapa de
         normales; sin textura de color (el color lo aplica el configurador).

Pasos:
 1. Normaliza: punta hacia +X, suelo en z=0, largo real de 29 cm.
 2. Corta la malla con planos (puntera, talón, laterales) y con una isolínea
    suave (frontera mediasuela/upper) para que las piezas tengan bordes limpios.
 3. Clasifica cada cara por posición, orientación, color horneado (mediasuela),
    relieve (cordones) y lanzamiento de rayos (forro/plantilla interiores).
 4. Suaviza etiquetas y elimina islas pequeñas.
 5. Hornea oclusión ambiental en el atlas UV existente.
 6. Separa por pieza y exporta GLB (la optimización final la hace gltf-transform).

Uso:
  E:\\Blender\\blender.exe -b --factory-startup --python scripts/blender/preparar_zapatilla.py -- <entrada.glb> <salida.glb> [carpeta_renders]
"""
import colorsys
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1:]
ENTRADA, SALIDA = args[0], args[1]
RENDERS = args[2] if len(args) > 2 else None

LARGO = 0.29          # metros
TAM_AO = 1024         # resolución del horneado de oclusión
PIEZAS = ["upper", "suela", "mediasuela", "puntera", "talon", "lengueta",
          "forro", "plantilla", "tirador", "cordones", "laterales"]
P = {p: i for i, p in enumerate(PIEZAS)}

# ---------------------------------------------------------------- 1. normalizar
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENTRADA, merge_vertices=True)
obj = next(o for o in bpy.data.objects if o.type == "MESH")
me = obj.data
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi, 3, "Z"))
xs = [v.co.x for v in bm.verts]; ys = [v.co.y for v in bm.verts]; zs = [v.co.z for v in bm.verts]
esc = LARGO / (max(xs) - min(xs))
desp = Vector((-(max(xs) + min(xs)) / 2, -(max(ys) + min(ys)) / 2, -min(zs)))
for v in bm.verts:
    v.co = (v.co + desp) * esc
L = LARGO
H = max(v.co.z for v in bm.verts)
W = max(v.co.y for v in bm.verts) * 2
X = lambda t: -L / 2 + t * L

# ---------------------------------------------------------------- 2. cortes
CORTES = {
    "puntera": (Vector((X(0.80), 0, 0.035)), Vector((1, 0, 0.55)).normalized()),
    "talon": (Vector((X(0.20), 0, 0.035)), Vector((-1, 0, 0.45)).normalized()),
    "lateral_ext": (Vector((0, 0.62 * W / 2, 0)), Vector((0, 1, 0))),
    "lateral_int": (Vector((0, -0.62 * W / 2, 0)), Vector((0, -1, 0))),
}
for p, n in CORTES.values():
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])

img = next(i for i in bpy.data.images if i.colorspace_settings.name == "sRGB")
iw, ih = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(ih, iw, 4)
uvl = bm.loops.layers.uv.active


def rasgos():
    bm.normal_update(); bm.faces.ensure_lookup_table()
    bvh = BVHTree.FromBMesh(bm)
    F = np.zeros((len(bm.faces), 10), dtype=np.float32)
    for f in bm.faces:
        c = f.calc_center_median(); n = f.normal
        uv = sum((l[uvl].uv for l in f.loops), Vector((0, 0))) / len(f.loops)
        r, g, b, _ = px[min(ih - 1, max(0, int(uv.y * ih))), min(iw - 1, max(0, int(uv.x * iw)))]
        sat = colorsys.rgb_to_hsv(r, g, b)[1]
        interior = bvh.ray_cast(c + n * 1e-4, n, L)[0] is not None
        F[f.index] = [(c.x + L / 2) / L, c.z / H, c.y / (W / 2), n.x, n.y, n.z, sat, float(interior), c.x, c.z]
    return F


F = rasgos()
t, h, y, nx, ny, nz, sat, interior, cx, cz = F.T
ext = interior < 0.5
suela = ext & (((nz < -0.5) & (h < 0.12)) | (h < 0.02))

# contorno de la mediasuela por franjas (lado exterior / interior)
BINS = 48
cand = ext & (sat > 0.18) & (h < 0.55) & ~suela
tb = np.clip((t * BINS).astype(int), 0, BINS - 1); lado = (y > 0).astype(int)
contorno = np.zeros((2, BINS))
for s in (0, 1):
    v = np.array([np.percentile(h[cand & (tb == b) & (lado == s)], 92)
                  if (cand & (tb == b) & (lado == s)).sum() > 20 else np.nan for b in range(BINS)])
    idx = np.arange(BINS); ok = ~np.isnan(v); v = np.interp(idx, idx[ok], v[ok])
    v = np.array([np.median(np.pad(v, 4, mode="edge")[i:i + 9]) for i in range(BINS)])
    contorno[s] = np.convolve(np.pad(v, 2, mode="edge"), np.ones(5) / 5, "valid")
contorno[1] = np.minimum(contorno[1], contorno[0] + 0.03)
contorno[0] = np.minimum(contorno[0], contorno[1] + 0.03)


def frontera(co):
    s = 1 if co.y > 0 else 0
    return co.z / H - (np.interp((co.x + L / 2) / L * BINS - 0.5, np.arange(BINS), contorno[s]) + 0.01)


# corte por isolínea frontera = 0
fv = {v: frontera(v.co) for v in bm.verts}
nuevos = set()
for e in [e for e in bm.edges if fv[e.verts[0]] * fv[e.verts[1]] < 0]:
    a, b = e.verts
    _, nv = bmesh.utils.edge_split(e, a, fv[a] / (fv[a] - fv[b]))
    fv[nv] = 0.0; nuevos.add(nv)
for f in list(bm.faces):
    vs = [v for v in f.verts if v in nuevos]
    if len(vs) == 2:
        bmesh.ops.connect_verts(bm, verts=vs)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])

# ---------------------------------------------------------------- 3. clasificar
F = rasgos()
t, h, y, nx, ny, nz, sat, interior, cx, cz = F.T
ext = interior < 0.5; inner = ~ext
N = len(F)
suela = ext & (((nz < -0.5) & (h < 0.12)) | (h < 0.02))
mediasuela = ext & ~suela & (np.array([frontera(f.calc_center_median()) for f in bm.faces]) < 0)


def delante(k):
    p, n = CORTES[k]
    C = np.stack([cx, y * (W / 2), cz], 1)
    return (C - np.array(p)) @ np.array(n) > 0


# relieve para cordones: desplazamiento frente a una superficie muy suavizada
orig = {v: v.co.copy() for v in bm.verts}
zona = [v for v in bm.verts if 0.15 < (v.co.x + L / 2) / L < 0.95 and v.co.z / H > 0.3]
for _ in range(150):
    bmesh.ops.smooth_vert(bm, verts=zona, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
suave = {v: v.co.copy() for v in bm.verts}
for v in bm.verts:
    v.co = orig[v]
bm.normal_update()
relieve = np.array([np.mean([(orig[v] - suave[v]).dot(f.normal) for v in f.verts]) for f in bm.faces])

lab = np.full(N, P["upper"], dtype=np.int32)
lab[ext & (delante("lateral_ext") | delante("lateral_int"))] = P["laterales"]
lab[ext & delante("puntera")] = P["puntera"]
lab[ext & delante("talon")] = P["talon"]
lab[ext & (h > 0.82) & (lab == P["laterales"])] = P["upper"]
lab[ext & (t > 0.38) & (t < 0.71) & (np.abs(y) < 0.55) & (h > 0.5) & (nz > 0.15) & (relieve > 0.0009)] = P["cordones"]
lab[ext & (t > 0.28) & (t < 0.5) & (np.abs(y) < 0.35) & (h > 0.7)] = P["lengueta"]
lab[mediasuela] = P["mediasuela"]
lab[suela] = P["suela"]
lab[inner & (nz > 0.6)] = P["plantilla"]
lab[inner & ~(nz > 0.6)] = P["forro"]
tirador = (t < 0.09) & (h > 0.86)  # incluye la cara interior del lazo
lab[tirador] = P["tirador"]

# ---------------------------------------------------------------- 4. limpieza
bm.faces.ensure_lookup_table()
vecinos = [[g.index for e in f.edges for g in e.link_faces if g.index != f.index] for f in bm.faces]


def suavizar(lab, iteraciones, solo=None):
    for _ in range(iteraciones):
        nuevo = lab.copy()
        for i, ns in enumerate(vecinos):
            if solo is not None and lab[i] not in solo and not any(lab[j] in solo for j in ns):
                continue
            votos = np.bincount(lab[ns], minlength=len(PIEZAS)); m = votos.argmax()
            if votos[m] >= len(ns) * 0.6:
                nuevo[i] = m
        lab = nuevo
    return lab


lab = suavizar(lab, 3)
lab = suavizar(lab, 4, solo={P["cordones"]})
lab = suavizar(lab, 6, solo={P["forro"], P["talon"], P["lengueta"]})  # borde del cuello
lab[mediasuela] = P["mediasuela"]; lab[suela] = P["suela"]; lab[tirador] = P["tirador"]
visto = np.zeros(N, bool)
for i in range(N):
    if visto[i]:
        continue
    comp = [i]; visto[i] = True; k = 0
    while k < len(comp):
        for j in vecinos[comp[k]]:
            if not visto[j] and lab[j] == lab[i]:
                visto[j] = True; comp.append(j)
        k += 1
    if len(comp) < 150:
        borde = [lab[j] for c in comp for j in vecinos[c] if lab[j] != lab[i]]
        if borde:
            lab[comp] = np.bincount(borde).argmax()
print("PIEZAS", {p: int((lab == i).sum()) for i, p in enumerate(PIEZAS)})

bm.to_mesh(me); me.update(); bm.free()

# ---------------------------------------------------------------- 5. oclusión
mat_src = me.materials[0]
normal_img = None
for n in mat_src.node_tree.nodes:
    if n.type == "NORMAL_MAP":
        normal_img = n.inputs["Color"].links[0].from_node.image
scene = bpy.context.scene
scene.render.engine = "CYCLES"; scene.cycles.samples = 64; scene.cycles.device = "CPU"
ao = bpy.data.images.new("oclusion", TAM_AO, TAM_AO, alpha=False)
ao.colorspace_settings.name = "Non-Color"
nodes = mat_src.node_tree.nodes
nodo_ao = nodes.new("ShaderNodeTexImage"); nodo_ao.image = ao; nodes.active = nodo_ao
bpy.context.view_layer.objects.active = obj; obj.select_set(True)
bpy.ops.object.bake(type="AO", margin=8)
ruta_ao = os.path.join(os.path.dirname(SALIDA), "oclusion.png")
ao.filepath_raw = ruta_ao; ao.file_format = "PNG"; ao.save()
nodes.remove(nodo_ao)

# ---------------------------------------------------------------- 6. separar y exportar
me.materials.clear()
for p in PIEZAS:
    m = bpy.data.materials.new(p); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
    bsdf.inputs["Roughness"].default_value = 0.7
    if normal_img:
        tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = normal_img
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    # glTF: oclusión mediante un grupo "glTF Material Output"
    grupo = bpy.data.node_groups.get("glTF Material Output") or bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
    if "Occlusion" not in [i.name for i in grupo.interface.items_tree]:
        grupo.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    gn = nt.nodes.new("ShaderNodeGroup"); gn.node_tree = grupo
    ta = nt.nodes.new("ShaderNodeTexImage"); ta.image = ao
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(ta.outputs["Color"], sep.inputs["Color"]); nt.links.new(sep.outputs["Red"], gn.inputs["Occlusion"])
    me.materials.append(m)
for poly, l in zip(me.polygons, lab):
    poly.material_index = int(l)
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.separate(type="MATERIAL"); bpy.ops.object.mode_set(mode="OBJECT")
for o in bpy.data.objects:
    if o.type == "MESH":
        o.name = o.data.materials[0].name; o.data.name = o.name
bpy.ops.export_scene.gltf(filepath=SALIDA, export_format="GLB", use_selection=False,
                          export_image_format="AUTO", export_extras=False)
print("EXPORTADO", SALIDA)
