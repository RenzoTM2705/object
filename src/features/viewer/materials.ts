import {
  Color,
  DataTexture,
  MeshPhysicalMaterial,
  NoColorSpace,
  RGBAFormat,
  type MeshStandardMaterial,
  type Texture,
} from 'three'
import type { MaterialPreset } from '@/domain/product/types'

/** El resaltado aclara la pieza sin teñirla: el color que se ve es el elegido. */
const HOVER_LIGHT = new Color('#ffffff')

/** Normal plana para piezas cuyo material no tiene relieve. */
const FLAT_NORMAL = new DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, RGBAFormat)
FLAT_NORMAL.colorSpace = NoColorSpace
FLAT_NORMAL.needsUpdate = true

interface ReliefUniforms {
  reliefMap: { value: Texture }
  reliefScale: { value: number }
  reliefStrength: { value: number }
}

/**
 * Relieve triplanar: el mapa del material se proyecta desde los tres ejes en
 * coordenadas de mundo y se combina con la normal ya perturbada por el GLB.
 * No depende de las UV del modelo base (un atlas con islas de escala desigual).
 */
const VERTEX_DECL = /* glsl */ `
varying vec3 vReliefPos;
varying vec3 vReliefNormal;
`
const VERTEX_BODY = /* glsl */ `
#include <worldpos_vertex>
vReliefPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vReliefNormal = normalize(mat3(modelMatrix) * objectNormal);
`
const FRAGMENT_DECL = /* glsl */ `
uniform sampler2D reliefMap;
uniform float reliefScale;
uniform float reliefStrength;
varying vec3 vReliefPos;
varying vec3 vReliefNormal;
`
const FRAGMENT_BODY = /* glsl */ `
#include <normal_fragment_maps>
if (reliefStrength > 0.0) {
  vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  vec3 gN = normalize(vReliefNormal) * faceDirection;
  vec3 w = pow(abs(gN), vec3(4.0));
  w /= (w.x + w.y + w.z);
  vec3 p = vReliefPos * reliefScale;
  vec3 tx = texture2D(reliefMap, p.zy).xyz * 2.0 - 1.0;
  vec3 ty = texture2D(reliefMap, p.xz).xyz * 2.0 - 1.0;
  vec3 tz = texture2D(reliefMap, p.xy).xyz * 2.0 - 1.0;
  tx.xy *= reliefStrength; ty.xy *= reliefStrength; tz.xy *= reliefStrength;
  // Mezcla «whiteout» por eje (Golus): conserva la normal base.
  tx = vec3(tx.xy + wN.zy, abs(tx.z) * wN.x);
  ty = vec3(ty.xy + wN.xz, abs(ty.z) * wN.y);
  tz = vec3(tz.xy + wN.xy, abs(tz.z) * wN.z);
  vec3 rN = normalize(tx.zyx * w.x + ty.xzy * w.y + tz.xyz * w.z);
  normal = normalize((viewMatrix * vec4(rN, 0.0)).xyz);
}
`

/**
 * Material propio de una pieza: hereda del GLB los mapas de relieve y
 * oclusión (compartidos, no se duplican en memoria) y recibe color, acabado y
 * relieve del material desde la configuración.
 */
export function createPartMaterial(source: MeshStandardMaterial): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    normalMap: source.normalMap,
    normalScale: source.normalScale.clone(),
    aoMap: source.aoMap,
    aoMapIntensity: 1,
    side: source.side,
    sheenRoughness: 0.75,
    clearcoatRoughness: 0.35,
  })
  material.name = source.name
  const uniforms: ReliefUniforms = {
    reliefMap: { value: FLAT_NORMAL },
    reliefScale: { value: 1 },
    reliefStrength: { value: 0 },
  }
  material.userData.relief = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = VERTEX_DECL + shader.vertexShader.replace('#include <worldpos_vertex>', VERTEX_BODY)
    shader.fragmentShader = FRAGMENT_DECL + shader.fragmentShader.replace('#include <normal_fragment_maps>', FRAGMENT_BODY)
  }
  // Todas las piezas comparten el mismo programa: el relieve cambia por uniformes.
  material.customProgramCacheKey = () => `object-relieve-${source.normalMap ? 1 : 0}-${source.aoMap ? 1 : 0}`
  return material
}

export function applyPartState(
  material: MeshPhysicalMaterial,
  preset: MaterialPreset,
  hex: string,
  hovered: boolean,
  reliefs: ReadonlyMap<string, Texture>,
): void {
  material.color.set(hex)
  material.roughness = preset.roughness
  material.metalness = preset.metalness
  material.sheen = preset.sheen ?? 0
  material.sheenColor.set(hex).lerp(HOVER_LIGHT, 0.35)
  material.clearcoat = preset.clearcoat ?? 0
  material.emissive.copy(HOVER_LIGHT)
  material.emissiveIntensity = hovered ? 0.07 : 0

  const uniforms = material.userData.relief as ReliefUniforms
  const map = preset.relief && reliefs.get(preset.relief.map)
  uniforms.reliefMap.value = map || FLAT_NORMAL
  uniforms.reliefScale.value = map && preset.relief ? 1 / preset.relief.tile : 1
  uniforms.reliefStrength.value = map && preset.relief ? preset.relief.strength : 0
}
