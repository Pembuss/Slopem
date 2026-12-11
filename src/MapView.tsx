import * as maplibregl from 'maplibre-gl'
import type { Map as MLMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef } from 'react'
import { useTheme } from './hooks'
import { LayerMenu } from './LayerMenu'
import { isLayerVisible, useLayerPrefs, type LayerPrefs } from './layerPrefs'
import { baseStyle, registerProtocol } from './maps'
import type { Pt, Segment } from './types'

interface Props {
  trail?: Pt[]
  segments?: Segment[]
  selected?: number | null
  me?: { lat: number; lon: number } | null
  focus?: number // bump to fly to `me`
  follow?: boolean
  fit?: boolean
  layerMenu?: boolean
  onReady?: (m: MLMap) => void
  className?: string
}

const line = (pts: Pt[]) => pts.map((p) => [p.lon, p.lat] as [number, number])
/** Show/hide basemap layers according to the user's switches. */
function applyPrefs(m: MLMap, p: LayerPrefs) {
  for (const l of m.getStyle().layers) {
    const want = isLayerVisible(l.id, p) ? 'visible' : 'none'
    if (m.getLayoutProperty(l.id, 'visibility') !== want && (l.id !== 'trail' && !l.id.startsWith('seg-'))) m.setLayoutProperty(l.id, 'visibility', want)
  }
}

const empty = { type: 'FeatureCollection', features: [] } as const

export function MapView({ trail = [], segments = [], selected = null, me = null, focus = 0, follow, fit, layerMenu = true, onReady, className }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const marker = useRef<maplibregl.Marker | null>(null)
  const meMarker = useRef<maplibregl.Marker | null>(null)
  const fitted = useRef(false)
  const props = useRef({ trail, segments, selected, follow, fit, me })
  props.current = { trail, segments, selected, follow, fit, me }
  const theme = useTheme()
  const layerPrefs = useLayerPrefs()
  const prefsRef = useRef<LayerPrefs>(layerPrefs)
  prefsRef.current = layerPrefs

  /** (Re)create our overlay sources/layers and push the latest data; safe to call repeatedly. */
  const draw = () => {
    const m = map.current
    if (!m || !m.isStyleLoaded()) return
    applyPrefs(m, prefsRef.current)
    const { trail, segments, selected, follow, fit, me } = props.current
    if (!m.getSource('trail')) {
      m.addSource('trail', { type: 'geojson', data: empty as never })
      m.addSource('segs', { type: 'geojson', data: empty as never })
      const cap = { 'line-cap': 'round', 'line-join': 'round' } as const
      m.addLayer({ id: 'trail', type: 'line', source: 'trail', layout: cap, paint: { 'line-color': ['case', ['==', ['get', 'plain'], 1], '#0a84ff', '#8aa0b8'], 'line-width': 4 } })
      m.addLayer({ id: 'seg-lift', type: 'line', source: 'segs', filter: ['==', ['get', 'kind'], 'lift'], layout: cap, paint: { 'line-color': '#8aa0b8', 'line-width': 3, 'line-dasharray': [1, 2] } })
      m.addLayer({ id: 'seg-run', type: 'line', source: 'segs', filter: ['==', ['get', 'kind'], 'run'], layout: cap, paint: { 'line-color': '#0a84ff', 'line-width': 5 } })
      m.addLayer({ id: 'seg-sel', type: 'line', source: 'segs', filter: ['==', ['get', 'i'], -1], layout: cap, paint: { 'line-color': '#ff6a00', 'line-width': 8 } })
    }
    const coords = line(trail)
    ;(m.getSource('trail') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: { plain: segments.length ? 0 : 1 }, geometry: { type: 'LineString', coordinates: coords } })
    ;(m.getSource('segs') as maplibregl.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: segments.map((s, i) => ({ type: 'Feature', properties: { kind: s.kind, i }, geometry: { type: 'LineString', coordinates: line(trail.slice(s.from, s.to + 1)) } })),
    })
    m.setFilter('seg-sel', ['==', ['get', 'i'], selected ?? -1])
    if (me && !follow) {
      meMarker.current ??= new maplibregl.Marker({ color: '#0a84ff' }).setLngLat([me.lon, me.lat]).addTo(m)
      meMarker.current.setLngLat([me.lon, me.lat])
    } else if (meMarker.current) { meMarker.current.remove(); meMarker.current = null }
    const last = trail[trail.length - 1]
    if (last && follow) {
      marker.current ??= new maplibregl.Marker({ color: '#0a84ff' }).setLngLat([last.lon, last.lat]).addTo(m)
      marker.current.setLngLat([last.lon, last.lat])
      m.easeTo({ center: [last.lon, last.lat], zoom: Math.max(m.getZoom(), 15), duration: 500, padding: { bottom: 300, top: 0, left: 0, right: 0 } })
    }
    if (fit && selected === null && coords.length > 1 && !fitted.current) {
      fitted.current = true
      m.fitBounds(coords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0])), { padding: 30, animate: false })
    }
  }

  useEffect(() => {
    registerProtocol()
    const m = new maplibregl.Map({ container: el.current!, style: baseStyle(theme), center: [19.5, 48.7], zoom: 6, attributionControl: false })
    m.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-right')
    map.current = m
    m.on('load', () => { draw(); onReady?.(m) })
    m.on('style.load', draw)
    return () => { m.remove(); map.current = null; marker.current = null; meMarker.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // switch light/dark basemap without recreating the map; style.load redraws the overlays
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    map.current?.setStyle(baseStyle(theme))
  }, [theme])

  useEffect(draw, [trail, segments, selected, follow, fit, me, layerPrefs])

  // fly to the user's location on request
  useEffect(() => {
    const m = map.current, h = props.current.me
    if (m && h && focus > 0) m.flyTo({ center: [h.lon, h.lat], zoom: Math.max(m.getZoom(), 14), padding: { bottom: 220, top: 0, left: 0, right: 0 } })
  }, [focus])

  // zoom to a selected run
  useEffect(() => {
    const m = map.current
    const s = selected !== null ? segments[selected] : null
    if (!m || !s) return
    const c = line(trail.slice(s.from, s.to + 1))
    if (c.length > 1) m.fitBounds(c.reduce((b, x) => b.extend(x), new maplibregl.LngLatBounds(c[0], c[0])), { padding: 50, duration: 500 })
  }, [selected, segments, trail])

  return (
    <div className={`${className ?? 'map'} mapwrap`}>
      <div ref={el} className="mapel" />
      {layerMenu && <LayerMenu />}
    </div>
  )
}
