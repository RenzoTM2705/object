import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { MAX_GROUP_NAME, MAX_MODEL_NAME, MAX_PART_NAME, type ModelEditError } from '@/domain/product/editModel'
import { IconClose } from '@/features/configurator/icons'
import { useMessages } from '@/i18n/locale'

const inputClass =
  'min-w-0 rounded-pieza border-[1.5px] border-control bg-transparent px-2 py-1 focus-visible:border-cobalto focus-visible:outline-none'

export interface ModelFormRow {
  /** Identificador estable de la fila (malla o pieza). */
  readonly key: string
  readonly color: string
  readonly label: string
  readonly group: string
  /** Solo en «Preparar modelo»: si la pieza se podrá editar. */
  readonly editable?: boolean
  /** Fila visible pero no modificable (mallas por encima del límite). */
  readonly locked?: boolean
}

export type ModelFormError = ModelEditError | { readonly kind: 'ninguna-editable' }

interface ModelFormProps {
  readonly titleId: string
  readonly title: string
  readonly subtitle: string
  readonly initialName: string
  readonly initialRows: readonly ModelFormRow[]
  readonly hint: ReactNode
  readonly note?: string
  readonly submitLabel: string
  readonly onCancel: () => void
  /** Devuelve el error que impide aplicar los cambios, o null si se aplicaron. */
  readonly onSubmit: (name: string, rows: readonly ModelFormRow[]) => ModelFormError | null
}

/** Nombre del modelo y tabla de piezas (nombre, grupo y, al preparar, si es editable). */
export function ModelForm(props: ModelFormProps) {
  const t = useMessages()
  const nameId = useId()
  const [name, setName] = useState(props.initialName)
  const [rows, setRows] = useState<ModelFormRow[]>(() => [...props.initialRows])
  const [error, setError] = useState<ModelFormError | null>(null)
  const withEditable = rows.some((r) => r.editable !== undefined)

  const update = (i: number, patch: Partial<ModelFormRow>) => {
    setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)))
    setError(null)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError(props.onSubmit(name, rows))
  }

  const message = (err: ModelFormError): string => {
    switch (err.kind) {
      case 'nombre-vacio':
        return t.prepare.errors.noName
      case 'pieza-vacia':
        return t.prepare.errors.emptyPart(rows.findIndex((r) => r.key === err.partId) + 1)
      case 'pieza-repetida':
        return t.prepare.errors.duplicate(err.label)
      case 'ninguna-editable':
        return t.prepare.noneEditable
    }
  }

  const groupNames = [...new Set(rows.map((r) => r.group.trim()).filter(Boolean))]
  const listId = `${props.titleId}-grupos`

  return (
    <form onSubmit={submit} noValidate className="flex max-h-[inherit] flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 id={props.titleId} className="font-serif text-titulo">
            {props.title}
          </h2>
          <p className="mt-0.5 truncate text-etiqueta text-tinta-tenue">{props.subtitle}</p>
        </div>
        <button type="button" onClick={props.onCancel} aria-label={t.prepare.cancel} className="-mt-1 -mr-2 rounded-pieza p-1.5 text-tinta-suave hover:text-tinta">
          <IconClose />
        </button>
      </div>

      <div className="flex flex-col gap-1 px-5 pt-4">
        <label htmlFor={nameId} className="text-etiqueta text-tinta-tenue">
          {t.prepare.nameLabel}
        </label>
        <input
          id={nameId}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          maxLength={MAX_MODEL_NAME}
          required
          aria-invalid={error?.kind === 'nombre-vacio' || undefined}
          autoComplete="off"
          className={`${inputClass} py-2`}
        />
      </div>

      <p className="px-5 pt-4 text-etiqueta text-tinta-suave">{props.hint}</p>

      <div className="mt-3 min-h-0 overflow-y-auto border-y border-linea px-5">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 bg-papel text-etiqueta text-tinta-tenue">
            <tr>
              <th scope="col" className="py-2 pr-2 font-normal">{t.prepare.partColumn}</th>
              <th scope="col" className="py-2 pr-2 font-normal">{t.prepare.groupColumn}</th>
              {withEditable && <th scope="col" className="py-2 text-right font-normal">{t.prepare.editableColumn}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const invalid = error !== null && 'partId' in error && error.partId === row.key
              return (
                <tr key={row.key} className="border-t border-linea">
                  <td className="py-1.5 pr-2">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: row.color }} />
                      <input
                        value={row.label}
                        onChange={(e) => update(i, { label: e.target.value })}
                        maxLength={MAX_PART_NAME}
                        aria-label={t.prepare.partName(i + 1)}
                        aria-invalid={invalid || undefined}
                        disabled={row.locked}
                        className={`${inputClass} w-full aria-invalid:border-error`}
                      />
                    </span>
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      value={row.group}
                      onChange={(e) => update(i, { group: e.target.value })}
                      maxLength={MAX_GROUP_NAME}
                      list={listId}
                      aria-label={t.prepare.groupOf(row.label || String(i + 1))}
                      disabled={row.locked}
                      className={`${inputClass} w-full`}
                    />
                  </td>
                  {withEditable && (
                    <td className="py-1.5 text-right">
                      <input
                        type="checkbox"
                        checked={row.editable === true}
                        onChange={(e) => update(i, { editable: e.target.checked })}
                        aria-label={t.prepare.editableOf(row.label || String(i + 1))}
                        disabled={row.locked}
                        className="size-4 accent-cobalto"
                      />
                    </td>
                  )}
                </tr>
              )
            })}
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
        {props.note && <p className="text-etiqueta text-tinta-tenue">{props.note}</p>}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {error && (
            <p role="alert" className="mr-auto text-etiqueta text-error">
              {message(error)}
            </p>
          )}
          <button type="button" onClick={props.onCancel} className="rounded-pieza px-3 py-2 text-etiqueta text-tinta-suave hover:text-tinta">
            {t.prepare.cancel}
          </button>
          <button type="submit" className="rounded-pieza bg-cobalto px-4 py-2 text-etiqueta text-papel hover:bg-cobalto/90">
            {props.submitLabel}
          </button>
        </div>
      </div>
    </form>
  )
}
