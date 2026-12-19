import { describe, expect, it } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { parseModelFileExtras } from '@/domain/model-file/extras'
import { importedProduct, partLabel, productFromModel, slugify } from './fromModel'

const meshes = [
  { name: 'Body_Main.001', color: '#aa3300', metalness: 0, roughness: 0.8 },
  { name: 'Body main 001', color: '#ffffff', metalness: 0, roughness: 0.2 },
  { name: '_', color: '#888888', metalness: 1, roughness: 0.1 },
]

describe('productFromModel', () => {
  it('crea una pieza por malla con nombres e ids legibles y únicos', () => {
    const model = productFromModel(meshes, 'Silla_Oficina.glb')
    expect(model.name).toBe('Silla oficina')
    expect(model.parts.map((p) => p.label.es)).toEqual(['Body main 001', 'Body main 001', 'Pieza 3'])
    expect(model.parts.map((p) => p.id)).toEqual(['body-main-001', 'body-main-001-2', 'pieza-3'])
    expect(model.parts.map((p) => p.defaults)).toEqual([
      { materialId: 'goma-vulcanizada', color: '#aa3300' },
      { materialId: 'goma-brillante', color: '#ffffff' },
      { materialId: 'metal-pulido', color: '#888888' },
    ])
  })

  it('produce una definición que pasa la validación de los archivos', () => {
    const model = productFromModel(meshes, 'modelo.glb')
    const configuration = createDefaultConfiguration(importedProduct(model, 'blob:x'))
    expect(parseModelFileExtras({ object: { formato: 1, configuration, product: model } })?.product).toEqual(model)
  })
})

describe('importedProduct', () => {
  it('usa el catálogo y descarta materiales desconocidos', () => {
    const model = productFromModel(meshes, 'modelo.glb')
    const part = { ...model.parts[0]!, materialIds: ['inventado'], defaults: { materialId: 'inventado', color: '#000000' } }
    const product = importedProduct({ ...model, parts: [part] }, 'blob:x')
    expect(product.origin).toBe('importado')
    expect(product.parts[0]?.materialIds).toContain('lona')
    expect(product.parts[0]?.defaults.materialId).toBe(product.parts[0]?.materialIds[0])
  })
})

describe('textos', () => {
  it('limpia nombres técnicos', () => {
    expect(partLabel('leftShoe_Sole', 0)).toBe('Left shoe sole')
    expect(slugify('Ñandú «Azul»', 'x')).toBe('nandu-azul')
    expect(slugify('***', 'x')).toBe('x')
  })
})
