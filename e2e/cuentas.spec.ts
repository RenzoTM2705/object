import AxeBuilder from '@axe-core/playwright'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import { PASSWORD, createUser, emailLink, openAccount, otherBrowser, signIn, uniqueEmail } from './support/cuentas.ts'

const FIXTURE = fileURLToPath(new URL('./fixtures/lampara.glb', import.meta.url))

// Necesitan el Supabase local: contra un despliegue (E2E_URL) no se crean cuentas.
test.skip(!!process.env.E2E_URL, 'Las pruebas de cuentas solo corren contra el Supabase local')

async function watchCsp(page: Page): Promise<string[]> {
  const violations: string[] = []
  await page.exposeFunction('reportViolation', (v: string) => violations.push(v))
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { reportViolation: (v: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
    ),
  )
  return violations
}

async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('dialog[open]').analyze()
  expect(violations.map((v) => v.id)).toEqual([])
}

async function saveDesign(page: Page, name: string) {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const designs = page.getByRole('dialog', { name: 'Mis diseños' })
  await designs.getByLabel('Nombre del diseño').fill(name)
  await designs.getByRole('button', { name: 'Guardar este diseño' }).click()
  await expect(designs.getByRole('listitem').filter({ hasText: name })).toBeVisible()
  await page.keyboard.press('Escape')
}

async function designNames(page: Page): Promise<string[]> {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  const designs = page.getByRole('dialog', { name: 'Mis diseños' })
  await expect(designs.getByText('Cargando diseños…')).toHaveCount(0)
  await expect(designs.getByText(/Aún no hay diseños guardados|uardado el/).first()).toBeVisible()
  const names = await designs.getByRole('listitem').locator('p:first-of-type').allTextContents()
  await page.keyboard.press('Escape')
  return names
}

async function importLamp(page: Page) {
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await page.getByRole('dialog', { name: 'Mis diseños' }).locator('input[type=file]').setInputFiles(FIXTURE)
  await page.getByRole('dialog', { name: 'Preparar modelo' }).getByRole('button', { name: 'Abrir modelo' }).click()
  await expect(page).toHaveTitle('OBJECT · Lampara')
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('object:idioma', 'es'))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
})

