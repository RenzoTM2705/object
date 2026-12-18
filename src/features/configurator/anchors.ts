/**
 * PROVISIONAL (Fase 2): puntos de anclaje de cada pieza sobre la imagen
 * provisional, en % del ancho y alto. En la Fase 3 se sustituyen por la
 * proyección en pantalla del centro de cada malla 3D.
 */
export const PROVISIONAL_ANCHORS: Readonly<Record<string, { x: number; y: number }>> = {
  suela: { x: 56, y: 80 },
  mediasuela: { x: 30, y: 64 },
  upper: { x: 74, y: 52 },
  laterales: { x: 40, y: 46 },
  puntera: { x: 88, y: 58 },
  talon: { x: 17, y: 38 },
  lengueta: { x: 44, y: 18 },
  forro: { x: 26, y: 21 },
  plantilla: { x: 30, y: 27 },
  cordones: { x: 56, y: 30 },
  tirador: { x: 16, y: 12 },
}
