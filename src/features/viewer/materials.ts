import { Color, MeshPhysicalMaterial, type MeshStandardMaterial } from 'three'
import type { MaterialPreset } from '@/domain/product/types'

/** El resaltado aclara la pieza sin teñirla: el color que se ve es el elegido. */
const HOVER_LIGHT = new Color('#ffffff')

/**
 * Material propio de una pieza: hereda del GLB los mapas de relieve y
 * oclusión (compartidos, no se duplican en memoria) y recibe color y
 * acabado desde la configuración.
 */
export function createPartMaterial(source: MeshStandardMaterial): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    normalMap: source.normalMap,
    normalScale: source.normalScale.clone(),
    aoMap: source.aoMap,
    aoMapIntensity: 1,
    side: source.side,
    sheenRoughness: 0.75,
    clearcoatRoughness: 0.35,
  })
  material.name = source.name
  return material
}

export function applyPartState(
  material: MeshPhysicalMaterial,
  preset: MaterialPreset,
  hex: string,
  hovered: boolean,
): void {
  material.color.set(hex)
  material.roughness = preset.roughness
  material.metalness = preset.metalness
  material.sheen = preset.sheen ?? 0
  material.sheenColor.set(hex).lerp(new Color('#ffffff'), 0.35)
  material.clearcoat = preset.clearcoat ?? 0
  material.emissive.copy(HOVER_LIGHT)
  material.emissiveIntensity = hovered ? 0.07 : 0
}
