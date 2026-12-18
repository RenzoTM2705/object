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
    accessories: 'Accesorios',
  },
  editor: {
    material: 'Material',
    color: 'Color',
    customColor: 'Otro color',
    close: 'Cerrar editor',
    empty: 'Elige una pieza en la lista o haz clic sobre la zapatilla para cambiar su material y color.',
    current: (material: string, color: string) => `${material}, ${color.toLowerCase()}`,
  },
  stage: {
    alt: (model: string) => `Zapatilla ${model}`,
    loading: 'Cargando la zapatilla…',
    fallback: 'Este navegador no puede mostrar la vista 3D. Puedes seguir configurando con la lista de piezas.',
    hint: 'Arrastra para girar, rueda o pellizca para acercar y haz clic en una pieza para editarla.',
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
    accessories: 'Accessories',
  },
  editor: {
    material: 'Material',
    color: 'Colour',
    customColor: 'Other colour',
    close: 'Close editor',
    empty: 'Pick a part in the list or click it on the shoe to change its material and colour.',
    current: (material: string, color: string) => `${material}, ${color.toLowerCase()}`,
  },
  stage: {
    alt: (model: string) => `${model} sneaker`,
    loading: 'Loading the sneaker…',
    fallback: 'This browser can’t show the 3D view. You can keep configuring from the parts list.',
    hint: 'Drag to rotate, scroll or pinch to zoom, and click a part to edit it.',
  },
}

export const messages = { es, en } as const
