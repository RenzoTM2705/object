"""Inspecciona un GLB/GLTF: mallas, caras, UVs, materiales y texturas.

Uso:
  E:\\Blender\\blender.exe -b --factory-startup --python scripts/blender/inspeccionar_modelo.py -- <ruta.glb>
"""
import statistics
import sys

import bpy

ruta = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ruta)

for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    me = o.data
    print(
        f"MALLA {o.name}: vertices={len(me.vertices)} caras={len(me.polygons)} "
        f"uv={[u.name for u in me.uv_layers]} materiales={[m.name for m in me.materials]} "
        f"dimensiones={tuple(round(d, 3) for d in o.dimensions)}"
    )

for img in bpy.data.images:
    muestra = list(img.pixels[:])[::388]  # canal R muestreado
    desviacion = statistics.pstdev(muestra) if muestra else 0
    print(f"IMAGEN {img.name}: {img.size[0]}x{img.size[1]} desviacion_r={desviacion:.3f}")
