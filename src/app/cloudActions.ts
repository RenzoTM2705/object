import type { SupabaseClient } from '@supabase/supabase-js'
import { modelFileProductSchema } from '@/domain/model-file/extras'
import { loadSupabase, supabaseConfig } from '@/services/supabase'
import { createCloudRepository, createSupabaseDesignsApi } from '@/storage/cloudDesigns'
import { activateImport, getActiveImport } from '@/store/activeModel'
import { configuratorStore } from '@/store/configurator'
import { designsStore, localDesigns } from '@/store/designs'
import { noticeStore } from '@/store/notice'
import { MAX_GLB_BYTES, readGlb } from '@/features/import/readGlb'
import { authStore } from './accounts'
import { SHARED_PARAM } from './cloudSync'

// Acciones de la nube: se descargan solo al usarlas (subir, compartir o abrir un enlace `?s=`).

const SHARE_ID = /^[A-Za-z0-9]{10,16}$/
const supabase = () => authStore.getState().client() as unknown as SupabaseClient | null

/** Sube a la cuenta los diseños de este navegador; null si no se pudo. */
export async function uploadLocalDesigns(): Promise<number | null> {
  if (designsStore.getState().location !== 'cuenta') return null
  try {
    return await designsStore.getState().importFrom(localDesigns.repository)
  } catch {
    return null
  }
}

/** Último modelo compartido en esta sesión, para no crear un enlace nuevo cada vez. */
let lastShare: { blob: Blob; designId: string; shareId: string } | null = null

/**
 * Guarda el modelo propio abierto en la cuenta (con el diseño actual) y
 * devuelve su enlace público. Compartir otra vez el mismo modelo actualiza
 * el diseño y conserva el enlace.
 */
export async function shareOwnModel(): Promise<string | null> {
  const client = supabase()
  const { userId } = authStore.getState()
  const active = getActiveImport()
  if (!client || !userId || !active) return null
  const { configuration } = configuratorStore.getState()
  const reuse = lastShare && lastShare.blob === active.blob ? lastShare : null
  const designId = reuse?.designId ?? crypto.randomUUID()
  const repository = createCloudRepository(createSupabaseDesignsApi(client), userId)
  try {
    await repository.save({
      id: designId,
      name: active.model.name.slice(0, 60),
      savedAt: Date.now(),
      configuration,
      model: { blob: active.blob, product: active.model },
    })
    let shareId = reuse?.shareId
    if (!shareId) {
      const { data, error } = await client.from('shares').insert({ design_id: designId }).select('id').single()
      if (error || typeof data?.id !== 'string') throw error ?? new Error('Sin enlace')
      shareId = data.id
    }
    lastShare = { blob: active.blob, designId, shareId }
    if (designsStore.getState().location === 'cuenta') void designsStore.getState().refresh()
    const url = new URL(window.location.pathname, window.location.origin)
    url.searchParams.set(SHARED_PARAM, shareId)
    return url.href
  } catch {
    return null
  }
}

function dropSharedParam() {
  const url = new URL(window.location.href)
  url.searchParams.delete(SHARED_PARAM)
  window.history.replaceState(window.history.state, '', url)
}

/** Abre un modelo propio compartido (`?s=`), sin necesidad de cuenta. */
export async function openSharedModel(): Promise<void> {
  const id = new URL(window.location.href).searchParams.get(SHARED_PARAM)
  if (id === null) return
  dropSharedParam()
  const unavailable = () => noticeStore.getState().show('enlaceNoDisponible')
  if (!supabaseConfig || !SHARE_ID.test(id)) return unavailable()
  try {
    const client = await loadSupabase()
    const { data, error } = await client.rpc('get_shared_design', { share_id: id })
    if (error || !data || typeof data !== 'object') return unavailable()
    const shared = data as { name?: unknown; configuration?: unknown; product?: unknown; model_path?: unknown }
    const product = modelFileProductSchema.safeParse(shared.product)
    if (!product.success || typeof shared.model_path !== 'string') return unavailable()
    noticeStore.getState().show('abriendoModelo')
    const file = await client.storage.from('modelos').download(shared.model_path)
    if (file.error || !file.data || file.data.size === 0 || file.data.size > MAX_GLB_BYTES) return unavailable()
    // Lo descargado se comprueba igual que un archivo abierto desde el equipo.
    const buffer = await file.data.arrayBuffer()
    if (!readGlb(buffer).ok) return unavailable()
    activateImport(product.data, new Blob([buffer], { type: 'model/gltf-binary' }), shared.configuration)
    noticeStore.getState().show('modeloImportado', product.data.name)
  } catch {
    noticeStore.getState().show('errorAbrirModelo')
  }
}
