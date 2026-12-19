import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from 'three'
import { configuratorStore } from '@/store/configurator'
import { viewStore } from '@/store/view'
import { fitDistance, framingDistance, interpolatePose, partPose, viewPose, wholeShoeDistance, type OrbitPose, type Vec3 } from './camera'
import { orbitBus } from './orbitBus'
import { partRegistry } from './partRegistry'

/** Lo que la cámara usa de OrbitControls (drei lo registra con `makeDefault`). */
interface OrbitLike {
  readonly target: Vector3
  update: () => unknown
  addEventListener: (type: 'start', listener: () => void) => void
  removeEventListener: (type: 'start', listener: () => void) => void
}

const DURATION = 0.8
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Flight {
  readonly from: OrbitPose
  readonly to: OrbitPose
  elapsed: number
}

/**
 * Cámara: ajusta la distancia al tamaño del lienzo y vuela a vistas
 * predefinidas o al encuadre de una pieza. Cualquier gesto del usuario
 * interrumpe el vuelo.
 */
/** Al encuadrar una pieza, la zapatilla ocupa como mucho esta parte del alto del lienzo: no se corta. */
const PART_SHARE = 0.95

export function CameraRig(props: { target: Vec3; minDistance: number; maxDistance: number; minPolar: number; maxPolar: number }) {
  const { target, minDistance, maxDistance, minPolar, maxPolar } = props
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const controls = useThree((s) => s.controls) as unknown as OrbitLike | null
  const { width, height } = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const flight = useRef<Flight | null>(null)
  const lastFit = useRef<number | null>(null)
  // Distancia mínima del encuadre de pieza vigente: al reescalar el lienzo (p. ej. al abrirse el cajón móvil) no se baja de ella.
  const floor = useRef(0)
  const scratch = useRef(new Vector3())

  // Al cambiar el lienzo se escala la distancia: conserva el encuadre relativo.
  useEffect(() => {
    if (!width || !height || !controls) return
    const fit = fitDistance(camera.fov, width / height)
    const offset = camera.position.clone().sub(controls.target)
    const distance = Math.max(lastFit.current ? offset.length() * (fit / lastFit.current) : fit, floor.current)
    // Un vuelo en curso también reescala su destino (p. ej. al abrirse el cajón móvil).
    if (flight.current && lastFit.current) flight.current.to.distance = Math.max(flight.current.to.distance * (fit / lastFit.current), floor.current)
    lastFit.current = fit
    camera.position.copy(controls.target).addScaledVector(offset.normalize(), distance)
    camera.updateProjectionMatrix()
    controls.update()
    invalidate()
  }, [camera, controls, width, height, invalidate])

  useEffect(() => {
    if (!controls) return
    const currentPose = (): OrbitPose => {
      const offset = camera.position.clone().sub(controls.target)
      return { target: controls.target.clone(), direction: offset.clone().normalize(), distance: offset.length() }
    }
    const fly = (to: OrbitPose) => {
      flight.current = { from: currentPose(), to, elapsed: reducedMotion() ? DURATION : 0 }
      invalidate()
    }
    const fit = () => lastFit.current ?? fitDistance(camera.fov, width / Math.max(1, height))

    const onRequest = (state = viewStore.getState()) => {
      const request = state.cameraRequest
      if (!request) return
      const { product } = configuratorStore.getState()
      if (request.kind === 'view') {
        const view = product.views.find((v) => v.id === request.viewId)
        floor.current = 0
        if (view) fly(viewPose(view.direction, target, fit()))
      } else {
        const part = partRegistry.get(request.partId)
        const aspect = width / Math.max(1, height)
        const distanceFor = (radius: number) => framingDistance(radius, camera.fov, aspect)
        // La pieza se ve en su contexto: la cámara no se acerca tanto como para cortar la zapatilla.
        const closest = MathUtils.clamp(wholeShoeDistance(camera.fov, PART_SHARE), minDistance, maxDistance)
        floor.current = closest
        if (part) fly(partPose(part, target, currentPose().direction, distanceFor, { min: closest, max: Math.max(closest, fit()) }))
      }
    }
    const unsubView = viewStore.subscribe((state, prev) => {
      if (state.cameraRequest !== prev.cameraRequest) onRequest(state)
    })
    // Encuadre automático al seleccionar una pieza.
    const unsubSelection = configuratorStore.subscribe((state, prev) => {
      const id = state.selectedPartId
      if (id && id !== prev.selectedPartId && viewStore.getState().autoFrame) viewStore.getState().framePart(id)
    })
    const cancel = () => {
      flight.current = null
      floor.current = 0
    }
    controls.addEventListener('start', cancel)
    return () => {
      unsubView()
      unsubSelection()
      controls.removeEventListener('start', cancel)
    }
  }, [camera, controls, target, minDistance, maxDistance, width, height, invalidate])

  useFrame((_, delta) => {
    const f = flight.current
    if (!f || !controls) return
    f.elapsed = Math.min(DURATION, f.elapsed + delta)
    const pose = interpolatePose(f.from, f.to, f.elapsed / DURATION, scratch.current)
    controls.target.copy(pose.target)
    camera.position.copy(pose.position)
    controls.update()
    if (f.elapsed >= DURATION) flight.current = null
    invalidate()
  })

  // Teclado: pasos de giro y zoom dentro de los mismos límites que el ratón.
  useEffect(() => {
    if (!controls) return
    const spherical = new Spherical()
    orbitBus.register(({ azimuth = 0, polar = 0, zoom = 1 }) => {
      flight.current = null
      const offset = camera.position.clone().sub(controls.target)
      spherical.setFromVector3(offset)
      spherical.theta += azimuth
      spherical.phi = MathUtils.clamp(spherical.phi - polar, minPolar, maxPolar)
      spherical.radius = MathUtils.clamp(spherical.radius * zoom, minDistance, maxDistance)
      camera.position.copy(controls.target).add(offset.setFromSpherical(spherical))
      controls.update()
      invalidate()
    })
    return () => orbitBus.register(null)
  }, [camera, controls, invalidate, minDistance, maxDistance, minPolar, maxPolar])

  return null
}
