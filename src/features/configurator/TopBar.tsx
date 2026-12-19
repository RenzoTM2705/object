import { useState, type ReactNode } from 'react'
import { DesignsDialog } from '@/features/designs/DesignsDialog'
import { QuoteDialog } from '@/features/export/QuoteDialog'
import { shareCurrentDesign } from '@/features/designs/share'
import { returnToDemo } from '@/store/activeModel'
import { editModelStore } from '@/features/import/editModelStore'
import { noticeStore } from '@/store/notice'
import { LocaleSwitch } from '@/app/LocaleSwitch'
import { Monograma } from '@/components/Monograma'
import { useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { IconDesigns, IconRedo, IconReset, IconShare, IconUndo } from './icons'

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
  const [designsOpen, setDesignsOpen] = useState(false)
  const [quoteOpen, setQuoteOpen] = useState(false)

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
        <HistoryButton label={t.share.button} icon={<IconShare />} onClick={() => (own ? noticeStore.getState().show('compartirPropio') : void shareCurrentDesign(t.share.title(modelName)))} />
      </div>
      <button
        type="button"
        onClick={() => setQuoteOpen(true)}
        className="shrink-0 rounded-pieza bg-cobalto px-2 py-1.5 text-etiqueta min-[360px]:px-3 text-papel hover:bg-cobalto/90 lg:px-4"
      >
        {t.quote.cta}
      </button>
      <DesignsDialog open={designsOpen} onClose={() => setDesignsOpen(false)} />
      <QuoteDialog open={quoteOpen} onClose={() => setQuoteOpen(false)} />
      <LocaleSwitch />
    </header>
  )
}
