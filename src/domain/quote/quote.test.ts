import { describe, expect, it } from 'vitest'
import { validateQuote, type QuoteInput } from './quote'

const valid: QuoteInput = { name: 'Ana Ruiz', email: 'ana@ejemplo.com', kind: 'particular', company: '', quantity: '2', comment: '' }

describe('solicitud de cotización', () => {
  it('acepta una solicitud correcta y normaliza la cantidad', () => {
    const result = validateQuote({ ...valid, name: '  Ana Ruiz ' })
    expect(result).toEqual({ ok: true, quote: { ...valid, quantity: 2 } })
  })

  it('señala cada campo inválido con su código', () => {
    const result = validateQuote({ ...valid, name: 'A', email: 'no-es-correo', quantity: '0', comment: 'x'.repeat(501) })
    expect(result).toEqual({
      ok: false,
      errors: { name: 'nombre-requerido', email: 'correo-invalido', quantity: 'cantidad-invalida', comment: 'comentario-largo' },
    })
  })

  it('exige la empresa solo si se pide como empresa', () => {
    expect(validateQuote({ ...valid, kind: 'empresa' })).toEqual({ ok: false, errors: { company: 'empresa-requerida' } })
    expect(validateQuote({ ...valid, kind: 'empresa', company: 'Taller Sur' }).ok).toBe(true)
  })

  it('descarta la empresa de un particular', () => {
    const result = validateQuote({ ...valid, company: 'Algo' })
    expect(result.ok && result.quote.company).toBe('')
  })

  it('rechaza cantidades no enteras, vacías o enormes', () => {
    for (const quantity of ['1.5', '20000', 'diez', '', '-3']) {
      expect(validateQuote({ ...valid, quantity })).toEqual({ ok: false, errors: { quantity: 'cantidad-invalida' } })
    }
  })
})
