import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createMemoryRepository, type DesignRepository } from '@/storage/designs'
import { configuratorStore } from './configurator'
import { createDesignsStore } from './designs'

describe('diseños guardados', () => {
  let repository: DesignRepository
  let store: ReturnType<typeof createDesignsStore>

  beforeEach(() => {
    repository = createMemoryRepository()
    store = createDesignsStore(zapatillaAlta, repository, true)
    configuratorStore.getState().hydrate(createDefaultConfiguration(zapatillaAlta))
  })

  it('guarda, lista y abre un diseño como paso deshacible', async () => {
    configuratorStore.getState().setPartColor('suela', '#b5532f')
    expect(await store.getState().saveCurrent('  Suela terracota  ')).toBe(true)
    expect(store.getState().designs.map((d) => d.name)).toEqual(['Suela terracota'])

    configuratorStore.getState().reset()
    store.getState().open(store.getState().designs[0]!.id)
    expect(configuratorStore.getState().configuration.parts.suela?.color).toBe('#b5532f')
    configuratorStore.getState().undo()
    expect(configuratorStore.getState().configuration.parts.suela?.color).toBe('#141414')
  })

  it('no guarda sin nombre', async () => {
    expect(await store.getState().saveCurrent('   ')).toBe(false)
    expect(await repository.list()).toHaveLength(0)
  })

  it('descarta registros dañados o de otro producto', async () => {
    await repository.save({ id: 'a', name: 'Roto', savedAt: 1, configuration: { foo: 1 } })
    await repository.save({ id: 'b', name: 'Gorra', savedAt: 2, configuration: { ...createDefaultConfiguration(zapatillaAlta), productId: 'gorra' } })
    await repository.save({ id: 'c', name: 'Bueno', savedAt: 3, configuration: createDefaultConfiguration(zapatillaAlta) })
    await store.getState().refresh()
    expect(store.getState().designs.map((d) => d.id)).toEqual(['c'])
  })

  it('elimina un diseño', async () => {
    await store.getState().saveCurrent('Uno')
    await store.getState().remove(store.getState().designs[0]!.id)
    expect(store.getState().designs).toHaveLength(0)
  })
})
