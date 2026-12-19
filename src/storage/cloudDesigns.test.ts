import { describe, expect, it, vi } from 'vitest'
import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { productFromModel } from '@/domain/product/fromModel'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { createCloudRepository, type CloudDesignsApi, type CloudDesignRow } from './cloudDesigns'

const USER = '00000000-0000-0000-0000-00000000000a'
const ID = '10000000-0000-0000-0000-000000000001'
const configuration = createDefaultConfiguration(zapatillaAlta)
const product = productFromModel([{ name: 'Base', color: '#222222', metalness: 0, roughness: 0.8 }], 'lampara.glb')

function fakeApi(rows: unknown[] = []) {
  const api = {
    list: vi.fn(async () => rows),
    upsert: vi.fn<(row: CloudDesignRow) => Promise<void>>(async () => {}),
    remove: vi.fn<(id: string) => Promise<void>>(async () => {}),
    uploadModel: vi.fn<(path: string, blob: Blob) => Promise<void>>(async () => {}),
    downloadModel: vi.fn<(path: string) => Promise<Blob>>(async () => new Blob(['glb'], { type: 'model/gltf-binary' })),
    removeModel: vi.fn<(path: string) => Promise<void>>(async () => {}),
  } satisfies CloudDesignsApi
  return api
}

const row = (overrides: Record<string, unknown> = {}) => ({
  id: ID,
  name: 'Suela terracota',
  product_id: 'zapatilla-alta',
  configuration,
  product: null,
  model_path: null,
  updated_at: '2026-12-19T10:00:00.000Z',
  ...overrides,
})

describe('createCloudRepository', () => {
  it('guarda un diseño de la demo sin subir archivos', async () => {
    const api = fakeApi()
    await createCloudRepository(api, USER).save({ id: ID, name: 'Suela terracota', savedAt: 1, configuration })
    expect(api.uploadModel).not.toHaveBeenCalled()
    expect(api.upsert).toHaveBeenCalledWith({ id: ID, name: 'Suela terracota', product_id: 'zapatilla-alta', configuration, product: null, model_path: null })
  })

  it('sube el modelo propio a la carpeta del usuario antes de guardar el diseño', async () => {
    const api = fakeApi()
    const blob = new Blob(['glb'], { type: 'model/gltf-binary' })
    const order: string[] = []
    api.uploadModel.mockImplementation(async () => void order.push('archivo'))
    api.upsert.mockImplementation(async () => void order.push('diseño'))
    await createCloudRepository(api, USER).save({ id: ID, name: 'Lámpara', savedAt: 1, configuration, model: { blob, product } })
    expect(api.uploadModel).toHaveBeenCalledWith(`${USER}/${ID}.glb`, blob)
    expect(api.upsert).toHaveBeenCalledWith(expect.objectContaining({ product, model_path: `${USER}/${ID}.glb` }))
    expect(order).toEqual(['archivo', 'diseño'])
  })

  it('no guarda el diseño si falla la subida del archivo', async () => {
    const api = fakeApi()
    api.uploadModel.mockRejectedValueOnce(new Error('red'))
    const blob = new Blob(['glb'])
    await expect(createCloudRepository(api, USER).save({ id: ID, name: 'Lámpara', savedAt: 1, configuration, model: { blob, product } })).rejects.toThrow()
    expect(api.upsert).not.toHaveBeenCalled()
  })

  it('lista los diseños sin descargar los modelos hasta abrirlos', async () => {
    const api = fakeApi([row(), row({ id: '10000000-0000-0000-0000-000000000002', product_id: product.id, product, model_path: `${USER}/10000000-0000-0000-0000-000000000002.glb` })])
    const list = await createCloudRepository(api, USER).list()
    expect(list.map((d) => d.name)).toEqual(['Suela terracota', 'Suela terracota'])
    expect(list[0]).toEqual({ id: ID, name: 'Suela terracota', savedAt: Date.parse('2026-12-19T10:00:00.000Z'), configuration })
    expect(api.downloadModel).not.toHaveBeenCalled()

    const model = list[1]?.model
    expect(model?.product).toEqual(product)
    expect(typeof model?.blob).toBe('function')
    const load = model?.blob as () => Promise<Blob>
    const blob = await load()
    expect(blob).toBeInstanceOf(Blob)
    expect(api.downloadModel).toHaveBeenCalledWith(`${USER}/10000000-0000-0000-0000-000000000002.glb`)
  })

  it('descarta filas que no tienen la forma esperada', async () => {
    const hostile = [
      row({ id: 'no-es-uuid' }),
      row({ id: undefined }),
      row({ name: 42 }),
      row({ name: 'x'.repeat(61) }),
      row({ configuration: 'texto' }),
      row({ updated_at: 'ayer' }),
      row({ model_path: '00000000-0000-0000-0000-00000000000b/otro.glb', product }),
      row({ model_path: `${USER}/${ID}.glb`, product: null }),
      null,
      'texto',
    ]
    expect(await createCloudRepository(fakeApi(hostile), USER).list()).toEqual([])
  })

  it('borra el diseño y su archivo', async () => {
    const api = fakeApi([row({ product_id: product.id, product, model_path: `${USER}/${ID}.glb` })])
    const repository = createCloudRepository(api, USER)
    await repository.list()
    await repository.remove(ID)
    expect(api.remove).toHaveBeenCalledWith(ID)
    expect(api.removeModel).toHaveBeenCalledWith(`${USER}/${ID}.glb`)
  })

  it('propaga los errores de lectura para que la interfaz los muestre', async () => {
    const api = fakeApi()
    api.list.mockRejectedValueOnce(new Error('sin conexión'))
    await expect(createCloudRepository(api, USER).list()).rejects.toThrow()
  })
})
