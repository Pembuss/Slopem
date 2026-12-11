import { unzipSync, strFromU8 } from 'fflate'
import { listActivities, saveActivity } from './db'
import { getActiveId } from './profiles'
import { computeStats, haversine, legSpeed, robustMax, smoothAlt } from './stats'
import type { Activity, Pt, Segment, Sport } from './types'

export interface ParsedAction { kind: 'run' | 'lift'; start: number; end: number }
export interface Parsed { points: Pt[]; hint: string; actions?: ParsedAction[]; place?: string; sport?: Sport }

const num = (s: string | null | undefined) => (s == null || s.trim() === '' ? null : Number(s))
const ns = (root: Document | Element, name: string) => Array.from(root.getElementsByTagNameNS('*', name))

function xml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('invalid-file')
  return doc
}

/** GPX 1.0/1.1: every <trkpt> of every track/segment, ordered by time. Needs lat, lon and time. */
export function parseGpx(text: string): Parsed {
  const doc = xml(text)
  const points: Pt[] = []
  for (const el of ns(doc, 'trkpt')) {
    const lat = num(el.getAttribute('lat')), lon = num(el.getAttribute('lon'))
    const time = ns(el, 'time')[0]?.textContent
    const t = time ? Date.parse(time) : NaN
    if (lat === null || lon === null || Number.isNaN(lat) || Number.isNaN(lon) || Number.isNaN(t)) continue
    const ele = num(ns(el, 'ele')[0]?.textContent)
    const spd = num(ns(el, 'speed')[0]?.textContent)
    points.push({ t, lat, lon, alt: ele !== null && !Number.isNaN(ele) ? ele : null, speed: spd !== null && !Number.isNaN(spd) ? spd : null, acc: 5 })
  }
  const hint = [ns(doc, 'type')[0]?.textContent, ns(doc, 'name')[0]?.textContent].filter(Boolean).join(' ')
  return { points: points.sort((a, b) => a.t - b.t), hint }
}

/** KML as written by Slopes/Google Earth: <gx:Track> with <when> and <gx:coord> "lon lat alt". */
export function parseKml(text: string): Parsed {
  const doc = xml(text)
  const points: Pt[] = []
  for (const track of ns(doc, 'Track')) {
    const whens = ns(track, 'when').map((w) => Date.parse(w.textContent ?? ''))
    const coords = ns(track, 'coord').map((c) => (c.textContent ?? '').trim().split(/\s+/).map(Number))
    coords.forEach((c, i) => {
      const t = whens[i]
      if (Number.isNaN(t) || t === undefined || c.length < 2 || c.some((v, k) => k < 2 && Number.isNaN(v))) return
      points.push({ t, lat: c[1], lon: c[0], alt: c[2] !== undefined && !Number.isNaN(c[2]) ? c[2] : null, speed: null, acc: 5 })
    })
  }
  const hint = [ns(doc, 'name')[0]?.textContent, ns(doc, 'description')[0]?.textContent].filter(Boolean).join(' ')
  return { points: points.sort((a, b) => a.t - b.t), hint }
}

export function parseKmz(buf: Uint8Array): Parsed {
  const files = unzipSync(buf)
  const name = Object.keys(files).find((n) => n.toLowerCase().endsWith('.kml'))
  if (!name) throw new Error('invalid-file')
  return parseKml(strFromU8(files[name]))
}

/** "2020-02-08 08:48:53 +0100" -> epoch ms */
function slopesTime(s: string | null): number {
  const m = s?.match(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ([+-])(\d\d)(\d\d)$/)
  return m ? Date.parse(`${m[1]}T${m[2]}${m[3]}${m[4]}:${m[5]}`) : NaN
}

/**
 * Slopes backup (.slopes) = ZIP with GPS.csv (t[s],lat,lon,alt,course,speed[m/s],hAcc,vAcc),
 * RawGPS.csv and Metadata.xml (Activity + Action elements typed Run/Lift with start/end times).
 */
