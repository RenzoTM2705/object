import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector2, Vector3, type PerspectiveCamera } from 'three'
import { configuratorStore } from '@/store/configurator'
import { viewStore } from '@/store/view'
import { captureBus } from './captureBus'
import { fitDistance } from './camera'

/**
 * Registra la captura: redimensiona el lienzo WebGL, encuadra la zapatilla
 * entera con la dirección de cámara actual, dibuja y copia el resultado a un
 * lienzo 2D. Todo ocurre en la misma tarea, así que no llega a verse.
 */
export function SceneCapture() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3 } | null

  useEffect(() => {
    captureBus.register((width, height) => {
      // Sin resaltado ni comparación en la imagen.
      configuratorStore.getState().hoverPart(null)
      viewStore.getState().setComparing(false)

      const size = gl.getSize(new Vector2())
      const ratio = gl.getPixelRatio()
      const position = camera.position.clone()
      const aspect = camera.aspect
      const target = controls?.target.clone() ?? new Vector3(0, 0.055, 0)

      try {
        gl.setPixelRatio(1)
        gl.setSize(width, height, false)
        camera.aspect = width / height
        const direction = position.clone().sub(target).normalize()
        camera.position.copy(target).addScaledVector(direction, fitDistance(camera.fov, camera.aspect))
        camera.updateProjectionMatrix()
        gl.render(scene, camera)

        const out = document.createElement('canvas')
        out.width = width
        out.height = height
        out.getContext('2d')?.drawImage(gl.domElement, 0, 0, width, height)
        return out
      } finally {
        camera.position.copy(position)
        camera.aspect = aspect
        camera.updateProjectionMatrix()
        gl.setPixelRatio(ratio)
        gl.setSize(size.x, size.y, false)
        gl.render(scene, camera)
      }
    })
    return () => captureBus.register(null)
  }, [gl, scene, camera, controls])

  return null
}
