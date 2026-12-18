import type { ReactNode } from 'react'
import { LocaleSwitch } from '@/app/LocaleSwitch'
import { Monograma } from '@/components/Monograma'
import { useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { IconRedo, IconReset, IconUndo } from './icons'

function HistoryButton(props: { label: string; icon: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props.label}
      className="flex items-center gap-1.5 rounded-pieza px-2 py-1.5 text-tinta-suave hover:text-tinta disabled:text-tinta-tenue/60 disabled:hover:text-tinta-tenue/60"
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
  const canUndo = useConfigurator((s) => s.past.length > 0)
  const canRedo = useConfigurator((s) => s.future.length > 0)
  const { undo, redo, reset } = configuratorStore.getState()

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-linea px-4 lg:h-16 lg:gap-7 lg:px-7">
      <div className="flex items-center gap-2">
        <Monograma className="size-6" />
        <span className="hidden text-lg font-extrabold tracking-[-0.045em] sm:inline">OBJECT</span>
        <span className="sr-only sm:hidden">OBJECT</span>
      </div>
      <h1 className="font-serif text-xl lg:text-titulo">{modelName}</h1>

      <nav aria-label={t.history.label} className="ml-auto flex items-center gap-0.5 lg:gap-2">
        <HistoryButton label={t.history.undo} icon={<IconUndo />} disabled={!canUndo} onClick={undo} />
        <HistoryButton label={t.history.redo} icon={<IconRedo />} disabled={!canRedo} onClick={redo} />
        <HistoryButton label={t.history.reset} icon={<IconReset />} onClick={reset} />
      </nav>
      <LocaleSwitch />
    </header>
  )
}
