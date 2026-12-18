import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import { fitDistance } from './camera'

/** Ajusta la distancia de la cámara al tamaño del lienzo (móvil vertical incluido). */
export function CameraFit({ target }: { target: readonly [number, number, number] }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const { width, height } = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    if (!width || !height) return
    const center = new Vector3(...target)
    const direction = camera.position.clone().sub(center).normalize()
    camera.position.copy(center).addScaledVector(direction, fitDistance(camera.fov, width / height))
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, width, height, target, invalidate])

  return null
}
