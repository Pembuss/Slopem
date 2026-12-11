// @vitest-environment jsdom
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./db', () => ({ getTile: async () => undefined, putTile: async () => {}, putRegion: async () => {}, listRegions: async () => [], deleteTiles: async () => {}, deleteRegionRecord: async () => {} }))
import { baseStyle } from './maps'

describe('basemap style', () => {
  for (const theme of ['light', 'dark'] as const) {
    it(`is a valid MapLibre style (${theme})`, () => {
      const errors = validateStyleMin(baseStyle(theme) as never)
      expect(errors.map((e) => e.message)).toEqual([])
    })
  }
  it('has overlay and label layers with the expected ids', () => {
    const ids = baseStyle('light').layers.map((l) => l.id)
    for (const id of ['ov-paths', 'ov-lifts', 'ov-hiking', 'ov-pistes', 'ov-bike', 'label-places', 'label-lifts']) expect(ids).toContain(id)
  })
})
