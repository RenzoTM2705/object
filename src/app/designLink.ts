import type { StoreApi } from 'zustand'
import { designsStore } from '@/store/designs'
import { noticeStore } from '@/store/notice'
import { accountsEnabled, authStore } from './accounts'
import { DESIGN_PARAM } from './gallery'

/** Espera a que el estado cumpla la condición (o se agote el tiempo). */
function waitFor<S>(store: StoreApi<S>, ok: (state: S) => boolean, ms = 20_000): Promise<boolean> {
  if (ok(store.getState())) return Promise.resolve(true)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsubscribe()
      resolve(false)
    }, ms)
    const unsubscribe = store.subscribe((state) => {
      if (!ok(state)) return
      clearTimeout(timer)
      unsubscribe()
      resolve(true)
    })
  })
}

function dropParam() {
  const url = new URL(window.location.href)
  url.searchParams.delete(DESIGN_PARAM)
  window.history.replaceState(window.history.state, '', url)
}

/**
 * Abre en el configurador el diseño elegido en la galería (`?d=<id>`). Con
 * sesión se espera a que «Mis diseños» lea la cuenta; sin ella, este navegador.
 */
export async function openDesignFromLink(id: string): Promise<void> {
  dropParam()
  if (accountsEnabled) await waitFor(authStore, (s) => s.status !== 'desconocido')
  const signedIn = authStore.getState().status === 'conectado'
  if (!signedIn && designsStore.getState().status === 'idle') void designsStore.getState().refresh()
  await waitFor(designsStore, (s) => (signedIn ? s.location === 'cuenta' : true) && (s.status === 'ready' || s.status === 'error'))
  if (!designsStore.getState().designs.some((d) => d.id === id)) {
    noticeStore.getState().show('disenoNoEncontrado')
    return
  }
  await designsStore.getState().open(id)
}
