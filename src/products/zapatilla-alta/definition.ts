import type { ProductDefinition } from '@/domain/product/types'

/**
 * Zapatilla de running — primera demostración.
 *
 * Los `meshNames` coinciden con las mallas de public/models/zapatilla-alta.glb,
 * generado por scripts/blender/preparar_zapatilla.py. Modelo base: Meshy AI
 * (CC BY 4.0, atribución obligatoria; ver docs/LICENCIAS.md).
 *
 * El diseño por defecto es propio de OBJECT y no reproduce el colorway de la
 * zapatilla de referencia.
 */
export const zapatillaAlta: ProductDefinition = {
  id: 'zapatilla-alta',
  name: 'Meridiano',
  label: { es: 'Zapatilla de running', en: 'Running sneaker' },
  modelUrl: '/models/zapatilla-alta.glb',
  groups: [
    { id: 'base', label: { es: 'Base', en: 'Base' } },
    { id: 'cuerpo', label: { es: 'Cuerpo', en: 'Body' } },
    { id: 'interior', label: { es: 'Interior', en: 'Interior' } },
    { id: 'detalles', label: { es: 'Detalles', en: 'Details' } },
  ],
  materials: {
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
    { id: 'suela', groupId: 'base', label: { es: 'Suela exterior', en: 'Outsole' }, description: { es: 'Goma en contacto con el suelo', en: 'Rubber that meets the ground' }, meshNames: ['suela'], materialIds: ['goma-vulcanizada', 'goma-brillante'], allowCustomColor: true, defaults: { materialId: 'goma-vulcanizada', color: '#141414' } },
    { id: 'mediasuela', groupId: 'base', label: { es: 'Mediasuela', en: 'Midsole' }, description: { es: 'Espuma entre la suela y el cuerpo', en: 'Foam between outsole and body' }, meshNames: ['mediasuela'], materialIds: ['goma-vulcanizada', 'goma-brillante'], allowCustomColor: true, defaults: { materialId: 'goma-vulcanizada', color: '#f4f2ec' } },
    { id: 'upper', groupId: 'cuerpo', label: { es: 'Empeine', en: 'Vamp' }, description: { es: 'Parte superior, de la puntera a la lengüeta', en: 'Top of the shoe, from toe box to tongue' }, meshNames: ['upper'], materialIds: ['malla-tecnica', 'lona', 'cuero-liso', 'ante'], allowCustomColor: true, defaults: { materialId: 'malla-tecnica', color: '#e4ddd0' } },
    { id: 'laterales', groupId: 'cuerpo', label: { es: 'Paneles laterales', en: 'Side panels' }, description: { es: 'Los dos costados', en: 'Both sides' }, meshNames: ['laterales'], materialIds: ['malla-tecnica', 'lona', 'cuero-liso', 'ante'], allowCustomColor: true, defaults: { materialId: 'ante', color: '#3a3936' } },
    { id: 'puntera', groupId: 'cuerpo', label: { es: 'Puntera', en: 'Toe box' }, description: { es: 'Zona delantera de los dedos', en: 'Front of the toes' }, meshNames: ['puntera'], materialIds: ['malla-tecnica', 'lona', 'cuero-liso', 'ante'], allowCustomColor: true, defaults: { materialId: 'malla-tecnica', color: '#e4ddd0' } },
    { id: 'talon', groupId: 'cuerpo', label: { es: 'Talón', en: 'Heel counter' }, description: { es: 'Refuerzo trasero y cuello', en: 'Rear counter and collar' }, meshNames: ['talon'], materialIds: ['cuero-liso', 'ante', 'malla-tecnica', 'lona'], allowCustomColor: true, defaults: { materialId: 'cuero-liso', color: '#3a3936' } },
    { id: 'lengueta', groupId: 'cuerpo', label: { es: 'Lengüeta', en: 'Tongue' }, description: { es: 'Pieza bajo los cordones', en: 'Piece under the laces' }, meshNames: ['lengueta'], materialIds: ['malla-tecnica', 'lona', 'cuero-liso', 'ante'], allowCustomColor: true, defaults: { materialId: 'malla-tecnica', color: '#e4ddd0' } },
    { id: 'forro', groupId: 'interior', label: { es: 'Forro', en: 'Lining' }, description: { es: 'Interior en contacto con el pie', en: 'Inside, against the foot' }, meshNames: ['forro'], materialIds: ['lona', 'malla-tecnica'], allowCustomColor: false, defaults: { materialId: 'lona', color: '#e4ddd0' } },
    { id: 'plantilla', groupId: 'interior', label: { es: 'Plantilla', en: 'Insole' }, description: { es: 'Base interior del pie', en: 'Inner footbed' }, meshNames: ['plantilla'], materialIds: ['lona', 'cuero-liso'], allowCustomColor: false, defaults: { materialId: 'lona', color: '#3a3936' } },
    { id: 'cordones', groupId: 'detalles', label: { es: 'Cordones', en: 'Laces' }, description: { es: 'Cordones planos', en: 'Flat laces' }, meshNames: ['cordones', 'cabos'], materialIds: ['cordon-plano'], allowCustomColor: true, defaults: { materialId: 'cordon-plano', color: '#f4f2ec' } },
    { id: 'tirador', groupId: 'detalles', label: { es: 'Tirador', en: 'Pull tab' }, description: { es: 'Lazo trasero para calzarse', en: 'Rear loop for pulling on' }, meshNames: ['tirador'], materialIds: ['cordon-plano', 'cuero-liso', 'goma-brillante'], allowCustomColor: true, defaults: { materialId: 'cordon-plano', color: '#3a3936' } },
    { id: 'herretes', groupId: 'detalles', label: { es: 'Herretes', en: 'Aglets' }, description: { es: 'Puntas rígidas de los cordones', en: 'Rigid lace tips' }, meshNames: ['herretes'], materialIds: ['metal-cepillado', 'metal-pulido', 'acetato'], allowCustomColor: true, defaults: { materialId: 'metal-cepillado', color: '#c4c4c6' } },
    { id: 'placa', groupId: 'detalles', label: { es: 'Placa del talón', en: 'Heel plate' }, description: { es: 'Placa trasera con el monograma O', en: 'Rear plate with the O monogram' }, meshNames: ['placa'], materialIds: ['metal-cepillado', 'metal-pulido', 'cuero-liso', 'acetato'], allowCustomColor: true, defaults: { materialId: 'metal-cepillado', color: '#c4c4c6' } },
  ],
  // La punta mira a +X y el costado exterior a +Z.
  views: [
    { id: 'tres-cuartos', label: { es: '3/4', en: '3/4' }, direction: [0.5, 0.19, 0.86] },
    { id: 'lateral', label: { es: 'Exterior', en: 'Outer side' }, direction: [0, 0.08, 1] },
    { id: 'medial', label: { es: 'Interior', en: 'Inner side' }, direction: [0, 0.08, -1] },
    { id: 'frontal', label: { es: 'Frente', en: 'Front' }, direction: [1, 0.2, 0] },
    { id: 'trasera', label: { es: 'Trasera', en: 'Back' }, direction: [-1, 0.2, 0] },
    { id: 'superior', label: { es: 'Arriba', en: 'Top' }, direction: [0.02, 1, 0.2] },
  ],
  accessories: [
    { id: 'herretes', label: { es: 'Cabos con herretes', en: 'Lace ends with aglets' }, description: { es: 'Extremos sueltos del cordón con punta', en: 'Loose lace ends with tips' }, meshNames: ['cabos', 'herretes'], partIds: ['herretes'], enabledByDefault: true },
    { id: 'placa', label: { es: 'Placa del talón', en: 'Heel plate' }, description: { es: 'Monograma O en la parte trasera', en: 'O monogram on the back' }, meshNames: ['placa'], partIds: ['placa'], enabledByDefault: false },
  ],
}
