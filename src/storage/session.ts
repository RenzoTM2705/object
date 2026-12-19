/**
 * El modelo propio con el que se trabaja, guardado en este navegador para
 * recuperarlo al recargar. Hay una implementación con IndexedDB y otra en
 * memoria (pruebas o navegadores sin IndexedDB).
 *
 * Lo leído se trata como dato externo: quien lo use debe validarlo.
 */
export interface SavedSession {
  readonly blob: unknown
  readonly product: unknown
  readonly configuration: unknown
}

export interface SessionStorage {
  read: () => Promise<SavedSession | null>
  write: (session: SavedSession) => Promise<void>
  clear: () => Promise<void>
}

const DB_NAME = 'object-sesion'
const STORE = 'sesion'
/** El archivo se guarda aparte: solo se reescribe cuando cambia, no a cada cambio de color. */
const FILE_KEY = 'archivo'
const DESIGN_KEY = 'diseno'

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB'))
  })
}

export function createIndexedDbSession(factory: IDBFactory = indexedDB): SessionStorage {
  let db: Promise<IDBDatabase> | null = null
  let lastBlob: unknown = null
  const open = () =>
    (db ??= new Promise((resolve, reject) => {
      const req = factory.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => {
        db = null
        reject(req.error ?? new Error('IndexedDB'))
      }
    }))
  const store = async (mode: IDBTransactionMode) => (await open()).transaction(STORE, mode).objectStore(STORE)

  return {
    read: async () => {
      const s = await store('readonly')
      const [file, design] = await Promise.all([request(s.get(FILE_KEY)), request(s.get(DESIGN_KEY))])
      if (!file || !design || typeof design !== 'object') return null
      lastBlob = file
      const { product, configuration } = design as Record<string, unknown>
      return { blob: file, product, configuration }
    },
    write: async ({ blob, product, configuration }) => {
      const s = await store('readwrite')
      if (blob !== lastBlob) await request(s.put(blob, FILE_KEY))
      await request(s.put({ product, configuration }, DESIGN_KEY))
      lastBlob = blob
    },
    clear: async () => {
      await request((await store('readwrite')).clear())
      lastBlob = null
    },
  }
}

export function createMemorySession(): SessionStorage {
  let saved: SavedSession | null = null
  return {
    read: async () => saved,
    write: async (session) => {
      saved = { ...session, product: structuredClone(session.product), configuration: structuredClone(session.configuration) }
    },
    clear: async () => {
      saved = null
    },
  }
}

/** IndexedDB si existe; si no, memoria (se pierde al cerrar). */
export function createDefaultSession(): SessionStorage {
  return typeof indexedDB === 'undefined' ? createMemorySession() : createIndexedDbSession()
}
