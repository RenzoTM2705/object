/**
 * Captura de la escena a un tamaño fijo. El visor (fragmento diferido)
 * registra la función; la interfaz la pide sin importar three.js.
 */
export type CaptureFn = (width: number, height: number) => HTMLCanvasElement

let capture: CaptureFn | null = null
const listeners = new Set<(ready: boolean) => void>()

export const captureBus = {
  register(fn: CaptureFn | null) {
    capture = fn
    listeners.forEach((l) => l(fn !== null))
  },
  /** null si el visor 3D no está disponible. */
  capture(width: number, height: number): HTMLCanvasElement | null {
    return capture ? capture(width, height) : null
  },
  ready: () => capture !== null,
  subscribe(listener: (ready: boolean) => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
