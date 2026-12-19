"""Genera e2e/fixtures/lampara.glb: modelo pequeño con varias mallas para las pruebas de importación.

Uso: E:\\Blender\\blender.exe -b --python scripts/blender/generar_modelo_prueba.py -- e2e/fixtures/lampara.glb
"""
import sys
import bpy

salida = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nombre, color, metal=0.0, rugosidad=0.6):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rugosidad
    return m


def pieza(nombre, op, mat, **kw):
    op(**kw)
    obj = bpy.context.active_object
    obj.name = nombre
    obj.data.name = nombre
    obj.data.materials.append(mat)
    return obj


pieza('Base', bpy.ops.mesh.primitive_cylinder_add, material('Hierro', (0.05, 0.05, 0.05), 1.0, 0.2), vertices=32, radius=0.6, depth=0.12, location=(0, 0, 0.06))
pieza('Brazo', bpy.ops.mesh.primitive_cylinder_add, material('Laton', (0.8, 0.6, 0.2), 1.0, 0.4), vertices=16, radius=0.05, depth=1.6, location=(0, 0, 0.9))
pieza('Pantalla', bpy.ops.mesh.primitive_cone_add, material('Tela', (0.85, 0.8, 0.7), 0.0, 0.9), vertices=32, radius1=0.7, radius2=0.35, depth=0.6, location=(0, 0, 1.8))
pieza('Bombilla', bpy.ops.mesh.primitive_uv_sphere_add, material('Vidrio', (1.0, 0.95, 0.8), 0.0, 0.1), segments=16, ring_count=8, radius=0.15, location=(0, 0, 1.55))

bpy.ops.export_scene.gltf(filepath=salida, export_format='GLB', export_apply=True)
