import * as maplibregl from 'maplibre-gl'
import type { Map as MLMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef } from 'react'
import { baseStyle, registerProtocol } from './maps'
import type { Pt } from './types'

interface Props {
  trail?: Pt[]
  follow?: boolean
  fit?: boolean
  onReady?: (m: MLMap) => void
  className?: string
}

export function MapView({ trail = [], follow, fit, onReady, className }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const marker = useRef<maplibregl.Marker | null>(null)
  const fitted = useRef(false)

  useEffect(() => {
    registerProtocol()
    const m = new maplibregl.Map({ container: el.current!, style: baseStyle(), center: [19.5, 48.7], zoom: 6, attributionControl: { compact: true } })
    map.current = m
    m.on('load', () => {
      m.addSource('trail', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } } })
      m.addLayer({ id: 'trail', type: 'line', source: 'trail', paint: { 'line-color': '#e5383b', 'line-width': 4 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      onReady?.(m)
    })
    return () => { m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const m = map.current
    if (!m) return
    const apply = () => {
      const src = m.getSource('trail') as maplibregl.GeoJSONSource | undefined
      if (!src) return
      const coords = trail.map((p) => [p.lon, p.lat] as [number, number])
      src.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } })
      const last = trail[trail.length - 1]
      if (last && follow) {
        if (!marker.current) marker.current = new maplibregl.Marker({ color: '#1d6fdc' }).setLngLat([last.lon, last.lat]).addTo(m)
        marker.current.setLngLat([last.lon, last.lat])
        m.easeTo({ center: [last.lon, last.lat], zoom: Math.max(m.getZoom(), 15), duration: 500 })
      }
      if (fit && coords.length > 1 && !fitted.current) {
        fitted.current = true
        const b = coords.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]))
        m.fitBounds(b, { padding: 30, animate: false })
      }
    }
    if (m.isStyleLoaded() && m.getSource('trail')) apply()
    else m.once('load', apply)
  }, [trail, follow, fit])

  return <div ref={el} className={className ?? 'map'} />
}
