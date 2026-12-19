import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { bootstrapConfiguration, startPersistenceSync } from '@/app/persistence'
import { preloadViewerAssets } from '@/app/preloadViewerAssets'
import { startAccounts } from '@/app/accounts'
import { SHARED_PARAM, startCloudSync } from '@/app/cloudSync'
import { DEMO_PARAM, DEMO_VALUE, DESIGN_PARAM, isGalleryPage } from '@/app/gallery'
import { restoreSession, startSessionSync } from '@/app/session'
import { SHARE_PARAM } from '@/domain/configuration/share'
import { createDefaultSession } from '@/storage/session'
import { configuratorStore } from '@/store/configurator'
import { noticeStore } from '@/store/notice'
import '@/styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró el elemento raíz #root')

/** Espera como mucho `ms`: si el almacenamiento tarda, la página se pinta igual. */
const atMost = (promise: Promise<unknown>, ms: number) => Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))])

function dropParam(name: string) {
  const url = new URL(window.location.href)
  url.searchParams.delete(name)
  window.history.replaceState(window.history.state, '', url)
}

async function startConfigurator(container: HTMLElement) {
  const params = new URL(window.location.href).searchParams
  const designId = params.get(DESIGN_PARAM)
  // Antes de pintar: la primera imagen ya muestra el diseño del enlace, el modelo de la última visita o el borrador.
  bootstrapConfiguration()
  // Cuentas: «Mis diseños» sigue a la sesión; supabase-js solo se descarga si hace falta.
  startCloudSync()
  startAccounts()

  const session = createDefaultSession()
  if (params.get(DEMO_PARAM) === DEMO_VALUE) {
    // Desde la galería: Zancada sustituye al modelo propio de la última visita.
    dropParam(DEMO_PARAM)
    await atMost(session.clear().catch(() => {}), 1500)
    noticeStore.getState().show('volverDemo')
  } else if (!params.has(SHARE_PARAM) && !params.has(SHARED_PARAM) && !designId) {
    await atMost(restoreSession(session), 1500)
  }
  startSessionSync(session)
  startPersistenceSync()

  if (params.has(SHARED_PARAM)) void import('@/app/cloudActions').then((m) => m.openSharedModel())
  if (designId) void import('@/app/designLink').then((m) => m.openDesignFromLink(designId))

  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

  // Tras el primer pintado: modelo y relieves en paralelo con el fragmento del visor.
  preloadViewerAssets(configuratorStore.getState().product)
}

async function startGallery(container: HTMLElement) {
  startCloudSync()
  startAccounts()
  const { GalleryPage } = await import('@/features/gallery/GalleryPage')
  createRoot(container).render(
    <StrictMode>
      <GalleryPage />
    </StrictMode>,
  )
}

void (isGalleryPage(window.location.pathname) ? startGallery(root) : startConfigurator(root))
