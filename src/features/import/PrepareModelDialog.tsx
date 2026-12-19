import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { activateImport } from '@/store/activeModel'
import type { ModelFileProduct } from '@/domain/model-file/extras'
import { MAX_IMPORTED_PARTS, productFromModel, slugify, type ModelMesh } from '@/domain/product/fromModel'
import { IconClose } from '@/features/configurator/icons'
import { useMessages } from '@/i18n/locale'
import { noticeStore } from '@/store/notice'
import { importStore, useImport } from './importStore'
import type { ImportableModel } from './openModelFile'

const MAX_GROUPS = 20
const inputClass =
  'min-w-0 rounded-pieza border-[1.5px] border-control bg-transparent px-2 py-1 focus-visible:border-cobalto focus-visible:outline-none'

interface Row {
  readonly meshName: string
  readonly color: string
  label: string
  group: string
  editable: boolean
}

type Inspection = { status: 'loading' } | { status: 'error' } | { status: 'ready'; meshes: ModelMesh[] }

/** Definición final con los nombres, grupos y piezas editables elegidos. */
function buildModel(meshes: readonly ModelMesh[], rows: readonly Row[], name: string, fileName: string, fallbackGroup: string): ModelFileProduct {
  const base = productFromModel(meshes, fileName)
  const groups = new Map<string, string>()
  const parts = base.parts.flatMap((part, i) => {
    const row = rows[i]
    if (!row?.editable) return []
    const groupName = row.group.trim().slice(0, 40) || fallbackGroup
    let groupId = slugify(groupName, 'piezas')
    if (!groups.has(groupId) && groups.size >= MAX_GROUPS) groupId = [...groups.keys()][0] as string
    if (!groups.has(groupId)) groups.set(groupId, groupName)
    const label = row.label.trim().slice(0, 60) || part.label.es
    return [{ ...part, label: { es: label, en: label }, groupId }]
  })
  const modelName = name.trim().slice(0, 60) || base.name
  return {
    ...base,
    id: `propio-${slugify(modelName, 'modelo')}`.slice(0, 48),
    name: modelName,
    groups: [...groups].map(([id, label]) => ({ id, label: { es: label, en: label } })),
    parts,
  }
}

/** Paso «Preparar modelo»: nombrar, agrupar y elegir las piezas editables de un GLB propio. */
export function PrepareModelDialog() {
  const pending = useImport((s) => s.pending)
  const seq = useImport((s) => s.seq)
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (pending && !dialog.open) dialog.showModal()
    else if (!pending && dialog.open) dialog.close()
  }, [pending])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => importStore.getState().cancel()}
      className="m-auto max-h-[min(44rem,92dvh)] w-[min(40rem,calc(100%-2rem))] rounded-pieza border border-linea bg-papel p-0 text-tinta backdrop:bg-tinta/35"
    >
      {pending && <PrepareForm key={seq} pending={pending} titleId={titleId} />}
    </dialog>
  )
}

