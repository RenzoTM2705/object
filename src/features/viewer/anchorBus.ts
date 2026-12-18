/**
 * Canal mínimo entre la escena 3D y la interfaz: la escena publica en cada
 * fotograma dónde cae en pantalla la pieza seleccionada, y la línea de cota
 * se actualiza sin pasar por el ciclo de render de React.
 */
export interface ScreenAnchor {
  readonly partId: string
  /** Píxeles relativos al lienzo. */
  readonly x: number
  readonly y: number
}

type Listener = (anchor: ScreenAnchor | null) => void

const listeners = new Set<Listener>()
let current: ScreenAnchor | null = null

export const anchorBus = {
  publish(anchor: ScreenAnchor | null) {
    if (
      anchor === current ||
      (anchor && current && anchor.partId === current.partId && Math.abs(anchor.x - current.x) < 0.25 && Math.abs(anchor.y - current.y) < 0.25)
    )
      return
    current = anchor
    listeners.forEach((l) => l(anchor))
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    listener(current)
    return () => listeners.delete(listener)
  },
}
