import type { AnchorCandidates } from './anchors'

/** Geometría de muestra de cada pieza, publicada por el modelo para la cámara. */
let parts: ReadonlyMap<string, AnchorCandidates> = new Map()

export const partRegistry = {
  set: (next: ReadonlyMap<string, AnchorCandidates>) => {
    parts = next
  },
  get: (partId: string) => parts.get(partId),
}
