import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { anchorBus, type ScreenAnchor } from './anchorBus'
import { pickAnchor, type AnchorCandidates } from './anchors'
import { fitDistance } from './camera'

describe('pickAnchor', () => {
  const candidates: AnchorCandidates = {
    points: [new Vector3(0, 0, 1), new Vector3(0, 0, -1), new Vector3(1, 0, 0)],
    normals: [new Vector3(0, 0, 1), new Vector3(0, 0, -1), new Vector3(1, 0, 0)],
    center: new Vector3(),
    size: 1,
  }

  it('elige la cara orientada a la cámara', () => {
    expect(pickAnchor(candidates, new Vector3(0, 0, 5))?.z).toBe(1)
    expect(pickAnchor(candidates, new Vector3(0, 0, -5))?.z).toBe(-1)
    expect(pickAnchor(candidates, new Vector3(5, 0, 0))?.x).toBe(1)
  })
})

describe('anchorBus', () => {
  it('ignora movimientos de menos de un cuarto de píxel', () => {
    const seen: (ScreenAnchor | null)[] = []
    const off = anchorBus.subscribe((a) => seen.push(a))
    anchorBus.publish({ partId: 'upper', x: 10, y: 10 })
    anchorBus.publish({ partId: 'upper', x: 10.1, y: 10.1 })
    anchorBus.publish({ partId: 'upper', x: 12, y: 10 })
    anchorBus.publish(null)
    off()
    expect(seen.slice(1)).toEqual([{ partId: 'upper', x: 10, y: 10 }, { partId: 'upper', x: 12, y: 10 }, null])
  })
})

describe('fitDistance', () => {
  it('aleja la cámara en pantallas verticales', () => {
    expect(fitDistance(30, 0.5)).toBeGreaterThan(fitDistance(30, 1.6))
  })
})
