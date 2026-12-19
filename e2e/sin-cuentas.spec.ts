import { expect, test } from '@playwright/test'

// Build sin variables de Supabase (puerto 4174): la app funciona como antes, sin cuentas.
// Contra un despliegue (E2E_URL) se comprueba el propio despliegue solo si no tiene cuentas.
test.use({ baseURL: process.env.E2E_URL ?? 'http://localhost:4174' })
test.skip(!!process.env.E2E_URL && process.env.E2E_CUENTAS === '1', 'El despliegue tiene cuentas')

test('sin Supabase configurado no se ofrece iniciar sesión', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cuenta' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const designs = page.getByRole('dialog', { name: 'Mis diseños' })
  await expect(designs.getByText('Se guardan solo en este navegador.')).toBeVisible()
  await expect(designs.getByRole('button', { name: 'Iniciar sesión' })).toHaveCount(0)
})

test('sin Supabase un enlace de modelo compartido lo explica', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  await page.goto('/?s=abcdefghij12')
  await expect(page.getByText('Este enlace ya no está disponible.', { exact: false })).toBeVisible()
})
