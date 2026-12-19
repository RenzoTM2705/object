import { parseModelFileExtras, type ParsedModelFileExtras } from '@/domain/model-file/extras'

/** Tamaño máximo de un modelo importado. */
export const MAX_GLB_BYTES = 25 * 1024 * 1024

const MAGIC = 0x46546c67 // «glTF»
const CHUNK_JSON = 0x4e4f534a

/** Extensiones que el visor sabe leer (GLTFLoader + decodificador meshopt). */
const SUPPORTED_REQUIRED = new Set([
  'EXT_meshopt_compression',
  'KHR_mesh_quantization',
  'KHR_texture_transform',
  'KHR_materials_emissive_strength',
  'EXT_texture_webp',
])
const COMPRESSION = new Set(['KHR_draco_mesh_compression', 'KHR_texture_basisu'])

export type GlbError = 'no-glb' | 'demasiado-grande' | 'compresion' | 'extension' | 'danado'

export interface GlbJson {
  readonly scene?: number
  readonly scenes?: readonly { readonly extras?: unknown; readonly name?: unknown }[]
  readonly meshes?: readonly unknown[]
  readonly extensionsRequired?: readonly unknown[]
  readonly [key: string]: unknown
}

export type GlbReadResult =
  | { ok: true; buffer: ArrayBuffer; json: GlbJson; extras: ParsedModelFileExtras | null }
  | { ok: false; error: GlbError }

/**
 * Lee la cabecera y el bloque JSON de un GLB sin cargar mallas ni texturas,
 * para rechazar pronto lo que el visor no puede abrir.
 */
export function readGlb(buffer: ArrayBuffer): GlbReadResult {
  if (buffer.byteLength > MAX_GLB_BYTES) return { ok: false, error: 'demasiado-grande' }
  if (buffer.byteLength < 20) return { ok: false, error: 'no-glb' }
  const view = new DataView(buffer)
  if (view.getUint32(0, true) !== MAGIC) return { ok: false, error: 'no-glb' }
  if (view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== buffer.byteLength) return { ok: false, error: 'danado' }
  const jsonLength = view.getUint32(12, true)
  if (view.getUint32(16, true) !== CHUNK_JSON || 20 + jsonLength > buffer.byteLength) return { ok: false, error: 'danado' }

  let json: GlbJson
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)))
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { ok: false, error: 'danado' }
    json = parsed as GlbJson
  } catch {
    return { ok: false, error: 'danado' }
  }

  const required = Array.isArray(json.extensionsRequired) ? json.extensionsRequired : []
  if (required.some((e) => COMPRESSION.has(String(e)))) return { ok: false, error: 'compresion' }
  if (required.some((e) => !SUPPORTED_REQUIRED.has(String(e)))) return { ok: false, error: 'extension' }
  if (!Array.isArray(json.meshes) || json.meshes.length === 0) return { ok: false, error: 'danado' }

  const scenes = Array.isArray(json.scenes) ? json.scenes : []
  const scene = scenes[typeof json.scene === 'number' ? json.scene : 0]
  return { ok: true, buffer, json, extras: parseModelFileExtras(scene?.extras) }
}
