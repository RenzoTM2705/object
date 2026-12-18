import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { zapatillaAlta } from './definition'

/** Lee los nombres de malla del JSON del GLB (cabecera de 20 bytes + chunk JSON). */
function meshNamesFromGlb(path: string): string[] {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8')) as {
    meshes: { name: string }[]
  }
  return json.meshes.map((m) => m.name)
}

describe('definición de la zapatilla', () => {
  it('cada malla declarada existe en el GLB', () => {
    const meshes = meshNamesFromGlb('public/models/zapatilla-alta.glb')
    for (const part of zapatillaAlta.parts) {
      for (const name of part.meshNames) expect(meshes).toContain(name)
    }
  })

  it('cada malla del GLB pertenece a una pieza', () => {
    const declared = zapatillaAlta.parts.flatMap((p) => p.meshNames)
    for (const mesh of meshNamesFromGlb('public/models/zapatilla-alta.glb')) {
      expect(declared).toContain(mesh)
    }
  })

  it('los valores por defecto son válidos para su pieza', () => {
    for (const part of zapatillaAlta.parts) {
      expect(part.materialIds).toContain(part.defaults.materialId)
      expect(zapatillaAlta.materials[part.defaults.materialId]).toBeDefined()
      if (!part.allowCustomColor) {
        expect(zapatillaAlta.palette.map((c) => c.hex)).toContain(part.defaults.color)
      }
    }
  })
})
