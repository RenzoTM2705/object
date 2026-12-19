import type { ColorSwatch, MaterialPreset } from '@/domain/product/types'

/**
 * Catálogo de materiales y colores de OBJECT. Lo usan la zapatilla de la demo
 * y los modelos importados por el usuario (que no traen materiales propios).
 */
export const CATALOG_MATERIALS: Readonly<Record<string, MaterialPreset>> = {
  lona: { id: 'lona', label: { es: 'Lona', en: 'Canvas' }, kind: 'tejido', roughness: 0.9, metalness: 0, sheen: 0.35, relief: { map: '/textures/relieves/lona.webp', tile: 0.008, strength: 0.55 } },
  'cuero-liso': { id: 'cuero-liso', label: { es: 'Cuero liso', en: 'Smooth leather' }, kind: 'cuero', roughness: 0.45, metalness: 0, clearcoat: 0.3, relief: { map: '/textures/relieves/cuero-liso.webp', tile: 0.012, strength: 0.35 } },
  ante: { id: 'ante', label: { es: 'Ante', en: 'Suede' }, kind: 'ante', roughness: 1, metalness: 0, sheen: 1, relief: { map: '/textures/relieves/ante.webp', tile: 0.02, strength: 0.4 } },
  'malla-tecnica': { id: 'malla-tecnica', label: { es: 'Malla técnica', en: 'Technical mesh' }, kind: 'sintetico', roughness: 0.75, metalness: 0, sheen: 0.25, relief: { map: '/textures/relieves/malla-tecnica.webp', tile: 0.016, strength: 0.7 } },
  'goma-vulcanizada': { id: 'goma-vulcanizada', label: { es: 'Goma vulcanizada', en: 'Vulcanised rubber' }, kind: 'goma', roughness: 0.65, metalness: 0 },
  'goma-brillante': { id: 'goma-brillante', label: { es: 'Goma brillante', en: 'Glossy rubber' }, kind: 'goma', roughness: 0.3, metalness: 0, clearcoat: 0.7 },
  'cordon-plano': { id: 'cordon-plano', label: { es: 'Cordón plano', en: 'Flat lace' }, kind: 'tejido', roughness: 0.8, metalness: 0, sheen: 0.4, relief: { map: '/textures/relieves/cordon-plano.webp', tile: 0.006, strength: 0.6 } },
  'metal-cepillado': { id: 'metal-cepillado', label: { es: 'Metal cepillado', en: 'Brushed metal' }, kind: 'metal', roughness: 0.36, metalness: 1, relief: { map: '/textures/relieves/metal-cepillado.webp', tile: 0.01, strength: 0.25 } },
  acetato: { id: 'acetato', label: { es: 'Acetato', en: 'Acetate' }, kind: 'sintetico', roughness: 0.3, metalness: 0, clearcoat: 0.6 },
  'metal-pulido': { id: 'metal-pulido', label: { es: 'Metal pulido', en: 'Polished metal' }, kind: 'metal', roughness: 0.12, metalness: 1 },
}

export const CATALOG_PALETTE: readonly ColorSwatch[] = [
  { id: 'tiza', label: { es: 'Tiza', en: 'Chalk' }, hex: '#f4f2ec' },
  { id: 'hueso', label: { es: 'Hueso', en: 'Bone' }, hex: '#e4ddd0' },
  { id: 'arena', label: { es: 'Arena', en: 'Sand' }, hex: '#c8b89a' },
  { id: 'miel', label: { es: 'Miel', en: 'Honey' }, hex: '#96602c' },
  { id: 'terracota', label: { es: 'Terracota', en: 'Terracotta' }, hex: '#b5532f' },
  { id: 'lacre', label: { es: 'Lacre', en: 'Sealing red' }, hex: '#8a161a' },
  { id: 'oliva', label: { es: 'Oliva', en: 'Olive' }, hex: '#5d6342' },
  { id: 'marino', label: { es: 'Marino', en: 'Navy' }, hex: '#1f2a44' },
  { id: 'grafito', label: { es: 'Grafito', en: 'Graphite' }, hex: '#3a3936' },
  { id: 'tinta', label: { es: 'Tinta', en: 'Ink' }, hex: '#141414' },
  { id: 'plata', label: { es: 'Plata', en: 'Silver' }, hex: '#c4c4c6' },
]
