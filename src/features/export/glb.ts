import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  PropertyBinding,
  Scene,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import type { Configuration } from '@/domain/configuration/schema'
import { summarizeDesign } from '@/domain/configuration/summary'
import { MODEL_FILE_FORMAT, type ModelFileExtras } from '@/domain/model-file/extras'
import type { Locale, ProductDefinition } from '@/domain/product/types'

/**
 * Copia los atributos a Float32 sin normalizar. El modelo de la demo viene
 * cuantizado (meshopt): exportarlo tal cual exigiría KHR_mesh_quantization,
 * que muchos programas no leen.
 */
function plainGeometry(source: BufferGeometry): BufferGeometry {
  const geometry = new BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { count, itemSize } = attribute
    const array = new Float32Array(count * itemSize)
    const getters = [attribute.getX, attribute.getY, attribute.getZ, attribute.getW]
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < itemSize; c++) array[i * itemSize + c] = (getters[c] as (i: number) => number).call(attribute, i)
    }
    geometry.setAttribute(name, new BufferAttribute(array, itemSize))
  }
  if (source.index) geometry.setIndex(new BufferAttribute(Uint32Array.from(source.index.array), 1))
  return geometry
}

/**
 * Copia de la textura que se exporta como PNG: el original es WebP y obligaría
 * a declarar EXT_texture_webp como requerida, que no todos los programas leen.
 */
function asPng(texture: Texture, cache: Map<Texture, Texture>): Texture {
  let copy = cache.get(texture)
  if (!copy) {
    copy = texture.clone()
    copy.userData = { ...texture.userData, mimeType: 'image/png' }
    cache.set(texture, copy)
  }
  return copy
}

const SHEEN_LIGHT = new Color('#ffffff')

/**
 * Nombre único dentro del archivo («Cordones», «Cordones 2»…). Se compara tal
 * como lo dejará GLTFLoader al reabrirlo (espacios → «_»), que es el nombre
 * que se guarda en la definición de un modelo importado.
 */
function uniqueName(name: string, used: Set<string>): { name: string; loaded: string } {
  let candidate = name
  for (let n = 2; used.has(PropertyBinding.sanitizeNodeName(candidate)); n++) candidate = `${name} ${n}`
  const loaded = PropertyBinding.sanitizeNodeName(candidate)
  used.add(loaded)
  return { name: candidate, loaded }
}

export interface GlbExport {
  readonly buffer: ArrayBuffer
  readonly meshCount: number
}

/**
 * Exporta el diseño como GLB editable: una malla con nombre por pieza visible
 * y un material PBR estándar (con sheen y clearcoat) por pieza. El relieve de
 * los materiales se dibuja en tiempo real y no viaja en el archivo.
 * La configuración (y la definición del producto, si es un modelo importado)
 * va en `extras` de la escena para volver a abrirlo en OBJECT.
 */
export async function exportDesignGlb(
  model: Object3D,
  product: ProductDefinition,
  configuration: Configuration,
  locale: Locale,
): Promise<GlbExport> {
  const summary = summarizeDesign(product, configuration, locale)
  const rows = new Map(summary.groups.flatMap((g) => g.rows.map((r) => [r.partId, r] as const)))
  const hidden = new Set(
    product.accessories.filter((a) => configuration.accessories[a.id] !== true).flatMap((a) => a.meshNames),
  )

  model.updateWorldMatrix(true, true)
  const toModel = new Matrix4().copy(model.matrixWorld).invert()
  const scene = new Scene()
  scene.name = configuration.name || product.name
  const used = new Set<string>()
  const renamed = new Map<string, string[]>()
  const textures = new Map<Texture, Texture>()
  const created: { geometry: BufferGeometry; material: MeshPhysicalMaterial }[] = []

  for (const part of product.parts) {
    const state = configuration.parts[part.id]
    const preset = state && product.materials[state.materialId]
    const row = rows.get(part.id)
    if (!state || !preset || !row) continue

    const material = new MeshPhysicalMaterial({
      name: `${row.part} · ${row.material} ${row.colorName.toLowerCase()}`,
      color: state.color,
      roughness: preset.roughness,
      metalness: preset.metalness,
      // glTF no tiene intensidad de sheen: se lleva al color, como lo ve el visor.
      sheen: preset.sheen ? 1 : 0,
      sheenColor: new Color(state.color).lerp(SHEEN_LIGHT, 0.35).multiplyScalar(preset.sheen ?? 0),
      sheenRoughness: 0.75,
      clearcoat: preset.clearcoat ?? 0,
      clearcoatRoughness: 0.35,
    })
    const names: string[] = []
    for (const meshName of part.meshNames) {
      if (hidden.has(meshName)) continue
      const source = model.getObjectByName(meshName)
      if (!(source instanceof Mesh)) continue
      const original = (source.userData.sourceMaterial ?? source.material) as MeshStandardMaterial
      if (original.normalMap) {
        material.normalMap = asPng(original.normalMap, textures)
        material.normalScale.copy(original.normalScale)
      }
      if (original.aoMap) material.aoMap = asPng(original.aoMap, textures)
      const geometry = plainGeometry(source.geometry as BufferGeometry)
      const mesh = new Mesh(geometry, material)
      const unique = uniqueName(row.part, used)
      mesh.name = unique.name
      new Matrix4().multiplyMatrices(toModel, source.matrixWorld).decompose(mesh.position, mesh.quaternion, mesh.scale)
      scene.add(mesh)
      names.push(unique.loaded)
      created.push({ geometry, material })
    }
    renamed.set(part.id, names)
  }

  // Un modelo importado viaja con su definición, con los nombres de malla del archivo.
  const extras: ModelFileExtras = {
    formato: MODEL_FILE_FORMAT,
    configuration,
    ...(product.origin === 'importado'
      ? {
          product: {
            id: product.id,
            name: product.name,
            label: product.label,
            groups: product.groups,
            parts: product.parts
              .map((p) => ({ ...p, meshNames: renamed.get(p.id) ?? [] }))
              .filter((p) => p.meshNames.length > 0),
            accessories: product.accessories,
            views: product.views,
          },
        }
      : {}),
  }
  scene.userData = { object: extras }

  try {
    if (scene.children.length === 0) throw new Error('El modelo no tiene piezas que exportar')
    const result = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: false })
    if (!(result instanceof ArrayBuffer)) throw new Error('El exportador no devolvió un GLB')
    return { buffer: result, meshCount: scene.children.length }
  } finally {
    for (const { geometry } of created) geometry.dispose()
    new Set(created.map((c) => c.material)).forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }
}
