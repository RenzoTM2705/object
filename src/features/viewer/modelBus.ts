import type { Object3D } from 'three'

/**
 * Raíz del modelo cargado en el visor. La exportación la pide sin depender
 * del árbol de React; null mientras el visor no está montado.
 */
let model: Object3D | null = null
const listeners = new Set<() => void>()

export const modelBus = {
  register(root: Object3D | null) {
    model = root
    listeners.forEach((l) => l())
  },
  get: () => model,
  ready: () => model !== null,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
