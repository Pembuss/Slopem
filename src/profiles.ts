import { useSyncExternalStore } from 'react'

export interface ProfileInfo { id: string; name: string; emoji: string; color: string }
interface State { profiles: ProfileInfo[]; active: string }

export const DEFAULT_PROFILE = 'default'
export const EMOJIS = ['🙂', '😎', '🏂', '🥾', '🚴', '⛰️', '❄️', '🔥']
export const COLORS = ['#0a84ff', '#1fa855', '#ff6a00', '#af52de', '#e5383b', '#00a3a3']
const KEY = 'profiles'

function initial(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null
    if (s && Array.isArray(s.profiles) && s.profiles.length && s.profiles.some((p) => p.id === s.active)) return s
  } catch { /* fall through */ }
  return { profiles: [{ id: DEFAULT_PROFILE, name: 'Ja', emoji: EMOJIS[0], color: COLORS[0] }], active: DEFAULT_PROFILE }
}

let state = initial()
const subs = new Set<() => void>()
function commit(next: State) {
  state = next
  localStorage.setItem(KEY, JSON.stringify(state))
  subs.forEach((f) => f())
}

export const getState = () => state
export const getProfiles = () => state.profiles
export const getActiveId = () => state.active
export const getActive = (): ProfileInfo => state.profiles.find((p) => p.id === state.active) ?? state.profiles[0]
export const useProfileState = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => state)

/** Activities saved before profiles existed have no profileId: they belong to the default profile. */
export const profileOf = (a: { profileId?: string }) => a.profileId ?? DEFAULT_PROFILE

export function setActive(id: string) {
  if (state.profiles.some((p) => p.id === id)) commit({ ...state, active: id })
}

export function addProfile(name: string, emoji = EMOJIS[0]): ProfileInfo {
  const clean = name.trim().slice(0, 24) || 'Profil'
  const p: ProfileInfo = { id: crypto.randomUUID(), name: clean, emoji, color: COLORS[state.profiles.length % COLORS.length] }
  commit({ profiles: [...state.profiles, p], active: p.id })
  return p
}

export function updateProfile(id: string, patch: Partial<Pick<ProfileInfo, 'name' | 'emoji'>>) {
  commit({ ...state, profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...patch, name: (patch.name ?? p.name).trim().slice(0, 24) || p.name } : p)) })
}

/** Removes the profile record only; the caller deletes its activities. The last profile cannot be removed. */
export function removeProfile(id: string): boolean {
  if (state.profiles.length <= 1) return false
  const profiles = state.profiles.filter((p) => p.id !== id)
  commit({ profiles, active: state.active === id ? profiles[0].id : state.active })
  return true
}

/** Merge profiles from a backup (add the missing ones, keep local edits). */
export function mergeProfiles(incoming: ProfileInfo[]): number {
  const have = new Set(state.profiles.map((p) => p.id))
  const add = incoming.filter((p) => p && typeof p.id === 'string' && !have.has(p.id)).map((p) => ({
    id: p.id, name: String(p.name ?? 'Profil').slice(0, 24), emoji: String(p.emoji ?? EMOJIS[0]).slice(0, 8), color: COLORS.includes(p.color) ? p.color : COLORS[0],
  }))
  if (add.length) commit({ ...state, profiles: [...state.profiles, ...add] })
  return add.length
}
