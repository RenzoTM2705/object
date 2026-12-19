import { describe, expect, it } from 'vitest'
import { readSupabaseConfig } from './supabaseConfig'

describe('readSupabaseConfig', () => {
  it('lee la URL y la clave pública', () => {
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: 'clave' })).toEqual({
      url: 'https://abc.supabase.co',
      anonKey: 'clave',
      storageKey: 'sb-abc-auth-token',
    })
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321/', VITE_SUPABASE_ANON_KEY: 'clave' })?.url).toBe('http://127.0.0.1:54321')
  })

  it('sin las dos variables, las cuentas quedan desactivadas', () => {
    expect(readSupabaseConfig({})).toBeNull()
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co' })).toBeNull()
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: 'clave' })).toBeNull()
  })

  it('rechaza direcciones que no son http(s)', () => {
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'javascript:alert(1)', VITE_SUPABASE_ANON_KEY: 'clave' })).toBeNull()
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'no es una url', VITE_SUPABASE_ANON_KEY: 'clave' })).toBeNull()
  })
})
