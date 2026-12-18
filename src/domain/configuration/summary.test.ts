import { describe, expect, it } from 'vitest'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createDefaultConfiguration } from './configuration'
import { summarizeDesign } from './summary'

describe('resumen del diseño', () => {
  const base = createDefaultConfiguration(zapatillaAlta)

  it('agrupa las piezas visibles con material y color en el idioma pedido', () => {
    const summary = summarizeDesign(zapatillaAlta, base, 'es')
    expect(summary.model).toBe('Meridiano')
    const laterales = summary.groups.flatMap((g) => g.rows).find((r) => r.partId === 'laterales')
    expect(laterales).toEqual({ partId: 'laterales', part: 'Paneles laterales', material: 'Ante', colorName: 'Grafito', hex: '#3a3936' })
    expect(summarizeDesign(zapatillaAlta, base, 'en').groups[0]?.label).toBe('Base')
  })

  it('omite piezas de accesorios desactivados y lista los activos', () => {
    const summary = summarizeDesign(zapatillaAlta, base, 'es')
    const ids = summary.groups.flatMap((g) => g.rows.map((r) => r.partId))
    expect(ids).toContain('herretes')
    expect(ids).not.toContain('placa')
    expect(summary.accessories).toEqual(['Cabos con herretes'])
  })

  it('muestra el hexadecimal de un color libre', () => {
    const config = { ...base, parts: { ...base.parts, suela: { materialId: 'goma-vulcanizada', color: '#123456' } } }
    const suela = summarizeDesign(zapatillaAlta, config, 'es').groups[0]?.rows[0]
    expect(suela?.colorName).toBe('#123456')
  })
})
