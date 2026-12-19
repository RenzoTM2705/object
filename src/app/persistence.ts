import { createDefaultConfiguration } from '@/domain/configuration/configuration'
import { SHARE_PARAM, decodeConfiguration, encodeConfiguration, sameConfiguration } from '@/domain/configuration/share'
import { configuratorStore } from '@/store/configurator'
import { noticeStore } from '@/store/notice'

const DRAFT_KEY = 'object:borrador'
const SYNC_DELAY = 300

function readDraft(): string | null {
  try {
    return localStorage.getItem(DRAFT_KEY)
  } catch {
    return null
  }
}

function writeDraft(value: string | null) {
  try {
    if (value) localStorage.setItem(DRAFT_KEY, value)
    else localStorage.removeItem(DRAFT_KEY)
  } catch {
    // Sin almacenamiento: el enlace de la barra de direcciones sigue sirviendo.
  }
}

function replaceParam(value: string | null) {
  const url = new URL(window.location.href)
  if (value) url.searchParams.set(SHARE_PARAM, value)
  else url.searchParams.delete(SHARE_PARAM)
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
}

/**
 * Estado inicial: el enlace (`?c=`) manda; si no hay, el último borrador de
 * este navegador; si no, el diseño original.
 */
export function bootstrapConfiguration() {
  const { product, hydrate } = configuratorStore.getState()
  const param = new URL(window.location.href).searchParams.get(SHARE_PARAM)

  if (param) {
    const result = decodeConfiguration(product, param)
    if (result.ok) {
      hydrate(result.configuration)
      noticeStore.getState().show(result.warnings.length ? 'enlaceParcial' : 'enlaceCargado')
    } else {
      replaceParam(null)
      noticeStore.getState().show('enlaceInvalido')
    }
    return
  }

  const draft = readDraft()
  if (!draft) return
  const result = decodeConfiguration(product, draft)
  if (result.ok) hydrate(result.configuration)
  else writeDraft(null)
}

/** Mantiene la URL y el borrador al día con la configuración. Devuelve la baja. */
export function startPersistenceSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined

  const flush = () => {
    const { product, configuration } = configuratorStore.getState()
    // Un modelo importado no cabe en un enlace: se quita el parámetro y se conserva el borrador de la demo.
    if (product.origin === 'importado') return replaceParam(null)
    const original = createDefaultConfiguration(product)
    const encoded = sameConfiguration(configuration, original) ? null : encodeConfiguration(product, configuration)
    replaceParam(encoded)
    writeDraft(encoded)
  }
  flush()
  const unsubscribe = configuratorStore.subscribe((state, prev) => {
    if (state.configuration === prev.configuration) return
    clearTimeout(timer)
    timer = setTimeout(flush, SYNC_DELAY)
  })
  return () => {
    clearTimeout(timer)
    unsubscribe()
  }
}

/** Enlace absoluto a la configuración actual (sin diseño si el modelo es importado). */
export function currentShareUrl(): string {
  const { product, configuration } = configuratorStore.getState()
  const url = new URL(window.location.pathname, window.location.origin)
  if (product.origin !== 'importado' && !sameConfiguration(configuration, createDefaultConfiguration(product))) {
    url.searchParams.set(SHARE_PARAM, encodeConfiguration(product, configuration))
  }
  return url.href
}
