/**
 * Monograma de OBJECT: una «O» con su línea de corte discontinua interior,
 * como una pieza de patrón lista para cortar.
 */
export function Monograma({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <circle
        cx="16"
        cy="16"
        r="6.5"
        fill="none"
        stroke="var(--color-cobalto)"
        strokeWidth="1.4"
        strokeDasharray="2.4 1.8"
      />
    </svg>
  )
}
