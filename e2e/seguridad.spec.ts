import { expect, test } from '@playwright/test'

test('sirve las cabeceras de seguridad y la CSP no bloquea nada', async ({ page }) => {
  const violations: string[] = []
  await page.exposeFunction('reportViolation', (v: string) => violations.push(v))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { reportViolation: (v: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
    )
  })
  const response = await page.goto('/')
  const headers = response!.headers()
  expect(headers['content-security-policy']).toContain("object-src 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')

  await expect(page.locator('canvas')).toBeVisible()
  // Recorre lo que más recursos usa: modelo, texturas y exportación.
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: /^(Exportar|Export)$/ }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Cuadrada|Square/ }).click()
  await download
  expect(violations).toEqual([])
})

test('un enlace con contenido hostil no inyecta HTML', async ({ page }) => {
  // Nombre de diseño con HTML: debe mostrarse como texto, no ejecutarse.
  await page.goto('/')
  await page.evaluate(() => ((window as unknown as { pwned?: boolean }).pwned = false))
  await page.getByRole('button', { name: /Mis diseños|My designs/ }).click()
  const dialog = page.getByRole('dialog')
  const name = dialog.getByRole('textbox')
  await name.fill('<img src=x onerror="window.pwned=true">')
  await name.press('Enter')
  await expect(dialog.getByRole('listitem')).toHaveCount(1, { timeout: 15_000 })
  await page.reload()
  await page.getByRole('button', { name: /Mis diseños|My designs/ }).click()
  await expect(page.getByText('<img src=x onerror="window.pwned=true">').first()).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { pwned?: boolean }).pwned ?? false)).toBe(false)
})
