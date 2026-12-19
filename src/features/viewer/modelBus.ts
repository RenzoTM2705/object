import type { Object3D } from 'three'

/**
 * Raíz del modelo cargado en el visor y producto al que pertenece. Mientras
 * se carga otro modelo, la escena anterior sigue registrada: quien la pida
 * debe indicar el producto que espera.
 */
let model: { readonly root: Object3D; readonly productId: string } | null = null
const listeners = new Set<() => void>()

export const modelBus = {
  register(root: Object3D | null, productId = '') {
    model = root ? { root, productId } : null
    listeners.forEach((l) => l())
  },
  /** La escena del producto pedido, o null si aún no está cargada. */
  get: (productId: string) => (model?.productId === productId ? model.root : null),
  /** Id del producto cargado (para useSyncExternalStore). */
  loadedProduct: () => model?.productId ?? null,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
