import type { Locale } from '@/domain/product/types'
import { useLocaleStore, useMessages } from '@/i18n/locale'

const LOCALES: readonly Locale[] = ['es', 'en']

export function LocaleSwitch() {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const setLocale = useLocaleStore((s) => s.setLocale)

  return (
    <fieldset className="flex text-etiqueta">
      <legend className="sr-only">{t.locale.label}</legend>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
          className="px-1 py-1 text-tinta-suave min-[360px]:px-1.5 sm:px-2 aria-pressed:text-tinta aria-pressed:underline underline-offset-4 decoration-cobalto decoration-2"
        >
          {/* Lo visible forma parte del nombre accesible: «ES, Español». */}
          {code.toUpperCase()}
          <span className="sr-only">, {t.locale[code]}</span>
        </button>
      ))}
    </fieldset>
  )
}
