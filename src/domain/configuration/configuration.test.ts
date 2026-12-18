import { describe, expect, it } from 'vitest'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createDefaultConfiguration, normalizeConfiguration } from './configuration'

describe('createDefaultConfiguration', () => {
  it('incluye todas las piezas con sus valores por defecto', () => {
    const config = createDefaultConfiguration(zapatillaAlta)
    expect(Object.keys(config.parts)).toEqual(zapatillaAlta.parts.map((p) => p.id))
    expect(config.parts.suela).toEqual(zapatillaAlta.parts[0]?.defaults)
  })
})

describe('normalizeConfiguration', () => {
  const base = createDefaultConfiguration(zapatillaAlta)

  it('acepta una configuración válida', () => {
    const result = normalizeConfiguration(zapatillaAlta, base)
    expect(result).toMatchObject({ ok: true, warnings: [] })
  })

  it('rechaza datos que no cumplen el esquema', () => {
    expect(normalizeConfiguration(zapatillaAlta, { foo: 1 })).toEqual({ ok: false, error: 'esquema-invalido' })
    expect(normalizeConfiguration(zapatillaAlta, null)).toMatchObject({ ok: false })
  })

  it('rechaza una versión de esquema desconocida', () => {
    expect(normalizeConfiguration(zapatillaAlta, { ...base, schemaVersion: 99 })).toMatchObject({ ok: false })
  })

  it('rechaza otro producto', () => {
    expect(normalizeConfiguration(zapatillaAlta, { ...base, productId: 'otro' })).toEqual({ ok: false, error: 'producto-distinto' })
  })

  it('rechaza colores con formato inválido', () => {
    const raw = { ...base, parts: { ...base.parts, suela: { materialId: 'goma-vulcanizada', color: 'red' } } }
    expect(normalizeConfiguration(zapatillaAlta, raw)).toMatchObject({ ok: false })
  })

  it('descarta piezas desconocidas y materiales no permitidos, conservando el resto', () => {
    const raw = {
      ...base,
      parts: {
        ...base.parts,
        inventada: { materialId: 'lona', color: '#000000' },
        suela: { materialId: 'lona', color: '#000000' },
        upper: { materialId: 'ante', color: '#1F2A44' },
      },
    }
    const result = normalizeConfiguration(zapatillaAlta, raw)
    if (!result.ok) throw new Error('debería ser válida')
    expect(result.configuration.parts.upper).toEqual({ materialId: 'ante', color: '#1f2a44' })
    expect(result.configuration.parts.suela).toEqual(base.parts.suela)
    expect(result.configuration.parts).not.toHaveProperty('inventada')
    expect([...result.warnings].sort()).toEqual(['material-no-permitido:suela', 'pieza-desconocida:inventada'])
  })

  it('exige colores de paleta en piezas sin color libre', () => {
    const raw = { ...base, parts: { ...base.parts, ojales: { materialId: 'metal-pulido', color: '#123456' } } }
    const result = normalizeConfiguration(zapatillaAlta, raw)
    if (!result.ok) throw new Error('debería ser válida')
    expect(result.configuration.parts.ojales).toEqual(base.parts.ojales)
    expect(result.warnings).toContain('color-no-permitido:ojales')
  })

  it('limita la longitud del nombre', () => {
    expect(normalizeConfiguration(zapatillaAlta, { ...base, name: 'x'.repeat(61) })).toMatchObject({ ok: false })
  })
})
