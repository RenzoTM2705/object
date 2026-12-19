import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import {
  CubeCamera,
  DoubleSide,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  Scene,
  WebGLCubeRenderTarget,
  type BufferGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three'

/** Dibuja el estudio en el cubo con borrado completo, como un único fotograma. */
function renderCube(gl: WebGLRenderer, camera: CubeCamera, studio: Scene) {
  const autoClear = gl.autoClear
  gl.autoClear = true
  camera.update(gl, studio)
  gl.autoClear = autoClear
}

/** Cambia el entorno de la escena y devuelve el anterior. */
function swapEnvironment(scene: Scene, texture: Texture | null): Texture | null {
  const previous = scene.environment
  scene.environment = texture
  return previous
}

type Vec3 = readonly [number, number, number]

/** Paneles de luz del estudio: forma, intensidad, posición y escala. Miran al centro. */
const PANELS: readonly { form: 'rect' | 'ring'; intensity: number; position: Vec3; scale: Vec3 }[] = [
  { form: 'rect', intensity: 3, position: [0, 2.5, 0.5], scale: [3, 2, 1] },
  { form: 'rect', intensity: 1.6, position: [2.5, 0.8, 1.5], scale: [2, 1.5, 1] },
  { form: 'rect', intensity: 0.9, position: [-2.5, 0.6, -1], scale: [2, 1.5, 1] },
  { form: 'ring', intensity: 0.6, position: [0, 0.4, -3], scale: [2, 2, 2] },
]

/**
 * Iluminación de entorno propia: dibuja paneles emisivos en un cubo una sola
 * vez y lo usa como `scene.environment`. Sustituye al Environment de drei,
 * que incluía cargadores HDR, EXR y gainmap que este visor no usa.
 */
export function StudioEnvironment({ resolution = 256 }: { resolution?: number }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)

  useLayoutEffect(() => {
    const studio = new Scene()
    const geometries: BufferGeometry[] = [new PlaneGeometry(1, 1), new RingGeometry(0.25, 0.5, 64)]
    const materials: MeshBasicMaterial[] = []
    for (const panel of PANELS) {
      const material = new MeshBasicMaterial({ side: DoubleSide, toneMapped: false })
      material.color.setScalar(panel.intensity)
      materials.push(material)
      const mesh = new Mesh(panel.form === 'rect' ? geometries[0] : geometries[1], material)
      mesh.position.set(...panel.position)
      mesh.scale.set(...panel.scale)
      mesh.lookAt(0, 0, 0)
      studio.add(mesh)
    }

    const target = new WebGLCubeRenderTarget(resolution)
    target.texture.type = HalfFloatType
    const camera = new CubeCamera(0.1, 1000, target)
    studio.add(camera)
    renderCube(gl, camera, studio)

    const previous = swapEnvironment(scene, target.texture)
    return () => {
      swapEnvironment(scene, previous)
      target.dispose()
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
    }
  }, [gl, scene, resolution])

  return null
}
