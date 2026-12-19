import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { normalizeConfiguration } from '@/domain/configuration/configuration'
import type { Configuration } from '@/domain/configuration/schema'
import type { ProductDefinition } from '@/domain/product/types'
import { modelFileProductSchema, type ModelFileProduct } from '@/domain/model-file/extras'
import { importedProduct } from '@/domain/product/fromModel'
import { activateImport, getActiveImport, returnToDemo } from './activeModel'
import { MAX_DESIGNS, createDefaultRepository, type DesignRepository } from '@/storage/designs'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { configuratorStore } from './configurator'
import { noticeStore } from './notice'

export interface StoredDesign {
  readonly id: string
  readonly name: string
  readonly savedAt: number
  readonly configuration: Configuration
  /** Modelo importado del diseño; sin él, es un diseño de la demo. */
  readonly model?: { readonly blob: Blob; readonly product: ModelFileProduct }
}

/** Tamaño máximo de un modelo guardado (el mismo que al importarlo). */
const MAX_MODEL_BYTES = 25 * 1024 * 1024

/** Valida el modelo guardado con un diseño; null si está dañado. */
function readModel(raw: { blob: unknown; product: unknown }): StoredDesign['model'] | null {
  if (!(raw.blob instanceof Blob) || raw.blob.size === 0 || raw.blob.size > MAX_MODEL_BYTES) return null
  const product = modelFileProductSchema.safeParse(raw.product)
  return product.success ? { blob: raw.blob, product: product.data } : null
}

export interface DesignsState {
  readonly designs: readonly StoredDesign[]
  readonly status: 'idle' | 'loading' | 'ready' | 'error'
  /** false si el navegador no ofrece IndexedDB: los diseños duran la sesión. */
  readonly persistent: boolean
  refresh: () => Promise<void>
  saveCurrent: (name: string) => Promise<boolean>
  open: (id: string) => void
  remove: (id: string) => Promise<void>
}

export const MAX_NAME_LENGTH = 60

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

/** `product`: el producto de la demo, con el que se validan los diseños sin modelo propio. */
export function createDesignsStore(product: ProductDefinition, repository: DesignRepository, persistent: boolean) {
  // Solo la lectura más reciente actualiza la lista (evita que una lenta pise a una nueva).
  let latest = 0
  return createStore<DesignsState>()((set, get) => ({
    designs: [],
    status: 'idle',
    persistent,

    refresh: async () => {
      const ticket = ++latest
      if (get().status !== 'ready') set({ status: 'loading' })
      try {
        const raw = await repository.list()
        if (ticket !== latest) return
        // Lo guardado es dato externo: se valida y se descartan los registros rotos o de otro producto.
        const designs = raw.flatMap((d): StoredDesign[] => {
          const model = d.model ? readModel(d.model) : undefined
          if (model === null) return []
          const target = model ? importedProduct(model.product, '') : product
          const result = normalizeConfiguration(target, d.configuration)
          if (!result.ok) return []
          const design = { id: d.id, name: d.name.slice(0, MAX_NAME_LENGTH), savedAt: d.savedAt, configuration: result.configuration }
          return [model ? { ...design, model } : design]
        })
        set({ designs, status: 'ready' })
      } catch {
        if (ticket === latest) set({ status: 'error' })
      }
    },

    saveCurrent: async (rawName) => {
      const name = rawName.trim().slice(0, MAX_NAME_LENGTH)
      if (!name) return false
      if (get().designs.length >= MAX_DESIGNS) {
        noticeStore.getState().show('limiteDisenos')
        return false
      }
      const configuration = { ...configuratorStore.getState().configuration, name }
      const own = configuratorStore.getState().product.origin === 'importado' ? getActiveImport() : null
      try {
        await repository.save({ id: newId(), name, savedAt: Date.now(), configuration, ...(own ? { model: { blob: own.blob, product: own.model } } : {}) })
        configuratorStore.getState().rename(name)
        await get().refresh()
        noticeStore.getState().show('disenoGuardado', name)
        return true
      } catch {
        noticeStore.getState().show('errorGuardar')
        return false
      }
    },

    open: (id) => {
      const design = get().designs.find((d) => d.id === id)
      if (!design) return
      if (design.model) {
        // Cambiar de modelo empieza un historial nuevo: no se puede deshacer.
        activateImport(design.model.product, design.model.blob, design.configuration)
        noticeStore.getState().show('modeloImportado', design.name)
        return
      }
      returnToDemo()
      configuratorStore.getState().load(design.configuration)
      noticeStore.getState().show('disenoAbierto', design.name)
    },

    remove: async (id) => {
      const design = get().designs.find((d) => d.id === id)
      try {
        await repository.remove(id)
        await get().refresh()
        if (design) noticeStore.getState().show('disenoEliminado', design.name)
      } catch {
        noticeStore.getState().show('errorGuardar')
      }
    },
  }))
}

const { repository, persistent } = createDefaultRepository()
export const designsStore = createDesignsStore(zapatillaAlta, repository, persistent)

export function useDesigns<T>(selector: (state: DesignsState) => T): T {
  return useStore(designsStore, selector)
}
