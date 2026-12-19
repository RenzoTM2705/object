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
  /** Relieve propio del material (mapa de normales repetible). */
  readonly relief?: MaterialRelief
}

export interface MaterialRelief {
  /** Ruta al mapa de normales en /public. */
  readonly map: string
  /** Lado del mosaico en metros reales (la zapatilla mide 0,29 m). */
  readonly tile: number
  /** Intensidad del relieve (0–1). */
  readonly strength: number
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

/**
 * Accesorio: mallas que se muestran u ocultan juntas. Si tiene piezas propias
 * (`partIds`), solo se pueden editar mientras está activado.
 */
export interface AccessoryDefinition {
  readonly id: string
  readonly label: LocalizedText
  readonly description: LocalizedText
  readonly meshNames: readonly string[]
  readonly partIds: readonly string[]
  readonly enabledByDefault: boolean
}

/** Vista de cámara predefinida. */
export interface CameraView {
  readonly id: string
  readonly label: LocalizedText
  /** Dirección desde el centro del producto hacia la cámara (coordenadas de escena, Y arriba). */
  readonly direction: readonly [number, number, number]
}

export interface ProductDefinition {
  readonly id: string
  /** Nombre propio del modelo (no se traduce). */
  readonly name: string
  readonly label: LocalizedText
  readonly modelUrl: string
  /** "importado" si viene de un GLB del usuario; sin valor, un producto del catálogo. */
  readonly origin?: 'importado'
  readonly groups: readonly PartGroup[]
  readonly parts: readonly PartDefinition[]
  readonly accessories: readonly AccessoryDefinition[]
  readonly materials: Readonly<Record<string, MaterialPreset>>
  readonly palette: readonly ColorSwatch[]
  /** La primera es la vista inicial. */
  readonly views: readonly CameraView[]
}

/** Estado elegido para una pieza. */
export interface PartState {
  readonly materialId: string
  /** #rrggbb en minúsculas. */
  readonly color: string
}
