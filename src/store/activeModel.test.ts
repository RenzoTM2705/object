import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { applyModelEdits } from '@/domain/product/editModel'
import { productFromModel } from '@/domain/product/fromModel'
import type { ModelFileProduct } from '@/domain/model-file/extras'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createMemoryRepository } from '@/storage/designs'
import { activateImport, getActiveImport, renameImport, returnToDemo } from './activeModel'
import { configuratorStore } from './configurator'
import { createDesignsStore } from './designs'

const model = productFromModel(
  [
    { name: 'Base', color: '#222222', metalness: 0, roughness: 0.8 },
    { name: 'Pantalla', color: '#ffffff', metalness: 0, roughness: 0.5 },
  ],
  'lampara.glb',
)

function renamed(name: string, pantalla: string): ModelFileProduct {
  const result = applyModelEdits(
    model,
    { name, parts: [{ id: 'base', label: 'Base', group: 'Piezas' }, { id: 'pantalla', label: pantalla, group: 'Piezas' }] },
    'Piezas',
  )
  if (!result.ok) throw new Error('edición inválida')
  return result.model
}

describe('renameImport', () => {
  beforeEach(() => {
    returnToDemo()
    configuratorStore.getState().hydrate(createDefaultConfiguration(zapatillaAlta))
    activateImport(model, new Blob(['glb'], { type: 'model/gltf-binary' }))
  })

  it('cambia los nombres y conserva el diseño, el historial y el archivo', () => {
    configuratorStore.getState().setPartColor('pantalla', '#b5532f')
    const before = configuratorStore.getState()
    const url = before.product.modelUrl
    const blob = getActiveImport()?.blob

    expect(renameImport(renamed('Lámpara de estudio', 'Tulipa'))).toBe(true)

    const after = configuratorStore.getState()
    expect(after.product.name).toBe('Lámpara de estudio')
    expect(after.product.parts.find((p) => p.id === 'pantalla')?.label.es).toBe('Tulipa')
    expect(after.product.modelUrl).toBe(url)
    expect(after.product.origin).toBe('importado')
    expect(after.configuration).toEqual(before.configuration)
    expect(after.past).toEqual(before.past)
    expect(getActiveImport()?.blob).toBe(blob)
    expect(getActiveImport()?.model.name).toBe('Lámpara de estudio')

    // El historial del diseño sigue funcionando tras renombrar.
    after.undo()
    expect(configuratorStore.getState().configuration.parts.pantalla?.color).toBe(model.parts[1]?.defaults.color)
  })

  it('mantiene la pieza seleccionada', () => {
    configuratorStore.getState().selectPart('pantalla')
    renameImport(renamed('Lampara', 'Tulipa'))
    expect(configuratorStore.getState().selectedPartId).toBe('pantalla')
  })

  it('rechaza una definición con otras piezas', () => {
    const other = { ...model, parts: model.parts.slice(0, 1) }
    expect(renameImport(other)).toBe(false)
    expect(configuratorStore.getState().product.parts).toHaveLength(2)
  })

  it('no hace nada con la demo activa', () => {
    returnToDemo()
    expect(renameImport(renamed('Lampara', 'Tulipa'))).toBe(false)
    expect(configuratorStore.getState().product.id).toBe(zapatillaAlta.id)
  })

  it('guarda en «Mis diseños» los nombres nuevos', async () => {
    const store = createDesignsStore(zapatillaAlta, createMemoryRepository(), true)
    renameImport(renamed('Lámpara de estudio', 'Tulipa'))
    expect(await store.getState().saveCurrent('Estudio')).toBe(true)
    const saved = store.getState().designs[0]?.model?.product
    expect(saved?.name).toBe('Lámpara de estudio')
    expect(saved?.parts.map((p) => p.label.es)).toEqual(['Base', 'Tulipa'])
  })
})
