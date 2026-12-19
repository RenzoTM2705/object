import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, type Browser, type Page, type TestInfo } from '@playwright/test'

/**
 * Datos del Supabase local para las pruebas, escritos por
 * `scripts/supabase-env.mjs` en `.env.e2e.local` (no versionado). La clave de
 * servicio es la de desarrollo de la CLI y solo la usan las pruebas, nunca el
 * navegador.
 */
function localEnv(): Record<string, string> {
  const file = fileURLToPath(new URL('../../.env.e2e.local', import.meta.url))
  const env: Record<string, string> = {}
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line)
    if (match) env[match[1] as string] = (match[2] as string).replace(/^"|"$/g, '')
  }
  return env
}

let cached: Record<string, string> | null = null
const env = () => (cached ??= localEnv())

/** Correo único por prueba (cada proyecto y repetición usa el suyo). */
export function uniqueEmail(tag: string): string {
  return `e2e-${tag}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@object.test`
}

export const PASSWORD = 'Prueba1234'

/** Crea un usuario ya confirmado con la API de administración local. */
export async function createUser(email: string, password = PASSWORD): Promise<void> {
  const response = await fetch(`${env().VITE_SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: env().E2E_SUPABASE_SERVICE_KEY as string,
      Authorization: `Bearer ${env().E2E_SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password, email_confirm: true }),
  })
  expect(response.ok, await response.clone().text()).toBe(true)
}

/** Enlace de Supabase Auth del último correo recibido por `email` en Mailpit. */
export async function emailLink(email: string): Promise<string> {
  const base = env().E2E_MAILPIT_URL as string
  let link: string | undefined
  await expect
    .poll(
      async () => {
        const search = await fetch(`${base}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)
        const { messages } = (await search.json()) as { messages: { ID: string }[] }
        const first = messages[0]
        if (!first) return undefined
        const message = (await (await fetch(`${base}/api/v1/message/${first.ID}`)).json()) as { Text: string; HTML: string }
        link = /https?:\/\/[^\s"'<>]+\/auth\/v1\/verify[^\s"'<>]+/.exec(message.HTML || message.Text)?.[0]?.replaceAll('&amp;', '&')
        return link
      },
      { timeout: 15_000 },
    )
    .toBeTruthy()
  return link as string
}

/** Página nueva en otro contexto (otro navegador), con el mismo dispositivo que el proyecto. */
export async function otherBrowser(browser: Browser, testInfo: TestInfo): Promise<Page> {
  const { baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = testInfo.project.use
  const context = await browser.newContext({ baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })
  const page = await context.newPage()
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  return page
}

export async function openAccount(page: Page) {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await page.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: /^(Iniciar sesión|Mi cuenta)$/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Cuenta' })
  await expect(dialog).toBeVisible()
  return dialog
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  const dialog = await openAccount(page)
  await dialog.getByRole('tab', { name: 'Entrar' }).click()
  await dialog.getByLabel('Correo electrónico').fill(email)
  await dialog.getByLabel('Contraseña').fill(password)
  await dialog.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText(`Sesión iniciada como ${email}.`)).toBeVisible()
  await expect(dialog).toBeHidden()
}
