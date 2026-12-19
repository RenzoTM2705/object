import { useStore } from 'zustand'
import { hasStoredSession, loadSupabase, readAuthLink, supabaseConfig } from '@/services/supabase'
import { createAuthStore, type AuthClient, type AuthState } from '@/store/auth'
import { noticeStore } from '@/store/notice'

const link = typeof location === 'undefined' ? readAuthLink('') : readAuthLink(location.hash)

export const authStore = createAuthStore(supabaseConfig ? () => loadSupabase() as unknown as Promise<AuthClient> : null, {
  redirectTo: () => `${location.origin}/`,
  recoveryLink: link.recovery,
})

export function useAuth<T>(selector: (state: AuthState) => T): T {
  return useStore(authStore, selector)
}

export const accountsEnabled = supabaseConfig !== null

/** Quita del fragmento los datos del enlace del correo, ya leídos. */
function cleanLink() {
  history.replaceState(history.state, '', `${location.pathname}${location.search}`)
}

/**
 * Arranque de las cuentas: carga supabase-js solo si hay una sesión guardada
 * o se llega desde un enlace del correo; si no, se sabe que no hay sesión.
 */
export function startAccounts(): void {
  if (!supabaseConfig) return
  if (link.present) {
    void authStore
      .getState()
      .start()
      .then(() => {
        cleanLink()
        const { status, email } = authStore.getState()
        if (link.error) noticeStore.getState().show('enlaceCaducado')
        else if (status === 'conectado' && email) noticeStore.getState().show('sesionIniciada', email)
      })
    return
  }
  if (hasStoredSession()) void authStore.getState().start()
  else authStore.getState().markAnonymous()
}
