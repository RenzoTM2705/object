import { MathUtils, Vector3 } from 'three'

/** Caja que debe caber en pantalla (m): largo y alto de la zapatilla con margen. */
const FIT_WIDTH = 0.35
const FIT_HEIGHT = 0.3

/** Distancia de cámara para que la zapatilla quepa con el aspecto dado. */
export function fitDistance(fovDeg: number, aspect: number): number {
  const vHalf = MathUtils.degToRad(fovDeg) / 2
  const hHalf = Math.atan(Math.tan(vHalf) * aspect)
  return Math.max(FIT_WIDTH / 2 / Math.tan(hHalf), FIT_HEIGHT / 2 / Math.tan(vHalf))
}

/** Radio de una esfera que contiene la zapatilla entera (m). */
const SHOE_RADIUS = 0.17

/**
 * Distancia para que la zapatilla entera quepa en el alto del lienzo mire la
 * cámara desde donde mire (desde arriba, su largo ocupa el alto). `share` es
 * la parte del alto que puede ocupar.
 */
export function wholeShoeDistance(fovDeg: number, share = 1): number {
  return SHOE_RADIUS / Math.sin(MathUtils.degToRad(fovDeg) / 2) / share
}

export type Vec3 = readonly [number, number, number]

/** Pose de órbita: centro, dirección unitaria hacia la cámara y distancia. */
export interface OrbitPose {
  readonly target: Vector3
  readonly direction: Vector3
  distance: number
}

const UP = new Vector3(0, 1, 0)

export function viewPose(direction: Vec3, target: Vec3, distance: number): OrbitPose {
  return {
    target: new Vector3(...target),
    direction: new Vector3(...direction).normalize(),
    distance,
  }
}

interface PartShape {
  readonly center: Vector3
  readonly size: number
  readonly normals: readonly Vector3[]
}

/**
 * Encuadre de una pieza: la cámara mira hacia donde apunta la pieza (normal
 * media), sin abandonar del todo el ángulo actual, y se acerca según su tamaño.
 */
/** Distancia para que una esfera de radio `radius` ocupe ~la mitad del lado corto del lienzo. */
export function framingDistance(radius: number, fovDeg: number, aspect: number): number {
  const vHalf = MathUtils.degToRad(fovDeg) / 2
  return (radius / (Math.tan(vHalf) * Math.min(1, aspect))) * 2.3
}

export function partPose(
  part: PartShape,
  baseTarget: Vec3,
  currentDirection: Vector3,
  distanceFor: (radius: number) => number,
  limits: { readonly min: number; readonly max: number },
): OrbitPose {
  const mean = part.normals.reduce((acc, n) => acc.add(n), new Vector3()).divideScalar(Math.max(1, part.normals.length))
  // Piezas interiores (forro, plantilla): sus normales se anulan; se miran desde arriba.
  const facing = mean.length() < 0.25 ? UP.clone().addScaledVector(currentDirection, 0.4) : mean.normalize()
  const direction = facing.multiplyScalar(0.7).addScaledVector(currentDirection, 0.3).addScaledVector(UP, 0.15).normalize()
  const target = new Vector3(...baseTarget).lerp(part.center, 0.65)
  const distance = MathUtils.clamp(distanceFor(part.size), limits.min, limits.max)
  return { target, direction, distance }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * Pose intermedia: centro y distancia lineales, dirección por interpolación
 * esférica, para que la cámara rodee la zapatilla en lugar de atravesarla.
 */
export function interpolatePose(from: OrbitPose, to: OrbitPose, t: number, out: Vector3): { target: Vector3; position: Vector3 } {
  const k = ease(MathUtils.clamp(t, 0, 1))
  const target = from.target.clone().lerp(to.target, k)
  const angle = from.direction.angleTo(to.direction)
  let direction: Vector3
  if (angle < 1e-4) direction = to.direction.clone()
  else if (Math.PI - angle < 1e-3) {
    // Direcciones opuestas: se rodea por arriba.
    direction = from.direction.clone().lerp(UP, Math.sin(k * Math.PI)).lerp(to.direction, k).normalize()
  } else {
    const s = Math.sin(angle)
    direction = from.direction
      .clone()
      .multiplyScalar(Math.sin((1 - k) * angle) / s)
      .addScaledVector(to.direction, Math.sin(k * angle) / s)
  }
  const distance = MathUtils.lerp(from.distance, to.distance, k)
  out.copy(target).addScaledVector(direction, distance)
  return { target, position: out }
}