test('crea una cuenta, confirma el correo y entra', async ({ page }) => {
  const email = uniqueEmail('registro')
  const violations = await watchCsp(page)
  await page.reload()

  const dialog = await openAccount(page)
  await axe(page)
  await dialog.getByRole('tab', { name: 'Crear cuenta' }).click()
  await dialog.getByLabel('Correo electrónico').fill(email)
  await dialog.getByLabel('Contraseña').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(dialog.getByRole('status')).toContainText(`Te enviamos un enlace a ${email} para confirmar la cuenta.`)

  // Sin confirmar todavía no se puede entrar.
  await dialog.getByRole('tab', { name: 'Entrar' }).click()
  await dialog.getByLabel('Correo electrónico').fill(email)
  await dialog.getByLabel('Contraseña').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Confirma tu correo antes de entrar.')
  await page.keyboard.press('Escape')

  await page.goto(await emailLink(email))
  await expect(page.getByText(`Sesión iniciada como ${email}.`)).toBeVisible()
  await expect(page).toHaveURL(/^[^#]*$/)
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await expect(page.getByRole('dialog', { name: 'Mis diseños' }).getByText(`Se guardan en tu cuenta, ${email}.`)).toBeVisible()
  expect(violations).toEqual([])
})

test('explica cada error al entrar y al crear la cuenta', async ({ page }) => {
  const email = uniqueEmail('errores')
  await createUser(email)
  const dialog = await openAccount(page)

  await dialog.getByRole('tab', { name: 'Entrar' }).click()
  await dialog.getByLabel('Correo electrónico').fill(email)
  await dialog.getByLabel('Contraseña').fill('Incorrecta99')
  await dialog.getByRole('button', { name: 'Entrar' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('El correo o la contraseña no son correctos.')
  await expect(dialog.getByLabel('Contraseña')).toHaveValue('')

  await dialog.getByLabel('Correo electrónico').fill('sin-arroba')
  await dialog.getByLabel('Contraseña').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Escribe un correo válido, como nombre@ejemplo.com.')

  await dialog.getByRole('tab', { name: 'Crear cuenta' }).click()
  await dialog.getByLabel('Correo electrónico').fill(uniqueEmail('debil'))
  await dialog.getByLabel('Contraseña').fill('corta')
  await dialog.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('La contraseña necesita al menos 8 caracteres, con letras y números.')
  await axe(page)
})

test('recupera la contraseña con el enlace del correo', async ({ page }) => {
  const email = uniqueEmail('recuperar')
  await createUser(email)
  const dialog = await openAccount(page)
  await dialog.getByRole('button', { name: '¿Olvidaste la contraseña?' }).click()
  await dialog.getByLabel('Correo electrónico').fill(email)
  await dialog.getByRole('button', { name: 'Enviar enlace' }).click()
  await expect(dialog.getByRole('status')).toHaveText('Si hay una cuenta con ese correo, te llegará un enlace para elegir una contraseña nueva.')
  await page.keyboard.press('Escape')

  await page.goto(await emailLink(email))
  const recovery = page.getByRole('dialog', { name: 'Nueva contraseña' })
  await expect(recovery).toBeVisible()
  await axe(page)
  await recovery.getByLabel('Contraseña nueva').fill('corta')
  await recovery.getByRole('button', { name: 'Guardar contraseña' }).click()
  await expect(recovery.getByRole('alert')).toHaveText('La contraseña necesita al menos 8 caracteres, con letras y números.')
  await recovery.getByLabel('Contraseña nueva').fill('Renovada5678')
  await recovery.getByRole('button', { name: 'Guardar contraseña' }).click()
  await expect(page.getByText('Contraseña actualizada.')).toBeVisible()
  await expect(recovery).toBeHidden()

  // Sale y vuelve a entrar con la nueva; la antigua ya no sirve.
  const account = await openAccount(page)
  await account.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByText('Sesión cerrada.')).toBeVisible()
  const again = await openAccount(page)
  await again.getByRole('tab', { name: 'Entrar' }).click()
  await again.getByLabel('Correo electrónico').fill(email)
  await again.getByLabel('Contraseña').fill(PASSWORD)
  await again.getByRole('button', { name: 'Entrar' }).click()
  await expect(again.getByRole('alert')).toHaveText('El correo o la contraseña no son correctos.')
  await page.keyboard.press('Escape')
  await signIn(page, email, 'Renovada5678')
})

test('la sesión sobrevive a recargar y al salir vuelven los diseños del navegador', async ({ page }) => {
  const email = uniqueEmail('sesion')
  await createUser(email)
  await saveDesign(page, 'Solo en este navegador')

  await signIn(page, email)
  expect(await designNames(page)).toEqual([])
  await saveDesign(page, 'En mi cuenta')

  await page.reload()
  await page.getByRole('button', { name: 'Mis diseños' }).click()
  await expect(page.getByRole('dialog', { name: 'Mis diseños' }).getByText(`Se guardan en tu cuenta, ${email}.`)).toBeVisible()
  await page.keyboard.press('Escape')
  expect(await designNames(page)).toEqual(['En mi cuenta'])

  const account = await openAccount(page)
  await account.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByText('Sesión cerrada.')).toBeVisible()
  expect(await designNames(page)).toEqual(['Solo en este navegador'])
})

test('los diseños de la cuenta se ven desde otro navegador y no los ve otra cuenta', async ({ page, browser }, testInfo) => {
  const ana = uniqueEmail('ana')
  const beto = uniqueEmail('beto')
  await createUser(ana)
  await createUser(beto)
  await signIn(page, ana)
  await saveDesign(page, 'Diseño de Ana')

  const elsewhere = await otherBrowser(browser, testInfo)
  await elsewhere.goto('/')
  await signIn(elsewhere, ana)
  expect(await designNames(elsewhere)).toEqual(['Diseño de Ana'])

  const intruder = await otherBrowser(browser, testInfo)
  await intruder.goto('/')
  await signIn(intruder, beto)
  expect(await designNames(intruder)).toEqual([])
})

test('«Ver galería» de la cuenta abre en otra pestaña el perfil con sus diseños', async ({ page, context }) => {
  const email = uniqueEmail('galeria')
  await createUser(email)
  await signIn(page, email)
  await saveDesign(page, 'Diseño en la nube')
  const account = await openAccount(page)
  await expect(account.getByRole('button', { name: 'Subir diseños de este navegador' })).toHaveCount(0)
  const opened = context.waitForEvent('page')
  await account.getByRole('button', { name: 'Ver galería' }).click()
  const gallery = await opened
  await expect(gallery).toHaveURL(/\/galeria$/)
  await expect(gallery.getByText(email)).toBeVisible()
  const cards = gallery.getByRole('main').getByRole('listitem')
  await expect(cards.first()).toContainText('Zancada')
  await expect(cards.filter({ hasText: 'Diseño en la nube' })).toBeVisible()
  await expect(gallery.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible()
})

test('un modelo propio guardado en la cuenta se abre en otro navegador con su archivo', async ({ page, browser }, testInfo) => {
  const email = uniqueEmail('modelo')
  await createUser(email)
  await signIn(page, email)
  await importLamp(page)
  await saveDesign(page, 'Lámpara en la nube')

  const elsewhere = await otherBrowser(browser, testInfo)
  const violations = await watchCsp(elsewhere)
  await elsewhere.goto('/')
  await signIn(elsewhere, email)
  await elsewhere.getByRole('button', { name: 'Mis diseños' }).click()
  await elsewhere.getByRole('dialog', { name: 'Mis diseños' }).getByRole('listitem').filter({ hasText: 'Lámpara en la nube' }).getByRole('button', { name: 'Abrir' }).click()
  await expect(elsewhere).toHaveTitle('OBJECT · Lampara')
  await expect(elsewhere.getByRole('application', { name: /^Lampara en 3D/ })).toBeVisible()
  expect(violations).toEqual([])
})

test('comparte un modelo propio por enlace y cualquiera lo abre sin cuenta', async ({ page, browser, context }, testInfo) => {
  const email = uniqueEmail('compartir')
  await createUser(email)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  // La hoja nativa de compartir no se puede automatizar: se usa el portapapeles.
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'share', { value: undefined }))
  await page.reload()
  await signIn(page, email)
  await importLamp(page)

  await page.getByRole('button', { name: 'Compartir' }).click()
  await expect(page.getByText('Enlace copiado.')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\/\?s=[A-Za-z0-9]{10,16}$/)

  const visitor = await otherBrowser(browser, testInfo)
  const violations = await watchCsp(visitor)
  await visitor.goto(link)
  await expect(visitor).toHaveTitle('OBJECT · Lampara')
  await expect(visitor.getByRole('application', { name: /^Lampara en 3D/ })).toBeVisible()
  await visitor.getByRole('button', { name: 'Mis diseños' }).click()
  await expect(visitor.getByRole('dialog', { name: 'Mis diseños' }).getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
  expect(violations).toEqual([])
})

test('un enlace compartido que no existe lo explica', async ({ page }) => {
  await page.goto('/?s=noexiste12345')
  await expect(page.getByText('Este enlace ya no está disponible.', { exact: false })).toBeVisible()
  await expect(page).toHaveTitle('OBJECT · Zancada')
})
