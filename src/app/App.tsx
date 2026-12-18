import { useEffect } from 'react'
import { useLocaleStore, useMessages } from '@/i18n/locale'
import { LocaleSwitch } from './LocaleSwitch'

export function App() {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-linea px-6 py-4">
        <div className="flex items-baseline gap-3">
          <span className="font-serif text-xl tracking-tight">OBJECT</span>
          <span className="text-xs text-tinta-suave">{t.app.tagline}</span>
        </div>
        <LocaleSwitch />
      </header>
      <main className="grid flex-1 place-items-center px-6">
        <p className="max-w-md text-center text-sm text-tinta-suave">{t.app.phaseNotice}</p>
      </main>
    </div>
  )
}
