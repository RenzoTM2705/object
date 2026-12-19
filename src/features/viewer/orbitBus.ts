/**
 * Giro y zoom de la cámara desde fuera del lienzo (teclado). El visor
 * registra la función; la interfaz la llama sin importar three.js.
 */
export interface OrbitNudge {
  /** Giro horizontal en radianes (positivo: hacia la izquierda). */
  readonly azimuth?: number
  /** Giro vertical en radianes (positivo: hacia arriba). */
  readonly polar?: number
  /** Factor de distancia (<1 acerca, >1 aleja). */
  readonly zoom?: number
}

let handler: ((nudge: OrbitNudge) => void) | null = null

export const orbitBus = {
  register(fn: ((nudge: OrbitNudge) => void) | null) {
    handler = fn
  },
  nudge(nudge: OrbitNudge) {
    handler?.(nudge)
  },
}
