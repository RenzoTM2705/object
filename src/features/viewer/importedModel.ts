import { Box3, Mesh, Vector3, type Object3D } from 'three'

/**
 * Nombres únicos para todas las mallas. Las piezas de un modelo importado se
 * identifican por nombre, así que el visor y el paso «Preparar modelo» deben
 * llegar a los mismos: el recorrido es determinista y la función, idempotente.
 */
export function ensureMeshNames(root: Object3D): void {
  const used = new Set<string>()
  let n = 0
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    let name = object.name.trim()
    if (!name || used.has(name)) {
      do name = `Pieza_${++n}`
      while (used.has(name))
      // Los objetos de three.js son mutables por diseño.
      object.name = name
    }
    used.add(name)
  })
}

/** Medidas máximas de un modelo importado (m): las que encuadra la cámara de la demo. */
const MAX_FOOTPRINT = 0.29
const MAX_HEIGHT = 0.15

/**
 * Escala y centra un modelo importado para que la cámara, la sombra y el
 * relieve de los materiales funcionen como con la zapatilla: apoyado en el
 * suelo (y = 0) y centrado en planta. Solo se aplica una vez por escena.
 */
export function normalizeImportedModel(root: Object3D): void {
  if (root.userData.objectNormalized) return
  root.userData.objectNormalized = true
  root.position.set(0, 0, 0)
  root.scale.setScalar(1)
  root.updateMatrixWorld(true)
  const box = new Box3().setFromObject(root)
  if (box.isEmpty()) return
  const size = box.getSize(new Vector3())
  const footprint = Math.max(size.x, size.z)
  const scale = Math.min(footprint > 0 ? MAX_FOOTPRINT / footprint : Infinity, size.y > 0 ? MAX_HEIGHT / size.y : Infinity)
  if (!Number.isFinite(scale)) return
  const center = box.getCenter(new Vector3())
  root.scale.setScalar(scale)
  root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  root.updateMatrixWorld(true)
}
