import { useLocaleStore } from '@/i18n/locale'

// Textos de la galería: viajan con su página (fragmento aparte), no con el configurador.

const es = {
  documentTitle: 'OBJECT · Galería',
  title: 'Galería',
  back: 'Ir al configurador',
  account: 'Diseños de la cuenta',
  local: 'Diseños guardados en este navegador.',
  signInHint: 'Para ver los de tu cuenta, inicia sesión en el configurador desde «Mis diseños».',
  signOut: 'Cerrar sesión',
  signedOut: 'Has cerrado la sesión. Se muestran los diseños de este navegador.',
  demo: 'Zancada',
  demoMeta: 'Zapatilla de demostración',
  own: 'Modelo propio',
  savedAt: (date: string) => `Guardado el ${date}`,
  open: 'Abrir',
  remove: 'Eliminar',
  loading: 'Cargando diseños…',
  error: 'No se pudieron leer los diseños. Recarga la página para intentarlo de nuevo.',
  empty: 'Aún no hay diseños guardados. Guárdalos desde «Mis diseños» en el configurador.',
}

export type GalleryMessages = typeof es

const en: GalleryMessages = {
  documentTitle: 'OBJECT · Gallery',
  title: 'Gallery',
  back: 'Go to the configurator',
  account: 'Designs in the account',
  local: 'Designs saved in this browser.',
  signInHint: 'To see the ones in your account, sign in from “My designs” in the configurator.',
  signOut: 'Sign out',
  signedOut: 'You signed out. Showing the designs in this browser.',
  demo: 'Zancada',
  demoMeta: 'Demo sneaker',
  own: 'Own model',
  savedAt: (date: string) => `Saved on ${date}`,
  open: 'Open',
  remove: 'Delete',
  loading: 'Loading designs…',
  error: 'The designs couldn’t be read. Reload the page to try again.',
  empty: 'No saved designs yet. Save them from “My designs” in the configurator.',
}

export function useGalleryMessages(): GalleryMessages {
  return useLocaleStore((s) => s.locale) === 'es' ? es : en
}
