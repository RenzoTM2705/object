import { useMessages } from '@/i18n/locale'
import { useConfigurator } from '@/store/configurator'

/** Atribución exigida por la licencia CC BY 4.0 del modelo base (ver docs/LICENCIAS.md). */
export function Credits({ className = '' }: { className?: string }) {
  const t = useMessages()
  const own = useConfigurator((s) => s.product.origin === 'importado')
  if (own) return null
  const link = 'underline underline-offset-2 hover:text-tinta'
  return (
    <p className={`text-[0.75rem] leading-snug text-tinta-tenue ${className}`}>
      {t.credits.model}{' '}
      <a href="https://www.meshy.ai" target="_blank" rel="noopener noreferrer" className={link}>
        Meshy AI
      </a>
      ,{' '}
      <a href={t.credits.license} target="_blank" rel="noopener noreferrer" className={link}>
        CC BY 4.0
      </a>
      . {t.credits.adapted}
    </p>
  )
}
