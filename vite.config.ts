import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { SECURITY_HEADERS, contentSecurityPolicy } from './security-headers.ts'

export default defineConfig(({ mode }) => {
  // «sin-cuentas»: build de pruebas sin Supabase aunque haya un .env.local con sus datos.
  const env = mode === 'sin-cuentas' ? {} : loadEnv(mode, process.cwd(), 'VITE_')
  const supabaseOrigin = env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL).origin : undefined
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    define:
      mode === 'sin-cuentas'
        ? { 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '""' }
        : undefined,
    preview: {
      headers: { ...SECURITY_HEADERS, 'Content-Security-Policy': contentSecurityPolicy(supabaseOrigin) },
    },
    test: {
      include: ['src/**/*.test.ts', 'config.test.ts'],
      environment: 'node',
    },
  }
})
