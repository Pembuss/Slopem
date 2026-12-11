import { useSyncExternalStore } from 'react'

export interface LayerPrefs { roads: boolean; trails: boolean; lifts: boolean; hiking: boolean; bike: boolean; pistes: boolean; green: boolean; water: boolean; labels: boolean }
export const LAYER_KEYS: (keyof LayerPrefs)[] = ['roads', 'trails', 'hiking', 'bike', 'pistes', 'lifts', 'green', 'water', 'labels']
/** Toggles backed by the trails overlay archive; offered only when the archive contains that source layer. */
export const OVERLAY_KEYS: Partial<Record<keyof LayerPrefs, string>> = { trails: 'paths', lifts: 'lifts', hiking: 'hiking', bike: 'bike', pistes: 'pistes' }
const DEFAULTS: LayerPrefs = { roads: true, trails: true, lifts: true, hiking: true, bike: true, pistes: true, green: true, water: true, labels: true }
const KEY = 'mapLayers'

let cur: LayerPrefs = load()
const subs = new Set<() => void>()

function load(): LayerPrefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return { ...DEFAULTS } }
}
export const getLayerPrefs = () => cur
export function setLayerPref(k: keyof LayerPrefs, v: boolean) {
  cur = { ...cur, [k]: v }
  localStorage.setItem(KEY, JSON.stringify(cur))
  subs.forEach((f) => f())
}
export const useLayerPrefs = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => cur)

/** Which style layers each toggle controls. Overlay layers use the id prefixes ov-<group>; labels start with "label-". */
const GROUPS: Record<'roads' | 'green' | 'water', string[]> = {
  roads: ['roads-minor', 'roads-major'],
  green: ['landuse', 'natural'],
  water: ['water'],
}
const OVERLAY_PREFIX: Record<'trails' | 'lifts' | 'hiking' | 'bike' | 'pistes', string> = {
  trails: 'ov-paths', lifts: 'ov-lifts', hiking: 'ov-hiking', bike: 'ov-bike', pistes: 'ov-pistes',
}

/** true = visible. Water labels need "labels" and "water"; lift names need "labels" and "lifts". */
export function isLayerVisible(id: string, p: LayerPrefs): boolean {
  if (id.startsWith('label-')) return p.labels && (id !== 'label-water' || p.water) && (!id.startsWith('label-lifts') || p.lifts)
  if (id === 'paths') return p.trails // basemap footpaths (present only at high zoom)
  for (const k of Object.keys(OVERLAY_PREFIX) as (keyof typeof OVERLAY_PREFIX)[]) if (id.startsWith(OVERLAY_PREFIX[k])) return p[k]
  for (const k of Object.keys(GROUPS) as (keyof typeof GROUPS)[]) if (GROUPS[k].includes(id)) return p[k]
  return true
}
