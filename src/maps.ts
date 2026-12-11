import * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { PMTiles } from 'pmtiles'
import { deleteRegionRecord, deleteTiles, getTile, listRegions, putRegion, putTile } from './db'
import type { Region } from './types'

// Default: Slovakia extract (zoom 0-11) shipped with the app and served from the same origin (no CORS needed).
const rawUrl = (import.meta.env.VITE_PMTILES_URL as string | undefined) || `${import.meta.env.BASE_URL}maps/slovakia.pmtiles`
export const PMTILES_URL = new URL(rawUrl, location.href).href
export const MAX_ZOOM = Number(import.meta.env.VITE_PMTILES_MAXZOOM) || 11
export const MAX_TILES = 6000

const archive = PMTILES_URL ? new PMTiles(PMTILES_URL) : null

const lon2x = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z)
const lat2y = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z)
}
const x2lon = (x: number, z: number) => (x / 2 ** z) * 360 - 180
const y2lat = (y: number, z: number) => {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z
  return (180 / Math.PI) * Math.atan(Math.sinh(n))
}

export type TileId = { z: number; x: number; y: number }
export function tilesForBbox(bbox: [number, number, number, number], minZ: number, maxZ: number): TileId[] {
  const [w, s, e, n] = bbox
  const out: TileId[] = []
  for (let z = minZ; z <= maxZ; z++) {
    const x0 = lon2x(w, z), x1 = lon2x(e, z), y0 = lat2y(Math.min(n, 85), z), y1 = lat2y(Math.max(s, -85), z)
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push({ z, x, y })
  }
  return out
}
export const tileKey = (t: TileId) => `${t.z}/${t.x}/${t.y}`
export const countTiles = (bbox: [number, number, number, number], minZ = 0, maxZ = MAX_ZOOM) => {
  let c = 0
  const [w, s, e, n] = bbox
  for (let z = minZ; z <= maxZ; z++) {
    c += (lon2x(e, z) - lon2x(w, z) + 1) * (lat2y(Math.max(s, -85), z) - lat2y(Math.min(n, 85), z) + 1)
  }
  return c
}

let registered = false
/** `slopes://z/x/y` – serves tiles from device storage first, then the PMTiles archive; empty tile when offline. */
export function registerProtocol() {
  if (registered) return
  registered = true
  maplibregl.setWorkerUrl(workerUrl)
  maplibregl.addProtocol('slopes', async (params: { url: string }) => {
    const m = params.url.match(/slopes:\/\/(\d+)\/(\d+)\/(\d+)/)
    if (!m) return { data: new ArrayBuffer(0) }
    const [z, x, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const local = await getTile(`${z}/${x}/${y}`)
    if (local) return { data: local }
    if (!archive) return { data: new ArrayBuffer(0) }
    try {
      const r = await archive.getZxy(z, x, y)
      return { data: r?.data ?? new ArrayBuffer(0) }
    } catch {
      return { data: new ArrayBuffer(0) }
    }
  })
}

const PALETTE = {
  light: { text: '#2b3a4a', halo: '#ffffff', bg: '#eef1ea', land: '#cfe3b5', nat: '#bcd9a0', water: '#9fcdee', bld: '#d3cfc7', road: '#ffffff', major: '#f4b183', path: '#9b6b43' },
  dark: { text: '#d7e2ee', halo: '#0f151c', bg: '#161d26', land: '#1d2b24', nat: '#203227', water: '#17324a', bld: '#2a3340', road: '#2e3845', major: '#8a5a3a', path: '#7d6a55' },
}

/** Absolute URL of the bundled Noto Sans glyphs (works offline; `{}` must stay unescaped). */
function glyphsUrl() {
  const base = new URL(import.meta.env.BASE_URL, location.href).pathname
  return `${location.origin}${base}fonts/{fontstack}/{range}.pbf`
}

const zoomOk: ExpressionSpecification = ['>=', ['zoom'], ['coalesce', ['get', 'min_zoom'], 0]]

/** Names available in the zoom 0-11 extract: places, peaks (with elevation), ski areas and rivers/lakes. No road names at these zooms. */
function labelLayers(src: string, c: { text: string; halo: string }): StyleSpecification['layers'] {
  const paint = { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.4 }
  return [
    { id: 'label-water', type: 'symbol', source: src, 'source-layer': 'water', filter: ['all', ['has', 'name'], zoomOk], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'symbol-placement': 'line' }, paint: { ...paint, 'text-color': '#3a79b5' } },
    { id: 'label-peaks-dot', type: 'circle', source: src, 'source-layer': 'pois', minzoom: 9, filter: ['all', ['==', ['get', 'kind'], 'peak'], zoomOk], paint: { 'circle-radius': 2.5, 'circle-color': c.text, 'circle-stroke-color': c.halo, 'circle-stroke-width': 1 } },
    { id: 'label-peaks', type: 'symbol', source: src, 'source-layer': 'pois', minzoom: 9, filter: ['all', ['==', ['get', 'kind'], 'peak'], ['has', 'name'], zoomOk], layout: { 'text-field': ['format', ['get', 'name'], {}, ['case', ['has', 'elevation'], ['concat', '\n', ['to-string', ['get', 'elevation']], ' m'], ''], { 'font-scale': 0.8 }], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.5], 'text-optional': true }, paint },
    { id: 'label-ski', type: 'symbol', source: src, 'source-layer': 'pois', minzoom: 9, filter: ['all', ['==', ['get', 'kind'], 'winter_sports'], ['has', 'name'], zoomOk], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-optional': true }, paint: { ...paint, 'text-color': '#0a84ff' } },
    { id: 'label-places', type: 'symbol', source: src, 'source-layer': 'places', filter: ['all', ['==', ['get', 'kind'], 'locality'], ['has', 'name'], zoomOk], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 11, 10, 15], 'symbol-sort-key': ['coalesce', ['get', 'sort_key'], 0], 'text-padding': 4 }, paint },
  ]
}

