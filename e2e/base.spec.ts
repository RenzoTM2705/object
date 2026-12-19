import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

/** El editor visible: flotante en escritorio, cajón en móvil. */
const editor = (page: Page) => page.locator('section:visible').filter({ has: page.getByRole('radio') })

async function choosePart(page: Page, es: string) {
  const isMobile = (page.viewportSize()?.width ?? 1280) < 1024
  const scope = isMobile ? page.getByRole('region', { name: 'Piezas del producto' }) : page.getByRole('navigation', { name: 'Piezas del producto' })
  await scope.getByRole('button', { name: es, exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
})

test('cambia de idioma y lo recuerda', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Meridiano' })).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()

  await page.evaluate(() => localStorage.getItem('object:idioma')).then((v) => expect(v).toBe('en'))
  await page.getByRole('button', { name: 'Español' }).click()
  await expect(page.getByRole('button', { name: 'Deshacer' })).toBeVisible()
})

test('edita material y color de una pieza y deshace el cambio', async ({ page }) => {
  await page.goto('/')
  const undo = page.getByRole('button', { name: 'Deshacer' })
  await expect(undo).toBeDisabled()

  await choosePart(page, 'Paneles laterales')
  const panel = editor(page)
  await expect(panel.getByRole('heading', { name: 'Paneles laterales' })).toBeVisible()

  await panel.getByTitle('Lacre').click()
  await panel.getByText('Cuero liso', { exact: true }).click()
  await expect(panel.getByText('Cuero liso, lacre')).toBeVisible()
  await expect(panel.getByRole('radio', { name: 'Lacre' })).toBeChecked()

  await undo.click()
  await expect(panel.getByText('Ante, lacre')).toBeVisible()
  await page.getByRole('button', { name: 'Restablecer' }).click()
  await expect(panel.getByText('Ante, grafito')).toBeVisible()
})

test('activa un accesorio y edita su pieza', async ({ page }) => {
  await page.goto('/')
  const isMobile = (page.viewportSize()?.width ?? 1280) < 1024
  if (isMobile) await page.getByRole('button', { name: 'Accesorios', exact: true }).click()
  const plate = page.getByRole('switch', { name: 'Placa del talón' })
  await expect(plate).not.toBeChecked()
  await page.getByText('Monograma O en la parte trasera').filter({ visible: true }).click()
  // Al activarlo se abre su pieza en el editor.
  await expect(editor(page).getByRole('heading', { name: 'Placa del talón' })).toBeVisible()
  await editor(page).getByText('Metal pulido', { exact: true }).click()
  await expect(editor(page).getByText('Metal pulido, plata')).toBeVisible()

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(editor(page)).toHaveCount(0)
})

test('cambia de vista y compara con el original', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/Cargando la zapatilla/)).toHaveCount(0, { timeout: 15_000 })
  await page.getByRole('group', { name: 'Vistas' }).getByRole('button', { name: 'Trasera' }).click()

  const compare = page.getByRole('button', { name: 'Comparar' })
  await compare.hover()
  await page.mouse.down()
  await expect(page.getByText('Diseño original', { exact: true })).toBeVisible()
  await page.mouse.up()
  await expect(page.getByText('Diseño original', { exact: true })).toHaveCount(0)

  // Con teclado: mantener Espacio.
  await compare.focus()
  await page.keyboard.down(' ')
  await expect(compare).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.up(' ')
  await expect(compare).toHaveAttribute('aria-pressed', 'false')

  await page.getByRole('button', { name: 'Fijar la combinación actual como referencia' }).click()
  await compare.hover()
  await page.mouse.down()
  await expect(page.getByText('Referencia', { exact: true })).toBeVisible()
  await page.mouse.up()
})

test('el enlace reproduce el diseño en otra pestaña', async ({ page, context }) => {
  await page.goto('/')
  await choosePart(page, 'Paneles laterales')
  await editor(page).getByTitle('Lacre').click()
  await expect(editor(page).getByText('Ante, lacre')).toBeVisible()
  await expect(page).toHaveURL(/\?c=v1\./, { timeout: 15_000 })

  const other = await context.newPage()
  await other.goto(page.url())
  await expect(other.getByText('Diseño cargado desde el enlace.')).toBeVisible()
  await choosePart(other, 'Paneles laterales')
  await expect(editor(other).getByText('Ante, lacre')).toBeVisible()
})

test('un enlace manipulado muestra el original y avisa', async ({ page }) => {
  await page.goto('/?c=v1.esto-no-vale')
  await expect(page.getByText('El enlace no es válido. Se muestra el diseño original.')).toBeVisible()
  await expect(page).not.toHaveURL(/\?c=/)
})

test('guarda un diseño y lo vuelve a abrir', async ({ page }) => {
  await page.goto('/')
  await choosePart(page, 'Paneles laterales')
  await editor(page).getByTitle('Oliva').click()

  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const dialog = page.getByRole('dialog', { name: 'Mis diseños' })
  await dialog.getByLabel('Nombre del diseño').fill('Oliva de prueba')
  await dialog.getByRole('button', { name: 'Guardar este diseño' }).click()
  await expect(dialog.getByText('Oliva de prueba')).toBeVisible({ timeout: 15_000 })
  await dialog.getByRole('button', { name: 'Cerrar' }).click()

  await page.getByRole('button', { name: 'Restablecer' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await dialog.getByRole('button', { name: 'Abrir', exact: true }).click()
  await expect(dialog).toBeHidden()
  await choosePart(page, 'Paneles laterales')
  await expect(editor(page).getByText('Ante, oliva')).toBeVisible()
})

test('descarga la ficha técnica en PNG', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await page.getByRole('button', { name: 'Cotizar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Resumen y cotización' })
  await expect(dialog.getByText('Paneles laterales')).toBeVisible()

  const download = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Ficha técnica/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('meridiano-ficha.png')
  const bytes = await readFile((await file.path())!)
  // Cabecera PNG y tamaño de la ficha (ancho y alto en la cabecera IHDR).
  expect(bytes.subarray(1, 4).toString()).toBe('PNG')
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1240, 1754])
})

test('valida la solicitud de cotización y confirma que es una demo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Cotizar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Resumen y cotización' })

  await dialog.getByRole('button', { name: 'Preparar solicitud' }).click()
  await expect(dialog.getByText('Revisa los campos marcados.')).toBeVisible()
  await expect(dialog.getByLabel('Nombre')).toBeFocused()

  await dialog.getByLabel('Nombre').fill('Ana Ruiz')
  await dialog.getByLabel('Correo electrónico').fill('ana@ejemplo.com')
  await dialog.getByLabel('Empresa', { exact: true }).check()
  await dialog.getByRole('button', { name: 'Preparar solicitud' }).click()
  await expect(dialog.getByText('Escribe el nombre de la empresa.')).toBeVisible()

  await dialog.getByRole('textbox', { name: 'Empresa' }).fill('Taller Sur')
  await dialog.getByLabel('Pares').fill('24')
  await dialog.getByRole('button', { name: 'Preparar solicitud' }).click()
  await expect(dialog.getByText('Solicitud preparada')).toBeVisible()
  await expect(dialog.getByText('Ana Ruiz, Taller Sur')).toBeVisible()
  await expect(dialog.getByText(/24 pares/)).toBeVisible()
})

test('carga la zapatilla en 3D', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.getByText(/Cargando la zapatilla/)).toHaveCount(0, { timeout: 15_000 })
  await expect(page.getByText('Este navegador no puede mostrar la vista 3D', { exact: false })).toHaveCount(0)
})

test('no hay errores en consola', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(errors).toEqual([])
})
