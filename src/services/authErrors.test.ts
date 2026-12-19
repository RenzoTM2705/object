import { describe, expect, it } from 'vitest'
import { authErrorKey, validateCredentials } from './authErrors'

describe('authErrorKey', () => {
  it('traduce los códigos de Supabase Auth a mensajes de la interfaz', () => {
    expect(authErrorKey({ code: 'invalid_credentials', status: 400 })).toBe('credenciales')
    expect(authErrorKey({ code: 'email_not_confirmed', status: 400 })).toBe('sin-confirmar')
    expect(authErrorKey({ code: 'weak_password', status: 422 })).toBe('contrasena-debil')
    expect(authErrorKey({ code: 'email_address_invalid', status: 400 })).toBe('correo-invalido')
    expect(authErrorKey({ code: 'validation_failed', status: 400 })).toBe('correo-invalido')
    expect(authErrorKey({ code: 'same_password', status: 422 })).toBe('misma-contrasena')
    expect(authErrorKey({ code: 'over_request_rate_limit', status: 429 })).toBe('demasiados-intentos')
    expect(authErrorKey({ code: 'over_email_send_rate_limit', status: 429 })).toBe('demasiados-intentos')
    expect(authErrorKey({ status: 429 })).toBe('demasiados-intentos')
  })

  it('distingue los fallos de red', () => {
    expect(authErrorKey({ name: 'AuthRetryableFetchError', status: 0 })).toBe('red')
    expect(authErrorKey(new TypeError('Failed to fetch'))).toBe('red')
  })

  it('cae en un mensaje genérico ante lo desconocido', () => {
    expect(authErrorKey({ code: 'algo_nuevo', status: 500 })).toBe('desconocido')
    expect(authErrorKey(null)).toBe('desconocido')
    expect(authErrorKey('texto')).toBe('desconocido')
  })
})

describe('validateCredentials', () => {
  it('acepta un correo y una contraseña válidos', () => {
    expect(validateCredentials('ana@example.com', 'abcdefg1', 'registro')).toBeNull()
    expect(validateCredentials('  ana@example.com ', 'x', 'entrar')).toBeNull()
  })

  it('exige un correo con forma de correo', () => {
    expect(validateCredentials('ana', 'abcdefg1', 'entrar')).toBe('correo-invalido')
    expect(validateCredentials('ana@', 'abcdefg1', 'registro')).toBe('correo-invalido')
    expect(validateCredentials('', 'abcdefg1', 'registro')).toBe('correo-invalido')
    expect(validateCredentials(`${'a'.repeat(250)}@example.com`, 'abcdefg1', 'registro')).toBe('correo-invalido')
  })

  it('al registrarse pide 8 caracteres o más, con letras y números', () => {
    expect(validateCredentials('ana@example.com', 'abc1', 'registro')).toBe('contrasena-debil')
    expect(validateCredentials('ana@example.com', 'abcdefgh', 'registro')).toBe('contrasena-debil')
    expect(validateCredentials('ana@example.com', '12345678', 'registro')).toBe('contrasena-debil')
    expect(validateCredentials('ana@example.com', 'x'.repeat(73) + '1', 'registro')).toBe('contrasena-debil')
  })

  it('al entrar solo exige que haya contraseña', () => {
    expect(validateCredentials('ana@example.com', '', 'entrar')).toBe('contrasena-vacia')
  })
})
