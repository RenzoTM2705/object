import { describe, expect, it } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { MODEL_FILE_FORMAT, parseModelFileExtras } from './extras'

const configuration = createDefaultConfiguration(zapatillaAlta)
const product = {
  id: 'mi-modelo',
  name: 'Mi modelo',
  label: { es: 'Mi modelo', en: 'My model' },
  groups: [{ id: 'piezas', label: { es: 'Piezas', en: 'Parts' } }],
  parts: [
    {
      id: 'cuerpo',
      label: { es: 'Cuerpo', en: 'Body' },
      description: { es: '', en: '' },
      groupId: 'piezas',
      meshNames: ['Cuerpo'],
      materialIds: ['lona'],
      allowCustomColor: true,
      defaults: { materialId: 'lona', color: '#ffffff' },
    },
  ],
  accessories: [],
  views: [{ id: 'tres-cuartos', label: { es: '3/4', en: '3/4' }, direction: [1, 0.5, 1] }],
}

describe('parseModelFileExtras', () => {
  it('acepta el bloque de un GLB de OBJECT', () => {
    const parsed = parseModelFileExtras({ object: { formato: MODEL_FILE_FORMAT, configuration } })
    expect(parsed?.configuration).toEqual(configuration)
    expect(parsed?.product).toBeUndefined()
  })

  it('acepta un modelo importado con su definición', () => {
    const parsed = parseModelFileExtras({ object: { formato: MODEL_FILE_FORMAT, configuration, product } })
    expect(parsed?.product?.parts[0]?.meshNames).toEqual(['Cuerpo'])
  })

  it('ignora archivos que no son de OBJECT', () => {
    expect(parseModelFileExtras(undefined)).toBeNull()
    expect(parseModelFileExtras({ autor: 'otro' })).toBeNull()
  })

  it('rechaza versiones desconocidas y datos hostiles', () => {
    expect(parseModelFileExtras({ object: { formato: 99, configuration } })).toBeNull()
    const hostile = { ...product, id: '<img src=x onerror=alert(1)>' }
    expect(parseModelFileExtras({ object: { formato: 1, configuration, product: hostile } })).toBeNull()
    const huge = { ...product, parts: Array.from({ length: 65 }, () => product.parts[0]) }
    expect(parseModelFileExtras({ object: { formato: 1, configuration, product: huge } })).toBeNull()
    const badView = { ...product, views: [{ ...product.views[0], direction: [Number.NaN, 0, 1] }] }
    expect(parseModelFileExtras({ object: { formato: 1, configuration, product: badView } })).toBeNull()
  })
})
