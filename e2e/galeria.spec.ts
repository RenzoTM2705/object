import AxeBuilder from '@axe-core/playwright'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const FIXTURE = fileURLToPath(new URL('./fixtures/lampara.glb', import.meta.url))

async function importLamp(page: Page) {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await page.getByRole('dialog', { name: 'Mis diseños' }).locator('input[type=file]').setInputFiles(FIXTURE)
  await page.getByRole('dialog', { name: 'Preparar modelo' }).getByRole('button', { name: 'Abrir modelo' }).click()
  await expect(page).toHaveTitle('OBJECT · Lampara')
}

async function saveDesign(page: Page, name: string) {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const designs = page.getByRole('dialog', { name: 'Mis diseños' })
  await designs.getByLabel('Nombre del diseño').fill(name)
  await designs.getByRole('button', { name: 'Guardar este diseño' }).click()
  await expect(designs.getByRole('listitem').filter({ hasText: name })).toBeVisible()
  await page.keyboard.press('Escape')
}

const card = (page: Page, name: string) => page.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
})

test('la pestaña solo muestra el nombre del modelo', async ({ page }) => {
  await expect(page).toHaveTitle('OBJECT · Zancada')
})

test('al recargar se mantiene el modelo con el que se trabajaba', async ({ page }) => {
  await importLamp(page)
  await page.reload()
  await expect(page).toHaveTitle('OBJECT · Lampara')
  await expect(page.getByRole('application', { name: /^Lampara en 3D/ })).toBeVisible()
})

test('ya no hay «Volver a Zancada» ni el pin de referencia junto a Comparar', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Fijar la combinación actual como referencia' })).toHaveCount(0)
  await importLamp(page)
  await expect(page.getByRole('button', { name: 'Volver a Zancada' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await expect(page.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: 'Volver a Zancada' })).toHaveCount(0)
})

test('«Ver galería» abre la galería en otra pestaña: Zancada primero y luego los diseños', async ({ page, context }) => {
  await importLamp(page)
  await saveDesign(page, 'Lámpara de estudio')

  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const opened = context.waitForEvent('page')
  await page.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: 'Ver galería' }).click()
  const gallery = await opened
  await expect(gallery).toHaveURL(/\/galeria$/)
  await expect(gallery).toHaveTitle('OBJECT · Galería')
  await expect(gallery.getByRole('heading', { name: 'Galería', level: 1 })).toBeVisible()

  const cards = gallery.getByRole('main').getByRole('listitem')
  await expect(cards.first()).toContainText('Zancada')
  await expect(card(gallery, 'Lámpara de estudio')).toContainText('Modelo propio')
  await expect(card(gallery, 'Zancada').getByRole('button', { name: 'Eliminar' })).toHaveCount(0)

  const { violations } = await new AxeBuilder({ page: gallery }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})

test('desde la galería se abre Zancada o un diseño guardado en el configurador', async ({ page }) => {
  await importLamp(page)
  await saveDesign(page, 'Lámpara de estudio')

  await page.goto('/galeria')
  await card(page, 'Zancada').getByRole('button', { name: 'Abrir' }).click()
  await expect(page).toHaveTitle('OBJECT · Zancada')
  // Abrir Zancada sustituye al modelo propio también tras recargar.
  await page.reload()
  await expect(page).toHaveTitle('OBJECT · Zancada')

  await page.goto('/galeria')
  await card(page, 'Lámpara de estudio').getByRole('button', { name: 'Abrir' }).click()
  await expect(page).toHaveTitle('OBJECT · Lampara')
})

test('en la galería se elimina un diseño', async ({ page }) => {
  await saveDesign(page, 'Para borrar')
  await page.goto('/galeria')
  await card(page, 'Para borrar').getByRole('button', { name: 'Eliminar' }).click()
  await expect(card(page, 'Para borrar')).toHaveCount(0)
  await expect(card(page, 'Zancada')).toBeVisible()
})
