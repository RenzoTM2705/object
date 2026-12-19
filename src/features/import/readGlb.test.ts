import { describe, expect, it } from 'vitest'
import { MAX_GLB_BYTES, readGlb } from './readGlb'

/** GLB mínimo con el JSON dado (sin bloque binario). */
function glb(json: unknown, { magic = 0x46546c67, version = 2 } = {}): ArrayBuffer {
  let text = JSON.stringify(json)
  while (text.length % 4) text += ' '
  const bytes = new TextEncoder().encode(text)
  const buffer = new ArrayBuffer(20 + bytes.length)
  const view = new DataView(buffer)
  view.setUint32(0, magic, true)
  view.setUint32(4, version, true)
  view.setUint32(8, buffer.byteLength, true)
  view.setUint32(12, bytes.length, true)
  view.setUint32(16, 0x4e4f534a, true)
  new Uint8Array(buffer, 20).set(bytes)
  return buffer
}

const base = { asset: { version: '2.0' }, meshes: [{}], scenes: [{}], scene: 0 }

describe('readGlb', () => {
  it('lee un GLB sin datos de OBJECT', () => {
    const result = readGlb(glb(base))
    expect(result.ok && result.extras).toBeNull()
  })

  it('lee los extras de OBJECT de la escena', () => {
    const configuration = { schemaVersion: 1, productId: 'zapatilla-alta', parts: {}, accessories: {} }
    const result = readGlb(glb({ ...base, scenes: [{ extras: { object: { formato: 1, configuration } } }] }))
    expect(result.ok && result.extras?.configuration).toEqual(configuration)
  })

  it('rechaza lo que no es un GLB', () => {
    expect(readGlb(new TextEncoder().encode('hola, esto no es un modelo').buffer)).toEqual({ ok: false, error: 'no-glb' })
    expect(readGlb(glb(base, { magic: 0x12345678 }))).toEqual({ ok: false, error: 'no-glb' })
  })

  it('rechaza archivos dañados o de otra versión', () => {
    expect(readGlb(glb(base, { version: 1 }))).toEqual({ ok: false, error: 'danado' })
    const truncated = glb(base).slice(0, 30)
    expect(readGlb(truncated)).toEqual({ ok: false, error: 'danado' })
    expect(readGlb(glb({ ...base, meshes: [] }))).toEqual({ ok: false, error: 'danado' })
  })

  it('rechaza compresión y extensiones que el visor no lee', () => {
    expect(readGlb(glb({ ...base, extensionsRequired: ['KHR_draco_mesh_compression'] }))).toEqual({ ok: false, error: 'compresion' })
    expect(readGlb(glb({ ...base, extensionsRequired: ['EXT_desconocida'] }))).toEqual({ ok: false, error: 'extension' })
    expect(readGlb(glb({ ...base, extensionsRequired: ['EXT_meshopt_compression'] })).ok).toBe(true)
  })

  it('rechaza archivos demasiado grandes', () => {
    expect(readGlb(new ArrayBuffer(MAX_GLB_BYTES + 1))).toEqual({ ok: false, error: 'demasiado-grande' })
  })
})
