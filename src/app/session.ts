import { modelFileProductSchema } from '@/domain/model-file/extras'
import type { SessionStorage } from '@/storage/session'
import { activateImport, getActiveImport } from '@/store/activeModel'
import { configuratorStore } from '@/store/configurator'

/** Tamaño máximo del archivo guardado (el mismo que al importarlo). */
const MAX_MODEL_BYTES = 25 * 1024 * 1024
const SYNC_DELAY = 300

/**
 * Al recargar: vuelve a abrir el modelo propio con el que se trabajaba.
 * Lo guardado se valida; si está dañado se borra y se sigue en la demo.
 */
export async function restoreSession(storage: SessionStorage): Promise<boolean> {
  try {
    const saved = await storage.read()
    if (!saved) return false
    const { blob } = saved
    const product = modelFileProductSchema.safeParse(saved.product)
    if (!(blob instanceof Blob) || blob.size === 0 || blob.size > MAX_MODEL_BYTES || !product.success) {
      await storage.clear()
      return false
    }
    activateImport(product.data, blob, saved.configuration)
    return true
  } catch {
    await storage.clear().catch(() => {})
    return false
  }
}

/** Mantiene guardado el modelo propio abierto; al volver a la demo, lo borra. */
export function startSessionSync(storage: SessionStorage): { flush: () => Promise<void>; stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  const flush = async () => {
    clearTimeout(timer)
    if (stopped) return
    const { product, configuration } = configuratorStore.getState()
    const active = product.origin === 'importado' ? getActiveImport() : null
    try {
      if (active) await storage.write({ blob: active.blob, product: active.model, configuration })
      else await storage.clear()
    } catch {
      // Sin almacenamiento: el modelo se pierde al recargar, como antes.
    }
  }

  const unsubscribe = configuratorStore.subscribe((state, prev) => {
    if (state.configuration === prev.configuration && state.product === prev.product) return
    clearTimeout(timer)
    // Otro modelo se guarda al momento (una recarga inmediata no debe perderlo); los retoques, agrupados.
    if (state.product !== prev.product) void flush()
    else timer = setTimeout(() => void flush(), SYNC_DELAY)
  })

  return {
    flush,
    stop: () => {
      stopped = true
      clearTimeout(timer)
      unsubscribe()
    },
  }
}
