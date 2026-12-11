import { describe, expect, it } from 'vitest'
import { computeBadges } from './badges'
import type { Activity, Segment } from './types'

const run: Segment = { kind: 'run', from: 0, to: 1, distance: 500, duration: 60, vertical: 100, maxSpeed: 10, avgSpeed: 8 }
const act = (over: Partial<Activity['stats']> = {}, sport: Activity['sport'] = 'ski'): Activity => ({
  id: 'x', sport, startedAt: 0, endedAt: 1, points: [], updatedAt: 0, synced: false,
  stats: { distance: 0, elapsed: 0, movingTime: 0, ascent: 0, descent: 0, maxSpeed: 0, avgSpeed: 0, maxAlt: null, minAlt: null, segments: [], ...over },
})
const earned = (a: Activity[]) => computeBadges(a).filter((b) => b.earned).map((b) => b.id)

describe('computeBadges', () => {
  it('nothing without activities', () => expect(earned([])).toEqual([]))
  it('first activity', () => expect(earned([act()])).toEqual(['bFirst']))
  it('distance, speed and duration', () => {
    const e = earned([act({ distance: 120_000, maxSpeed: 25, elapsed: 4 * 3600 }, 'bike')])
    expect(e).toEqual(expect.arrayContaining(['bKm10', 'bKm100', 'bFast80', 'bLong']))
  })
  it('vertical and runs count only for snow sports', () => {
    const snow = act({ descent: 10_500, segments: Array(10).fill(run) })
    expect(earned([snow])).toEqual(expect.arrayContaining(['bVert10k', 'bRuns10']))
    const hike = act({ descent: 10_500, segments: Array(10).fill(run) }, 'hike')
    expect(earned([hike])).not.toContain('bVert10k')
  })
})
