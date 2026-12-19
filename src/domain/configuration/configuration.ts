import type { PartState, ProductDefinition } from '@/domain/product/types'
import {
  CONFIGURATION_SCHEMA_VERSION,
  configurationSchema,
  type Configuration,
} from './schema'

export function createDefaultConfiguration(product: ProductDefinition): Configuration {
  return {
    schemaVersion: CONFIGURATION_SCHEMA_VERSION,
    productId: product.id,
    parts: Object.fromEntries(product.parts.map((p) => [p.id, { ...p.defaults }])),
    accessories: Object.fromEntries(
      product.accessories.map((a) => [a.id, a.enabledByDefault]),
    ),
  }
}

export type NormalizeResult =
  | { ok: true; configuration: Configuration; warnings: string[] }
  | { ok: false; error: string }

/**
 * Valida datos externos (enlace compartido, almacenamiento) contra el esquema
 * y contra el producto. Las piezas o valores desconocidos se descartan y las
 * piezas que falten toman su valor por defecto, para no romper la escena.
 */
export function normalizeConfiguration(
  product: ProductDefinition,
  raw: unknown,
): NormalizeResult {
  const parsed = configurationSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'esquema-invalido' }

  const input = parsed.data
  if (input.productId !== product.id) return { ok: false, error: 'producto-distinto' }

  const warnings: string[] = []
  const base = createDefaultConfiguration(product)
  const parts: Record<string, PartState> = { ...base.parts }

  for (const [partId, state] of Object.entries(input.parts)) {
    const def = product.parts.find((p) => p.id === partId)
    if (!def) {
      warnings.push(`pieza-desconocida:${partId}`)
      continue
    }
    if (!def.materialIds.includes(state.materialId)) {
      warnings.push(`material-no-permitido:${partId}`)
      continue
    }
    if (!def.allowCustomColor && !product.palette.some((c) => c.hex === state.color)) {
      warnings.push(`color-no-permitido:${partId}`)
      continue
    }
    parts[partId] = state
  }

  const accessories: Record<string, boolean> = { ...base.accessories }
  for (const [id, enabled] of Object.entries(input.accessories)) {
    if (id in accessories) accessories[id] = enabled
    else warnings.push(`accesorio-desconocido:${id}`)
  }

  return {
    ok: true,
    configuration: { ...base, name: input.name, parts, accessories },
    warnings,
  }
}

/** Accesorio al que pertenece una pieza, si es una pieza de accesorio. */
export function accessoryOfPart(product: ProductDefinition, partId: string) {
  return product.accessories.find((a) => a.partIds.includes(partId))
}

/** Una pieza se puede ver y editar si no depende de un accesorio desactivado. */
export function isPartAvailable(
  product: ProductDefinition,
  configuration: Configuration,
  partId: string,
): boolean {
  const accessory = accessoryOfPart(product, partId)
  return !accessory || configuration.accessories[accessory.id] === true
}
