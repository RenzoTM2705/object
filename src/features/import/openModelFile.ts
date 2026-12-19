import { normalizeConfiguration } from '@/domain/configuration/configuration'
import { zapatillaAlta } from '@/products/zapatilla-alta/definition'
import { configuratorStore } from '@/store/configurator'
import { noticeStore, type NoticeKey } from '@/store/notice'
import { MAX_GLB_BYTES, readGlb, type GlbError, type GlbReadResult } from './readGlb'

const ERROR_NOTICES: Record<GlbError, NoticeKey> = {
  'no-glb': 'glbNoValido',
  'demasiado-grande': 'glbGrande',
  compresion: 'glbCompresion',
  extension: 'glbExtension',
  danado: 'glbDanado',
}

/** Modelo listo para el paso «Preparar modelo». */
export type ImportableModel = Extract<GlbReadResult, { ok: true }> & { readonly fileName: string }

/**
 * Abre un archivo GLB elegido o soltado por el usuario. Un diseño exportado
 * desde OBJECT se aplica directamente (un paso deshacible); cualquier otro
 * modelo se devuelve para prepararlo como modelo propio.
 */
export async function openModelFile(file: File): Promise<ImportableModel | null> {
  const notices = noticeStore.getState()
  if (file.size > MAX_GLB_BYTES) {
    notices.show('glbGrande')
    return null
  }
  let result: GlbReadResult
  try {
    result = readGlb(await file.arrayBuffer())
  } catch {
    notices.show('glbIlegible')
    return null
  }
  if (!result.ok) {
    notices.show(ERROR_NOTICES[result.error])
    return null
  }

  const { extras } = result
  if (extras && !extras.product) {
    const normalized = normalizeConfiguration(zapatillaAlta, extras.configuration)
    if (!normalized.ok) {
      notices.show('glbNoValido')
      return null
    }
    configuratorStore.getState().load(normalized.configuration)
    if (normalized.warnings.length) notices.show('glbParcial')
    else notices.show('glbAbierto', normalized.configuration.name ?? file.name)
    return null
  }
  return { ...result, fileName: file.name }
}
