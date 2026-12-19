import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react'
import { currentShareUrl } from '@/app/persistence'
import { summarizeDesign, type DesignSummary } from '@/domain/configuration/summary'
import { QUOTE_LIMITS, validateQuote, type QuoteField, type QuoteInput, type QuoteRequest, type QuoteResult } from '@/domain/quote/quote'
import { Credits } from '@/components/Credits'
import { IconClose } from '@/features/configurator/icons'
import { captureBus } from '@/features/viewer/captureBus'
import { modelBus } from '@/features/viewer/modelBus'
import { useLocaleStore, useMessages } from '@/i18n/locale'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { noticeStore } from '@/store/notice'
import { EXPORT_SIZES, composeExport, downloadBlob, downloadCanvas, exportFileName, loadExportFonts, type ExportFormat } from './compose'

const FORMATS: readonly ExportFormat[] = ['cuadrado', 'horizontal', 'ficha']
const EMPTY: QuoteInput = { name: '', email: '', kind: 'particular', company: '', quantity: '1', comment: '' }
const FIELD_ORDER: readonly QuoteField[] = ['name', 'email', 'company', 'quantity', 'comment']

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
        <h4 className="mb-1 text-etiqueta text-tinta-tenue">{t.quote.accessories}</h4>
        <p className="text-etiqueta">{summary.accessories.length ? summary.accessories.join(', ') : t.quote.noAccessories}</p>
      </div>
    </div>
  )
}

