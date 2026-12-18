"""Añade los accesorios de OBJECT al modelo segmentado.

Entrada: GLB generado por preparar_zapatilla.py (sin optimizar).
Salida:  el mismo GLB con tres mallas nuevas:
  - cabos:    extremos sueltos del cordón que cuelgan del último cruce.
  - herretes: puntas rígidas al final de cada cabo.
  - placa:    placa en el talón con el monograma O en relieve.

Las mallas nuevas no tienen UV: el visor aplica el relieve de cada material
con proyección triplanar, así que no dependen del atlas del modelo base.

Uso:
  E:\\Blender\\blender.exe -b --factory-startup --python scripts/blender/anadir_accesorios.py -- <entrada.glb> <salida.glb>
"""
import math
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1:]
ENTRADA, SALIDA = args[0], args[1]

RADIO_CORDON = 0.0015
RADIO_HERRETE = 0.0018
LARGO_HERRETE = 0.012

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENTRADA)
escena = bpy.context.scene
objetos = {o.name: o for o in bpy.data.objects if o.type == "MESH"}


def bvh_de(nombres):
    """BVH en coordenadas de mundo de varias mallas."""
    bm = bmesh.new()
    for n in nombres:
        o = objetos[n]
        tmp = bmesh.new()
        tmp.from_mesh(o.data)
        tmp.transform(o.matrix_world)
        me = bpy.data.meshes.new("tmp")
        tmp.to_mesh(me)
        bm.from_mesh(me)
        tmp.free()
    return BVHTree.FromBMesh(bm)


def material(nombre):
    return bpy.data.materials.new(nombre)


def suavizar(puntos, pasadas=3):
    for _ in range(pasadas):
        puntos = [puntos[0]] + [
            (puntos[i - 1] + puntos[i] * 2 + puntos[i + 1]) / 4 for i in range(1, len(puntos) - 1)
        ] + [puntos[-1]]
    return puntos


