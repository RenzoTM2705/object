import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { openModelFile, type ImportableModel } from './openModelFile'

interface ImportState {
  /** Modelo propio a la espera del paso «Preparar modelo». */
  readonly pending: ImportableModel | null
  /** Cambia con cada modelo nuevo: reinicia el formulario del diálogo. */
  readonly seq: number
  readonly busy: boolean
  cancel: () => void
}

export const importStore = createStore<ImportState>()((set) => ({
  pending: null,
  seq: 0,
  busy: false,
  cancel: () => set({ pending: null }),
}))

export function useImport<T>(selector: (state: ImportState) => T): T {
  return useStore(importStore, selector)
}

/** Punto de entrada común del selector de archivos y de soltar sobre el visor. */
export async function handleModelFile(file: File): Promise<void> {
  if (importStore.getState().busy) return
  importStore.setState({ busy: true })
  try {
    const model = await openModelFile(file)
    if (model) importStore.setState((s) => ({ pending: model, seq: s.seq + 1 }))
  } finally {
    importStore.setState({ busy: false })
  }
}