function ExportButtons({ summary }: { summary: DesignSummary }) {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const ready = useSyncExternalStore(captureBus.subscribe, captureBus.ready)
  const [busy, setBusy] = useState<ExportFormat | null>(null)

  if (!ready) return <p className="text-etiqueta text-tinta-suave">{t.quote.exportUnavailable}</p>

  const run = async (format: ExportFormat) => {
    setBusy(format)
    try {
      await loadExportFonts()
      const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date())
      const canvas = composeExport(format, summary, (w, h) => captureBus.capture(w, h), {
        date: t.quote.sheetDate(date),
        accessories: t.quote.accessories,
        noAccessories: t.quote.noAccessories,
        link: t.quote.sheetLink(currentShareUrl()),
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
              <span>{busy === format ? t.quote.exporting : t.quote.formats[format]}</span>
              <span className="text-etiqueta text-tinta-tenue">
                {t.quote.formatHint[format]}, {width}×{height}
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

  if (!viewer) return <p className="text-etiqueta text-tinta-suave">{t.quote.exportUnavailable}</p>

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
        <span>{busy ? t.quote.exporting : loaded !== productId ? t.quote.modelLoading : t.quote.modelButton}</span>
        <span className="text-etiqueta text-tinta-tenue">{t.quote.modelHint}</span>
      </button>
      <p className="text-etiqueta text-tinta-suave">{t.quote.modelNote}</p>
    </div>
  )
}

function Field(props: {
  label: string
  error?: string
  children: (attrs: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-etiqueta text-tinta-tenue">
        {props.label}
      </label>
      {props.children({ id, 'aria-invalid': Boolean(props.error), 'aria-describedby': props.error ? errorId : undefined })}
      {props.error && (
        <p id={errorId} className="text-etiqueta text-error">
          {props.error}
        </p>
      )}
    </div>
  )
}

const inputClass =
  'w-full rounded-pieza border-[1.5px] border-control bg-transparent px-3 py-2 focus-visible:border-cobalto focus-visible:outline-none aria-invalid:border-error'

function QuoteForm({ onDone }: { onDone: (quote: QuoteRequest) => void }) {
  const t = useMessages()
  const [input, setInput] = useState<QuoteInput>(EMPTY)
  const [errors, setErrors] = useState<Extract<QuoteResult, { ok: false }>['errors']>({})
  const formRef = useRef<HTMLFormElement>(null)
  const set = (field: QuoteField) => (e: { target: { value: string } }) => setInput((v) => ({ ...v, [field]: e.target.value }))
  const message = (field: QuoteField) => {
    const code = errors[field]
    return code ? t.quote.errors[code] : undefined
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const result = validateQuote(input)
    if (result.ok) {
      setErrors({})
      onDone(result.quote)
      return
    }
    setErrors(result.errors)
    // El foco va al primer campo con error para corregirlo de inmediato.
    const first = FIELD_ORDER.find((f) => result.errors[f])
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-3">
      <p className="text-etiqueta text-tinta-suave">{t.quote.demoNote}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.quote.name} error={message('name')}>
          {(a) => <input {...a} name="name" value={input.name} onChange={set('name')} maxLength={QUOTE_LIMITS.name} autoComplete="name" className={inputClass} />}
        </Field>
        <Field label={t.quote.email} error={message('email')}>
          {(a) => <input {...a} name="email" type="email" value={input.email} onChange={set('email')} maxLength={254} autoComplete="email" className={inputClass} />}
        </Field>
      </div>

      <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <legend className="mb-1 text-etiqueta text-tinta-tenue">{t.quote.kind}</legend>
        {(['particular', 'empresa'] as const).map((kind) => (
          <label key={kind} className="flex items-center gap-2">
            <input type="radio" name="kind" value={kind} checked={input.kind === kind} onChange={set('kind')} className="accent-cobalto" />
            {t.quote[kind]}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        {input.kind === 'empresa' ? (
          <Field label={t.quote.company} error={message('company')}>
            {(a) => (
              <input {...a} name="company" value={input.company} onChange={set('company')} maxLength={QUOTE_LIMITS.company} autoComplete="organization" className={inputClass} />
            )}
          </Field>
        ) : (
          <span className="hidden sm:block" />
        )}
        <Field label={t.quote.quantity} error={message('quantity')}>
          {(a) => <input {...a} name="quantity" inputMode="numeric" value={input.quantity} onChange={set('quantity')} maxLength={5} className={inputClass} />}
        </Field>
      </div>

      <Field label={t.quote.comment} error={message('comment')}>
        {(a) => <textarea {...a} name="comment" rows={3} value={input.comment} onChange={set('comment')} maxLength={QUOTE_LIMITS.comment} className={`${inputClass} resize-y`} />}
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="rounded-pieza bg-cobalto px-4 py-2 text-papel hover:bg-cobalto/90">
          {t.quote.submit}
        </button>
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="text-etiqueta text-error">
            {t.quote.fixErrors}
          </p>
        )}
      </div>
    </form>
  )
}

function QuoteDone({ quote, summary, onAgain }: { quote: QuoteRequest; summary: DesignSummary; onAgain: () => void }) {
  const t = useMessages()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])
  return (
    <div className="flex flex-col gap-3">
      <h4 ref={headingRef} tabIndex={-1} className="font-semibold text-cobalto focus:outline-none">
        {t.quote.doneTitle}
      </h4>
      <p className="text-tinta-suave">{t.quote.doneText}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-etiqueta">
        <dt className="text-tinta-tenue">{t.quote.name}</dt>
        <dd>{quote.company ? `${quote.name}, ${quote.company}` : quote.name}</dd>
        <dt className="text-tinta-tenue">{t.quote.email}</dt>
        <dd className="break-all">{quote.email}</dd>
        <dt className="text-tinta-tenue">{t.quote.summary}</dt>
        <dd>
          {summary.name ? `${summary.model}, ${summary.name}` : summary.model} · {t.quote.doneQuantity(quote.quantity)}
        </dd>
      </dl>
      <button type="button" onClick={onAgain} className="self-start rounded-pieza px-2 py-1 text-etiqueta text-tinta-suave underline underline-offset-4 hover:text-tinta">
        {t.quote.newRequest}
      </button>
    </div>
  )
}

/** Resumen del diseño, descarga de imágenes y solicitud de cotización de demostración. */
export function QuoteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useMessages()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const product = useConfigurator((s) => s.product)
  const configuration = useConfigurator((s) => s.configuration)
  const locale = useLocaleStore((s) => s.locale)
  const summary = summarizeDesign(product, configuration, locale)
  const [sent, setSent] = useState<QuoteRequest | null>(null)
  // Cambia al abrir de nuevo para empezar con el formulario vacío.
  const [formKey, setFormKey] = useState(0)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setSent(null)
      setFormKey((k) => k + 1)
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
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
              {t.quote.title}
            </h2>
            <p className="mt-0.5 truncate text-etiqueta text-tinta-tenue">
              {summary.name ? `${summary.model}, ${summary.name}` : `${summary.model}, ${summary.product.toLowerCase()}`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.quote.close} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto">
          <Section title={t.quote.summary}>
            <SummaryList summary={summary} />
          </Section>
          <Section title={t.quote.exportTitle}>
            <ExportButtons summary={summary} />
          </Section>
          <Section title={t.quote.modelTitle}>
            <ModelExport summary={summary} />
          </Section>
          <Section title={t.quote.requestTitle}>
            {sent ? (
              <QuoteDone quote={sent} summary={summary} onAgain={() => setSent(null)} />
            ) : (
              <QuoteForm key={formKey} onDone={setSent} />
            )}
          </Section>
          <Credits className="border-t border-linea px-5 py-3" />
        </div>
      </div>
    </dialog>
  )
}
