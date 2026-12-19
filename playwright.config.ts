import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // La escena 3D usa gráficos por software en las pruebas: con varios proyectos en paralelo tarda más.
  expect: { timeout: 10_000 },
  // Las pruebas de cuentas abren varios navegadores con la escena 3D: en tableta (dpr 2) y en paralelo pasan de 30 s.
  timeout: 60_000,
  reporter: 'list',
  use: {
    // E2E_URL=https://… prueba un despliegue en lugar del build local.
    baseURL: process.env.E2E_URL ?? 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
    // Tableta táctil en Chromium: vertical (cajón inferior) y horizontal (panel lateral).
    { name: 'tableta', use: { ...devices['Pixel 7'], viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2 } },
    { name: 'tableta-horizontal', use: { ...devices['Pixel 7'], viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 } },
  ],
  webServer: process.env.E2E_URL
    ? undefined
    : [
        {
          // Con cuentas, contra el Supabase local (pnpm run supabase:start).
          // --bypass-lock: convive con un preview abierto en otro puerto para revisar a mano.
          command:
            'node scripts/supabase-env.mjs && pnpm exec tsc -b && pnpm exec vite build --mode e2e && pnpm exec vite preview --mode e2e --port 4173 --strictPort --bypass-lock',
          url: 'http://localhost:4173',
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
        },
        {
          // Sin Supabase: la app debe funcionar como antes de las cuentas.
          command:
            'pnpm exec vite build --mode sin-cuentas --outDir dist-sin-cuentas && pnpm exec vite preview --mode sin-cuentas --outDir dist-sin-cuentas --port 4174 --strictPort --bypass-lock',
          url: 'http://localhost:4174',
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
        },
      ],
})
