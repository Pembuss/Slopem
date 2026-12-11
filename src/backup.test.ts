// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'

vi.mock('./db', () => ({ allActivitiesRaw: async () => [], saveActivity: async () => {} }))
import { buildBackup, decode, encode, planMerge } from './backup'
import type { Activity } from './types'

const act = (id: string, updatedAt = 1, over: Partial<Activity> = {}): Activity => ({
  id, sport: 'ski', startedAt: 1000, endedAt: 2000, points: [], updatedAt, synced: true,
  stats: { distance: 1, elapsed: 1, movingTime: 1, ascent: 0, descent: 0, maxSpeed: 0, avgSpeed: 0, maxAlt: null, minAlt: null, segments: [] }, ...over,
})

describe('backup file', () => {
  it('round-trips (gzip when available) and drops deleted activities', async () => {
    const b = buildBackup([act('a'), act('b', 1, { deleted: true })], 123)
    expect(b.activities.map((x) => x.id)).toEqual(['a'])
    const { data } = await encode(b)
    const back = await decode(data)
    expect(back.createdAt).toBe(123)
    expect(back.activities[0].id).toBe('a')
    expect(back.profiles.length).toBeGreaterThan(0)
  })
  it('reads plain JSON too, rejects foreign or broken files', async () => {
    const plain = new TextEncoder().encode(JSON.stringify(buildBackup([act('a')])))
    expect((await decode(plain)).activities).toHaveLength(1)
    await expect(decode(new TextEncoder().encode('{"app":"other"}'))).rejects.toThrow('invalid-backup')
    await expect(decode(new TextEncoder().encode('not json'))).rejects.toThrow('invalid-backup')
    await expect(decode(new Uint8Array([0x1f, 0x8b, 1, 2, 3]))).rejects.toThrow()
  })
})

describe('planMerge', () => {
  it('adds missing, updates only newer, skips equal/older/deleted/invalid', () => {
    const existing = [act('keep', 5), act('older', 1), act('gone', 1, { deleted: true })]
    const plan = planMerge(existing, [act('new'), act('keep', 5), act('older', 9), act('gone', 99), { junk: true }, null])
    expect(plan.write.map((a) => a.id).sort()).toEqual(['new', 'older'])
    expect({ added: plan.added, updated: plan.updated, skipped: plan.skipped }).toEqual({ added: 1, updated: 1, skipped: 4 })
    expect(plan.write.every((a) => a.synced === false)).toBe(true) // restored data should sync again
  })
})
