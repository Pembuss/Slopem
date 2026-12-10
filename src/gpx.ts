import { computeStats } from './stats'
import type { Activity, Pt, Sport } from './types'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function toGpx(a: Activity): string {
  const pts = a.points
    .map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}">${p.alt !== null ? `<ele>${p.alt.toFixed(1)}</ele>` : ''}<time>${new Date(p.t).toISOString()}</time></trkpt>`)
    .join('')
  return `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Slopes" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(a.sport)} ${new Date(a.startedAt).toISOString()}</name><type>${a.sport}</type><trkseg>${pts}</trkseg></trk></gpx>`
}

export function fromGpx(xml: string, sport: Sport): Activity {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('invalid-gpx')
  const points: Pt[] = []
  doc.querySelectorAll('trkpt').forEach((el) => {
    const lat = parseFloat(el.getAttribute('lat') ?? '')
    const lon = parseFloat(el.getAttribute('lon') ?? '')
    const ele = el.querySelector('ele')?.textContent
    const time = el.querySelector('time')?.textContent
    if (Number.isNaN(lat) || Number.isNaN(lon) || !time) return
    const t = Date.parse(time)
    if (Number.isNaN(t)) return
    points.push({ t, lat, lon, alt: ele ? parseFloat(ele) : null, speed: null, acc: 5 })
  })
  if (points.length < 2) throw new Error('empty-gpx')
  points.sort((a, b) => a.t - b.t)
  return {
    id: crypto.randomUUID(), sport, startedAt: points[0].t, endedAt: points[points.length - 1].t,
    points, stats: computeStats(points, sport), updatedAt: Date.now(), synced: false,
  }
}

export function download(name: string, text: string, mime = 'application/gpx+xml') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
