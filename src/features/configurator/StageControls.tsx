import { useId, type KeyboardEvent } from 'react'
import { useLocalized, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { useView, viewStore } from '@/store/view'
import { IconCompare, IconPin } from './icons'
import { SwitchTrack } from './SwitchTrack'

const chip =
  'shrink-0 rounded-pieza px-2.5 py-1.5 text-etiqueta whitespace-nowrap text-tinta-suave hover:text-tinta focus-visible:outline-2 focus-visible:outline-cobalto'

/** Vistas predefinidas de cámara. */
export function ViewBar() {
  const t = useMessages()
  const L = useLocalized()
  const views = useConfigurator((s) => s.product.views)
  return (
    <fieldset className="flex shrink-0 items-center gap-0.5">
      <legend className="sr-only">{t.stage.views}</legend>
      {views.map((view) => (
        <button key={view.id} type="button" className={chip} onClick={() => viewStore.getState().goToView(view.id)}>
          {L(view.label)}
        </button>
      ))}
    </fieldset>
  )
}

/**
 * Comparación antes/después: mientras se mantiene pulsado, el visor muestra
 * la referencia (el diseño original o la combinación fijada).
 */
export function CompareControls() {
  const t = useMessages()
  const comparing = useView((s) => s.comparing)
  const pinned = useView((s) => s.reference !== null)
  const hintId = useId()
  const { setComparing, pinReference } = viewStore.getState()
  const target = pinned ? t.stage.reference : t.stage.original

  const onKey = (on: boolean) => (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) setComparing(on)
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        aria-pressed={comparing}
        aria-describedby={hintId}
        className={[chip, 'flex items-center gap-1.5 select-none touch-none', comparing ? 'text-cobalto hover:text-cobalto' : ''].join(' ')}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setComparing(true)
        }}
        onPointerUp={() => setComparing(false)}
        onPointerCancel={() => setComparing(false)}
        onLostPointerCapture={() => setComparing(false)}
        onKeyDown={onKey(true)}
        onKeyUp={onKey(false)}
        onBlur={() => setComparing(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <IconCompare />
        {t.stage.compare}
      </button>
      <span id={hintId} className="sr-only">
        {t.stage.compareHint(target)}
      </span>
      <button
        type="button"
        aria-pressed={pinned}
        aria-label={t.stage.pin}
        title={pinned ? t.stage.unpin : t.stage.pin}
        className={[chip, 'px-1.5', pinned ? 'text-cobalto hover:text-cobalto' : ''].join(' ')}
        onClick={() => pinReference(pinned ? null : configuratorStore.getState().configuration)}
      >
        <IconPin />
      </button>
    </div>
  )
}

/** Aviso visible mientras se compara. */
export function CompareBadge() {
  const t = useMessages()
  const comparing = useView((s) => s.comparing)
  const pinned = useView((s) => s.reference !== null)
  if (!comparing) return null
  return (
    <output className="pointer-events-none rounded-pieza border border-dashed border-cobalto bg-papel px-3 py-1 text-etiqueta text-cobalto">
      {pinned ? t.stage.showingReference : t.stage.showingOriginal}
    </output>
  )
}

/** Interruptor del encuadre automático. */
export function AutoFrameToggle() {
  const t = useMessages()
  const on = useView((s) => s.autoFrame)
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-pieza px-1 py-1 text-etiqueta whitespace-nowrap text-tinta-suave has-focus-visible:outline-2 has-focus-visible:outline-cobalto">
      <input
        type="checkbox"
        role="switch"
        aria-checked={on}
        aria-label={t.stage.autoFrame}
        className="peer sr-only"
        checked={on}
        onChange={() => viewStore.getState().setAutoFrame(!on)}
      />
      <SwitchTrack on={on} />
      {t.stage.autoFrame}
    </label>
  )
}
