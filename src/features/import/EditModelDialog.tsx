import { useEffect, useId, useRef } from 'react'
import { applyModelEdits } from '@/domain/product/editModel'
import { useMessages } from '@/i18n/locale'
import { getActiveImport, renameImport } from '@/store/activeModel'
import { useConfigurator } from '@/store/configurator'
import { noticeStore } from '@/store/notice'
import { editModelStore, useEditModel } from './editModelStore'
import { ModelForm, type ModelFormError, type ModelFormRow } from './ModelForm'

/** «Editar modelo»: renombrar un modelo importado y sus piezas, o reagruparlas. */
export function EditModelDialog() {
  const open = useEditModel((s) => s.open)
  const seq = useEditModel((s) => s.seq)
  const own = useConfigurator((s) => s.product.origin === 'importado')
  const visible = open && own
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (visible && !dialog.open) dialog.showModal()
    else if (!visible && dialog.open) dialog.close()
  }, [visible])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => editModelStore.getState().close()}
      className="m-auto max-h-[min(44rem,92dvh)] w-[min(40rem,calc(100%-2rem))] rounded-pieza border border-linea bg-papel p-0 text-tinta backdrop:bg-tinta/35"
    >
      {visible && <EditForm key={seq} titleId={titleId} />}
    </dialog>
  )
}

function EditForm({ titleId }: { titleId: string }) {
  const t = useMessages()
  const active = getActiveImport()
  if (!active) return null
  const { model } = active
  const groupLabel = new Map(model.groups.map((g) => [g.id, g.label.es]))
  const rows: ModelFormRow[] = model.parts.map((part) => ({
    key: part.id,
    color: part.defaults.color,
    label: part.label.es,
    group: groupLabel.get(part.groupId) ?? '',
  }))
  const close = () => editModelStore.getState().close()

  const submit = (name: string, edited: readonly ModelFormRow[]): ModelFormError | null => {
    const result = applyModelEdits(model, { name, parts: edited.map((r) => ({ id: r.key, label: r.label, group: r.group })) }, t.prepare.defaultGroup)
    if (!result.ok) return result.error
    if (!renameImport(result.model)) {
      close()
      noticeStore.getState().show('edicionFallida')
      return null
    }
    close()
    noticeStore.getState().show('modeloEditado', result.model.name)
    return null
  }

  return (
    <ModelForm
      titleId={titleId}
      title={t.editModel.title}
      subtitle={t.editModel.summary(model.parts.length)}
      initialName={model.name}
      initialRows={rows}
      hint={t.editModel.hint}
      submitLabel={t.editModel.confirm}
      onCancel={close}
      onSubmit={submit}
    />
  )
}