function PrepareForm({ pending, titleId }: { pending: ImportableModel; titleId: string }) {
  const t = useMessages()
  const nameId = useId()
  const [inspection, setInspection] = useState<Inspection>({ status: 'loading' })
  const [rows, setRows] = useState<Row[]>([])
  const [name, setName] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    void import('./inspectModel')
      .then(({ inspectModel }) => inspectModel(pending.buffer))
      .then((meshes) => {
        if (cancelled) return
        const base = productFromModel(meshes, pending.fileName)
        setName(base.name)
        setRows(meshes.map((m, i) => ({ meshName: m.name, color: m.color, label: base.parts[i]?.label.es ?? m.name, group: t.prepare.defaultGroup, editable: i < MAX_IMPORTED_PARTS })))
        setInspection({ status: 'ready', meshes })
      })
      .catch(() => !cancelled && setInspection({ status: 'error' }))
    return () => {
      cancelled = true
    }
    // El texto del grupo por defecto se toma al abrir; cambiar de idioma no reinicia el formulario.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = (i: number, patch: Partial<Row>) => setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (inspection.status !== 'ready') return
    if (!rows.some((r) => r.editable)) return setError(true)
    const model = buildModel(inspection.meshes, rows, name, pending.fileName, t.prepare.defaultGroup)
    activateImport(model, new Blob([pending.buffer], { type: 'model/gltf-binary' }))
    importStore.getState().cancel()
    noticeStore.getState().show('modeloImportado', model.name)
  }

  const groupNames = [...new Set(rows.map((r) => r.group.trim()).filter(Boolean))]
  const listId = `${titleId}-grupos`

  return (
      <form onSubmit={submit} className="flex max-h-[inherit] flex-col">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            <h2 id={titleId} className="font-serif text-titulo">
              {t.prepare.title}
            </h2>
            <p className="mt-0.5 truncate text-etiqueta text-tinta-tenue">
              {inspection.status === 'ready' ? t.prepare.summary(pending.fileName, inspection.meshes.length) : pending.fileName}
            </p>
          </div>
          <button type="button" onClick={() => importStore.getState().cancel()} aria-label={t.prepare.cancel} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>

        {inspection.status === 'loading' && <output className="px-5 py-6 text-etiqueta text-tinta-suave">{t.prepare.loading}</output>}
        {inspection.status === 'error' && <p className="px-5 py-6 text-etiqueta text-error">{t.prepare.error}</p>}

        {inspection.status === 'ready' && (
          <>
            <div className="flex flex-col gap-1 px-5 pt-4">
              <label htmlFor={nameId} className="text-etiqueta text-tinta-tenue">
                {t.prepare.nameLabel}
              </label>
              <input id={nameId} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoComplete="off" className={`${inputClass} py-2`} />
            </div>

            <p className="px-5 pt-4 text-etiqueta text-tinta-suave">
              {rows.length === 1 ? t.prepare.single : t.prepare.partsHint}
              {rows.length > MAX_IMPORTED_PARTS && ` ${t.prepare.tooMany(MAX_IMPORTED_PARTS)}`}
            </p>

            <div className="mt-3 min-h-0 overflow-y-auto border-y border-linea px-5">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 bg-papel text-etiqueta text-tinta-tenue">
                  <tr>
                    <th scope="col" className="py-2 pr-2 font-normal">{t.prepare.partColumn}</th>
                    <th scope="col" className="py-2 pr-2 font-normal">{t.prepare.groupColumn}</th>
                    <th scope="col" className="py-2 text-right font-normal">{t.prepare.editableColumn}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={row.meshName} className="border-t border-linea">
                      <td className="py-1.5 pr-2">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: row.color }} />
                          <input
                            value={row.label}
                            onChange={(e) => update(i, { label: e.target.value })}
                            maxLength={60}
                            aria-label={t.prepare.partName(i + 1)}
                            disabled={i >= MAX_IMPORTED_PARTS}
                            className={`${inputClass} w-full`}
                          />
                        </span>
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          value={row.group}
                          onChange={(e) => update(i, { group: e.target.value })}
                          maxLength={40}
                          list={listId}
                          aria-label={t.prepare.groupOf(row.label || String(i + 1))}
                          disabled={i >= MAX_IMPORTED_PARTS}
                          className={`${inputClass} w-full`}
                        />
                      </td>
                      <td className="py-1.5 text-right">
                        <input
                          type="checkbox"
                          checked={row.editable}
                          onChange={(e) => {
                            update(i, { editable: e.target.checked })
                            setError(false)
                          }}
                          aria-label={t.prepare.editableOf(row.label || String(i + 1))}
                          disabled={i >= MAX_IMPORTED_PARTS}
                          className="size-4 accent-cobalto"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <datalist id={listId}>
                {groupNames.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-2 px-5 py-4">
              <p className="text-etiqueta text-tinta-tenue">{t.prepare.note}</p>
              <div className="flex flex-wrap items-center justify-end gap-3">
                {error && (
                  <p role="alert" className="mr-auto text-etiqueta text-error">
                    {t.prepare.noneEditable}
                  </p>
                )}
                <button type="button" onClick={() => importStore.getState().cancel()} className="rounded-pieza px-3 py-2 text-etiqueta text-tinta-suave hover:text-tinta">
                  {t.prepare.cancel}
                </button>
                <button type="submit" className="rounded-pieza bg-cobalto px-4 py-2 text-etiqueta text-papel hover:bg-cobalto/90">
                  {t.prepare.confirm}
                </button>
              </div>
            </div>
          </>
        )}
      </form>
  )
}
