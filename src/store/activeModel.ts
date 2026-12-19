import { normalizeConfiguration } from '@/domain/configuration/configuration'
import type { Configuration } from '@/domain/configuration/schema'
import type { ModelFileProduct } from '@/domain/model-file/extras'
import { importedProduct } from '@/domain/product/fromModel'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { configuratorStore } from '@/store/configurator'
import { viewStore } from '@/store/view'

/** Archivo y definición del modelo importado activo (para guardarlo en «Mis diseños»). */
export interface ActiveImport {
  readonly blob: Blob
  readonly model: ModelFileProduct
}

let active: ActiveImport | null = null
let activeUrl: string | null = null
/** Diseño de la demo al salir de ella, para recuperarlo al volver. */
let demoConfiguration: Configuration | null = null

export const getActiveImport = (): ActiveImport | null => active

function release() {
  if (activeUrl) URL.revokeObjectURL(activeUrl)
  active = null
  activeUrl = null
}

function resetView() {
  viewStore.getState().setComparing(false)
  viewStore.getState().pinReference(null)
}

/**
 * Abre un modelo importado. `configuration` (de un archivo o de «Mis
 * diseños») se valida contra el modelo; si no sirve, se usa la de origen.
 */
export function activateImport(model: ModelFileProduct, blob: Blob, configuration?: unknown): { warnings: boolean } {
  const current = configuratorStore.getState()
  if (current.product.origin !== 'importado') demoConfiguration = current.configuration
  release()
  activeUrl = URL.createObjectURL(blob)
  active = { blob, model }
  const product = importedProduct(model, activeUrl)
  const normalized = configuration === undefined ? null : normalizeConfiguration(product, configuration)
  resetView()
  configuratorStore.getState().loadProduct(product, normalized?.ok ? normalized.configuration : undefined)
  return { warnings: normalized !== null && (!normalized.ok || normalized.warnings.length > 0) }
}

/**
 * Cambia los nombres y grupos del modelo importado activo. El archivo, el
 * diseño y su historial se conservan; falla si las piezas no coinciden.
 */
export function renameImport(next: ModelFileProduct): boolean {
  if (!active || !activeUrl || configuratorStore.getState().product.origin !== 'importado') return false
  if (!configuratorStore.getState().replaceProduct(importedProduct(next, activeUrl))) return false
  active = { ...active, model: next }
  return true
}

/** Vuelve a la zapatilla de la demo con el diseño que tenía. */
export function returnToDemo(): void {
  if (configuratorStore.getState().product.origin !== 'importado') return
  release()
  resetView()
  configuratorStore.getState().loadProduct(zapatillaAlta, demoConfiguration ?? undefined)
}
