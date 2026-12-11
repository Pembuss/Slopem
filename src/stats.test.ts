import { describe, expect, it } from 'vitest'
import { computeStats, robustMax } from './stats'
import type { Pt } from './types'

// Synthetic day: lift up 200 m, ski down 200 m, twice. ~1 s sampling compressed to 5 s.
function synth(): Pt[] {
  const pts: Pt[] = []
  let t = 0
  let alt = 1000
  let lat = 48
  const push = () => pts.push({ t: (t += 5000), lat, lon: 20, alt, speed: null, acc: 5 })
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 40; i++) { alt += 5; lat += 0.00004; push() }
    for (let i = 0; i < 40; i++) { alt -= 5; lat -= 0.00008; push() }
    for (let i = 0; i < 40; i++) { alt += 5; lat += 0.00004; push() }
  }
  return pts
}

describe('computeStats', () => {
  it('detects ski runs and sane totals', () => {
    const s = computeStats(synth(), 'ski')
    expect(s.segments.filter((x) => x.kind === 'run').length).toBeGreaterThanOrEqual(2)
    expect(s.descent).toBeGreaterThan(300)
    expect(s.distance).toBeGreaterThan(1000)
    expect(s.maxAlt).toBeGreaterThan(1100)
  })
  it('no segments for hiking', () => {
    expect(computeStats(synth(), 'hike').segments).toHaveLength(0)
  })
  it('handles tiny input', () => {
    expect(computeStats([], 'bike').distance).toBe(0)
  })
})

describe('robustMax', () => {
  it('ignores a lone glitch but keeps sustained speed', () => {
    expect(robustMax([5, 5, 5, 150, 5, 5, 5])).toBe(5)
    expect(robustMax([5, 5, 150, 150, 5, 5, 5])).toBe(5) // two glitchy samples in a row
    expect(robustMax([5, 20, 21, 22, 23, 5, 5])).toBe(21)
  })
  it('handles short input', () => { expect(robustMax([])).toBe(0); expect(robustMax([3, 4])).toBe(4) })
})
