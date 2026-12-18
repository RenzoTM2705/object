import { useEffect, useRef } from 'react'
import { useLocalized, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { findPart } from './catalog'
import { PartEditorBody } from './PartEditor'

/** Cajón inferior en móvil y tablet: pestañas de piezas y muestrario. */
export function MobileDrawer() {
  const t = useMessages()
  const L = useLocalized()
  const product = useConfigurator((s) => s.product)
  const selectedId = useConfigurator((s) => s.selectedPartId)
  const { selectPart } = configuratorStore.getState()
  const selected = findPart(product, selectedId)
  const tabsRef = useRef<HTMLDivElement>(null)

  // Mantiene visible la pestaña activa al elegir la pieza desde la zapatilla.
  useEffect(() => {
    tabsRef.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [selectedId])

  return (
    <section aria-label={t.panel.label} className="flex max-h-[55%] shrink-0 flex-col border-t border-linea bg-papel lg:hidden">
      <div ref={tabsRef} className="flex shrink-0 gap-1 overflow-x-auto bg-mesa px-3 pt-2 [scrollbar-width:none]">
        {product.parts.map((part) => {
          const active = part.id === selectedId
          return (
            <button
              key={part.id}
              type="button"
              aria-pressed={active}
              onClick={() => selectPart(part.id)}
              className={[
                'shrink-0 rounded-t-[6px] px-3.5 py-2.5 text-etiqueta whitespace-nowrap',
                active ? 'bg-papel text-tinta' : 'text-tinta-suave',
              ].join(' ')}
            >
              {L(part.label)}
            </button>
          )
        })}
      </div>
      <div className="min-h-0 overflow-y-auto px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {selected ? (
          <>
            <h2 className="mb-3 font-serif text-xl">
              {L(selected.label)}
              <span className="ml-2 font-sans text-etiqueta text-tinta-tenue">{L(selected.description)}</span>
            </h2>
            <PartEditorBody part={selected} />
          </>
        ) : (
          <p className="text-etiqueta text-tinta-suave">{t.editor.empty}</p>
        )}
      </div>
    </section>
  )
}
