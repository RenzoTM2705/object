import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { currentShareUrl } from '@/app/persistence'
import { summarizeDesign, type DesignSummary } from '@/domain/configuration/summary'
import { Credits } from '@/components/Credits'
import { IconClose } from '@/features/configurator/icons'
import { captureBus } from '@/features/viewer/captureBus'
import { modelBus } from '@/features/viewer/modelBus'
import { useLocaleStore, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { noticeStore } from '@/store/notice'
import { EXPORT_SIZES, composeExport, downloadBlob, downloadCanvas, exportFileName, loadExportFonts, type ExportFormat } from './compose'

const FORMATS: readonly ExportFormat[] = ['cuadrado', 'horizontal', 'ficha']

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="border-t border-linea px-5 py-4">
      <h3 id={id} className="mb-3 font-serif text-xl">
        {title}
      </h3>
      {children}
    </section>
  )
}

function SummaryList({ summary }: { summary: DesignSummary }) {
  const t = useMessages()
  return (
    <div className="gap-x-6 sm:columns-2">
      {summary.groups.map((group) => (
        <div key={group.id} className="mb-3 break-inside-avoid">
          <h4 className="mb-1 text-etiqueta text-tinta-tenue">{group.label}</h4>
          <ul className="flex flex-col gap-1">
            {group.rows.map((row) => (
              <li key={row.partId} className="flex items-center gap-2 text-etiqueta">
                <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: row.hex }} />
                <span className="min-w-0">
                  {row.part}
                  <span className="text-tinta-suave">
                    {' '}
                    · {row.material}, {row.colorName.toLowerCase()}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="break-inside-avoid">
        <h4 className="mb-1 text-etiqueta text-tinta-tenue">{t.exportDesign.accessories}</h4>
        <p className="text-etiqueta">{summary.accessories.length ? summary.accessories.join(', ') : t.exportDesign.noAccessories}</p>
      </div>
    </div>
  )
}

function ExportButtons({ summary }: { summary: DesignSummary }) {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const ready = useSyncExternalStore(captureBus.subscribe, captureBus.ready)
  const [busy, setBusy] = useState<ExportFormat | null>(null)

  if (!ready) return <p className="text-etiqueta text-tinta-suave">{t.exportDesign.exportUnavailable}</p>

  const run = async (format: ExportFormat) => {
    setBusy(format)
    try {
      await loadExportFonts()
      const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date())
      const canvas = composeExport(format, summary, (w, h) => captureBus.capture(w, h), {
        date: t.exportDesign.sheetDate(date),
        accessories: t.exportDesign.accessories,
        noAccessories: t.exportDesign.noAccessories,
        link: t.exportDesign.sheetLink(currentShareUrl()),
      })
      await downloadCanvas(canvas, exportFileName(summary, format))
    } catch {
      noticeStore.getState().show('exportacionFallida')
    } finally {
      setBusy(null)
    }
  }

  return (
    <ul className="grid gap-2 sm:grid-cols-3">
      {FORMATS.map((format) => {
        const { width, height } = EXPORT_SIZES[format]
        return (
          <li key={format}>
            <button
              type="button"
              onClick={() => void run(format)}
              disabled={busy !== null}
              aria-busy={busy === format}
              className="flex w-full flex-col items-start rounded-pieza border-[1.5px] border-control px-3 py-2 text-left hover:border-tinta disabled:opacity-60"
            >
              <span>{busy === format ? t.exportDesign.exporting : t.exportDesign.formats[format]}</span>
              <span className="text-etiqueta text-tinta-tenue">
                {t.exportDesign.formatHint[format]}, {width}×{height}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Descarga el diseño como GLB editable; el exportador se carga al pedirlo. */
function ModelExport({ summary }: { summary: DesignSummary }) {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const productId = useConfigurator((s) => s.product.id)
  const loaded = useSyncExternalStore(modelBus.subscribe, modelBus.loadedProduct)
  const viewer = useSyncExternalStore(captureBus.subscribe, captureBus.ready)
  const [busy, setBusy] = useState(false)

  if (!viewer) return <p className="text-etiqueta text-tinta-suave">{t.exportDesign.exportUnavailable}</p>

  const run = async () => {
    const model = modelBus.get(productId)
    if (!model) return
    setBusy(true)
    try {
      const { exportDesignGlb } = await import('./glb')
      const { product, configuration } = configuratorStore.getState()
      const { buffer } = await exportDesignGlb(model, product, configuration, locale)
      downloadBlob(new Blob([buffer], { type: 'model/gltf-binary' }), exportFileName(summary, 'modelo-3d', 'glb'))
    } catch {
      noticeStore.getState().show('modeloFallido')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
      <button
        type="button"
        onClick={() => void run()}
        disabled={busy || loaded !== productId}
        aria-busy={busy}
        className="flex shrink-0 flex-col items-start rounded-pieza border-[1.5px] border-control px-3 py-2 text-left hover:border-tinta disabled:opacity-60 sm:w-[calc((100%-1rem)/3)]"
      >
        <span>{busy ? t.exportDesign.exporting : loaded !== productId ? t.exportDesign.modelLoading : t.exportDesign.modelButton}</span>
        <span className="text-etiqueta text-tinta-tenue">{t.exportDesign.modelHint}</span>
      </button>
      <p className="text-etiqueta text-tinta-suave">{t.exportDesign.modelNote}</p>
    </div>
  )
}

/** Resumen del diseño y descarga de imágenes y del modelo 3D: una muestra, sin cotización. */
export function ExportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useMessages()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const product = useConfigurator((s) => s.product)
  const configuration = useConfigurator((s) => s.configuration)
  const locale = useLocaleStore((s) => s.locale)
  const summary = summarizeDesign(product, configuration, locale)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[min(48rem,92dvh)] w-[min(40rem,calc(100%-2rem))] rounded-pieza border border-linea bg-papel p-0 text-tinta backdrop:bg-tinta/35"
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="font-serif text-titulo">
              {t.exportDesign.title}
            </h2>
            <p className="mt-0.5 truncate text-etiqueta text-tinta-tenue">
              {summary.name ? `${summary.model}, ${summary.name}` : `${summary.model}, ${summary.product.toLowerCase()}`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.exportDesign.close} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto">
          <Section title={t.exportDesign.summary}>
            <SummaryList summary={summary} />
          </Section>
          <Section title={t.exportDesign.exportTitle}>
            <ExportButtons summary={summary} />
          </Section>
          <Section title={t.exportDesign.modelTitle}>
            <ModelExport summary={summary} />
          </Section>
          <Credits className="border-t border-linea px-5 py-3" />
        </div>
      </div>
    </dialog>
  )
}
