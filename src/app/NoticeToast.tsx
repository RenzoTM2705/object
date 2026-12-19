import { useEffect } from 'react'
import { useMessages } from '@/i18n/locale'
import { noticeStore, useNotice } from '@/store/notice'
import { IconClose } from '@/features/configurator/icons'

const VISIBLE_MS = 5000

/** Aviso breve de resultado (enlace cargado, diseño guardado…). Región viva siempre presente. */
export function NoticeToast() {
  const t = useMessages()
  const notice = useNotice()

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => noticeStore.getState().clear(), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4 lg:top-20">
      {notice && (
        <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-pieza border border-tinta bg-papel py-2 pr-2 pl-4 text-etiqueta shadow-[0_6px_24px_-12px_rgb(27_29_31/0.35)]">
          <p className="py-1">{t.notices[notice.key](notice.detail ?? '')}</p>
          <button type="button" onClick={() => noticeStore.getState().clear()} aria-label={t.noticeClose} className="rounded-pieza p-1 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>
      )}
    </div>
  )
}
