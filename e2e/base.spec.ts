import { expect, test } from '@playwright/test'

test('carga la aplicación y cambia de idioma', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('OBJECT', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByText('Product configurator')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Product configurator')).toBeVisible()

  await page.getByRole('button', { name: 'Español' }).click()
  await expect(page.getByText('Configurador de producto')).toBeVisible()
})

test('no hay errores en consola', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(errors).toEqual([])
})
