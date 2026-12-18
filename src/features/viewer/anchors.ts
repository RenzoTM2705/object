import { Matrix3, Vector3, type Mesh } from 'three'

/** Puntos de superficie candidatos para anclar la cota de una pieza. */
export interface AnchorCandidates {
  readonly points: readonly Vector3[]
  readonly normals: readonly Vector3[]
  readonly center: Vector3
  readonly size: number
}

const SAMPLES = 96

export function sampleAnchors(mesh: Mesh): AnchorCandidates {
  mesh.updateWorldMatrix(true, false)
  const position = mesh.geometry.getAttribute('position')
  const normal = mesh.geometry.getAttribute('normal')
  const normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld)
  const step = Math.max(1, Math.floor(position.count / SAMPLES))
  const points: Vector3[] = []
  const normals: Vector3[] = []
  const center = new Vector3()

  for (let i = 0; i < position.count; i += step) {
    const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    points.push(p)
    center.add(p)
    normals.push(
      normal ? new Vector3().fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize() : new Vector3(0, 1, 0),
    )
  }
  center.divideScalar(Math.max(1, points.length))
  const size = Math.max(...points.map((p) => p.distanceTo(center)), 1e-3)
  return { points, normals, center, size }
}

const toCamera = new Vector3()

/**
 * Elige el punto más visible y céntrico de la pieza para la cámara actual:
 * la cota apunta a una zona que se ve, no a la cara oculta.
 */
export function pickAnchor(candidates: AnchorCandidates, cameraPosition: Vector3): Vector3 | undefined {
  let best: Vector3 | undefined
  let bestScore = -Infinity
  candidates.points.forEach((p, i) => {
    const n = candidates.normals[i]
    if (!n) return
    toCamera.subVectors(cameraPosition, p).normalize()
    const score = 1.5 * n.dot(toCamera) - 0.6 * (p.distanceTo(candidates.center) / candidates.size)
    if (score > bestScore) {
      bestScore = score
      best = p
    }
  })
  return best
}
