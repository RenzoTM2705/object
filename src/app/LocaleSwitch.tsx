import type { Locale } from '@/domain/product/types'
import { useLocaleStore, useMessages } from '@/i18n/locale'

const LOCALES: readonly Locale[] = ['es', 'en']

export function LocaleSwitch() {
  const t = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const setLocale = useLocaleStore((s) => s.setLocale)

  return (
    <fieldset className="flex text-xs tracking-wide">
      <legend className="sr-only">{t.locale.label}</legend>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={locale === code}
          aria-label={t.locale[code]}
          onClick={() => setLocale(code)}
          className="px-2 py-1 uppercase text-tinta-suave aria-pressed:text-tinta aria-pressed:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-tinta"
        >
          {code}
        </button>
      ))}
    </fieldset>
  )
}
