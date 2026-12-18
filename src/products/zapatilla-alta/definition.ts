import type { ProductDefinition } from '@/domain/product/types'

/**
 * Zapatilla de caña alta — primera demostración.
 *
 * PROVISIONAL: los `meshNames` corresponden a los nombres que tendrá el GLB
 * preparado en Blender (scripts/blender). El modelo base sigue pendiente de
 * aprobación (ver docs/IMPLEMENTATION_PLAN.md, spike de Fase 1).
 */
export const zapatillaAlta: ProductDefinition = {
  id: 'zapatilla-alta',
  label: { es: 'Zapatilla de caña alta', en: 'High-top sneaker' },
  modelUrl: '/models/zapatilla-alta.glb',
  groups: [
    { id: 'base', label: { es: 'Base', en: 'Base' } },
    { id: 'cuerpo', label: { es: 'Cuerpo', en: 'Body' } },
    { id: 'detalles', label: { es: 'Detalles', en: 'Details' } },
  ],
  materials: {
    lona: { id: 'lona', label: { es: 'Lona', en: 'Canvas' }, kind: 'tejido', roughness: 0.9, metalness: 0 },
    'cuero-liso': { id: 'cuero-liso', label: { es: 'Cuero liso', en: 'Smooth leather' }, kind: 'cuero', roughness: 0.45, metalness: 0 },
    ante: { id: 'ante', label: { es: 'Ante', en: 'Suede' }, kind: 'ante', roughness: 1, metalness: 0 },
    'malla-tecnica': { id: 'malla-tecnica', label: { es: 'Malla técnica', en: 'Technical mesh' }, kind: 'sintetico', roughness: 0.75, metalness: 0 },
    'goma-vulcanizada': { id: 'goma-vulcanizada', label: { es: 'Goma vulcanizada', en: 'Vulcanised rubber' }, kind: 'goma', roughness: 0.65, metalness: 0 },
    'goma-brillante': { id: 'goma-brillante', label: { es: 'Goma brillante', en: 'Glossy rubber' }, kind: 'goma', roughness: 0.3, metalness: 0 },
    'cordon-plano': { id: 'cordon-plano', label: { es: 'Cordón plano', en: 'Flat lace' }, kind: 'tejido', roughness: 0.8, metalness: 0 },
    'metal-cepillado': { id: 'metal-cepillado', label: { es: 'Metal cepillado', en: 'Brushed metal' }, kind: 'metal', roughness: 0.36, metalness: 1 },
    'metal-pulido': { id: 'metal-pulido', label: { es: 'Metal pulido', en: 'Polished metal' }, kind: 'metal', roughness: 0.12, metalness: 1 },
  },
  palette: [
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
  ],
  parts: [
    { id: 'suela', groupId: 'base', label: { es: 'Suela exterior', en: 'Outsole' }, meshNames: ['suela'], materialIds: ['goma-vulcanizada', 'goma-brillante'], allowCustomColor: true, defaults: { materialId: 'goma-vulcanizada', color: '#96602c' } },
    { id: 'mediasuela', groupId: 'base', label: { es: 'Mediasuela', en: 'Midsole' }, meshNames: ['mediasuela'], materialIds: ['goma-vulcanizada', 'goma-brillante'], allowCustomColor: true, defaults: { materialId: 'goma-vulcanizada', color: '#f4f2ec' } },
    { id: 'puntera', groupId: 'base', label: { es: 'Puntera', en: 'Toe cap' }, meshNames: ['puntera'], materialIds: ['goma-vulcanizada', 'goma-brillante', 'cuero-liso'], allowCustomColor: true, defaults: { materialId: 'goma-vulcanizada', color: '#f4f2ec' } },
    { id: 'upper', groupId: 'cuerpo', label: { es: 'Upper', en: 'Upper' }, meshNames: ['upper'], materialIds: ['lona', 'cuero-liso', 'ante', 'malla-tecnica'], allowCustomColor: true, defaults: { materialId: 'lona', color: '#8a161a' } },
    { id: 'lengueta', groupId: 'cuerpo', label: { es: 'Lengüeta', en: 'Tongue' }, meshNames: ['lengueta'], materialIds: ['lona', 'cuero-liso', 'ante', 'malla-tecnica'], allowCustomColor: true, defaults: { materialId: 'lona', color: '#8a161a' } },
    { id: 'forro', groupId: 'cuerpo', label: { es: 'Forro', en: 'Lining' }, meshNames: ['forro'], materialIds: ['lona', 'malla-tecnica'], allowCustomColor: false, defaults: { materialId: 'lona', color: '#e4ddd0' } },
    { id: 'plantilla', groupId: 'cuerpo', label: { es: 'Plantilla', en: 'Insole' }, meshNames: ['plantilla'], materialIds: ['lona', 'cuero-liso'], allowCustomColor: false, defaults: { materialId: 'lona', color: '#e4ddd0' } },
    { id: 'cordones', groupId: 'detalles', label: { es: 'Cordones', en: 'Laces' }, meshNames: ['cordones'], materialIds: ['cordon-plano'], allowCustomColor: true, defaults: { materialId: 'cordon-plano', color: '#f4f2ec' } },
    { id: 'ojales', groupId: 'detalles', label: { es: 'Ojales', en: 'Eyelets' }, meshNames: ['ojales'], materialIds: ['metal-cepillado', 'metal-pulido'], allowCustomColor: false, defaults: { materialId: 'metal-cepillado', color: '#c4c4c6' } },
  ],
  accessories: [],
}
