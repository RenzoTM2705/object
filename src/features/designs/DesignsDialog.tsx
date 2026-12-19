import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Configuration } from '@/domain/configuration/schema'
import { useLocaleStore, useMessages } from '@/i18n/locale'
import { useConfigurator } from '@/store/configurator'
import { MAX_NAME_LENGTH, designsStore, useDesigns, type StoredDesign } from '@/store/designs'
import { IconClose } from '@/features/configurator/icons'
import { OpenModelButton } from '@/features/import/OpenModelButton'
import { editModelStore } from '@/features/import/editModelStore'
import { accountsEnabled, useAuth } from '@/app/accounts'
import { accountDialogStore } from '@/features/auth/accountDialogStore'
import { returnToDemo } from '@/store/activeModel'
import { noticeStore } from '@/store/notice'

/** Franja con los colores principales del diseño, sin repetir. */
function ColorStrip({ configuration }: { configuration: Configuration }) {
  const colors = [...new Set(Object.values(configuration.parts).map((p) => p.color))].slice(0, 6)
  return (
    <span aria-hidden="true" className="flex h-8 w-16 shrink-0 overflow-hidden rounded-pieza border border-black/10">
      {colors.map((c) => (
        <span key={c} className="flex-1" style={{ backgroundColor: c }} />
      ))}
    </span>
  )
}

function DesignRow({ design, onOpen }: { design: StoredDesign; onOpen: () => void }) {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const [confirming, setConfirming] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  // Al pedir confirmación, el foco va a la opción segura.
  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
  }, [confirming])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(design.savedAt)

  return (
    <li className="flex flex-col gap-2 border-t border-linea py-3 first:border-t-0">
      <div className="flex items-center gap-3">
        <ColorStrip configuration={design.configuration} />
        <div className="min-w-0 flex-1">
          <p className="truncate">{design.name}</p>
          <p className="text-etiqueta text-tinta-tenue">{design.model ? `${design.model.product.name}, ${t.designs.savedAt(date).toLowerCase()}` : t.designs.savedAt(date)}</p>
        </div>
        {!confirming && (
          <>
            <button type="button" onClick={onOpen} className="rounded-pieza border-[1.5px] border-tinta px-3 py-1 text-etiqueta hover:bg-tinta hover:text-papel">
              {t.designs.openDesign}
            </button>
            <button type="button" onClick={() => setConfirming(true)} className="rounded-pieza px-2 py-1 text-etiqueta text-tinta-suave hover:text-tinta">
              {t.designs.remove}
            </button>
          </>
        )}
      </div>
      {confirming && (
        <div className="flex flex-wrap items-center gap-2 text-etiqueta">
          <span className="mr-auto">{t.designs.confirmRemove(design.name)}</span>
          <button type="button" onClick={() => void designsStore.getState().remove(design.id)} className="rounded-pieza bg-tinta px-3 py-1 text-papel">
            {t.designs.remove}
          </button>
          <button type="button" ref={cancelRef} onClick={() => setConfirming(false)} className="rounded-pieza px-2 py-1 text-tinta-suave hover:text-tinta">
            {t.designs.cancel}
          </button>
        </div>
      )}
    </li>
  )
}

/** Diálogo para guardar el diseño actual y abrir o borrar los guardados. */
export function DesignsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useMessages()
  const ref = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const inputId = useId()
  const currentName = useConfigurator((s) => s.configuration.name ?? '')
  const own = useConfigurator((s) => s.product.origin === 'importado')
  const designs = useDesigns((s) => s.designs)
  const status = useDesigns((s) => s.status)
  const persistent = useDesigns((s) => s.persistent)
  const location = useDesigns((s) => s.location)
  const signedIn = useAuth((s) => s.status === 'conectado')
  const email = useAuth((s) => s.email)
  const [name, setName] = useState(currentName)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setName(currentName)
      dialog.showModal()
      inputRef.current?.focus()
      void designsStore.getState().refresh()
    } else if (!open && dialog.open) dialog.close()
    // Solo al abrir o cerrar; el nombre actual se lee en ese momento.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await designsStore.getState().saveCurrent(name)) setName(name.trim())
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[min(40rem,90dvh)] w-[min(32rem,calc(100%-2rem))] rounded-pieza border border-linea bg-papel p-0 text-tinta backdrop:bg-tinta/35"
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <h2 id={titleId} className="font-serif text-titulo">
              {t.designs.title}
            </h2>
            <p className="mt-0.5 text-etiqueta text-tinta-tenue">
              {location === 'cuenta' && email ? t.designs.storedAccount(email) : persistent ? t.designs.storedHere : t.designs.sessionOnly}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.designs.close} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-2 px-5 pt-4 pb-4">
          <label htmlFor={inputId} className="text-etiqueta text-tinta-tenue">
            {t.designs.nameLabel}
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              id={inputId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              required
              autoComplete="off"
              placeholder={t.designs.namePlaceholder}
              className="min-w-0 flex-1 rounded-pieza border-[1.5px] border-control bg-transparent px-3 py-2 focus-visible:border-cobalto focus-visible:outline-none"
            />
            <button type="submit" className="shrink-0 rounded-pieza bg-cobalto px-4 py-2 text-etiqueta text-papel hover:bg-cobalto/90">
              {t.designs.save}
            </button>
          </div>
        </form>

        {accountsEnabled && (
          <div className="flex items-center gap-3 border-t border-linea px-5 py-3">
            {!signedIn && <p className="min-w-0 flex-1 text-etiqueta text-tinta-suave">{t.designs.signInHint}</p>}
            <button
              type="button"
              onClick={() => {
                onClose()
                accountDialogStore.getState().show()
              }}
              className={`shrink-0 rounded-pieza border-[1.5px] border-tinta px-3 py-1 text-etiqueta hover:bg-tinta hover:text-papel ${signedIn ? 'ml-auto' : ''}`}
            >
              {signedIn ? t.designs.myAccount : t.designs.signIn}
            </button>
          </div>
        )}
        <div className="flex items-center gap-3 border-t border-linea px-5 py-3">
          <p className="min-w-0 flex-1 text-etiqueta text-tinta-suave">{t.importModel.hint}</p>
          <OpenModelButton onPicked={onClose} />
        </div>
        {own && (
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-linea px-5 py-3">
            <button
              type="button"
              onClick={() => {
                onClose()
                editModelStore.getState().show()
              }}
              className="text-etiqueta text-tinta-suave underline underline-offset-4 hover:text-tinta"
            >
              {t.editModel.button}
            </button>
            <button
              type="button"
              onClick={() => {
                returnToDemo()
                noticeStore.getState().show('volverDemo')
                onClose()
              }}
              className="text-etiqueta text-tinta-suave underline underline-offset-4 hover:text-tinta"
            >
              {t.importModel.backToDemo}
            </button>
          </div>
        )}

        <div className="min-h-0 overflow-y-auto border-t border-linea px-5 pb-3">
          {status === 'error' ? (
            <p className="py-4 text-etiqueta text-tinta-suave">{t.designs.error}</p>
          ) : designs.length === 0 ? (
            <p className="py-4 text-etiqueta text-tinta-suave">{status === 'ready' ? t.designs.empty : t.designs.loading}</p>
          ) : (
            <ul>
              {designs.map((design) => (
                <DesignRow
                  key={design.id}
                  design={design}
                  onOpen={() => {
                    void designsStore.getState().open(design.id)
                    onClose()
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  )
}
