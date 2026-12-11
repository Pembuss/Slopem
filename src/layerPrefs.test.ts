import { describe, expect, it } from 'vitest'
import { isLayerVisible, type LayerPrefs } from './layerPrefs'

const all: LayerPrefs = { roads: true, trails: true, green: true, water: true, labels: true }

describe('isLayerVisible', () => {
  it('everything visible by default, unknown layers always', () => {
    for (const id of ['roads-major', 'paths', 'landuse', 'water', 'label-places', 'buildings', 'bg']) expect(isLayerVisible(id, all)).toBe(true)
  })
  it('toggles groups independently', () => {
    expect(isLayerVisible('roads-minor', { ...all, roads: false })).toBe(false)
    expect(isLayerVisible('paths', { ...all, roads: false })).toBe(true)
    expect(isLayerVisible('natural', { ...all, green: false })).toBe(false)
    expect(isLayerVisible('buildings', { ...all, green: false, water: false })).toBe(true)
  })
  it('labels switch off all label layers; water labels also follow water', () => {
    expect(isLayerVisible('label-peaks', { ...all, labels: false })).toBe(false)
    expect(isLayerVisible('label-water', { ...all, water: false })).toBe(false)
    expect(isLayerVisible('label-places', { ...all, water: false })).toBe(true)
  })
})
