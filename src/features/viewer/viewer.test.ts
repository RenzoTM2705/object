import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { anchorBus, type ScreenAnchor } from './anchorBus'
import { pickAnchor, type AnchorCandidates } from './anchors'
import { fitDistance, framingDistance, interpolatePose, partPose, viewPose, wholeShoeDistance } from './camera'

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

describe('vuelos de cámara', () => {
  const from = viewPose([1, 0, 0], [0, 0, 0], 1)
  const to = viewPose([0, 0, 1], [0, 1, 0], 2)

  it('empieza y termina en las poses dadas', () => {
    const out = new Vector3()
    expect(interpolatePose(from, to, 0, out).position.toArray()).toEqual([1, 0, 0])
    const end = interpolatePose(from, to, 1, out).position
    expect(end.x).toBeCloseTo(0)
    expect(end.y).toBeCloseTo(1)
    expect(end.z).toBeCloseTo(2)
  })

  it('rodea el centro sin acercarse a él', () => {
    const out = new Vector3()
    for (const t of [0.25, 0.5, 0.75]) {
      const { target, position } = interpolatePose(from, to, t, out)
      expect(position.distanceTo(target)).toBeGreaterThanOrEqual(1 - 1e-6)
    }
  })

  it('direcciones opuestas pasan por arriba', () => {
    const back = viewPose([-1, 0, 0], [0, 0, 0], 1)
    const mid = interpolatePose(from, back, 0.5, new Vector3()).position
    expect(mid.y).toBeGreaterThan(0.5)
  })

  it('una pieza interior se encuadra desde arriba', () => {
    const inner = { center: new Vector3(0, 0.05, 0), size: 0.05, normals: [new Vector3(1, 0, 0), new Vector3(-1, 0, 0)] }
    const pose = partPose(inner, [0, 0.055, 0], new Vector3(0, 0, 1), () => 0.3, { min: 0.16, max: 0.6 })
    expect(pose.direction.y).toBeGreaterThan(0.6)
    expect(pose.distance).toBe(0.3)
  })

  it('el encuadre se aleja más en un lienzo vertical', () => {
    expect(framingDistance(0.05, 30, 0.5)).toBeGreaterThan(framingDistance(0.05, 30, 1.6))
  })
})

describe('wholeShoeDistance', () => {
  it('deja la zapatilla entera dentro del alto del lienzo', () => {
    // Una esfera de 0,17 m a esa distancia ocupa como mucho el alto visible.
    const d = wholeShoeDistance(30)
    expect(0.17 / d).toBeLessThanOrEqual(Math.sin((15 * Math.PI) / 180) + 1e-9)
  })

  it('con menos parte del alto se aleja más', () => {
    expect(wholeShoeDistance(30, 0.8)).toBeGreaterThan(wholeShoeDistance(30, 1))
  })
})