/** Basemap style. Glyphs come from the app bundle, so a downloaded area renders fully offline. */
export function baseStyle(theme: 'light' | 'dark' = 'light'): StyleSpecification {
  const c = PALETTE[theme]
  const layers: StyleSpecification['layers'] = [{ id: 'bg', type: 'background', paint: { 'background-color': c.bg } }]
  if (archive) {
    const src = 'protomaps'
    layers.push(
      { id: 'earth', type: 'fill', source: src, 'source-layer': 'earth', paint: { 'fill-color': c.bg } },
      { id: 'landuse', type: 'fill', source: src, 'source-layer': 'landuse', paint: { 'fill-color': c.land, 'fill-opacity': 0.7 } },
      { id: 'natural', type: 'fill', source: src, 'source-layer': 'natural', paint: { 'fill-color': c.nat, 'fill-opacity': 0.8 } },
      { id: 'water', type: 'fill', source: src, 'source-layer': 'water', paint: { 'fill-color': c.water } },
      { id: 'buildings', type: 'fill', source: src, 'source-layer': 'buildings', minzoom: 13, paint: { 'fill-color': c.bld } },
      { id: 'roads-minor', type: 'line', source: src, 'source-layer': 'roads', filter: ['!', ['in', ['get', 'kind'], ['literal', ['highway', 'major_road', 'path']]]], paint: { 'line-color': c.road, 'line-width': 1.2 } },
      { id: 'roads-major', type: 'line', source: src, 'source-layer': 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]], paint: { 'line-color': c.major, 'line-width': 2.2 } },
      { id: 'paths', type: 'line', source: src, 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'path'], paint: { 'line-color': c.path, 'line-width': 1, 'line-dasharray': [2, 2] } },
      ...labelLayers(src, c),
    )
  }
  return {
    version: 8,
    glyphs: glyphsUrl(),
    sources: archive ? { protomaps: { type: 'vector', tiles: ['slopes://{z}/{x}/{y}'], minzoom: 0, maxzoom: MAX_ZOOM, attribution: '© OpenStreetMap contributors, Protomaps' } } : {},
    layers,
  }
}

export interface DownloadProgress { done: number; total: number }

export async function downloadRegion(
  name: string,
  bbox: [number, number, number, number],
  onProgress: (p: DownloadProgress) => void,
  signal: AbortSignal,
): Promise<Region> {
  if (!archive) throw new Error('no-source')
  const list = tilesForBbox(bbox, 0, MAX_ZOOM)
  if (list.length > MAX_TILES) throw new Error('too-big')
  let done = 0
  let bytes = 0
  let idx = 0
  const worker = async () => {
    while (idx < list.length && !signal.aborted) {
      const t = list[idx++]
      const key = tileKey(t)
      if (!(await getTile(key))) {
        const r = await archive.getZxy(t.z, t.x, t.y)
        if (r?.data) { await putTile(key, r.data); bytes += r.data.byteLength }
      }
      onProgress({ done: ++done, total: list.length })
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  if (signal.aborted) throw new Error('aborted')
  const region: Region = { id: crypto.randomUUID(), name, bbox, minZoom: 0, maxZoom: MAX_ZOOM, tiles: list.length, bytes, createdAt: Date.now() }
  await putRegion(region)
  return region
}

/** Delete a region; tiles that another saved region still covers are kept. */
export async function removeRegion(id: string) {
  const regions = await listRegions()
  const target = regions.find((r) => r.id === id)
  if (!target) return
  const others = regions.filter((r) => r.id !== id)
  const covered = (t: TileId) =>
    others.some((o) => {
      const cx = (x2lon(t.x, t.z) + x2lon(t.x + 1, t.z)) / 2
      const cy = (y2lat(t.y, t.z) + y2lat(t.y + 1, t.z)) / 2
      return cx >= o.bbox[0] && cx <= o.bbox[2] && cy >= o.bbox[1] && cy <= o.bbox[3]
    })
  const keys = tilesForBbox(target.bbox, target.minZoom, target.maxZoom).filter((t) => !covered(t)).map(tileKey)
  await deleteTiles(keys)
  await deleteRegionRecord(id)
}
