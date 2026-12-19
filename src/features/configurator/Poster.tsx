import type { ReactNode } from 'react'
import { useMessages } from '@/i18n/locale'
import { useConfigurator } from '@/store/configurator'

/** Imagen fija de la zapatilla (solo en la demo) mientras carga el visor 3D o si no está disponible. */
export function Poster({ children }: { children?: ReactNode }) {
  const t = useMessages()
  const name = useConfigurator((s) => s.product.name)
  const own = useConfigurator((s) => s.product.origin === 'importado')
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 lg:pr-[22rem] xl:pr-[24rem]">
      {!own && <img src="/provisional/zapatilla.webp" alt={t.stage.alt(name)} className="w-full max-w-[44rem] opacity-60 grayscale" draggable={false} />}
      {children}
    </div>
  )
}
