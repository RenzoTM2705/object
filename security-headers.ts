/**
 * Cabeceras de seguridad. `vite preview` las aplica (las pruebas e2e corren
 * con ellas) y el despliegue debe replicarlas.
 * - 'wasm-unsafe-eval': el descompresor meshopt del modelo es WebAssembly.
 * - blob:/data: en imágenes: texturas incrustadas en el GLB y descargas PNG.
 * - 'unsafe-inline' en estilos: atributos style de React (colores de muestra).
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}
