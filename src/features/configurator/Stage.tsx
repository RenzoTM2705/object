import { useFileDrop } from '@/features/import/useFileDrop'
import { lazy, Suspense, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useLocalized, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { anchorBus } from '@/features/viewer/anchorBus'
import { orbitBus, type OrbitNudge } from '@/features/viewer/orbitBus'
import { ViewerBoundary } from '@/features/viewer/ViewerBoundary'
import { findPart } from './catalog'
import { Poster } from './Poster'
import { PartEditorBody } from './PartEditor'
import { IconClose } from './icons'
import { AutoFrameToggle, CompareBadge, CompareControls, ViewBar } from './StageControls'

// three.js va en un fragmento aparte: la interfaz se pinta sin esperarlo.
const loadViewer = () => import('@/features/viewer/Viewer')
const Viewer = lazy(() => loadViewer().then((m) => ({ default: m.Viewer })))
const ViewerProgress = lazy(() => loadViewer().then((m) => ({ default: m.ViewerProgress })))

/**
 * Escenario: visor 3D y editor flotante unido a la pieza por una línea de
 * cota que sigue a la pieza al girar la cámara.
 */
/** Teclas del visor: 15° de giro horizontal, 10° vertical, 15 % de zoom. */
const ORBIT_KEYS: Record<string, OrbitNudge> = {
  ArrowLeft: { azimuth: -Math.PI / 12 },
  ArrowRight: { azimuth: Math.PI / 12 },
  ArrowUp: { polar: Math.PI / 18 },
  ArrowDown: { polar: -Math.PI / 18 },
  '+': { zoom: 0.85 },
  '=': { zoom: 0.85 },
  '-': { zoom: 1 / 0.85 },
}

function onViewerKey(e: ReactKeyboardEvent) {
  const nudge = ORBIT_KEYS[e.key]
  if (!nudge || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  orbitBus.nudge(nudge)
}

export function Stage() {
  const t = useMessages()
  const modelName = useConfigurator((s) => s.product.name)
  const own = useConfigurator((s) => s.product.origin === 'importado')
  const L = useLocalized()
  const product = useConfigurator((s) => s.product)
  const selectedId = useConfigurator((s) => s.selectedPartId)
  const { selectPart } = configuratorStore.getState()
  const selected = findPart(product, selectedId)

  const stageRef = useRef<HTMLDivElement>(null)
  const drop = useFileDrop()
  const editorRef = useRef<HTMLElement>(null)
  const lineRef = useRef<SVGPolylineElement>(null)
  const ringRef = useRef<SVGCircleElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // La cota se dibuja fuera de React: la escena publica el anclaje en cada fotograma.
  useEffect(() => {
    if (!selected) return
    const draw = (anchor: Parameters<Parameters<typeof anchorBus.subscribe>[0]>[0]) => {
      const stage = stageRef.current?.getBoundingClientRect()
      const editor = editorRef.current?.getBoundingClientRect()
      const svg = svgRef.current
      if (!svg) return
      if (!anchor || !stage || !editor || editor.width === 0 || anchor.partId !== selected.id) {
        svg.style.visibility = 'hidden'
        return
      }
      const x2 = editor.left - stage.left
      const y2 = editor.top - stage.top + 28
      const elbow = Math.max(anchor.x + 24, x2 - 120)
      lineRef.current?.setAttribute('points', `${anchor.x},${anchor.y} ${elbow},${y2} ${x2},${y2}`)
      ringRef.current?.setAttribute('cx', String(anchor.x))
      ringRef.current?.setAttribute('cy', String(anchor.y))
      svg.style.visibility = 'visible'
    }
    return anchorBus.subscribe(draw)
  }, [selected])

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && selectPart(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, selectPart])

  return (
    <div ref={stageRef} {...drop.props} className="relative min-h-0 flex-1 overflow-hidden">
      <ViewerBoundary
        fallback={
          <Poster>
            <p className="max-w-sm text-center text-etiqueta text-tinta-suave">{t.stage.fallback}</p>
          </Poster>
        }
      >
        <Suspense
          fallback={
            <Poster>
              <output className="text-etiqueta text-tinta-suave">{own ? t.stage.loadingOwn : t.stage.loading}</output>
            </Poster>
          }
        >
          {/* Lienzo 3D con manejo propio de flechas y +/−: role=application deja pasar esas teclas al lector de pantalla. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
          <div tabIndex={0} role="application"
            aria-label={t.stage.canvas(modelName, own)}
            onKeyDown={onViewerKey}
            className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-cobalto lg:right-[20rem] xl:right-[22rem]"
          >
            <Viewer />
          </div>
          <ViewerProgress />
          {/* Controles del visor: solo con 3D disponible. */}
          <div className="pointer-events-none absolute inset-0 lg:right-[20rem] xl:right-[22rem]">
            <div className="pointer-events-auto absolute inset-x-3 top-2 flex items-center justify-between gap-2 lg:inset-x-auto lg:top-5 lg:right-5">
              <div className="lg:hidden">
                <CompareControls />
              </div>
              <AutoFrameToggle />
            </div>
            <div className="absolute top-14 left-1/2 -translate-x-1/2 lg:top-6">
              <CompareBadge />
            </div>
            <div className="pointer-events-auto absolute inset-x-0 bottom-2 flex justify-center px-2 lg:bottom-5">
              <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-pieza bg-mesa/90 px-1 [scrollbar-width:none]">
                <ViewBar />
                <span aria-hidden="true" className="mx-1 hidden h-5 w-px shrink-0 bg-linea lg:block" />
                <div className="hidden lg:block">
                  <CompareControls />
                </div>
              </div>
            </div>
          </div>
        </Suspense>
      </ViewerBoundary>

      {selected && (
        <svg ref={svgRef} aria-hidden="true" className="pointer-events-none invisible absolute inset-0 hidden size-full lg:block">
          <polyline key={selected.id} ref={lineRef} fill="none" stroke="var(--color-cobalto)" strokeWidth="1.25" pathLength={1} className="cota" />
          <circle ref={ringRef} r="9" fill="none" stroke="var(--color-cobalto)" strokeDasharray="2 2.5" />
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
        <p className="pointer-events-none absolute top-6 left-8 hidden max-w-[11rem] text-etiqueta text-tinta-suave lg:block xl:max-w-xs">
          {own ? t.editor.emptyOwn : t.editor.empty}
        </p>
      )}

      <p className="pointer-events-none absolute right-6 bottom-6 hidden max-w-[16rem] text-right text-etiqueta text-tinta-tenue lg:block">
        <span className="pointer-coarse:hidden">{t.stage.hint}</span>
        <span className="hidden pointer-coarse:inline">{t.stage.hintTouch}</span>
      </p>

      {drop.dragging && (
        <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-pieza border-2 border-dashed border-cobalto bg-papel/80">
          <p className="font-serif text-titulo">{t.importModel.drop}</p>
        </div>
      )}
    </div>
  )
}
