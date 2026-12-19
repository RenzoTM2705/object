import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from '@/domain/zod'
import type { DesignRepository, SavedDesign } from './designs'

/** Fila de `public.designs` tal como se escribe (el dueño lo pone la base de datos). */
export interface CloudDesignRow {
  readonly id: string
  readonly name: string
  readonly product_id: string
  readonly configuration: unknown
  readonly product: unknown
  readonly model_path: string | null
}

/** Operaciones de red de los diseños en la nube (separadas para probar sin Supabase). */
export interface CloudDesignsApi {
  list(): Promise<unknown[]>
  upsert(row: CloudDesignRow): Promise<void>
  remove(id: string): Promise<void>
  uploadModel(path: string, blob: Blob): Promise<void>
  downloadModel(path: string): Promise<Blob>
  removeModel(path: string): Promise<void>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const objectSchema = z.record(z.string(), z.unknown())

const rowSchema = z.object({
  id: z.string().check(z.regex(UUID)),
  name: z.string().check(z.minLength(1), z.maxLength(60)),
  product_id: z.string().check(z.minLength(1), z.maxLength(64)),
  configuration: objectSchema,
  product: z.nullable(objectSchema),
  model_path: z.nullable(z.string()),
  updated_at: z.string().check(z.refine((v) => !Number.isNaN(Date.parse(v)))),
})

export const modelPath = (userId: string, designId: string) => `${userId}/${designId}.glb`

/** «Mis diseños» en la cuenta: filas en `designs` y archivos de modelos propios en Storage. */
export function createCloudRepository(api: CloudDesignsApi, userId: string): DesignRepository {
  return {
    list: async () => {
      const rows = await api.list()
      return rows.flatMap((raw): SavedDesign[] => {
        const parsed = rowSchema.safeParse(raw)
        if (!parsed.success) return []
        const row = parsed.data
        const design = { id: row.id, name: row.name, savedAt: Date.parse(row.updated_at), configuration: row.configuration }
        if (row.model_path === null && row.product === null) return [design]
        // Un modelo propio tiene definición y archivo, y el archivo está en la carpeta del usuario.
        if (row.model_path !== modelPath(userId, row.id) || row.product === null) return []
        const path = row.model_path
        return [{ ...design, model: { product: row.product, blob: () => api.downloadModel(path) } }]
      })
    },
    save: async (design) => {
      const configuration = design.configuration as { productId?: unknown }
      const productId = typeof configuration?.productId === 'string' ? configuration.productId : ''
      let path: string | null = null
      if (design.model) {
        const { blob } = design.model
        const file = typeof blob === 'function' ? await (blob as () => Promise<Blob>)() : blob
        if (!(file instanceof Blob)) throw new Error('El modelo del diseño no es un archivo')
        path = modelPath(userId, design.id)
        // Primero el archivo: un diseño nunca apunta a un archivo que no existe.
        await api.uploadModel(path, file)
      }
      await api.upsert({
        id: design.id,
        name: design.name,
        product_id: productId,
        configuration: design.configuration,
        product: design.model ? design.model.product : null,
        model_path: path,
      })
    },
    remove: async (id) => {
      await api.remove(id)
      // Un archivo huérfano no se ve ni se comparte: si falla su borrado, el diseño ya no existe igualmente.
      await api.removeModel(modelPath(userId, id)).catch(() => {})
    },
  }
}

/** Implementación con supabase-js. Los errores se lanzan para que la interfaz los muestre. */
export function createSupabaseDesignsApi(client: SupabaseClient): CloudDesignsApi {
  const bucket = () => client.storage.from('modelos')
  return {
    list: async () => {
      const { data, error } = await client
        .from('designs')
        .select('id, name, product_id, configuration, product, model_path, updated_at')
        .order('updated_at', { ascending: false })
        .limit(50)
      if (error) throw error
      return data ?? []
    },
    upsert: async (row) => {
      const { error } = await client.from('designs').upsert(row)
      if (error) throw error
    },
    remove: async (id) => {
      const { error } = await client.from('designs').delete().eq('id', id)
      if (error) throw error
    },
    uploadModel: async (path, blob) => {
      const { error } = await bucket().upload(path, blob, { upsert: true, contentType: 'model/gltf-binary' })
      if (error) throw error
    },
    downloadModel: async (path) => {
      const { data, error } = await bucket().download(path)
      if (error || !data) throw error ?? new Error('Modelo no encontrado')
      return data
    },
    removeModel: async (path) => {
      const { error } = await bucket().remove([path])
      if (error) throw error
    },
  }
}
