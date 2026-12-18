import { create } from 'zustand'
import type { Locale } from '@/domain/product/types'
import { messages, type Messages } from './messages'

const STORAGE_KEY = 'object:idioma'

function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch {
    // Almacenamiento no disponible (modo privado): se usa el idioma del navegador.
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

interface LocaleState {
  locale: Locale
  setLocale: (locale: Locale) => void
}

export const useLocaleStore = create<LocaleState>()((set) => ({
  locale: detectLocale(),
  setLocale: (locale) => {
    try {
      localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      // Sin persistencia: el cambio vale para esta sesión.
    }
    document.documentElement.lang = locale
    set({ locale })
  },
}))

/** Devuelve el diccionario del idioma activo. */
export function useMessages(): Messages {
  return messages[useLocaleStore((s) => s.locale)]
}

/** Devuelve el texto de catálogo en el idioma activo. */
export function useLocalized(): (text: Readonly<Record<Locale, string>>) => string {
  const locale = useLocaleStore((s) => s.locale)
  return (text) => text[locale]
}
