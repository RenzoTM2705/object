import { useCursor, useGLTF, useTexture } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Mesh, NoColorSpace, RepeatWrapping, Vector3, type MeshPhysicalMaterial, type MeshStandardMaterial, type Texture } from 'three'
import { configuratorStore, useConfigurator } from '@/store/configurator'
import { anchorBus } from './anchorBus'
import { pickAnchor, sampleAnchors, type AnchorCandidates } from './anchors'
import { applyPartState, createPartMaterial } from './materials'

interface PartMesh {
  readonly partId: string
  readonly mesh: Mesh
  readonly material: MeshPhysicalMaterial
}

/** Umbral en píxeles para distinguir un clic de un arrastre de órbita. */
const CLICK_TOLERANCE = 5
const projected = new Vector3()
const noRaycast = () => {}

/** Muestra u oculta una malla; oculta, tampoco intercepta clics ni el cursor. */
function setMeshEnabled(mesh: Mesh, enabled: boolean) {
  mesh.visible = enabled
  mesh.raycast = enabled ? Mesh.prototype.raycast : noRaycast
}

/** Relieves de los materiales del producto, preparados para repetirse. */
function useReliefs(urls: readonly string[]): ReadonlyMap<string, Texture> {
  const textures = useTexture([...urls])
  return useMemo(() => {
    const map = new Map<string, Texture>()
    textures.forEach((texture, i) => {
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.colorSpace = NoColorSpace
      texture.anisotropy = 4
      texture.needsUpdate = true
      map.set(urls[i] as string, texture)
    })
    return map
  }, [textures, urls])
}

export function ShoeModel() {
  const product = useConfigurator((s) => s.product)
  const { scene } = useGLTF(product.modelUrl, false, true)
  const invalidate = useThree((s) => s.invalidate)
  const reliefUrls = useMemo(
    () => [...new Set(Object.values(product.materials).flatMap((m) => (m.relief ? [m.relief.map] : [])))],
    [product],
  )
  const reliefs = useReliefs(reliefUrls)
  const [pointerOver, setPointerOver] = useState(false)
  useCursor(pointerOver)

  // Una entrada por malla con su material propio.
  const parts = useMemo<PartMesh[]>(() => {
    const byMesh = new Map(product.parts.flatMap((p) => p.meshNames.map((name) => [name, p.id] as const)))
    const list: PartMesh[] = []
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      const partId = byMesh.get(object.name)
      if (!partId) return
      const source = (object.userData.sourceMaterial ??= object.material) as MeshStandardMaterial
      const material = createPartMaterial(source)
      list.push({ partId, mesh: object, material })
    })
    return list
  }, [scene, product])

  // Asignar en un efecto (no en useMemo) para que el modo estricto no deje materiales huérfanos.
  useLayoutEffect(() => {
    // Los objetos de three.js son mutables por diseño; asignar aquí es intencionado.
    // oxlint-disable-next-line react/immutability
    for (const { mesh, material } of parts) mesh.material = material
    return () => parts.forEach((p) => p.material.dispose())
  }, [parts])

  // Mallas de cada accesorio, para mostrarlas u ocultarlas.
  const accessoryMeshes = useMemo(() => {
    const list: { accessoryId: string; mesh: Mesh }[] = []
    for (const accessory of product.accessories) {
      for (const name of accessory.meshNames) {
        const mesh = scene.getObjectByName(name)
        if (mesh instanceof Mesh) list.push({ accessoryId: accessory.id, mesh })
      }
    }
    return list
  }, [scene, product])

  // Aplica la configuración a los materiales sin re-renderizar React.
  useEffect(() => {
    const sync = () => {
      const { configuration, hoveredPartId, selectedPartId } = configuratorStore.getState()
      for (const { partId, material } of parts) {
        const state = configuration.parts[partId]
        const preset = state && product.materials[state.materialId]
        const hovered = partId === hoveredPartId && partId !== selectedPartId
        if (state && preset) applyPartState(material, preset, state.color, hovered, reliefs)
      }
      for (const { accessoryId, mesh } of accessoryMeshes) {
        setMeshEnabled(mesh, configuration.accessories[accessoryId] === true)
      }
      invalidate()
    }
    sync()
    return configuratorStore.subscribe(sync)
  }, [parts, product, invalidate, reliefs, accessoryMeshes])

  // Candidatos de anclaje por pieza, calculados una vez.
  const anchors = useMemo(() => {
    const map = new Map<string, AnchorCandidates>()
    for (const { partId, mesh } of parts) map.set(partId, sampleAnchors(mesh))
    return map
  }, [parts])

  useFrame(({ camera, size }) => {
    const selected = configuratorStore.getState().selectedPartId
    const candidates = selected ? anchors.get(selected) : undefined
    const point = candidates && pickAnchor(candidates, camera.position)
    if (!selected || !point) return anchorBus.publish(null)
    projected.copy(point).project(camera)
    anchorBus.publish({
      partId: selected,
      x: ((projected.x + 1) / 2) * size.width,
      y: ((1 - projected.y) / 2) * size.height,
    })
  })

  useEffect(() => () => anchorBus.publish(null), [])

  const partOf = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    parts.find((p) => p.mesh === e.object)?.partId ?? null

  return (
    <primitive
      object={scene}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        const id = partOf(e)
        setPointerOver(true)
        if (configuratorStore.getState().hoveredPartId !== id) configuratorStore.getState().hoverPart(id)
      }}
      onPointerOut={() => {
        setPointerOver(false)
        configuratorStore.getState().hoverPart(null)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (e.delta > CLICK_TOLERANCE) return
        const id = partOf(e)
        const { selectedPartId, selectPart } = configuratorStore.getState()
        selectPart(id === selectedPartId ? null : id)
      }}
    />
  )
}
