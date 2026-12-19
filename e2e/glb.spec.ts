import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const FIXTURE = fileURLToPath(new URL('./fixtures/lampara.glb', import.meta.url))

interface GlbJson {
  nodes: { name: string }[]
  extensionsRequired?: string[]
  scenes: { extras?: { object?: { formato: number; configuration: { productId: string; parts: Record<string, { materialId: string; color: string }> }; product?: { name: string } } } }[]
}

function readJson(buffer: Buffer): GlbJson {
  expect(buffer.toString('ascii', 0, 4)).toBe('glTF')
  return JSON.parse(buffer.toString('utf8', 20, 20 + buffer.readUInt32LE(12))) as GlbJson
}

/** Mismo GLB con otro bloque JSON (rellenado a múltiplo de 4, como exige el formato). */
function withJson(buffer: Buffer, json: GlbJson): Buffer {
  const oldLength = buffer.readUInt32LE(12)
  let text = JSON.stringify(json)
  while (Buffer.byteLength(text) % 4) text += ' '
  const chunk = Buffer.from(text)
  const rest = buffer.subarray(20 + oldLength)
  const out = Buffer.concat([buffer.subarray(0, 20), chunk, rest])
  out.writeUInt32LE(out.length, 8)
  out.writeUInt32LE(chunk.length, 12)
  return out
}

async function exportGlb(page: Page): Promise<Buffer> {
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Archivo GLB/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/modelo-3d\.glb$/)
  const buffer = await readFile((await file.path())!)
  await page.keyboard.press('Escape')
  return buffer
}

async function openFile(page: Page, file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]) {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await page.getByRole('dialog', { name: 'Mis diseños' }).locator('input[type=file]').setInputFiles(file)
}

const partsList = (page: Page) =>
  (page.viewportSize()?.width ?? 1280) < 1024
    ? page.getByRole('region', { name: 'Piezas del producto' })
    : page.getByRole('navigation', { name: 'Piezas del producto' })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
})

test('exporta un GLB editable con una malla por pieza y la configuración', async ({ page }) => {
  const json = readJson(await exportGlb(page))
  expect(json.extensionsRequired ?? []).toEqual([])
  expect(json.nodes.map((n) => n.name)).toContain('Paneles laterales')
  const object = json.scenes[0]?.extras?.object
  expect(object?.formato).toBe(1)
  expect(object?.configuration.productId).toBe('zapatilla-alta')
  expect(object?.product).toBeUndefined()
})

test('reabre un GLB exportado y se puede deshacer', async ({ page }) => {
  const buffer = await exportGlb(page)
  const json = readJson(buffer)
  json.scenes[0]!.extras!.object!.configuration.parts.laterales = { materialId: 'ante', color: '#8a161a' }
  await openFile(page, { name: 'lacre.glb', mimeType: 'model/gltf-binary', buffer: withJson(buffer, json) })
  await expect(page.getByText('«lacre.glb» abierto. Puedes deshacerlo.')).toBeVisible()
  await expect(page).toHaveURL(/\?c=v1\./)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page).not.toHaveURL(/\?c=/)
})

test('avisa de archivos que no son GLB', async ({ page }) => {
  await openFile(page, { name: 'nota.glb', mimeType: 'model/gltf-binary', buffer: Buffer.from('esto no es un modelo') })
  await expect(page.getByText('El archivo no es un modelo GLB que se pueda abrir.')).toBeVisible()
})

