/** Dirección de la galería del perfil (página aparte de la misma app). */
export const GALLERY_PATH = '/galeria'

/** Parámetros con los que la galería abre algo en el configurador. */
export const DESIGN_PARAM = 'd'
export const DEMO_PARAM = 'modelo'
export const DEMO_VALUE = 'zancada'

export const isGalleryPage = (pathname: string) => pathname.replace(/\/+$/, '') === GALLERY_PATH

/** Abre la galería en una pestaña nueva. */
export function openGallery(): void {
  window.open(GALLERY_PATH, '_blank', 'noopener')
}
