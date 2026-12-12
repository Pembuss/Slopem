import { describe, expect, it } from 'vitest'
import { computeStats, findGaps, robustMax } from './stats'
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

describe('GPS gaps', () => {
  // 1 s sampling, then the phone locks for 10 minutes, then sampling resumes 800 m further along
  const pts = (): Pt[] => {
    const out: Pt[] = []
    for (let i = 0; i < 20; i++) out.push({ t: i * 1000, lat: 48 + i * 0.00002, lon: 20, alt: 1000, speed: null, acc: 5 })
    for (let i = 0; i < 20; i++) out.push({ t: 600_000 + i * 1000, lat: 48 + 0.0072 + i * 0.00002, lon: 20, alt: 1000, speed: null, acc: 5 })
    return out
  }
  it('finds the gap and credits no distance or speed across it', () => {
    const p = pts()
    expect(findGaps(p)).toEqual([{ from: 19, to: 20, seconds: 600 - 19 }])
    const s = computeStats(p, 'bike')
    expect(s.gaps).toHaveLength(1)
    expect(s.distance).toBeLessThan(120) // ~2 x 38 samples of ~2.2 m, not the 800 m jump
    expect(s.maxSpeed).toBeLessThan(10)
  })
  it('does not flag slow but regular sampling (e.g. a watch logging every 30 s)', () => {
    const p: Pt[] = Array.from({ length: 30 }, (_, i) => ({ t: i * 30_000, lat: 48 + i * 0.0002, lon: 20, alt: 900, speed: null, acc: 5 }))
    expect(findGaps(p)).toEqual([])
  })
})
