import { useEffect, useId, useRef, useState } from 'react'
import { activateImport } from '@/store/activeModel'
import type { ModelFileProduct } from '@/domain/model-file/extras'
import { MAX_IMPORTED_PARTS, productFromModel, slugify, type ModelMesh } from '@/domain/product/fromModel'
import { MAX_MODEL_NAME, MAX_PART_NAME, groupIdFor, validateNames } from '@/domain/product/editModel'
import { IconClose } from '@/features/configurator/icons'
import { useMessages } from '@/i18n/locale'
import { noticeStore } from '@/store/notice'
import { importStore, useImport } from './importStore'
import { ModelForm, type ModelFormError, type ModelFormRow } from './ModelForm'
import type { ImportableModel } from './openModelFile'

type Inspection = { status: 'loading' } | { status: 'error' } | { status: 'ready'; meshes: ModelMesh[] }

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
  const [inspection, setInspection] = useState<Inspection>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void import('./inspectModel')
      .then(({ inspectModel }) => inspectModel(pending.buffer))
      .then((meshes) => !cancelled && setInspection({ status: 'ready', meshes }))
      .catch(() => !cancelled && setInspection({ status: 'error' }))
    return () => {
      cancelled = true
    }
  }, [pending])

  const cancel = () => importStore.getState().cancel()

  if (inspection.status !== 'ready') {
    return (
      <div className="flex flex-col px-5 py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="font-serif text-titulo">
              {t.prepare.title}
            </h2>
            <p className="mt-0.5 truncate text-etiqueta text-tinta-tenue">{pending.fileName}</p>
          </div>
          <button type="button" onClick={cancel} aria-label={t.prepare.cancel} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
            <IconClose />
          </button>
        </div>
        {inspection.status === 'loading' ? (
          <output className="py-6 text-etiqueta text-tinta-suave">{t.prepare.loading}</output>
        ) : (
          <p className="py-6 text-etiqueta text-error">{t.prepare.error}</p>
        )}
      </div>
    )
  }

  const { meshes } = inspection
  const base = productFromModel(meshes, pending.fileName)
  const initialRows: ModelFormRow[] = meshes.map((m, i) => ({
    key: m.name,
    color: m.color,
    label: base.parts[i]?.label.es ?? m.name,
    group: t.prepare.defaultGroup,
    editable: i < MAX_IMPORTED_PARTS,
    locked: i >= MAX_IMPORTED_PARTS,
  }))

  const submit = (name: string, rows: readonly ModelFormRow[]): ModelFormError | null => {
    const chosen = base.parts.flatMap((part, i) => {
      const row = rows[i]
      return row?.editable ? [{ part, row }] : []
    })
    if (chosen.length === 0) return { kind: 'ninguna-editable' }
    const invalid = validateNames(name, chosen.map(({ part, row }) => ({ id: row.key, label: row.label || part.label.es })))
    if (invalid) return invalid
    const groups = new Map<string, string>()
    const parts = chosen.map(({ part, row }) => {
      const label = row.label.trim().replace(/\s+/g, ' ').slice(0, MAX_PART_NAME)
      return { ...part, label: { es: label, en: label }, groupId: groupIdFor(groups, row.group, t.prepare.defaultGroup) }
    })
    const modelName = name.trim().replace(/\s+/g, ' ').slice(0, MAX_MODEL_NAME)
    const model: ModelFileProduct = {
      ...base,
      id: `propio-${slugify(modelName, 'modelo')}`.slice(0, 48),
      name: modelName,
      groups: [...groups].map(([id, label]) => ({ id, label: { es: label, en: label } })),
      parts,
    }
    activateImport(model, new Blob([pending.buffer], { type: 'model/gltf-binary' }))
    cancel()
    noticeStore.getState().show('modeloImportado', model.name)
    return null
  }

  const hint = (
    <>
      {meshes.length === 1 ? t.prepare.single : t.prepare.partsHint}
      {meshes.length > MAX_IMPORTED_PARTS && ` ${t.prepare.tooMany(MAX_IMPORTED_PARTS)}`}
    </>
  )

  return (
    <ModelForm
      titleId={titleId}
      title={t.prepare.title}
      subtitle={t.prepare.summary(pending.fileName, meshes.length)}
      initialName={base.name}
      initialRows={initialRows}
      hint={hint}
      note={t.prepare.note}
      submitLabel={t.prepare.confirm}
      onCancel={cancel}
      onSubmit={submit}
    />
  )
}