export function parseSlopes(buf: Uint8Array): Parsed {
  const files = unzipSync(buf)
  const find = (n: string) => Object.keys(files).find((k) => k.toLowerCase().endsWith(n.toLowerCase()))
  const csv = find('GPS.csv') && !find('GPS.csv')!.toLowerCase().includes('raw') ? find('GPS.csv') : find('RawGPS.csv')
  const meta = find('Metadata.xml')
  if (!csv) throw new Error('invalid-file')
  const points: Pt[] = []
  for (const line of strFromU8(files[csv]).split(/\r?\n/)) {
    const c = line.split(',').map(Number)
    if (c.length < 4 || c.slice(0, 4).some(Number.isNaN)) continue
    points.push({ t: Math.round(c[0] * 1000), lat: c[1], lon: c[2], alt: c[3], speed: c[5] >= 0 ? c[5] : null, acc: c[6] > 0 ? c[6] : 5 })
  }
  points.sort((a, b) => a.t - b.t)
  const out: Parsed = { points, hint: '' }
  if (meta) {
    const doc = xml(strFromU8(files[meta]))
    const act = ns(doc, 'Activity')[0]
    out.place = act?.getAttribute('locationName') ?? undefined
    out.hint = out.place ?? ''
    // Slopes equipment: 1 = ski, 2 = snowboard (other values: let the user choose)
    const eq = act?.getAttribute('equipment')
    out.sport = eq === '1' ? 'ski' : eq === '2' ? 'snowboard' : undefined
    out.actions = ns(doc, 'Action').flatMap((a) => {
      const type = a.getAttribute('type'), start = slopesTime(a.getAttribute('start')), end = slopesTime(a.getAttribute('end'))
      const kind = type === 'Run' ? 'run' : type === 'Lift' ? 'lift' : null
      return kind && !Number.isNaN(start) && !Number.isNaN(end) ? [{ kind, start, end } as ParsedAction] : []
    })
  }
  return out
}

/** Map time-based actions onto point indices and measure each one. */
export function segmentsFromActions(points: Pt[], actions: ParsedAction[]): Segment[] {
  const alt = smoothAlt(points)
  const segs: Segment[] = []
  for (const a of actions) {
    let from = points.findIndex((p) => p.t >= a.start)
    let to = -1
    for (let i = points.length - 1; i >= 0; i--) if (points[i].t <= a.end) { to = i; break }
    if (from < 0 || to <= from) continue
    let distance = 0
    const speeds: number[] = []
    for (let i = from + 1; i <= to; i++) {
      const d = haversine(points[i - 1], points[i])
      distance += d
      speeds.push(legSpeed(points[i - 1], points[i], d))
    }
    const maxSpeed = robustMax(speeds)
    const duration = (points[to].t - points[from].t) / 1000
    const a0 = alt[from], a1 = alt[to]
    segs.push({ kind: a.kind, from, to, distance, duration, vertical: a0 !== null && a1 !== null ? Math.abs(a1 - a0) : 0, maxSpeed, avgSpeed: duration > 0 ? distance / duration : 0 })
    from = to
  }
  return segs
}

export function guessSport(hint: string): Sport | null {
  if (/snowboard/i.test(hint)) return 'snowboard'
  if (/\bski|skiing|alpine|telemark/i.test(hint)) return 'ski'
  if (/hik|walk|trek/i.test(hint)) return 'hike'
  if (/bik|cycl|ride/i.test(hint)) return 'bike'
  return null
}

export function toActivity(p: Parsed, sport: Sport | 'auto'): Activity {
  if (p.points.length < 2) throw new Error('empty-file')
  const s: Sport = sport === 'auto' ? p.sport ?? guessSport(p.hint) ?? 'ski' : sport
  const stats = computeStats(p.points, s)
  if (p.actions?.length) stats.segments = segmentsFromActions(p.points, p.actions) // trust Slopes' own run/lift detection
  return {
    id: crypto.randomUUID(), sport: s, startedAt: p.points[0].t, endedAt: p.points[p.points.length - 1].t,
    points: p.points, stats, updatedAt: Date.now(), synced: false, place: p.place,
  }
}

export async function parseFile(f: File): Promise<Parsed> {
  const n = f.name.toLowerCase()
  if (n.endsWith('.gpx')) return parseGpx(await f.text())
  if (n.endsWith('.kml')) return parseKml(await f.text())
  if (n.endsWith('.slopes')) return parseSlopes(new Uint8Array(await f.arrayBuffer()))
  if (n.endsWith('.kmz')) return parseKmz(new Uint8Array(await f.arrayBuffer()))
  throw new Error('unsupported')
}

export interface ImportResult { added: number; duplicates: number; failed: number }

/** Import any number of GPX/KML/KMZ files; duplicates (same start within 5 s) are skipped. */
export async function importFiles(files: File[], sport: Sport | 'auto'): Promise<ImportResult> {
  const profileId = getActiveId()
  const known = (await listActivities(profileId)).map((a) => a.startedAt)
  const res: ImportResult = { added: 0, duplicates: 0, failed: 0 }
  for (const f of files) {
    try {
      const act = toActivity(await parseFile(f), sport)
      if (known.some((t) => Math.abs(t - act.startedAt) < 5000)) { res.duplicates++; continue }
      act.profileId = profileId
      await saveActivity(act)
      known.push(act.startedAt)
      res.added++
    } catch { res.failed++ }
  }
  return res
}