def tubo(nombre, puntos, radio, tapas=True):
    cu = bpy.data.curves.new(nombre, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radio
    cu.bevel_resolution = 3
    cu.use_fill_caps = tapas
    cu.twist_mode = "MINIMUM"
    sp = cu.splines.new("POLY")
    sp.points.add(len(puntos) - 1)
    for p, co in zip(sp.points, puntos):
        p.co = (*co, 1)
    ob = bpy.data.objects.new(nombre, cu)
    escena.collection.objects.link(ob)
    return ob


def a_malla(obs, nombre):
    """Convierte curvas a una sola malla suavizada."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target="MESH")
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = nombre
    ob.data.name = nombre
    bpy.ops.object.shade_smooth()
    ob.data.materials.clear()
    ob.data.materials.append(material(nombre))
    return ob


def recortar(puntos, largo):
    """Divide una polilínea a `largo` metros de su final."""
    acum = 0.0
    for i in range(len(puntos) - 1, 0, -1):
        seg = (puntos[i] - puntos[i - 1]).length
        if acum + seg >= largo:
            t = (largo - acum) / seg
            corte = puntos[i].lerp(puntos[i - 1], t)
            return puntos[:i] + [corte], [corte] + puntos[i:]
        acum += seg
    return puntos[:1], puntos


# ------------------------------------------------------------------ cabos y herretes
superficie = bvh_de(["upper", "laterales", "cordones", "lengueta", "talon", "forro"])
cabos, herretes = [], []
for s in (1, -1):
    # Último cruce del cordón (extremo trasero de la franja superior).
    ancla_xy = Vector((-0.031, s * 0.029))
    hit = superficie.ray_cast(Vector((ancla_xy.x, ancla_xy.y, 0.3)), Vector((0, 0, -1)))
    inicio = hit[0] + hit[1] * (RADIO_CORDON * 1.2)
    puntos = [inicio]
    # Cuelga hacia fuera y hacia abajo por el costado, adelantándose un poco.
    for k in range(1, 13):
        t = k / 12
        guia = Vector((
            ancla_xy.x + 0.014 * t + 0.004 * math.sin(t * math.pi),
            s * (0.034 + 0.05 * min(1, t * 2.5)),
            inicio.z - 0.046 * t ** 1.15,
        ))
        cerca, normal, _, _ = superficie.find_nearest(guia)
        puntos.append(cerca + normal * (RADIO_CORDON * 1.35))
    puntos = suavizar(puntos)
    cabo, punta = recortar(puntos, LARGO_HERRETE)
    cabos.append(tubo(f"cabo{s}", cabo + [punta[min(1, len(punta) - 1)]], RADIO_CORDON, tapas=False))
    herretes.append(tubo(f"herrete{s}", punta, RADIO_HERRETE))

a_malla(cabos, "cabos")
a_malla(herretes, "herretes")

# ------------------------------------------------------------------ placa del talón
ALTO, ANCHO, RADIO_ESQ = 0.0125, 0.024, 0.0035
CENTRO_Z = 0.08
GROSOR = 0.0012
talon = bvh_de(["talon"])


def contorno_redondeado(ancho, alto, r, n_esq=8):
    pts = []
    for cy, cz, a0 in ((ancho / 2 - r, alto / 2 - r, 0), (-ancho / 2 + r, alto / 2 - r, 90),
                       (-ancho / 2 + r, -alto / 2 + r, 180), (ancho / 2 - r, -alto / 2 + r, 270)):
        for k in range(n_esq + 1):
            a = math.radians(a0 + 90 * k / n_esq)
            pts.append((cy + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def sobre_talon(y, z, elevacion):
    hit = talon.ray_cast(Vector((-0.4, y, CENTRO_Z + z)), Vector((1, 0, 0)))
    return hit[0] + hit[1] * elevacion


def lamina(bm, contorno_ext, contorno_int, anillos, elevacion, grosor):
    """Lámina conformada al talón entre dos contornos (interior None = centro)."""
    n = len(contorno_ext)
    capas = []
    for capa in (elevacion, elevacion + grosor):
        filas = []
        for i in range(anillos + 1):
            t = i / anillos
            if contorno_int is None and i == 0:
                centro = bm.verts.new(sobre_talon(0, 0, capa))
                filas.append([centro] * n)
                continue
            fila = []
            for k, (y, z) in enumerate(contorno_ext):
                iy, iz = contorno_int[k] if contorno_int else (0, 0)
                fila.append(bm.verts.new(sobre_talon(iy + (y - iy) * t, iz + (z - iz) * t, capa)))
            filas.append(fila)
        capas.append(filas)
    for c, filas in enumerate(capas):
        for i in range(anillos):
            for k in range(n):
                q = [filas[i][k], filas[i][(k + 1) % n], filas[i + 1][(k + 1) % n], filas[i + 1][k]]
                if q[0] is q[1]:
                    q = q[1:]  # abanico central
                bm.faces.new(q if c == 1 else list(reversed(q)))
    # paredes
    for borde in ([anillos] if contorno_int is None else [0, anillos]):
        for k in range(n):
            a, b = capas[0][borde][k], capas[0][borde][(k + 1) % n]
            c2, d = capas[1][borde][(k + 1) % n], capas[1][borde][k]
            cara = [a, b, c2, d]
            bm.faces.new(cara if borde == anillos else list(reversed(cara)))


bm = bmesh.new()
contorno = contorno_redondeado(ANCHO, ALTO, RADIO_ESQ)
lamina(bm, contorno, None, 6, -0.0002, GROSOR)
# Monograma: anillo «O» en relieve sobre la placa.
circ = lambda r: [(r * math.cos(2 * math.pi * k / 48), r * math.sin(2 * math.pi * k / 48)) for k in range(48)]
lamina(bm, circ(0.0042), circ(0.0031), 2, GROSOR - 0.0002, 0.0008)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("placa")
bm.to_mesh(me)
placa = bpy.data.objects.new("placa", me)
escena.collection.objects.link(placa)
placa.data.materials.append(material("placa"))
for p in placa.data.polygons:
    p.use_smooth = True
placa.data.set_sharp_from_angle(angle=math.radians(40))

# Limpieza: solo las mallas del modelo y las nuevas.
for o in list(bpy.data.objects):
    if o.type != "MESH":
        bpy.data.objects.remove(o)

bpy.ops.export_scene.gltf(filepath=SALIDA, export_format="GLB", export_yup=True)
print("ACCESORIOS OK", [o.name for o in bpy.data.objects])
