import { describe, expect, it } from 'vitest'
import { groupByMonth, summarize } from './summary'
import type { Activity } from './types'

const act = (startedAt: number, over: Partial<Activity['stats']> = {}): Activity => ({
  id: String(startedAt), sport: 'ski', startedAt, endedAt: startedAt + 1, points: [], updatedAt: 0, synced: false,
  stats: { distance: 1000, elapsed: 100, movingTime: 90, ascent: 50, descent: 400, maxSpeed: 20, avgSpeed: 5, maxAlt: null, minAlt: null, segments: [], ...over },
})

describe('summarize', () => {
  it('empty is all zeros', () => expect(summarize([])).toMatchObject({ n: 0, days: 0, dist: 0, maxSpeed: 0, bestVertical: 0 }))
  it('sums and best-of', () => {
    const d1 = Date.UTC(2026, 0, 10, 9), d2 = Date.UTC(2026, 0, 10, 13), d3 = Date.UTC(2026, 0, 12, 10)
    const s = summarize([act(d1), act(d2, { maxSpeed: 30, distance: 5000 }), act(d3)])
    expect(s.n).toBe(3)
    expect(s.days).toBe(2)
    expect(s.dist).toBe(7000)
    expect(s.maxSpeed).toBe(30)
    expect(s.longest).toBe(5000)
    expect(s.bestVertical).toBe(800) // two activities on the same day
  })
})

describe('groupByMonth', () => {
  it('groups consecutive items of one month', () => {
    const g = groupByMonth([act(Date.UTC(2026, 1, 5)), act(Date.UTC(2026, 1, 1)), act(Date.UTC(2026, 0, 20))], 'en')
    expect(g.map((x) => x.items.length)).toEqual([2, 1])
  })
})
