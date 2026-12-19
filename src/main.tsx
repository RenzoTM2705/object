import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { bootstrapConfiguration, startPersistenceSync } from '@/app/persistence'
import { preloadViewerAssets } from '@/app/preloadViewerAssets'
import { configuratorStore } from '@/store/configurator'
import '@/styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró el elemento raíz #root')

// Antes de pintar: la primera imagen ya muestra el diseño del enlace o del borrador.
bootstrapConfiguration()
startPersistenceSync()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Tras el primer pintado: modelo y relieves en paralelo con el fragmento del visor.
preloadViewerAssets(configuratorStore.getState().product)
