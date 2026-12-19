import type { SupabaseClient } from '@supabase/supabase-js'
import { readSupabaseConfig } from './supabaseConfig'

/** null: cuentas desactivadas (sin variables de entorno). */
export const supabaseConfig = readSupabaseConfig(import.meta.env)

let client: Promise<SupabaseClient> | null = null

/** supabase-js se descarga solo cuando hace falta (sesión guardada, enlace del correo o al abrir «Cuenta»). */
export function loadSupabase(): Promise<SupabaseClient> {
  const config = supabaseConfig
  if (!config) return Promise.reject(new Error('Supabase no está configurado'))
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(config.url, config.anonKey, {
      auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    }),
  )
  return client
}

export function hasStoredSession(): boolean {
  if (!supabaseConfig) return false
  try {
    return localStorage.getItem(supabaseConfig.storageKey) !== null
  } catch {
    return false
  }
}

export interface AuthLink {
  /** El fragmento trae datos de Supabase Auth (sesión o error). */
  readonly present: boolean
  readonly recovery: boolean
  /** Código del error del enlace (p. ej. otp_expired). */
  readonly error: string | null
}

/** Lee el fragmento de la URL de un enlace de confirmación o recuperación. */
export function readAuthLink(hash: string): AuthLink {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const error = params.get('error_code') ?? params.get('error')
  const present = params.has('access_token') || error !== null
  return { present, recovery: present && params.get('type') === 'recovery', error }
}
