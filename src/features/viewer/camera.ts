import { MathUtils } from 'three'

/** Caja que debe caber en pantalla (m): largo y alto de la zapatilla con margen. */
const FIT_WIDTH = 0.35
const FIT_HEIGHT = 0.22

/** Distancia de cámara para que la zapatilla quepa con el aspecto dado. */
export function fitDistance(fovDeg: number, aspect: number): number {
  const vHalf = MathUtils.degToRad(fovDeg) / 2
  const hHalf = Math.atan(Math.tan(vHalf) * aspect)
  return Math.max(FIT_WIDTH / 2 / Math.tan(hHalf), FIT_HEIGHT / 2 / Math.tan(vHalf))
}
