import type { ModelFileProduct } from '@/domain/model-file/extras'
import { slugify } from './fromModel'

export const MAX_MODEL_NAME = 60
export const MAX_PART_NAME = 60
export const MAX_GROUP_NAME = 40
export const MAX_GROUPS = 20

export interface PartEdit {
  readonly id: string
  readonly label: string
  readonly group: string
}

export interface ModelEdits {
  readonly name: string
  readonly parts: readonly PartEdit[]
}

export type ModelEditError =
  | { readonly kind: 'nombre-vacio' }
  | { readonly kind: 'pieza-vacia'; readonly partId: string }
  | { readonly kind: 'pieza-repetida'; readonly partId: string; readonly label: string }

export type ModelEditResult = { readonly ok: true; readonly model: ModelFileProduct } | { readonly ok: false; readonly error: ModelEditError }

const clean = (text: string, max: number) => text.trim().replace(/\s+/g, ' ').slice(0, max)
const comparable = (text: string) => text.toLocaleLowerCase('es')

/** Agrupa por nombre de grupo (en orden de aparición), con un máximo de grupos. */
export function groupIdFor(groups: Map<string, string>, rawName: string, fallback: string): string {
  const name = clean(rawName, MAX_GROUP_NAME) || fallback
  let id = slugify(name, 'piezas')
  if (!groups.has(id) && groups.size >= MAX_GROUPS) id = [...groups.keys()][0] as string
  if (!groups.has(id)) groups.set(id, name)
  return id
}

/** Comprueba que el modelo tiene nombre y que sus piezas tienen nombres no vacíos y distintos. */
export function validateNames(name: string, parts: readonly { id: string; label: string }[]): ModelEditError | null {
  if (!clean(name, MAX_MODEL_NAME)) return { kind: 'nombre-vacio' }
  const seen = new Set<string>()
  for (const part of parts) {
    const label = clean(part.label, MAX_PART_NAME)
    if (!label) return { kind: 'pieza-vacia', partId: part.id }
    if (seen.has(comparable(label))) return { kind: 'pieza-repetida', partId: part.id, label }
    seen.add(comparable(label))
  }
  return null
}

/**
 * Renombra un modelo importado y sus piezas, y las reagrupa. No cambia ids,
 * mallas ni valores por defecto, así que el diseño actual sigue siendo válido.
 */
export function applyModelEdits(model: ModelFileProduct, edits: ModelEdits, fallbackGroup: string): ModelEditResult {
  const byId = new Map(edits.parts.map((p) => [p.id, p]))
  const currentGroup = new Map(model.groups.map((g) => [g.id, g.label.es]))
  const merged = model.parts.map((part) => {
    const edit = byId.get(part.id)
    return { part, label: edit ? edit.label : part.label.es, group: edit ? edit.group : (currentGroup.get(part.groupId) ?? '') }
  })

  const error = validateNames(edits.name, merged.map(({ part, label }) => ({ id: part.id, label })))
  if (error) return { ok: false, error }

  const groups = new Map<string, string>()
  const parts = merged.map(({ part, label, group }) => {
    const text = clean(label, MAX_PART_NAME)
    return { ...part, label: { es: text, en: text }, groupId: groupIdFor(groups, group, fallbackGroup) }
  })
  return {
    ok: true,
    model: {
      ...model,
      name: clean(edits.name, MAX_MODEL_NAME),
      groups: [...groups].map(([id, label]) => ({ id, label: { es: label, en: label } })),
      parts,
    },
  }
}
