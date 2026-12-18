import type { ProductDefinition } from '@/domain/product/types'

/** URL de los relieves que usa el visor (los mismos que pide `useReliefs`). */
export function reliefUrls(product: ProductDefinition): string[] {
  return [...new Set(Object.values(product.materials).flatMap((m) => (m.relief ? [m.relief.map] : [])))]
}

function preload(href: string, as: 'fetch' | 'image') {
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = as
  link.href = href
  // Mismo modo que las peticiones de three.js (CORS anónimo), para que se reutilicen.
  link.crossOrigin = 'anonymous'
  document.head.append(link)
}

/**
 * Adelanta el modelo y los relieves en cuanto la interfaz ya se ha pintado.
 * Sin esto se piden cuando el fragmento del visor ha llegado y se ha
 * ejecutado (cascada); desde el HTML competirían con la carga de la interfaz.
 */
export function preloadViewerAssets(product: ProductDefinition) {
  const start = () => {
    preload(product.modelUrl, 'fetch')
    reliefUrls(product).forEach((url) => preload(url, 'image'))
  }
  requestAnimationFrame(() => setTimeout(start, 0))
}
