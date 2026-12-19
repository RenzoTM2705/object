import { createStore } from 'zustand/vanilla'
import { authErrorKey, validateCredentials, validatePassword, type AuthErrorKey } from '@/services/authErrors'

export type AuthEvent = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED' | 'PASSWORD_RECOVERY' | (string & {})

interface AuthSession {
  readonly user: { readonly id: string; readonly email?: string }
}

/** La parte de `supabase.auth` que usa la app (permite probarla sin red). */
export interface AuthClient {
  readonly auth: {
    getSession(): Promise<{ data: { session: AuthSession | null }; error: unknown }>
    onAuthStateChange(callback: (event: AuthEvent, session: AuthSession | null) => void): { data: { subscription: { unsubscribe(): void } } }
    signInWithPassword(credentials: { email: string; password: string }): Promise<{ error: unknown }>
    signUp(credentials: { email: string; password: string; options: { emailRedirectTo: string } }): Promise<{ data: { session: unknown }; error: unknown }>
    signOut(): Promise<{ error: unknown }>
    resetPasswordForEmail(email: string, options: { redirectTo: string }): Promise<{ error: unknown }>
    updateUser(attributes: { password: string }): Promise<{ error: unknown }>
  }
}

/**
 * - desactivado: no hay Supabase configurado.
 * - desconocido: aún no se sabe si hay sesión.
 * - recuperando: se entró con el enlace de recuperación y falta la contraseña nueva.
 */
export type AuthStatus = 'desactivado' | 'desconocido' | 'anonimo' | 'conectado' | 'recuperando'

export type AuthResult = { readonly ok: true } | { readonly ok: false; readonly error: AuthErrorKey }
export type SignUpResult = { readonly ok: true; readonly confirm: boolean } | { readonly ok: false; readonly error: AuthErrorKey }

export interface AuthState {
  readonly status: AuthStatus
  readonly email: string | null
  readonly userId: string | null
  /** Carga el cliente y lee la sesión guardada (una sola vez). */
  start: () => Promise<void>
  /** Hay Supabase pero no sesión guardada: se sabe sin cargar el cliente. */
  markAnonymous: () => void
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<SignUpResult>
  signOut: () => Promise<void>
  requestReset: (email: string) => Promise<AuthResult>
  updatePassword: (password: string) => Promise<AuthResult>
  /** Cliente ya cargado (para los diseños en la nube). */
  client: () => AuthClient | null
}

interface Options {
  /** Dirección a la que vuelven los enlaces de los correos. */
  readonly redirectTo: () => string
  /** La página se abrió con un enlace de recuperación de contraseña. */
  readonly recoveryLink?: boolean
}

const fail = (error: AuthErrorKey) => ({ ok: false as const, error })

export function createAuthStore(load: (() => Promise<AuthClient>) | null, options: Options) {
  let client: AuthClient | null = null
  let starting: Promise<AuthClient | null> | null = null
  let recovering = options.recoveryLink === true

  return createStore<AuthState>()((set, get) => {
    const fromSession = (session: AuthSession | null) => {
      if (!session) return set({ status: 'anonimo', email: null, userId: null })
      set({ status: recovering ? 'recuperando' : 'conectado', email: session.user.email ?? null, userId: session.user.id })
    }

    const ensure = (): Promise<AuthClient | null> => {
      if (!load) return Promise.resolve(null)
      starting ??= load()
        .then(async (loaded) => {
          client = loaded
          // Suscribirse antes de leer la sesión para no perder el evento del enlace del correo.
          loaded.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY') recovering = true
            if (event === 'SIGNED_OUT') recovering = false
            fromSession(session)
          })
          const { data } = await loaded.auth.getSession()
          fromSession(data.session)
          return loaded
        })
        .catch(() => {
          // Sin cliente (sin red): se puede reintentar al usar una acción.
          starting = null
          if (get().status === 'desconocido') set({ status: 'anonimo' })
          return null
        })
      return starting
    }

    return {
      status: load ? 'desconocido' : 'desactivado',
      email: null,
      userId: null,

      start: async () => {
        if (!load) return set({ status: 'desactivado' })
        await ensure()
      },
      markAnonymous: () => {
        if (get().status === 'desconocido') set({ status: 'anonimo' })
      },
      signIn: async (email, password) => {
        const invalid = validateCredentials(email, password, 'entrar')
        if (invalid) return fail(invalid)
        const c = await ensure()
        if (!c) return fail(load ? 'red' : 'desconocido')
        try {
          const { error } = await c.auth.signInWithPassword({ email: email.trim(), password })
          return error ? fail(authErrorKey(error)) : { ok: true }
        } catch (error) {
          return fail(authErrorKey(error))
        }
      },
      signUp: async (email, password) => {
        const invalid = validateCredentials(email, password, 'registro')
        if (invalid) return fail(invalid)
        const c = await ensure()
        if (!c) return fail(load ? 'red' : 'desconocido')
        try {
          const { data, error } = await c.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: options.redirectTo() } })
          return error ? fail(authErrorKey(error)) : { ok: true, confirm: !data.session }
        } catch (error) {
          return fail(authErrorKey(error))
        }
      },
      signOut: async () => {
        const c = await ensure()
        recovering = false
        try {
          await c?.auth.signOut()
        } finally {
          set({ status: 'anonimo', email: null, userId: null })
        }
      },
      requestReset: async (email) => {
        const invalid = validateCredentials(email, 'x', 'entrar')
        if (invalid) return fail(invalid)
        const c = await ensure()
        if (!c) return fail(load ? 'red' : 'desconocido')
        try {
          const { error } = await c.auth.resetPasswordForEmail(email.trim(), { redirectTo: options.redirectTo() })
          return error ? fail(authErrorKey(error)) : { ok: true }
        } catch (error) {
          return fail(authErrorKey(error))
        }
      },
      updatePassword: async (password) => {
        const invalid = validatePassword(password)
        if (invalid) return fail(invalid)
        const c = await ensure()
        if (!c) return fail(load ? 'red' : 'desconocido')
        try {
          const { error } = await c.auth.updateUser({ password })
          if (error) return fail(authErrorKey(error))
          recovering = false
          if (get().status === 'recuperando') set({ status: 'conectado' })
          return { ok: true }
        } catch (error) {
          return fail(authErrorKey(error))
        }
      },
      client: () => client,
    }
  })
}

export type AuthStore = ReturnType<typeof createAuthStore>
