import { describe, expect, it } from 'vitest'
import { modelFileProductSchema } from '@/domain/model-file/extras'
import { applyModelEdits } from './editModel'
import { productFromModel } from './fromModel'

const model = productFromModel(
  [
    { name: 'Base', color: '#222222', metalness: 0, roughness: 0.8 },
    { name: 'Brazo', color: '#aaaaaa', metalness: 1, roughness: 0.3 },
    { name: 'Pantalla', color: '#ffffff', metalness: 0, roughness: 0.5 },
  ],
  'lampara.glb',
)

const edits = (overrides: Partial<Record<'base' | 'brazo' | 'pantalla', { label?: string; group?: string }>> = {}, name = 'Lampara') => ({
  name,
  parts: model.parts.map((p) => ({
    id: p.id,
    label: overrides[p.id as 'base']?.label ?? p.label.es,
    group: overrides[p.id as 'base']?.group ?? 'Piezas',
  })),
})

describe('applyModelEdits', () => {
  it('renombra el modelo y sus piezas sin tocar ids, mallas ni valores por defecto', () => {
    const result = applyModelEdits(model, edits({ pantalla: { label: 'Tulipa' } }, 'Lámpara de estudio'), 'Piezas')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.model.name).toBe('Lámpara de estudio')
    expect(result.model.id).toBe(model.id)
    expect(result.model.parts.map((p) => p.label)).toEqual([
      { es: 'Base', en: 'Base' },
      { es: 'Brazo', en: 'Brazo' },
      { es: 'Tulipa', en: 'Tulipa' },
    ])
    expect(result.model.parts.map((p) => p.id)).toEqual(model.parts.map((p) => p.id))
    expect(result.model.parts.map((p) => p.meshNames)).toEqual(model.parts.map((p) => p.meshNames))
    expect(result.model.parts.map((p) => p.defaults)).toEqual(model.parts.map((p) => p.defaults))
  })

  it('recorta espacios y limita los nombres a 60 caracteres', () => {
    const result = applyModelEdits(model, edits({ base: { label: `  ${'x'.repeat(80)}  ` } }, '  Mesa  '), 'Piezas')
    expect(result.ok && result.model.name).toBe('Mesa')
    expect(result.ok && result.model.parts[0]?.label.es).toBe('x'.repeat(60))
  })

  it('rechaza un modelo sin nombre', () => {
    expect(applyModelEdits(model, edits({}, '   '), 'Piezas')).toEqual({ ok: false, error: { kind: 'nombre-vacio' } })
  })

  it('rechaza una pieza sin nombre e indica cuál es', () => {
    expect(applyModelEdits(model, edits({ brazo: { label: ' ' } }), 'Piezas')).toEqual({ ok: false, error: { kind: 'pieza-vacia', partId: 'brazo' } })
  })

  it('rechaza dos piezas con el mismo nombre, sin distinguir mayúsculas ni espacios', () => {
    expect(applyModelEdits(model, edits({ pantalla: { label: ' base ' } }), 'Piezas')).toEqual({
      ok: false,
      error: { kind: 'pieza-repetida', partId: 'pantalla', label: 'base' },
    })
  })

  it('reagrupa las piezas por nombre de grupo y descarta los grupos vacíos', () => {
    const result = applyModelEdits(model, edits({ brazo: { group: 'Estructura' }, base: { group: 'Estructura' }, pantalla: { group: '' } }), 'Piezas')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.model.groups).toEqual([
      { id: 'estructura', label: { es: 'Estructura', en: 'Estructura' } },
      { id: 'piezas', label: { es: 'Piezas', en: 'Piezas' } },
    ])
    expect(result.model.parts.map((p) => p.groupId)).toEqual(['estructura', 'estructura', 'piezas'])
  })

  it('ignora piezas que no son del modelo y conserva las que no se editan', () => {
    const partial = { name: 'Lampara', parts: [{ id: 'otra', label: 'Intrusa', group: 'X' }, { id: 'brazo', label: 'Codo', group: 'Piezas' }] }
    const result = applyModelEdits(model, partial, 'Piezas')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.model.parts.map((p) => p.label.es)).toEqual(['Base', 'Codo', 'Pantalla'])
    expect(result.model.groups.map((g) => g.id)).toEqual(['piezas'])
  })

  it('produce una definición válida para los archivos', () => {
    const result = applyModelEdits(model, edits({ pantalla: { label: 'Tulipa', group: 'Luz' } }), 'Piezas')
    expect(result.ok && modelFileProductSchema.safeParse(result.model).success).toBe(true)
  })
})
