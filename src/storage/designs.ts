/**
 * Diseños guardados en el navegador. La interfaz no depende del motor: hay
 * una implementación con IndexedDB y otra en memoria (pruebas o navegadores
 * sin IndexedDB, p. ej. algunos modos privados).
 *
 * Lo leído se trata como dato externo: quien lo use debe validarlo con
 * `normalizeConfiguration` antes de cargarlo.
 */
export interface SavedDesign {
  readonly id: string
  readonly name: string
  /** Milisegundos desde época. */
  readonly savedAt: number
  readonly configuration: unknown
  /** Solo en diseños de un modelo importado: el archivo y su definición (sin validar). */
  readonly model?: { readonly blob: unknown; readonly product: unknown }
}

export interface DesignRepository {
  /** Más recientes primero. */
  list: () => Promise<SavedDesign[]>
  save: (design: SavedDesign) => Promise<void>
  remove: (id: string) => Promise<void>
}

const DB_NAME = 'object'
const DB_VERSION = 1
const STORE = 'disenos'
/** Tope defensivo de diseños guardados. */
export const MAX_DESIGNS = 50

const byNewest = (a: SavedDesign, b: SavedDesign) => b.savedAt - a.savedAt

function isSavedDesign(value: unknown): value is SavedDesign {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.id === 'string' && typeof v.name === 'string' && typeof v.savedAt === 'number' && 'configuration' in v
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB'))
  })
}

export function createIndexedDbRepository(factory: IDBFactory = indexedDB): DesignRepository {
  let db: Promise<IDBDatabase> | null = null
  const open = () =>
    (db ??= new Promise((resolve, reject) => {
      const req = factory.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' })
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => {
        db = null
        reject(req.error ?? new Error('IndexedDB'))
      }
    }))
  const store = async (mode: IDBTransactionMode) => (await open()).transaction(STORE, mode).objectStore(STORE)

  return {
    list: async () => {
      const all: unknown[] = await request((await store('readonly')).getAll())
      return all.filter(isSavedDesign).sort(byNewest)
    },
    save: async (design) => {
      await request((await store('readwrite')).put(design))
    },
    remove: async (id) => {
      await request((await store('readwrite')).delete(id))
    },
  }
}

export function createMemoryRepository(): DesignRepository {
  const items = new Map<string, SavedDesign>()
  return {
    list: async () => [...items.values()].sort(byNewest),
    save: async (design) => {
      items.set(design.id, structuredClone(design))
    },
    remove: async (id) => {
      items.delete(id)
    },
  }
}

/** IndexedDB si existe; si no, memoria (se pierde al cerrar). */
export function createDefaultRepository(): { repository: DesignRepository; persistent: boolean } {
  return typeof indexedDB === 'undefined'
    ? { repository: createMemoryRepository(), persistent: false }
    : { repository: createIndexedDbRepository(), persistent: true }
}
