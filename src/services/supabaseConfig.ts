export interface SupabaseConfig {
  readonly url: string
  readonly anonKey: string
  /** Clave de localStorage donde supabase-js guarda la sesión. */
  readonly storageKey: string
}

/** Configuración de Supabase desde las variables de entorno; null si las cuentas están desactivadas. */
export function readSupabaseConfig(env: Record<string, unknown>): SupabaseConfig | null {
  const rawUrl = env.VITE_SUPABASE_URL
  const anonKey = env.VITE_SUPABASE_ANON_KEY
  if (typeof rawUrl !== 'string' || typeof anonKey !== 'string' || !rawUrl || !anonKey) return null
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const clean = url.href.replace(/\/+$/, '')
  return { url: clean, anonKey, storageKey: `sb-${url.hostname.split('.')[0]}-auth-token` }
}
