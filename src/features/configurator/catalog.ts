import type { ColorSwatch, MaterialKind, PartDefinition, ProductDefinition } from '@/domain/product/types'

/** Clase CSS de la textura de muestra para cada familia de material. */
export const SWATCH_CLASS: Record<MaterialKind, string> = {
  tejido: 'muestra-tejido',
  sintetico: 'muestra-malla',
  cuero: 'muestra-cuero',
  ante: 'muestra-ante',
  goma: 'muestra-goma',
  metal: 'muestra-metal',
}

export function swatchClass(product: ProductDefinition, materialId: string): string {
  const material = product.materials[materialId]
  if (!material) return ''
  return materialId === 'cordon-plano' ? 'muestra-cordon' : SWATCH_CLASS[material.kind]
}

export function findPart(product: ProductDefinition, partId: string | null): PartDefinition | undefined {
  return partId ? product.parts.find((p) => p.id === partId) : undefined
}

export function findSwatch(product: ProductDefinition, hex: string): ColorSwatch | undefined {
  return product.palette.find((c) => c.hex === hex)
}
