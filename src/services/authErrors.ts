export type AuthErrorKey =
  | 'credenciales'
  | 'sin-confirmar'
  | 'contrasena-debil'
  | 'contrasena-vacia'
  | 'misma-contrasena'
  | 'correo-invalido'
  | 'demasiados-intentos'
  | 'red'
  | 'desconocido'

const BY_CODE: Record<string, AuthErrorKey> = {
  invalid_credentials: 'credenciales',
  email_not_confirmed: 'sin-confirmar',
  weak_password: 'contrasena-debil',
  same_password: 'misma-contrasena',
  email_address_invalid: 'correo-invalido',
  validation_failed: 'correo-invalido',
  over_request_rate_limit: 'demasiados-intentos',
  over_email_send_rate_limit: 'demasiados-intentos',
}

/** Traduce un error de Supabase Auth (o de red) a un mensaje de la interfaz. */
export function authErrorKey(error: unknown): AuthErrorKey {
  if (error instanceof TypeError) return 'red'
  if (typeof error !== 'object' || error === null) return 'desconocido'
  const { code, status, name } = error as { code?: unknown; status?: unknown; name?: unknown }
  if (typeof code === 'string' && code in BY_CODE) return BY_CODE[code] as AuthErrorKey
  if (status === 429) return 'demasiados-intentos'
  if (name === 'AuthRetryableFetchError' || status === 0) return 'red'
  return 'desconocido'
}

export const MIN_PASSWORD = 8
/** bcrypt solo usa los primeros 72 bytes: más largo no aporta y confunde. */
export const MAX_PASSWORD = 72
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validatePassword(password: string): AuthErrorKey | null {
  if (password.length < MIN_PASSWORD || new TextEncoder().encode(password).length > MAX_PASSWORD) return 'contrasena-debil'
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'contrasena-debil'
  return null
}

/** Validación en el cliente (solo UX: Supabase vuelve a validar). */
export function validateCredentials(email: string, password: string, mode: 'entrar' | 'registro'): AuthErrorKey | null {
  const clean = email.trim()
  if (clean.length > 254 || !EMAIL.test(clean)) return 'correo-invalido'
  if (mode === 'entrar') return password ? null : 'contrasena-vacia'
  return validatePassword(password)
}
