import { beforeEach, describe, expect, it } from 'vitest'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createConfiguratorStore, HISTORY_LIMIT } from './configurator'

let store: ReturnType<typeof createConfiguratorStore>
const parts = () => store.getState().configuration.parts

beforeEach(() => {
  store = createConfiguratorStore(zapatillaAlta)
})

describe('configurador', () => {
  it('cambia el color de una pieza sin tocar las demás', () => {
    const before = parts()
    store.getState().setPartColor('upper', '#1F2A44')
    expect(parts().upper?.color).toBe('#1f2a44')
    expect(parts().suela).toBe(before.suela)
  })

  it('ignora materiales no permitidos para la pieza', () => {
    store.getState().setPartMaterial('suela', 'lona')
    expect(parts().suela?.materialId).toBe('goma-vulcanizada')
    expect(store.getState().past).toHaveLength(0)
  })

  it('no registra historial si el valor no cambia', () => {
    store.getState().setPartColor('upper', parts().upper!.color)
    expect(store.getState().past).toHaveLength(0)
  })

  it('deshace y rehace cambios', () => {
    const s = store.getState
    s().setPartColor('upper', '#141414')
    s().setPartMaterial('upper', 'ante')
    s().undo()
    expect(parts().upper).toEqual({ materialId: 'malla-tecnica', color: '#141414' })
    s().undo()
    expect(parts().upper).toEqual(zapatillaAlta.parts.find((p) => p.id === 'upper')?.defaults)
    s().redo()
    s().redo()
    expect(parts().upper).toEqual({ materialId: 'ante', color: '#141414' })
  })

  it('un cambio nuevo descarta el futuro', () => {
    const s = store.getState
    s().setPartColor('upper', '#141414')
    s().undo()
    s().setPartColor('suela', '#c4c4c6')
    expect(s().future).toHaveLength(0)
  })

  it('restablecer es deshacible', () => {
    const s = store.getState
    s().setPartColor('upper', '#141414')
    s().reset()
    expect(parts().upper?.color).toBe('#e4ddd0')
    s().undo()
    expect(parts().upper?.color).toBe('#141414')
  })

  it('acota el historial', () => {
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) {
      store.getState().setPartColor('upper', `#0000${i.toString(16).padStart(2, '0')}`)
    }
    expect(store.getState().past).toHaveLength(HISTORY_LIMIT)
  })

  it('un accesorio desactivado no deja su pieza seleccionada', () => {
    const s = store.getState
    expect(s().configuration.accessories.placa).toBe(false)
    s().selectPart('placa')
    expect(s().selectedPartId).toBeNull()

    s().toggleAccessory('placa')
    s().selectPart('placa')
    expect(s().selectedPartId).toBe('placa')

    s().toggleAccessory('placa')
    expect(s().selectedPartId).toBeNull()
    s().undo()
    expect(s().configuration.accessories.placa).toBe(true)
  })

  it('ignora accesorios desconocidos', () => {
    store.getState().toggleAccessory('alas')
    expect(store.getState().past).toHaveLength(0)
  })
})
