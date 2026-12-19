import type { ModelFileProduct } from '@/domain/model-file/extras'
import { CATALOG_MATERIALS, CATALOG_PALETTE } from '@/products/catalog'
import type { CameraView, PartDefinition, ProductDefinition } from './types'

/** Malla de un modelo importado, como la describe el cargador. */
export interface ModelMesh {
  /** Nombre del objeto en la escena (único). */
  readonly name: string
  /** Color base del material original, #rrggbb. */
  readonly color: string
  readonly metalness: number
  readonly roughness: number
}

export const IMPORTED_GROUP = 'piezas'
export const MAX_IMPORTED_PARTS = 64

const GROUPS = [{ id: IMPORTED_GROUP, label: { es: 'Piezas', en: 'Parts' } }] as const

/** Vistas genéricas según la convención glTF: Y arriba, frente hacia +Z. */
export const GENERIC_VIEWS: readonly CameraView[] = [
  { id: 'tres-cuartos', label: { es: '3/4', en: '3/4' }, direction: [0.6, 0.35, 0.75] },
  { id: 'frente', label: { es: 'Frente', en: 'Front' }, direction: [0, 0.12, 1] },
  { id: 'derecha', label: { es: 'Derecha', en: 'Right' }, direction: [1, 0.12, 0] },
  { id: 'trasera', label: { es: 'Trasera', en: 'Back' }, direction: [0, 0.12, -1] },
  { id: 'izquierda', label: { es: 'Izquierda', en: 'Left' }, direction: [-1, 0.12, 0] },
  { id: 'arriba', label: { es: 'Arriba', en: 'Top' }, direction: [0.02, 1, 0.2] },
]

const ALL_MATERIALS = Object.keys(CATALOG_MATERIALS)

/** Identificador [a-z0-9-] a partir de un texto libre. */
export function slugify(text: string, fallback: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug || fallback
}

/** Nombre legible a partir del nombre técnico de la malla («Upper_Left.001» → «Upper left 001»). */
export function partLabel(meshName: string, index: number): string {
  const clean = meshName
    .replace(/[_.-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  if (!clean) return `Pieza ${index + 1}`
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase()
}

/** Material del catálogo más parecido al original. */
function closestMaterial(mesh: ModelMesh): string {
  if (mesh.metalness > 0.5) return mesh.roughness < 0.25 ? 'metal-pulido' : 'metal-cepillado'
  return mesh.roughness < 0.4 ? 'goma-brillante' : 'goma-vulcanizada'
}

function uniqueId(base: string, used: Set<string>): string {
  let id = base.slice(0, 44)
  for (let n = 2; used.has(id); n++) id = `${base.slice(0, 44)}-${n}`
  used.add(id)
  return id
}

/** Definición inicial de un modelo importado: una pieza por malla. */
export function productFromModel(meshes: readonly ModelMesh[], fileName: string): ModelFileProduct {
  const name = partLabel(fileName.replace(/\.glb$/i, ''), 0).slice(0, 60) || 'Mi modelo'
  const used = new Set<string>()
  const parts: PartDefinition[] = meshes.slice(0, MAX_IMPORTED_PARTS).map((mesh, i) => {
    const label = partLabel(mesh.name, i)
    return {
      id: uniqueId(slugify(label, `pieza-${i + 1}`), used),
      label: { es: label, en: label },
      description: { es: '', en: '' },
      groupId: IMPORTED_GROUP,
      meshNames: [mesh.name],
      materialIds: ALL_MATERIALS,
      allowCustomColor: true,
      defaults: { materialId: closestMaterial(mesh), color: mesh.color },
    }
  })
  return {
    id: `propio-${slugify(name, 'modelo')}`.slice(0, 48),
    name,
    label: { es: 'Modelo propio', en: 'Own model' },
    groups: [...GROUPS],
    parts,
    accessories: [],
    views: GENERIC_VIEWS,
  }
}

/**
 * Producto completo de un modelo importado: materiales y paleta del catálogo.
 * Los materiales que el catálogo ya no tenga se descartan.
 */
export function importedProduct(model: ModelFileProduct, modelUrl: string): ProductDefinition {
  const groupIds = new Set(model.groups.map((g) => g.id))
  const parts = model.parts
    .filter((p) => groupIds.has(p.groupId))
    .map((part) => {
      const materialIds = part.materialIds.filter((id) => id in CATALOG_MATERIALS)
      const allowed = materialIds.length ? materialIds : ALL_MATERIALS
      const materialId = allowed.includes(part.defaults.materialId) ? part.defaults.materialId : (allowed[0] as string)
      return { ...part, materialIds: allowed, allowCustomColor: true, defaults: { ...part.defaults, materialId } }
    })
  const partIds = new Set(parts.map((p) => p.id))
  return {
    ...model,
    origin: 'importado',
    modelUrl,
    parts,
    accessories: model.accessories.map((a) => ({ ...a, partIds: a.partIds.filter((id) => partIds.has(id)) })),
    materials: CATALOG_MATERIALS,
    palette: CATALOG_PALETTE,
  }
}
