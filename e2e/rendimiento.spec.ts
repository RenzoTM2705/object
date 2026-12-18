import { expect, test } from '@playwright/test'

/** Presupuestos en KB transferidos (con compresión del servidor). */
const BUDGET = { interfaz: 110, visor: 290, modelo: 500, relieves: 160 }

test('cada recurso se descarga una vez y dentro de presupuesto', async ({ page }) => {
  const sizes = new Map<string, number[]>()
  page.on('requestfinished', async (request) => {
    const path = new URL(request.url()).pathname
    const { responseBodySize } = await request.sizes()
    sizes.set(path, [...(sizes.get(path) ?? []), responseBodySize / 1024])
  })
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await page.waitForLoadState('networkidle')

  const sum = (filter: (path: string) => boolean) =>
    [...sizes.entries()].filter(([p]) => filter(p)).reduce((n, [, s]) => n + s.reduce((a, b) => a + b, 0), 0)
  // La precarga y three.js piden lo mismo: no debe haber descargas dobles.
  for (const [path, list] of sizes) {
    if (/\.(glb|webp|js)$/.test(path)) expect(list.length, path).toBe(1)
  }
  expect(sum((p) => /\/assets\/index-.*\.js$/.test(p))).toBeLessThan(BUDGET.interfaz)
  expect(sum((p) => /\/assets\/Viewer-.*\.js$/.test(p))).toBeLessThan(BUDGET.visor)
  expect(sum((p) => p.endsWith('.glb'))).toBeLessThan(BUDGET.modelo)
  expect(sum((p) => p.startsWith('/textures/relieves/'))).toBeLessThan(BUDGET.relieves)
})
