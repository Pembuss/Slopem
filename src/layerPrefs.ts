import { useSyncExternalStore } from 'react'

export interface LayerPrefs { roads: boolean; trails: boolean; green: boolean; water: boolean; labels: boolean }
export const LAYER_KEYS: (keyof LayerPrefs)[] = ['roads', 'trails', 'green', 'water', 'labels']
const DEFAULTS: LayerPrefs = { roads: true, trails: true, green: true, water: true, labels: true }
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

/** Which style layers each toggle controls. Labels are every layer whose id starts with "label-". */
const GROUPS: Record<Exclude<keyof LayerPrefs, 'labels'>, string[]> = {
  roads: ['roads-minor', 'roads-major'],
  trails: ['paths'],
  green: ['landuse', 'natural'],
  water: ['water'],
}

/** true = visible. Water labels need both "labels" and "water". */
export function isLayerVisible(id: string, p: LayerPrefs): boolean {
  if (id.startsWith('label-')) return p.labels && (id !== 'label-water' || p.water)
  for (const k of Object.keys(GROUPS) as (keyof typeof GROUPS)[]) if (GROUPS[k].includes(id)) return p[k]
  return true
}
