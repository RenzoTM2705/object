import { useRef } from 'react'
import { useMessages } from '@/i18n/locale'
import { handleModelFile, useImport } from './importStore'

/** Botón «Abrir archivo GLB» con su selector de archivos oculto. */
export function OpenModelButton({ onPicked }: { onPicked?: () => void }) {
  const t = useMessages()
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = useImport((s) => s.busy)

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-busy={busy}
        className="shrink-0 rounded-pieza border-[1.5px] border-tinta px-3 py-1.5 text-etiqueta hover:bg-tinta hover:text-papel disabled:opacity-60"
      >
        {busy ? t.importModel.reading : t.importModel.open}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".glb,model/gltf-binary"
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          onPicked?.()
          void handleModelFile(file)
        }}
      />
    </>
  )
}
