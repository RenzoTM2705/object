import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocalized, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { findPart } from './catalog'
import { PROVISIONAL_ANCHORS } from './anchors'
import { PartEditorBody } from './PartEditor'
import { IconClose } from './icons'

interface Leader {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}

/**
 * Escenario: producto, marcas de pieza y editor flotante unido a la pieza
 * por una línea de cota. La imagen es provisional hasta la Fase 3.
 */
export function Stage() {
  const t = useMessages()
  const L = useLocalized()
  const product = useConfigurator((s) => s.product)
  const selectedId = useConfigurator((s) => s.selectedPartId)
  const hoveredId = useConfigurator((s) => s.hoveredPartId)
  const { selectPart, hoverPart } = configuratorStore.getState()
  const selected = findPart(product, selectedId)

  const stageRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLElement>(null)
  const [leader, setLeader] = useState<Leader | null>(null)

  const measure = useCallback(() => {
    const stage = stageRef.current?.getBoundingClientRect()
    const image = imageRef.current?.getBoundingClientRect()
    const editor = editorRef.current?.getBoundingClientRect()
    const anchor = selectedId ? PROVISIONAL_ANCHORS[selectedId] : undefined
    if (!stage || !image || !editor || !anchor || editor.width === 0) return setLeader(null)
    setLeader({
      x1: image.left - stage.left + (anchor.x / 100) * image.width,
      y1: image.top - stage.top + (anchor.y / 100) * image.height,
      x2: editor.left - stage.left,
      y2: editor.top - stage.top + 28,
    })
  }, [selectedId])

  useLayoutEffect(measure, [measure])
  useEffect(() => {
    const observer = new ResizeObserver(measure)
    if (stageRef.current) observer.observe(stageRef.current)
    if (editorRef.current) observer.observe(editorRef.current)
    return () => observer.disconnect()
  }, [measure, selected])

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && selectPart(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, selectPart])

  // Codo de la línea de cota: diagonal desde la pieza y tramo horizontal hasta el editor.
  const elbow = leader ? Math.max(leader.x1 + 24, leader.x2 - 120) : 0

  return (
    <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
      <div className="absolute inset-0 flex items-center px-4 lg:pr-[22rem] lg:pl-10 xl:pr-[24rem]">
        <div ref={imageRef} className="relative mx-auto aspect-[8/5] w-full max-w-[56rem]">
          <img
            src="/provisional/zapatilla.webp"
            alt={t.stage.alt(product.name)}
            className="size-full object-contain drop-shadow-[0_28px_26px_rgb(30_35_40/0.18)]"
            draggable={false}
          />
          {product.parts.map((part) => {
            const anchor = PROVISIONAL_ANCHORS[part.id]
            if (!anchor) return null
            const active = part.id === selectedId
            const hot = part.id === hoveredId
            return (
              <button
                key={part.id}
                type="button"
                tabIndex={-1}
                aria-label={t.stage.hotspot(L(part.label))}
                onClick={() => selectPart(active ? null : part.id)}
                onMouseEnter={() => hoverPart(part.id)}
                onMouseLeave={() => hoverPart(null)}
                className="absolute grid size-7 -translate-1/2 place-items-center"
                style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
              >
                <span
                  className={[
                    'block rounded-full border-[1.5px] transition-all',
                    active
                      ? 'size-2.5 border-cobalto bg-cobalto'
                      : hot
                        ? 'size-3 border-cobalto bg-papel'
                        : 'size-2 border-tinta/40 bg-papel/80',
                  ].join(' ')}
                />
              </button>
            )
          })}
        </div>
      </div>

      {leader && selected && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden size-full lg:block">
          <polyline
            key={selected.id}
            points={`${leader.x1},${leader.y1} ${elbow},${leader.y2} ${leader.x2},${leader.y2}`}
            fill="none"
            stroke="var(--color-cobalto)"
            strokeWidth="1.25"
            pathLength={1}
            className="cota"
          />
          <circle cx={leader.x1} cy={leader.y1} r="9" fill="none" stroke="var(--color-cobalto)" strokeDasharray="2 2.5" />
        </svg>
      )}

      {selected ? (
        <section
          ref={editorRef}
          aria-labelledby="editor-titulo"
          className="absolute top-8 right-6 hidden max-h-[calc(100%-4rem)] w-80 overflow-y-auto rounded-pieza border border-cobalto bg-papel p-5 lg:block xl:right-8 xl:w-[21rem]"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 id="editor-titulo" className="font-serif text-titulo">
                {L(selected.label)}
              </h2>
              <p className="mt-0.5 text-etiqueta text-tinta-tenue">{L(selected.description)}</p>
            </div>
            <button
              type="button"
              onClick={() => selectPart(null)}
              aria-label={t.editor.close}
              className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta"
            >
              <IconClose />
            </button>
          </div>
          <PartEditorBody part={selected} />
        </section>
      ) : (
        <p className="absolute bottom-6 left-10 hidden max-w-xs text-etiqueta text-tinta-suave lg:block">
          {t.editor.empty}
        </p>
      )}

      <p className="absolute right-6 bottom-6 hidden max-w-[16rem] text-right text-etiqueta text-tinta-tenue lg:block">
        {t.stage.provisional}
      </p>
    </div>
  )
}
