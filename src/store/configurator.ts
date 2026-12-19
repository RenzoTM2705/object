import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import type { PartState, ProductDefinition } from '@/domain/product/types'
import type { Configuration } from '@/domain/configuration/schema'
import { createDefaultConfiguration, isPartAvailable } from '@/domain/configuration/configuration'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'

/** Límite del historial de deshacer para acotar memoria. */
export const HISTORY_LIMIT = 50

export interface ConfiguratorState {
  readonly product: ProductDefinition
  readonly configuration: Configuration
  readonly past: readonly Configuration[]
  readonly future: readonly Configuration[]
  readonly selectedPartId: string | null
  readonly hoveredPartId: string | null

  selectPart: (partId: string | null) => void
  hoverPart: (partId: string | null) => void
  setPartColor: (partId: string, color: string) => void
  setPartMaterial: (partId: string, materialId: string) => void
  toggleAccessory: (accessoryId: string) => void
  undo: () => void
  redo: () => void
  reset: () => void
  /** Sustituye la configuración (ya validada) como un único paso deshacible. */
  load: (configuration: Configuration) => void
  /** Estado inicial (enlace o borrador): sin historial. */
  hydrate: (configuration: Configuration) => void
  /** Nombre del diseño (sin pasar por el historial). */
  rename: (name: string | undefined) => void
  /** Cambia de producto (p. ej. un modelo importado): empieza sin historial. */
  loadProduct: (product: ProductDefinition, configuration?: Configuration) => void
  /** Sustituye la definición por otra con las mismas piezas (p. ej. renombrada): conserva el diseño y el historial. */
  replaceProduct: (product: ProductDefinition) => boolean
}

export function createConfiguratorStore(initialProduct: ProductDefinition) {
  return createStore<ConfiguratorState>()((set, get) => {
    const product = () => get().product
    /** Aplica un cambio guardando el estado previo en el historial. */
    const commit = (next: Configuration) => {
      const { configuration, past } = get()
      if (next === configuration) return
      set({
        configuration: next,
        past: [...past, configuration].slice(-HISTORY_LIMIT),
        future: [],
      })
    }

    /** Si la pieza seleccionada deja de existir (accesorio desactivado), se deselecciona. */
    const dropHiddenSelection = () => {
      const { configuration, selectedPartId, hoveredPartId } = get()
      const visible = (id: string | null) => id === null || isPartAvailable(product(), configuration, id)
      set({
        selectedPartId: visible(selectedPartId) ? selectedPartId : null,
        hoveredPartId: visible(hoveredPartId) ? hoveredPartId : null,
      })
    }

    const updatePart = (partId: string, patch: Partial<PartState>) => {
      const { configuration } = get()
      const current = configuration.parts[partId]
      const def = product().parts.find((p) => p.id === partId)
      if (!current || !def) return
      if (patch.materialId && !def.materialIds.includes(patch.materialId)) return
      const merged = { ...current, ...patch }
      if (merged.materialId === current.materialId && merged.color === current.color) return
      commit({ ...configuration, parts: { ...configuration.parts, [partId]: merged } })
    }

    return {
      product: initialProduct,
      configuration: createDefaultConfiguration(initialProduct),
      past: [],
      future: [],
      selectedPartId: null,
      hoveredPartId: null,

      selectPart: (partId) => {
        if (partId && !isPartAvailable(product(), get().configuration, partId)) return
        set({ selectedPartId: partId })
      },
      hoverPart: (partId) => set({ hoveredPartId: partId }),
      setPartColor: (partId, color) => updatePart(partId, { color: color.toLowerCase() }),
      setPartMaterial: (partId, materialId) => updatePart(partId, { materialId }),
      toggleAccessory: (accessoryId) => {
        const { configuration } = get()
        if (!(accessoryId in configuration.accessories)) return
        commit({
          ...configuration,
          accessories: {
            ...configuration.accessories,
            [accessoryId]: !configuration.accessories[accessoryId],
          },
        })
        dropHiddenSelection()
      },
      undo: () => {
        const { past, configuration, future } = get()
        const previous = past.at(-1)
        if (!previous) return
        set({ configuration: previous, past: past.slice(0, -1), future: [configuration, ...future] })
        dropHiddenSelection()
      },
      redo: () => {
        const { past, configuration, future } = get()
        const [next, ...rest] = future
        if (!next) return
        set({ configuration: next, past: [...past, configuration], future: rest })
        dropHiddenSelection()
      },
      reset: () => {
        commit(createDefaultConfiguration(product()))
        dropHiddenSelection()
      },
      load: (configuration) => {
        commit(configuration)
        dropHiddenSelection()
      },
      hydrate: (configuration) => {
        set({ configuration, past: [], future: [], selectedPartId: null, hoveredPartId: null })
      },
      rename: (name) => set((s) => ({ configuration: { ...s.configuration, name: name || undefined } })),
      loadProduct: (next, configuration) => {
        set({
          product: next,
          configuration: configuration ?? createDefaultConfiguration(next),
          past: [],
          future: [],
          selectedPartId: null,
          hoveredPartId: null,
        })
      },
      replaceProduct: (next) => {
        const current = product()
        const ids = (p: ProductDefinition) => p.parts.map((part) => part.id).join('\n')
        if (next.id !== current.id || ids(next) !== ids(current)) return false
        set({ product: next })
        return true
      },
    }
  })
}

export const configuratorStore = createConfiguratorStore(zapatillaAlta)

export function useConfigurator<T>(selector: (state: ConfiguratorState) => T): T {
  return useStore(configuratorStore, selector)
}

/** Suscripción granular: solo re-renderiza quien depende de esta pieza. */
export function usePartState(partId: string): PartState | undefined {
  return useConfigurator((s) => s.configuration.parts[partId])
}
