// Escribe `.env.e2e.local` (no versionado) con los datos del Supabase local
// para compilar la app de pruebas y para las propias pruebas e2e. Las claves
// son las de desarrollo que la CLI genera para el entorno local.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const raw = execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'env'], { encoding: 'utf8', shell: process.platform === 'win32' })
const status = Object.fromEntries(
  raw
    .split(/\r?\n/)
    .map((line) => /^([A-Z0-9_]+)="?(.*?)"?$/.exec(line))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
)
for (const key of ['API_URL', 'ANON_KEY', 'SERVICE_ROLE_KEY', 'MAILPIT_URL']) {
  if (!status[key]) throw new Error(`Falta ${key}: ¿está en marcha el Supabase local? (pnpm run supabase:start)`)
}
writeFileSync(
  new URL('../.env.e2e.local', import.meta.url),
  [
    `VITE_SUPABASE_URL=${status.API_URL}`,
    `VITE_SUPABASE_ANON_KEY=${status.ANON_KEY}`,
    `E2E_SUPABASE_SERVICE_KEY=${status.SERVICE_ROLE_KEY}`,
    `E2E_MAILPIT_URL=${status.MAILPIT_URL}`,
    '',
  ].join('\n'),
)
console.log('.env.e2e.local actualizado')
