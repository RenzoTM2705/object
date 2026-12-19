import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'

const AUTO_FRAME_KEY = 'object:encuadre'

function readAutoFrame(): boolean {
  try {
    return localStorage.getItem(AUTO_FRAME_KEY) !== 'no'
  } catch {
    return true
  }
}

/** Orden de cámara: ir a una vista o encuadrar una pieza. `seq` repite la misma orden. */
export type CameraRequest =
  | { readonly kind: 'view'; readonly viewId: string; readonly seq: number }
  | { readonly kind: 'part'; readonly partId: string; readonly seq: number }

export interface ViewState {
  readonly cameraRequest: CameraRequest | null
  /** Encuadrar la pieza al seleccionarla. */
  readonly autoFrame: boolean
  /** Mientras es verdadero, la escena muestra el diseño original en lugar de la configuración. */
  readonly comparing: boolean

  goToView: (viewId: string) => void
  framePart: (partId: string) => void
  setAutoFrame: (on: boolean) => void
  setComparing: (on: boolean) => void
}

export function createViewStore() {
  let seq = 0
  return createStore<ViewState>()((set) => ({
    cameraRequest: null,
    autoFrame: readAutoFrame(),
    comparing: false,
    goToView: (viewId) => set({ cameraRequest: { kind: 'view', viewId, seq: ++seq } }),
    framePart: (partId) => set({ cameraRequest: { kind: 'part', partId, seq: ++seq } }),
    setAutoFrame: (on) => {
      try {
        localStorage.setItem(AUTO_FRAME_KEY, on ? 'si' : 'no')
      } catch {
        // Sin persistencia: vale para esta sesión.
      }
      set({ autoFrame: on })
    },
    setComparing: (on) => set({ comparing: on }),
  }))
}

export const viewStore = createViewStore()

export function useView<T>(selector: (state: ViewState) => T): T {
  return useStore(viewStore, selector)
}
