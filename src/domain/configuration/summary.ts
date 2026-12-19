import type { Locale, ProductDefinition } from '@/domain/product/types'
import { isPartAvailable } from './configuration'
import type { Configuration } from './schema'

export interface SummaryRow {
  readonly partId: string
  readonly part: string
  readonly material: string
  /** Nombre de paleta o, si es un color libre, el hexadecimal. */
  readonly colorName: string
  readonly hex: string
}

export interface SummaryGroup {
  readonly id: string
  readonly label: string
  readonly rows: readonly SummaryRow[]
}

export interface DesignSummary {
  readonly model: string
  readonly product: string
  readonly name?: string
  readonly groups: readonly SummaryGroup[]
  /** Accesorios activos, por nombre. */
  readonly accessories: readonly string[]
}

/** Resumen legible del diseño, en un idioma, para la ficha y la exportación. */
export function summarizeDesign(product: ProductDefinition, configuration: Configuration, locale: Locale): DesignSummary {
  const groups = product.groups
    .map((group) => ({
      id: group.id,
      label: group.label[locale],
      rows: product.parts
        .filter((p) => p.groupId === group.id && isPartAvailable(product, configuration, p.id))
        .flatMap((part) => {
          const state = configuration.parts[part.id]
          const material = state && product.materials[state.materialId]
          if (!state || !material) return []
          const swatch = product.palette.find((c) => c.hex === state.color)
          return [
            {
              partId: part.id,
              part: part.label[locale],
              material: material.label[locale],
              colorName: swatch ? swatch.label[locale] : state.color,
              hex: state.color,
            },
          ]
        }),
    }))
    .filter((g) => g.rows.length > 0)

  return {
    model: product.name,
    product: product.label[locale],
    name: configuration.name,
    groups,
    accessories: product.accessories.filter((a) => configuration.accessories[a.id]).map((a) => a.label[locale]),
  }
}
