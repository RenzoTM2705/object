import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SECURITY_HEADERS } from './security-headers.ts'

interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[]
}

describe('configuración de despliegue', () => {
  const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as VercelConfig
  const global = Object.fromEntries(vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]))

  it('vercel.json sirve las mismas cabeceras de seguridad que prueban las e2e', () => {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) expect(global[key], key).toBe(value)
  })

  it('los recursos con hash se guardan en caché para siempre', () => {
    const assets = vercel.headers.find((h) => h.source === '/assets/(.*)')!
    expect(assets.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' })
  })
})
