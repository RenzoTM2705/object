import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { normalizeConfiguration } from '@/domain/configuration/configuration'
import type { Configuration } from '@/domain/configuration/schema'
import type { ProductDefinition } from '@/domain/product/types'
import { MAX_DESIGNS, createDefaultRepository, type DesignRepository } from '@/storage/designs'
import { configuratorStore } from './configurator'
import { noticeStore } from './notice'

export interface StoredDesign {
  readonly id: string
  readonly name: string
  readonly savedAt: number
  readonly configuration: Configuration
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
        const designs = raw.flatMap((d) => {
          const result = normalizeConfiguration(product, d.configuration)
          return result.ok ? [{ id: d.id, name: d.name.slice(0, MAX_NAME_LENGTH), savedAt: d.savedAt, configuration: result.configuration }] : []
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
      try {
        await repository.save({ id: newId(), name, savedAt: Date.now(), configuration })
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
export const designsStore = createDesignsStore(configuratorStore.getState().product, repository, persistent)

export function useDesigns<T>(selector: (state: DesignsState) => T): T {
  return useStore(designsStore, selector)
}
