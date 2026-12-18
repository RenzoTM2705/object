/**
 * Modelo de producto declarativo. Un producto se describe con datos:
 * añadir otra categoría significa añadir otra definición, no reescribir la app.
 */

export type Locale = 'es' | 'en'

/** Texto de catálogo en todos los idiomas soportados. */
export type LocalizedText = Readonly<Record<Locale, string>>

/** Familia física del material; agrupa opciones en la interfaz. */
export type MaterialKind = 'tejido' | 'cuero' | 'ante' | 'goma' | 'metal' | 'sintetico'

export interface MaterialPreset {
  readonly id: string
  readonly label: LocalizedText
  readonly kind: MaterialKind
  /** Parámetros PBR base (0–1). El color lo aporta la configuración. */
  readonly roughness: number
  readonly metalness: number
  /** Brillo aterciopelado de tejidos y ante (0–1). */
  readonly sheen?: number
  /** Capa de barniz de cueros y gomas brillantes (0–1). */
  readonly clearcoat?: number
  /** Ruta a un mapa de normales en /public, si el material lo tiene. */
  readonly normalMap?: string
  readonly normalScale?: number
}

export interface ColorSwatch {
  readonly id: string
  readonly label: LocalizedText
  /** Color en formato #rrggbb. */
  readonly hex: string
}

export interface PartGroup {
  readonly id: string
  readonly label: LocalizedText
}

export interface PartDefinition {
  readonly id: string
  readonly label: LocalizedText
  /** Qué abarca la pieza, en una frase. */
  readonly description: LocalizedText
  readonly groupId: string
  /** Nombres de las mallas del GLB que forman esta pieza. */
  readonly meshNames: readonly string[]
  /** Materiales permitidos (ids de `ProductDefinition.materials`). */
  readonly materialIds: readonly string[]
  /** Si admite cualquier color además de la paleta. */
  readonly allowCustomColor: boolean
  readonly defaults: PartState
}

export interface AccessoryDefinition {
  readonly id: string
  readonly label: LocalizedText
  readonly meshNames: readonly string[]
  readonly enabledByDefault: boolean
}

export interface ProductDefinition {
  readonly id: string
  /** Nombre propio del modelo (no se traduce). */
  readonly name: string
  readonly label: LocalizedText
  readonly modelUrl: string
  readonly groups: readonly PartGroup[]
  readonly parts: readonly PartDefinition[]
  readonly accessories: readonly AccessoryDefinition[]
  readonly materials: Readonly<Record<string, MaterialPreset>>
  readonly palette: readonly ColorSwatch[]
}

/** Estado elegido para una pieza. */
export interface PartState {
  readonly materialId: string
  /** #rrggbb en minúsculas. */
  readonly color: string
}
