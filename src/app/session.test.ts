import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { productFromModel } from '@/domain/product/fromModel'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createMemorySession, type SessionStorage } from '@/storage/session'
import { activateImport, returnToDemo } from '@/store/activeModel'
import { configuratorStore } from '@/store/configurator'
import { restoreSession, startSessionSync } from './session'

const model = productFromModel(
  [
    { name: 'Base', color: '#222222', metalness: 0, roughness: 0.8 },
    { name: 'Pantalla', color: '#ffffff', metalness: 0, roughness: 0.5 },
  ],
  'lampara.glb',
)

describe('sesión del modelo activo', () => {
  let storage: SessionStorage
  let sync: ReturnType<typeof startSessionSync>

  beforeEach(() => {
    returnToDemo()
    configuratorStore.getState().hydrate(createDefaultConfiguration(zapatillaAlta))
    storage = createMemorySession()
    sync = startSessionSync(storage)
  })

  afterEach(() => sync.stop())

  it('sin sesión guardada no cambia nada', async () => {
    expect(await restoreSession(storage)).toBe(false)
    expect(configuratorStore.getState().product.id).toBe(zapatillaAlta.id)
  })

  it('guarda el modelo importado y lo recupera con su diseño al recargar', async () => {
    activateImport(model, new Blob(['glb'], { type: 'model/gltf-binary' }))
    configuratorStore.getState().setPartColor('pantalla', '#b5532f')
    await sync.flush()
    sync.stop()

    // Recarga: la página empieza en la demo y recupera la sesión.
    returnToDemo()
    expect(await restoreSession(storage)).toBe(true)
    const state = configuratorStore.getState()
    expect(state.product.origin).toBe('importado')
    expect(state.product.name).toBe(model.name)
    expect(state.configuration.parts.pantalla?.color).toBe('#b5532f')
  })

  it('al volver a la demo se borra la sesión', async () => {
    activateImport(model, new Blob(['glb'], { type: 'model/gltf-binary' }))
    await sync.flush()
    expect(await storage.read()).not.toBeNull()
    returnToDemo()
    await sync.flush()
    expect(await storage.read()).toBeNull()
  })

  it('una sesión dañada se descarta sin abrir nada', async () => {
    await storage.write({ blob: 'no es un archivo', product: { nombre: 'x' }, configuration: {} })
    expect(await restoreSession(storage)).toBe(false)
    expect(configuratorStore.getState().product.id).toBe(zapatillaAlta.id)
    expect(await storage.read()).toBeNull()
  })
})
