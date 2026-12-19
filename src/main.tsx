import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { bootstrapConfiguration, startPersistenceSync } from '@/app/persistence'
import { preloadViewerAssets } from '@/app/preloadViewerAssets'
import { startAccounts } from '@/app/accounts'
import { SHARED_PARAM, startCloudSync } from '@/app/cloudSync'
import { configuratorStore } from '@/store/configurator'
import '@/styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró el elemento raíz #root')

// Antes de pintar: la primera imagen ya muestra el diseño del enlace o del borrador.
bootstrapConfiguration()
startPersistenceSync()
// Cuentas: «Mis diseños» sigue a la sesión; supabase-js solo se descarga si hace falta.
startCloudSync()
startAccounts()
if (new URL(window.location.href).searchParams.has(SHARED_PARAM)) {
  void import('@/app/cloudActions').then((m) => m.openSharedModel())
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Tras el primer pintado: modelo y relieves en paralelo con el fragmento del visor.
preloadViewerAssets(configuratorStore.getState().product)
