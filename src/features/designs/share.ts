import { currentShareUrl } from '@/app/persistence'
import { noticeStore } from '@/store/notice'

/**
 * Comparte el enlace del diseño: hoja nativa en pantallas táctiles que la
 * ofrecen; si no, copia al portapapeles.
 */
export async function shareCurrentDesign(title: string) {
  await shareUrl(currentShareUrl(), title)
}

/** Hoja nativa en pantallas táctiles que la ofrecen; si no, portapapeles. */
export async function shareUrl(url: string, title: string) {
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url })
      return
    } catch (error) {
      // Cancelar la hoja no es un error que haya que avisar.
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    noticeStore.getState().show('enlaceCopiado')
  } catch {
    noticeStore.getState().show('enlaceNoCopiado')
  }
}
