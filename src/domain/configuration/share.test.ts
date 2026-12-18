import { deflateSync, strToU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createDefaultConfiguration } from './configuration'
import { decodeConfiguration, encodeConfiguration, sameConfiguration } from './share'

const original = createDefaultConfiguration(zapatillaAlta)
const custom = {
  ...original,
  name: 'Mi par',
  parts: { ...original.parts, laterales: { materialId: 'cuero-liso', color: '#b5532f' }, suela: { materialId: 'goma-brillante', color: '#123abc' } },
  accessories: { ...original.accessories, placa: true, herretes: false },
}
const raw = (json: unknown) => {
  const bytes = deflateSync(strToU8(JSON.stringify(json)))
  return 'v1.' + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

describe('enlaces compartidos', () => {
  it('ida y vuelta conserva la configuración', () => {
    const result = decodeConfiguration(zapatillaAlta, encodeConfiguration(zapatillaAlta, custom))
    if (!result.ok) throw new Error(result.error)
    expect(sameConfiguration(result.configuration, custom)).toBe(true)
    expect(result.warnings).toEqual([])
  })

  it('el diseño original produce un enlace mínimo', () => {
    expect(encodeConfiguration(zapatillaAlta, original).length).toBeLessThan(40)
  })

  it('un enlace con cambios sigue siendo corto y apto para URL', () => {
    const link = encodeConfiguration(zapatillaAlta, custom)
    expect(link).toMatch(/^v1\.[A-Za-z0-9_-]+$/)
    expect(link.length).toBeLessThan(200)
  })

  it('rechaza versiones, basura y enlaces enormes', () => {
    expect(decodeConfiguration(zapatillaAlta, 'v9.abc')).toEqual({ ok: false, error: 'version-desconocida' })
    expect(decodeConfiguration(zapatillaAlta, 'v1.%%%')).toEqual({ ok: false, error: 'enlace-ilegible' })
    expect(decodeConfiguration(zapatillaAlta, 'v1.' + 'a'.repeat(3000))).toEqual({ ok: false, error: 'enlace-demasiado-largo' })
  })

  it('rechaza una bomba de compresión', () => {
    const bomb = raw({ p: 'zapatilla-alta', n: 'x', pad: ' '.repeat(100_000) })
    expect(decodeConfiguration(zapatillaAlta, bomb)).toEqual({ ok: false, error: 'enlace-demasiado-largo' })
  })

  it('rechaza claves peligrosas o campos extra', () => {
    expect(decodeConfiguration(zapatillaAlta, raw({ p: 'zapatilla-alta', c: { __proto__x: 'lona:000000' } }))).toMatchObject({ ok: false })
    expect(decodeConfiguration(zapatillaAlta, raw({ p: 'zapatilla-alta', x: 1 }))).toMatchObject({ ok: false })
  })

  it('descarta piezas o materiales no válidos y conserva el resto', () => {
    const link = raw({ p: 'zapatilla-alta', c: { suela: 'lona:000000', upper: 'ante:1f2a44', inventada: 'lona:000000' } })
    const result = decodeConfiguration(zapatillaAlta, link)
    if (!result.ok) throw new Error(result.error)
    expect(result.configuration.parts.upper).toEqual({ materialId: 'ante', color: '#1f2a44' })
    expect(result.configuration.parts.suela).toEqual(original.parts.suela)
    expect(result.warnings).toHaveLength(2)
  })

  it('rechaza otro producto', () => {
    expect(decodeConfiguration(zapatillaAlta, raw({ p: 'gorra' }))).toEqual({ ok: false, error: 'producto-distinto' })
  })
})
