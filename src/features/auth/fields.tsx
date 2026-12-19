import { useId, type InputHTMLAttributes } from 'react'

export const inputClass =
  'w-full min-w-0 rounded-pieza border-[1.5px] border-control bg-transparent px-3 py-2 focus-visible:border-cobalto focus-visible:outline-none aria-invalid:border-error'

/** Campo con etiqueta visible y ayuda opcional enlazada. */
export function Field({ label, hint, ...input }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  const hintId = `${id}-ayuda`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-etiqueta text-tinta-tenue">
        {label}
      </label>
      <input id={id} aria-describedby={hint ? hintId : undefined} className={inputClass} {...input} />
      {hint && (
        <p id={hintId} className="text-etiqueta text-tinta-tenue">
          {hint}
        </p>
      )}
    </div>
  )
}
