const es = {
  app: {
    tagline: 'Configurador de producto',
  },
  locale: {
    label: 'Idioma',
    es: 'Español',
    en: 'English',
  },
  history: {
    label: 'Historial de cambios',
    undo: 'Deshacer',
    redo: 'Rehacer',
    reset: 'Restablecer',
  },
  panel: {
    label: 'Piezas del producto',
  },
  editor: {
    material: 'Material',
    color: 'Color',
    customColor: 'Otro color',
    close: 'Cerrar editor',
    empty: 'Elige una pieza en la lista o sobre la zapatilla para cambiar su material y color.',
    current: (material: string, color: string) => `${material}, ${color.toLowerCase()}`,
  },
  stage: {
    alt: (model: string) => `Zapatilla ${model}`,
    provisional: 'Vista provisional: la zapatilla en 3D llega en la siguiente fase.',
    hotspot: (part: string) => `Editar ${part.toLowerCase()}`,
  },
}

export type Messages = typeof es

const en: Messages = {
  app: {
    tagline: 'Product configurator',
  },
  locale: {
    label: 'Language',
    es: 'Español',
    en: 'English',
  },
  history: {
    label: 'Change history',
    undo: 'Undo',
    redo: 'Redo',
    reset: 'Reset',
  },
  panel: {
    label: 'Product parts',
  },
  editor: {
    material: 'Material',
    color: 'Colour',
    customColor: 'Other colour',
    close: 'Close editor',
    empty: 'Pick a part in the list or on the shoe to change its material and colour.',
    current: (material: string, color: string) => `${material}, ${color.toLowerCase()}`,
  },
  stage: {
    alt: (model: string) => `${model} sneaker`,
    provisional: 'Preview image: the 3D sneaker arrives in the next phase.',
    hotspot: (part: string) => `Edit ${part.toLowerCase()}`,
  },
}

export const messages = { es, en } as const
