import { expect, test } from '@playwright/test'

/** Presupuestos en KB transferidos (con compresión del servidor). */
const BUDGET = { interfaz: 110, visor: 290, modelo: 500, relieves: 160 }

test('cada recurso se descarga una vez y dentro de presupuesto', async ({ page }) => {
  const sizes = new Map<string, number[]>()
  const pending: Promise<unknown>[] = []
  page.on('requestfinished', (request) => {
    pending.push(record(request))
  })
  async function record(request: import('@playwright/test').Request) {
    const path = new URL(request.url()).pathname
    const { responseBodySize } = await request.sizes()
    // Las revalidaciones (304, sin cuerpo) no son descargas.
    if (responseBodySize > 0) sizes.set(path, [...(sizes.get(path) ?? []), responseBodySize / 1024])
  }
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await page.waitForLoadState('networkidle')
  // Lee los tamaños antes de que la página se cierre.
  await Promise.allSettled(pending)

  const sum = (filter: (path: string) => boolean) =>
    [...sizes.entries()].filter(([p]) => filter(p)).reduce((n, [, s]) => n + s.reduce((a, b) => a + b, 0), 0)
  // La precarga y three.js piden lo mismo: no debe haber descargas dobles.
  for (const [path, list] of sizes) {
    if (/\.(glb|webp|js)$/.test(path)) expect.soft(`${path} ×${list.length}`).toBe(`${path} ×1`)
  }
  expect(sum((p) => /\/assets\/index-.*\.js$/.test(p))).toBeLessThan(BUDGET.interfaz)
  expect(sum((p) => /\/assets\/Viewer-.*\.js$/.test(p))).toBeLessThan(BUDGET.visor)
  expect(sum((p) => p.endsWith('.glb'))).toBeLessThan(BUDGET.modelo)
  expect(sum((p) => p.startsWith('/textures/relieves/'))).toBeLessThan(BUDGET.relieves)
})
