// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

async function fresh() {
  vi.resetModules()
  localStorage.clear()
  return import('./profiles')
}

describe('profiles', () => {
  beforeEach(() => localStorage.clear())

  it('starts with one default profile that old activities belong to', async () => {
    const p = await fresh()
    expect(p.getProfiles()).toHaveLength(1)
    expect(p.getActiveId()).toBe(p.DEFAULT_PROFILE)
    expect(p.profileOf({})).toBe('default')
    expect(p.profileOf({ profileId: 'x' })).toBe('x')
  })

  it('adds, switches, renames and persists', async () => {
    const p = await fresh()
    const a = p.addProfile('  Anna  ', '🏂')
    expect(a.name).toBe('Anna')
    expect(p.getActiveId()).toBe(a.id) // new profile becomes active
    p.setActive('default'); expect(p.getActive().id).toBe('default')
    p.updateProfile(a.id, { name: 'Anička' }); expect(p.getProfiles().find((x) => x.id === a.id)!.name).toBe('Anička')
    p.setActive('does-not-exist'); expect(p.getActiveId()).toBe('default')
    vi.resetModules()
    const again = await import('./profiles') // reload from localStorage
    expect(again.getProfiles()).toHaveLength(2)
  })

  it('never removes the last profile and falls back to another when the active one goes', async () => {
    const p = await fresh()
    expect(p.removeProfile('default')).toBe(false)
    const a = p.addProfile('Anna')
    expect(p.removeProfile(a.id)).toBe(true)
    expect(p.getActiveId()).toBe('default')
  })

  it('merges backup profiles without overwriting local ones and sanitises input', async () => {
    const p = await fresh()
    const n = p.mergeProfiles([{ id: 'default', name: 'Hacked', emoji: 'x', color: '#000' }, { id: 'b', name: 'B'.repeat(50), emoji: '🔥', color: 'not-a-color' }])
    expect(n).toBe(1)
    expect(p.getProfiles().find((x) => x.id === 'default')!.name).toBe('Ja')
    const b = p.getProfiles().find((x) => x.id === 'b')!
    expect(b.name).toHaveLength(24)
    expect(p.COLORS).toContain(b.color)
  })
})
