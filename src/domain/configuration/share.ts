import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import { z } from '@/domain/zod'
import type { ProductDefinition } from '@/domain/product/types'
import { createDefaultConfiguration, normalizeConfiguration, type NormalizeResult } from './configuration'
import { CONFIGURATION_SCHEMA_VERSION, type Configuration } from './schema'

/**
 * Enlaces compartibles: `?c=v1.<deflate + base64url>`.
 *
 * Solo viajan las diferencias con el diseño original (pieza → material y
 * color, accesorios cambiados y nombre), así el enlace es corto. Al leerlo se
 * reconstruye la configuración completa y se valida con `normalizeConfiguration`.
 */
export const SHARE_PARAM = 'c'
const PREFIX = `v${CONFIGURATION_SCHEMA_VERSION}.`
/** Límites frente a enlaces manipulados (incluidas bombas de compresión). */
const MAX_PARAM_LENGTH = 2048
const MAX_JSON_BYTES = 8192

// Solo minúsculas, cifras y guiones: descarta también claves como __proto__.
const idKey = z.string().check(z.maxLength(48), z.regex(/^[a-z0-9-]+$/))

const compactSchema = z.strictObject({
  p: idKey,
  n: z.optional(z.string().check(z.maxLength(60))),
  // "material:rrggbb"
  c: z.optional(z.record(idKey, z.string().check(z.regex(/^[a-z0-9-]{1,48}:[0-9a-f]{6}$/)))),
  a: z.optional(z.record(idKey, z.union([z.literal(0), z.literal(1)]))),
})

type Compact = z.infer<typeof compactSchema>

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
}

export function encodeConfiguration(product: ProductDefinition, configuration: Configuration): string {
  const original = createDefaultConfiguration(product)
  const compact: Compact = { p: configuration.productId }
  if (configuration.name) compact.n = configuration.name

  const parts: Record<string, string> = {}
  for (const [id, state] of Object.entries(configuration.parts)) {
    const base = original.parts[id]
    if (base && base.materialId === state.materialId && base.color === state.color) continue
    parts[id] = `${state.materialId}:${state.color.slice(1)}`
  }
  if (Object.keys(parts).length) compact.c = parts

  const accessories: Record<string, 0 | 1> = {}
  for (const [id, enabled] of Object.entries(configuration.accessories)) {
    if (original.accessories[id] !== enabled) accessories[id] = enabled ? 1 : 0
  }
  if (Object.keys(accessories).length) compact.a = accessories

  return PREFIX + toBase64Url(deflateSync(strToU8(JSON.stringify(compact)), { level: 9 }))
}

export function decodeConfiguration(product: ProductDefinition, param: string): NormalizeResult {
  if (param.length > MAX_PARAM_LENGTH) return { ok: false, error: 'enlace-demasiado-largo' }
  if (!param.startsWith(PREFIX)) return { ok: false, error: 'version-desconocida' }

  let compact: Compact
  try {
    const out = new Uint8Array(MAX_JSON_BYTES + 1)
    const json = inflateSync(fromBase64Url(param.slice(PREFIX.length)), { out })
    // fflate recorta al llenar el búfer: llenarlo entero delata un contenido excesivo.
    if (json.length > MAX_JSON_BYTES) return { ok: false, error: 'enlace-demasiado-largo' }
    const parsed = compactSchema.safeParse(JSON.parse(strFromU8(json)))
    if (!parsed.success) return { ok: false, error: 'esquema-invalido' }
    compact = parsed.data
  } catch {
    return { ok: false, error: 'enlace-ilegible' }
  }

  const original = createDefaultConfiguration(product)
  const parts: Record<string, { materialId: string; color: string }> = { ...original.parts }
  for (const [id, value] of Object.entries(compact.c ?? {})) {
    const [materialId = '', hex = ''] = value.split(':')
    parts[id] = { materialId, color: `#${hex}` }
  }
  const accessories: Record<string, boolean> = { ...original.accessories }
  for (const [id, flag] of Object.entries(compact.a ?? {})) accessories[id] = flag === 1

  return normalizeConfiguration(product, {
    schemaVersion: CONFIGURATION_SCHEMA_VERSION,
    productId: compact.p,
    name: compact.n,
    parts,
    accessories,
  })
}

/** Igualdad de contenido (ignora el orden de las claves). */
export function sameConfiguration(a: Configuration, b: Configuration): boolean {
  if (a.productId !== b.productId || (a.name ?? '') !== (b.name ?? '')) return false
  const partIds = new Set([...Object.keys(a.parts), ...Object.keys(b.parts)])
  for (const id of partIds) {
    const x = a.parts[id]
    const y = b.parts[id]
    if (x?.materialId !== y?.materialId || x?.color !== y?.color) return false
  }
  const accessoryIds = new Set([...Object.keys(a.accessories), ...Object.keys(b.accessories)])
  for (const id of accessoryIds) if (a.accessories[id] !== b.accessories[id]) return false
  return true
}
