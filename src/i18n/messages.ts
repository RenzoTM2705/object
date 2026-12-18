const es = {
  app: {
    tagline: 'Configurador de producto',
    phaseNotice: 'Base técnica del proyecto. La interfaz del configurador llega en la Fase 2.',
  },
  locale: {
    label: 'Idioma',
    es: 'Español',
    en: 'English',
  },
}

export type Messages = typeof es

const en: Messages = {
  app: {
    tagline: 'Product configurator',
    phaseNotice: 'Technical foundation of the project. The configurator interface arrives in Phase 2.',
  },
  locale: {
    label: 'Language',
    es: 'Español',
    en: 'English',
  },
}

export const messages = { es, en } as const
