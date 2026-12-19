import { describe, expect, it, vi } from 'vitest'
import { createAuthStore, type AuthClient, type AuthEvent } from './auth'

type Listener = (event: AuthEvent, session: { user: { id: string; email?: string } } | null) => void

function fakeClient(initial: { user: { id: string; email?: string } } | null = null) {
  let listener: Listener | null = null
  const ok = { data: {}, error: null }
  const auth = {
    getSession: vi.fn(async () => ({ data: { session: initial }, error: null })),
    onAuthStateChange: vi.fn((cb: Listener) => {
      listener = cb
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    }),
    signInWithPassword: vi.fn<(c: { email: string; password: string }) => Promise<{ data: unknown; error: unknown }>>(async () => ok),
    signUp: vi.fn<(c: unknown) => Promise<{ data: { session: unknown }; error: unknown }>>(async () => ({ data: { session: null }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    resetPasswordForEmail: vi.fn<(email: string, options?: unknown) => Promise<{ data: unknown; error: unknown }>>(async () => ok),
    updateUser: vi.fn<(attributes: { password: string }) => Promise<{ data: unknown; error: unknown }>>(async () => ok),
  }
  return { client: { auth } as unknown as AuthClient, auth, emit: (event: AuthEvent, session: Parameters<Listener>[1]) => listener?.(event, session) }
}

const user = { user: { id: 'u-1', email: 'ana@example.com' } }
const redirectTo = () => 'http://localhost:4173/'

describe('sesión', () => {
  it('sin configuración de Supabase queda desactivada', async () => {
    const store = createAuthStore(null, { redirectTo })
    await store.getState().start()
    expect(store.getState().status).toBe('desactivado')
    expect((await store.getState().signIn('ana@example.com', 'abcdefg1')).ok).toBe(false)
  })

  it('arranca sin sesión y pasa a conectado al entrar', async () => {
    const fake = fakeClient()
    const store = createAuthStore(async () => fake.client, { redirectTo })
    expect(store.getState().status).toBe('desconocido')
    await store.getState().start()
    expect(store.getState().status).toBe('anonimo')

    fake.emit('SIGNED_IN', user)
    expect(store.getState()).toMatchObject({ status: 'conectado', email: 'ana@example.com', userId: 'u-1' })
    fake.emit('SIGNED_OUT', null)
    expect(store.getState()).toMatchObject({ status: 'anonimo', email: null, userId: null })
  })

  it('recupera la sesión guardada', async () => {
    const fake = fakeClient(user)
    const store = createAuthStore(async () => fake.client, { redirectTo })
    await store.getState().start()
    expect(store.getState()).toMatchObject({ status: 'conectado', email: 'ana@example.com' })
  })

  it('arrancar dos veces no carga el cliente dos veces', async () => {
    const fake = fakeClient()
    const load = vi.fn(async () => fake.client)
    const store = createAuthStore(load, { redirectTo })
    await Promise.all([store.getState().start(), store.getState().start()])
    expect(load).toHaveBeenCalledTimes(1)
    expect(fake.auth.onAuthStateChange).toHaveBeenCalledTimes(1)
  })

  it('el enlace de recuperación abre el paso de nueva contraseña', async () => {
    const fake = fakeClient()
    const store = createAuthStore(async () => fake.client, { redirectTo })
    await store.getState().start()
    fake.emit('PASSWORD_RECOVERY', user)
    expect(store.getState().status).toBe('recuperando')
    expect(await store.getState().updatePassword('nueva1234')).toEqual({ ok: true })
    expect(fake.auth.updateUser).toHaveBeenCalledWith({ password: 'nueva1234' })
    expect(store.getState().status).toBe('conectado')
  })

  it('si no se puede cargar el cliente, queda sin sesión y lo avisa al entrar', async () => {
    const store = createAuthStore(async () => Promise.reject(new TypeError('Failed to fetch')), { redirectTo })
    await store.getState().start()
    expect(store.getState().status).toBe('anonimo')
    expect(await store.getState().signIn('ana@example.com', 'abcdefg1')).toEqual({ ok: false, error: 'red' })
  })
})

describe('acciones', () => {
  async function ready() {
    const fake = fakeClient()
    const store = createAuthStore(async () => fake.client, { redirectTo })
    await store.getState().start()
    return { fake, store }
  }

  it('entra con correo y contraseña, con el correo sin espacios', async () => {
    const { fake, store } = await ready()
    expect(await store.getState().signIn('  ana@example.com ', 'abcdefg1')).toEqual({ ok: true })
    expect(fake.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'abcdefg1' })
  })

  it('traduce el error al entrar y no cambia la sesión', async () => {
    const { fake, store } = await ready()
    fake.auth.signInWithPassword.mockResolvedValueOnce({ data: {}, error: { code: 'invalid_credentials', status: 400 } })
    expect(await store.getState().signIn('ana@example.com', 'mala1234')).toEqual({ ok: false, error: 'credenciales' })
    expect(store.getState().status).toBe('anonimo')
  })

  it('valida antes de llamar a Supabase', async () => {
    const { fake, store } = await ready()
    expect(await store.getState().signIn('ana', 'abcdefg1')).toEqual({ ok: false, error: 'correo-invalido' })
    expect(await store.getState().signUp('ana@example.com', 'corta1')).toEqual({ ok: false, error: 'contrasena-debil' })
    expect(await store.getState().updatePassword('sinnumeros')).toEqual({ ok: false, error: 'contrasena-debil' })
    expect(fake.auth.signInWithPassword).not.toHaveBeenCalled()
    expect(fake.auth.signUp).not.toHaveBeenCalled()
    expect(fake.auth.updateUser).not.toHaveBeenCalled()
  })

  it('al registrarse pide confirmar el correo y vuelve a esta página', async () => {
    const { fake, store } = await ready()
    expect(await store.getState().signUp('ana@example.com', 'abcdefg1')).toEqual({ ok: true, confirm: true })
    expect(fake.auth.signUp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'abcdefg1',
      options: { emailRedirectTo: 'http://localhost:4173/' },
    })
  })

  it('si el registro ya abre sesión, no pide confirmación', async () => {
    const { fake, store } = await ready()
    fake.auth.signUp.mockResolvedValueOnce({ data: { session: user }, error: null })
    expect(await store.getState().signUp('ana@example.com', 'abcdefg1')).toEqual({ ok: true, confirm: false })
  })

  it('pide el enlace de recuperación con la dirección de vuelta', async () => {
    const { fake, store } = await ready()
    expect(await store.getState().requestReset(' ana@example.com ')).toEqual({ ok: true })
    expect(fake.auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@example.com', { redirectTo: 'http://localhost:4173/' })
  })

  it('cierra la sesión', async () => {
    const { fake, store } = await ready()
    fake.emit('SIGNED_IN', user)
    await store.getState().signOut()
    expect(fake.auth.signOut).toHaveBeenCalled()
    expect(store.getState().status).toBe('anonimo')
  })
})
