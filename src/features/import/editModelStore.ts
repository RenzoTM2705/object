import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'

interface EditModelState {
  readonly open: boolean
  /** Cambia con cada apertura para que el formulario empiece de cero. */
  readonly seq: number
  show: () => void
  close: () => void
}

export const editModelStore = createStore<EditModelState>()((set) => ({
  open: false,
  seq: 0,
  show: () => set((s) => ({ open: true, seq: s.seq + 1 })),
  close: () => set({ open: false }),
}))

export function useEditModel<T>(selector: (state: EditModelState) => T): T {
  return useStore(editModelStore, selector)
}
