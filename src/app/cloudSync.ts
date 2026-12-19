import type { SupabaseClient } from '@supabase/supabase-js'
import { designsStore, localDesigns } from '@/store/designs'
import { authStore } from './accounts'

/** Parámetro de los enlaces a modelos propios compartidos (`?s=`). */
export const SHARED_PARAM = 's'

/** «Mis diseños» sigue a la sesión: la cuenta al entrar, este navegador al salir. */
export function startCloudSync(): () => void {
  let currentUser: string | null = null
  return authStore.subscribe((state) => {
    const signedIn = (state.status === 'conectado' || state.status === 'recuperando') && state.userId !== null
    const client = authStore.getState().client() as unknown as SupabaseClient | null
    if (signedIn && client && state.userId !== currentUser) {
      const userId = state.userId as string
      currentUser = userId
      // El repositorio de la nube (y zod para sus filas) se descarga al entrar.
      void import('@/storage/cloudDesigns').then(({ createCloudRepository, createSupabaseDesignsApi }) => {
        if (currentUser !== userId) return
        return designsStore.getState().useRepository(createCloudRepository(createSupabaseDesignsApi(client), userId), 'cuenta')
      })
    } else if (!signedIn && state.status === 'anonimo' && currentUser !== null) {
      currentUser = null
      void designsStore.getState().useRepository(localDesigns.repository, 'navegador', localDesigns.persistent)
    }
  })
}