test('importa un modelo propio, lo guarda y vuelve a la demo', async ({ page }) => {
  const violations: string[] = []
  await page.exposeFunction('reportViolation', (v: string) => violations.push(v))
  await page.evaluate(() =>
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { reportViolation: (v: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
    ),
  )

  await openFile(page, FIXTURE)
  const dialog = page.getByRole('dialog', { name: 'Preparar modelo' })
  await expect(dialog.getByText('lampara.glb, 4 mallas')).toBeVisible()
  const { violations: axe } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('dialog[open]').analyze()
  expect(axe.map((v) => v.id)).toEqual([])

  await dialog.getByLabel('Nombre de la pieza 4').fill('Tulipa')
  await dialog.getByLabel('Grupo de Tulipa').fill('Luz')
  await dialog.getByRole('button', { name: 'Abrir modelo' }).click()
  await expect(page.getByText('«Lampara» abierto.', { exact: false })).toBeVisible()
  await expect(page).toHaveTitle('OBJECT · Lampara')
  await expect(partsList(page).getByRole('button', { name: 'Tulipa', exact: true })).toBeAttached()
  await expect(page.getByRole('application', { name: /^Lampara en 3D/ })).toBeVisible()

  // No cabe en un enlace: Compartir lo explica.
  await page.getByRole('button', { name: 'Compartir' }).click()
  await expect(page.getByText('Los modelos propios no se pueden compartir por enlace.', { exact: false })).toBeVisible()

  // Se exporta con su definición.
  const json = readJson(await exportGlb(page))
  expect(json.scenes[0]?.extras?.object?.product?.name).toBe('Lampara')
  expect(json.nodes.map((n) => n.name).sort()).toEqual(['Base', 'Bombilla', 'Brazo', 'Tulipa'])

  // Se guarda con el archivo y sobrevive a recargar la página.
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const designs = page.getByRole('dialog', { name: 'Mis diseños' })
  await designs.getByLabel('Nombre del diseño').fill('Lámpara de estudio')
  await designs.getByRole('button', { name: 'Guardar este diseño' }).click()
  await expect(designs.getByText('Lampara, guardado el', { exact: false })).toBeVisible()
  await page.goto('/galeria')
  await page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Zancada', exact: true }) }).getByRole('button', { name: 'Abrir' }).click()
  await expect(page).toHaveTitle('OBJECT · Zancada')

  await page.reload()
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await designs.getByRole('listitem').filter({ hasText: 'Lámpara de estudio' }).getByRole('button', { name: 'Abrir' }).click()
  await expect(page).toHaveTitle('OBJECT · Lampara')
  await expect(partsList(page).getByRole('button', { name: 'Tulipa', exact: true })).toBeAttached()
  expect(violations).toEqual([])
})

test('renombra un modelo importado y sus piezas después de abrirlo', async ({ page }) => {
  await openFile(page, FIXTURE)
  await page.getByRole('dialog', { name: 'Preparar modelo' }).getByRole('button', { name: 'Abrir modelo' }).click()
  await expect(page).toHaveTitle('OBJECT · Lampara')

  // Se llega desde «Mis diseños» en cualquier tamaño de pantalla.
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await page.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: 'Editar modelo' }).click()
  const dialog = page.getByRole('dialog', { name: 'Editar modelo' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Nombre del modelo')).toHaveValue('Lampara')
  const { violations: axe } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('dialog[open]').analyze()
  expect(axe.map((v) => v.id)).toEqual([])

  // Dos piezas con el mismo nombre no se aceptan.
  await dialog.getByLabel('Nombre de la pieza 4').fill('base')
  await dialog.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Ya hay una pieza llamada «base».')
  await expect(page).toHaveTitle('OBJECT · Lampara')

  await dialog.getByLabel('Nombre del modelo').fill('Lámpara de estudio')
  await dialog.getByLabel('Nombre de la pieza 4').fill('Tulipa')
  await dialog.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Cambios guardados en «Lámpara de estudio».')).toBeVisible()
  await expect(page).toHaveTitle('OBJECT · Lámpara de estudio')
  await expect(partsList(page).getByRole('button', { name: 'Tulipa', exact: true })).toBeAttached()
  await expect(partsList(page).getByRole('button', { name: 'Pantalla', exact: true })).toHaveCount(0)
  await expect(page.getByRole('application', { name: /^Lámpara de estudio en 3D/ })).toBeVisible()

  // Los nombres nuevos viajan en el GLB exportado.
  const json = readJson(await exportGlb(page))
  expect(json.scenes[0]?.extras?.object?.product?.name).toBe('Lámpara de estudio')
  expect(json.nodes.map((n) => n.name).sort()).toEqual(['Base', 'Bombilla', 'Brazo', 'Tulipa'])

  // Y en «Mis diseños», también al recargar.
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const designs = page.getByRole('dialog', { name: 'Mis diseños' })
  await designs.getByLabel('Nombre del diseño').fill('Estudio')
  await designs.getByRole('button', { name: 'Guardar este diseño' }).click()
  await expect(designs.getByText('Lámpara de estudio, guardado el', { exact: false })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await designs.getByRole('listitem').filter({ hasText: 'Estudio' }).getByRole('button', { name: 'Abrir' }).click()
  await expect(page).toHaveTitle('OBJECT · Lámpara de estudio')
  await expect(partsList(page).getByRole('button', { name: 'Tulipa', exact: true })).toBeAttached()
})

test('cancelar la edición del modelo no cambia nada', async ({ page }) => {
  await openFile(page, FIXTURE)
  await page.getByRole('dialog', { name: 'Preparar modelo' }).getByRole('button', { name: 'Abrir modelo' }).click()
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await page.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: 'Editar modelo' }).click()
  const dialog = page.getByRole('dialog', { name: 'Editar modelo' })
  await dialog.getByLabel('Nombre del modelo').fill('Otro nombre')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveTitle('OBJECT · Lampara')
})

test('la demo no ofrece editar el modelo', async ({ page }) => {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await expect(page.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: 'Editar modelo' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Editar modelo' })).toHaveCount(0)
})
