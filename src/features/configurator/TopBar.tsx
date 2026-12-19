import { Suspense, lazy, useState, type ReactNode } from 'react'
import { DesignsDialog } from '@/features/designs/DesignsDialog'
import { shareCurrentDesign, shareUrl } from '@/features/designs/share'
import { accountsEnabled, authStore, useAuth } from '@/app/accounts'
import { accountDialogStore } from '@/features/auth/accountDialogStore'
import { returnToDemo } from '@/store/activeModel'
import { editModelStore } from '@/features/import/editModelStore'
import { noticeStore } from '@/store/notice'
import { LocaleSwitch } from '@/app/LocaleSwitch'
import { Monograma } from '@/components/Monograma'
import { useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { IconAccount, IconDesigns, IconRedo, IconReset, IconShare, IconUndo } from './icons'

// La cotización (formulario y exportación) se descarga al abrirla: no pesa en el arranque.
const QuoteDialog = lazy(() => import('@/features/export/QuoteDialog').then((m) => ({ default: m.QuoteDialog })))

/** Monta el diálogo diferido desde su primera apertura y lo mantiene después (para cerrarlo con normalidad). */
function useOpened(open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened
}

function HistoryButton(props: { label: string; icon: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props.label}
      className="flex items-center gap-1.5 rounded-pieza px-1 py-1.5 text-tinta-suave min-[360px]:px-1.5 lg:px-2 hover:text-tinta disabled:text-tinta-tenue/60 disabled:hover:text-tinta-tenue/60"
    >
      {props.icon}
      <span className="hidden xl:inline" aria-hidden="true">
        {props.label}
      </span>
    </button>
  )
}

export function TopBar() {
  const t = useMessages()
  const modelName = useConfigurator((s) => s.product.name)
  const own = useConfigurator((s) => s.product.origin === 'importado')
  const canUndo = useConfigurator((s) => s.past.length > 0)
  const canRedo = useConfigurator((s) => s.future.length > 0)
  const { undo, redo, reset } = configuratorStore.getState()
  const signedIn = useAuth((s) => s.status === 'conectado')
  const email = useAuth((s) => s.email)
  const [designsOpen, setDesignsOpen] = useState(false)

  const share = async () => {
    if (!own) return shareCurrentDesign(t.share.title(modelName))
    if (authStore.getState().status !== 'conectado') {
      return noticeStore.getState().show(accountsEnabled ? 'compartirPropioCuenta' : 'compartirPropio')
    }
    noticeStore.getState().show('compartiendo')
    const { shareOwnModel } = await import('@/app/cloudActions')
    const url = await shareOwnModel()
    if (url) await shareUrl(url, t.share.title(modelName))
    else noticeStore.getState().show('errorCompartir')
  }
  const [quoteOpen, setQuoteOpen] = useState(false)
  const quoteMounted = useOpened(quoteOpen)

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b border-linea px-2.5 min-[360px]:gap-1.5 min-[360px]:px-3 sm:gap-3 sm:px-4 lg:h-16 lg:gap-7 lg:px-7">
      <div className="flex shrink-0 items-center gap-2">
        <Monograma className="size-6" />
        <span className="hidden text-lg font-extrabold tracking-[-0.045em] sm:inline">OBJECT</span>
        <span className="sr-only sm:hidden">OBJECT</span>
      </div>
      {/* En móvil el nombre del modelo cede su sitio a la llamada principal. */}
      <h1 className="sr-only min-w-0 truncate font-serif text-xl sm:not-sr-only lg:text-titulo">{modelName}</h1>
      {own && (
        <button
          type="button"
          onClick={() => editModelStore.getState().show()}
          className="hidden shrink-0 rounded-pieza px-2 py-1 text-etiqueta text-tinta-suave underline underline-offset-4 hover:text-tinta sm:block"
        >
          {t.editModel.button}
        </button>
      )}
      {own && (
        <button
          type="button"
          onClick={() => {
            returnToDemo()
            noticeStore.getState().show('volverDemo')
          }}
          className="hidden shrink-0 rounded-pieza px-2 py-1 text-etiqueta text-tinta-suave underline underline-offset-4 hover:text-tinta sm:block"
        >
          {t.importModel.backToDemo}
        </button>
      )}

      <nav aria-label={t.history.label} className="ml-auto flex items-center lg:gap-2">
        <HistoryButton label={t.history.undo} icon={<IconUndo />} disabled={!canUndo} onClick={undo} />
        <HistoryButton label={t.history.redo} icon={<IconRedo />} disabled={!canRedo} onClick={redo} />
        <HistoryButton label={t.history.reset} icon={<IconReset />} onClick={reset} />
      </nav>
      <div className="flex items-center sm:border-l sm:border-linea sm:pl-2 lg:gap-2 lg:pl-5">
        <HistoryButton label={t.designs.open} icon={<IconDesigns />} onClick={() => setDesignsOpen(true)} />
        <HistoryButton label={t.share.button} icon={<IconShare />} onClick={() => void share()} />
      </div>
      <button
        type="button"
        onClick={() => setQuoteOpen(true)}
        className="shrink-0 rounded-pieza bg-cobalto px-2 py-1.5 text-etiqueta min-[360px]:px-3 text-papel hover:bg-cobalto/90 lg:px-4"
      >
        {t.quote.cta}
      </button>
      <DesignsDialog open={designsOpen} onClose={() => setDesignsOpen(false)} />
      <Suspense fallback={null}>
        {quoteMounted && <QuoteDialog open={quoteOpen} onClose={() => setQuoteOpen(false)} />}
      </Suspense>
      {accountsEnabled && (
        <button
          type="button"
          onClick={() => accountDialogStore.getState().show()}
          aria-label={t.designs.account}
          title={signedIn && email ? email : undefined}
          className={`hidden shrink-0 rounded-pieza p-1.5 sm:block ${signedIn ? 'text-cobalto' : 'text-tinta-suave'} hover:text-tinta`}
        >
          <IconAccount />
        </button>
      )}
      <LocaleSwitch />
    </header>
  )
}
