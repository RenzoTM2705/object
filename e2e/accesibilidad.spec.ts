import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Normas WCAG 2.2 A y AA. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function audit(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(TAGS)
  if (include) builder = builder.include(include)
  const { violations } = await builder.analyze()
  // Mensaje legible: regla, impacto y los primeros nodos afectados.
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join('\n  ')}`)
  expect(report, report.join('\n')).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
})

test('estado inicial sin infracciones', async ({ page }) => {
  await audit(page)
})

test('pieza seleccionada y accesorios sin infracciones', async ({ page }) => {
  const isMobile = (page.viewportSize()?.width ?? 1280) < 1024
  const scope = isMobile ? page.getByRole('region', { name: 'Piezas del producto' }) : page.getByRole('navigation', { name: 'Piezas del producto' })
  await scope.getByRole('button', { name: 'Paneles laterales', exact: true }).click()
  await audit(page)
  if (isMobile) {
    await page.getByRole('button', { name: 'Accesorios' }).click()
    await audit(page)
  }
})

test('Mis diseños sin infracciones', async ({ page }) => {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await audit(page, 'dialog[open]')
})

test('Resumen y cotización con errores sin infracciones', async ({ page }) => {
  await page.getByRole('button', { name: 'Cotizar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Resumen y cotización' })
  await dialog.getByRole('button', { name: 'Preparar solicitud' }).click()
  await expect(dialog.getByText('Revisa los campos marcados.')).toBeVisible()
  await audit(page, 'dialog[open]')
})

test('aviso de enlace sin infracciones', async ({ page }) => {
  await page.goto('/?c=v1.roto')
  await expect(page.getByText('El enlace no es válido. Se muestra el diseño original.')).toBeVisible()
  await audit(page)
})

test('la vista 3D se gira con el teclado', async ({ page }) => {
  const viewer = page.getByRole('application', { name: /Zapatilla Meridiano en 3D/ })
  await viewer.focus()
  await page.waitForTimeout(500)
  const before = await viewer.screenshot()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('+')
  await page.waitForTimeout(300)
  expect((await viewer.screenshot()).equals(before)).toBe(false)
})

test('el foco vuelve al botón al cerrar un diálogo', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Cotizar' })
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Resumen y cotización' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
})

test('sin desplazamiento horizontal a 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0)
})
