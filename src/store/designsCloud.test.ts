import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { productFromModel } from '@/domain/product/fromModel'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { MAX_DESIGNS, createMemoryRepository, type DesignRepository } from '@/storage/designs'
import { configuratorStore } from './configurator'
import { createDesignsStore } from './designs'
import { activateImport, returnToDemo } from './activeModel'

describe('diseños en la cuenta', () => {
  let local: DesignRepository
  let cloud: DesignRepository
  let store: ReturnType<typeof createDesignsStore>

  beforeEach(async () => {
    returnToDemo()
    configuratorStore.getState().hydrate(createDefaultConfiguration(zapatillaAlta))
    local = createMemoryRepository()
    cloud = createMemoryRepository()
    store = createDesignsStore(zapatillaAlta, local, true)
    await store.getState().saveCurrent('En el navegador')
  })

  it('al entrar muestra y guarda los diseños de la cuenta; al salir, los del navegador', async () => {
    expect(store.getState().location).toBe('navegador')
    await store.getState().useRepository(cloud, 'cuenta')
    expect(store.getState().location).toBe('cuenta')
    expect(store.getState().designs).toEqual([])

    await store.getState().saveCurrent('En la cuenta')
    expect((await cloud.list()).map((d) => d.name)).toEqual(['En la cuenta'])
    expect((await local.list()).map((d) => d.name)).toEqual(['En el navegador'])

    await store.getState().useRepository(local, 'navegador')
    expect(store.getState().designs.map((d) => d.name)).toEqual(['En el navegador'])
  })

  it('sube a la cuenta los diseños del navegador sin duplicarlos', async () => {
    await store.getState().useRepository(cloud, 'cuenta')
    expect(await store.getState().importFrom(local)).toBe(1)
    expect(await store.getState().importFrom(local)).toBe(0)
    expect(store.getState().designs.map((d) => d.name)).toEqual(['En el navegador'])
  })

  it('no supera el límite de diseños al subir', async () => {
    for (let i = 0; i < MAX_DESIGNS; i++) await cloud.save({ id: `c${i}`, name: `Nube ${i}`, savedAt: i, configuration: createDefaultConfiguration(zapatillaAlta) })
    await store.getState().useRepository(cloud, 'cuenta')
    expect(await store.getState().importFrom(local)).toBe(0)
    expect(await cloud.list()).toHaveLength(MAX_DESIGNS)
  })

  it('abre un modelo propio cuyo archivo se descarga al abrirlo', async () => {
    const product = productFromModel([{ name: 'Base', color: '#222222', metalness: 0, roughness: 0.8 }], 'lampara.glb')
    let downloads = 0
    const lazy: DesignRepository = {
      list: async () => [
        {
          id: 'm',
          name: 'Lámpara',
          savedAt: 1,
          configuration: createDefaultConfiguration({ ...zapatillaAlta, ...product, parts: product.parts, accessories: [] }),
          model: {
            product,
            blob: async () => {
              downloads++
              return new Blob(['glb'], { type: 'model/gltf-binary' })
            },
          },
        },
      ],
      save: async () => {},
      remove: async () => {},
    }
    await store.getState().useRepository(lazy, 'cuenta')
    expect(store.getState().designs.map((d) => d.name)).toEqual(['Lámpara'])
    expect(downloads).toBe(0)

    await store.getState().open('m')
    expect(downloads).toBe(1)
    expect(configuratorStore.getState().product.name).toBe('Lampara')
  })

  it('guardar un modelo propio en la cuenta incluye su archivo', async () => {
    const product = productFromModel([{ name: 'Base', color: '#222222', metalness: 0, roughness: 0.8 }], 'lampara.glb')
    const blob = new Blob(['glb'], { type: 'model/gltf-binary' })
    activateImport(product, blob)
    await store.getState().useRepository(cloud, 'cuenta')
    await store.getState().saveCurrent('Lámpara')
    const [saved] = await cloud.list()
    // El almacén copia los diseños (como IndexedDB): se comprueba el contenido, no la identidad.
    const file = saved?.model?.blob
    expect(file).toBeInstanceOf(Blob)
    expect(await (file as Blob).text()).toBe(await blob.text())
    expect((file as Blob).type).toBe('model/gltf-binary')
  })
})
