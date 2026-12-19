import { Mesh, type Material, type Texture } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { ModelMesh } from '@/domain/product/fromModel'
import { ensureMeshNames } from '@/features/viewer/importedModel'

interface Pbr {
  color?: { getHexString: () => string }
  metalness?: number
  roughness?: number
}

/**
 * Carga el GLB fuera de la escena para listar sus mallas (con los mismos
 * nombres que les dará el visor) y libera la memoria al terminar.
 */
export async function inspectModel(buffer: ArrayBuffer): Promise<ModelMesh[]> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.parseAsync(buffer, '')
  ensureMeshNames(gltf.scene)
  const meshes: ModelMesh[] = []
  const materials = new Set<Material>()
  gltf.scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const list = (Array.isArray(object.material) ? object.material : [object.material]) as Material[]
    list.forEach((m) => materials.add(m))
    const pbr = list[0] as Pbr | undefined
    meshes.push({
      name: object.name,
      color: pbr?.color ? `#${pbr.color.getHexString()}` : '#c4c4c6',
      metalness: pbr?.metalness ?? 0,
      roughness: pbr?.roughness ?? 1,
    })
    object.geometry.dispose()
  })
  for (const material of materials) {
    for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose()
    material.dispose()
  }
  return meshes
}
