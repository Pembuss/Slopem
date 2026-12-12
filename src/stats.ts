import type { Gap, Pt, Segment, Sport, Stats } from './types'

const R = 6371008.8
const rad = (d: number) => (d * Math.PI) / 180

export function haversine(a: Pt, b: Pt): number {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** A gap is a pause far longer than the normal sampling interval (min. 60 s): no distance or speed is credited across it. */
export function findGaps(points: Pt[]): Gap[] {
  if (points.length < 3) return []
  const dts = points.slice(1).map((p, i) => (p.t - points[i].t) / 1000).filter((d) => d > 0).sort((a, b) => a - b)
  const median = dts[Math.floor(dts.length / 2)] ?? 1
  const limit = Math.max(60, median * 15)
  const gaps: Gap[] = []
  for (let i = 1; i < points.length; i++) {
    const dt = (points[i].t - points[i - 1].t) / 1000
    if (dt > limit) gaps.push({ from: i - 1, to: i, seconds: dt })
  }
  return gaps
}

/** Max of the speeds after a window-5 median filter: a lone GPS glitch (1-2 samples) cannot set the record. */
export function robustMax(v: number[]): number {
  if (v.length < 5) return v.length ? Math.max(...v) : 0 // too short to filter
  let best = 0
  for (let i = 2; i < v.length - 2; i++) {
    const w = v.slice(i - 2, i + 3).sort((a, b) => a - b)
    best = Math.max(best, w[2])
  }
  return best
}

/** Moving average of altitude to suppress GPS/barometer noise. */
export function smoothAlt(points: Pt[], window = 5): (number | null)[] {
  return points.map((_, i) => {
    let sum = 0
    let n = 0
    for (let j = Math.max(0, i - window); j <= Math.min(points.length - 1, i + window); j++) {
      const a = points[j].alt
      if (a !== null) {
        sum += a
        n++
      }
    }
    return n ? sum / n : null
  })
}

/** Physically plausible top speed per sport (m/s); faster fixes are GPS jumps. */
export const SPEED_LIMIT: Record<Sport, number> = { ski: 45, snowboard: 45, hike: 8, bike: 25 }

const MOVING_MPS: Record<Sport, number> = { ski: 0.8, snowboard: 0.8, hike: 0.3, bike: 0.8 }
const ELEV_THRESHOLD = 3 // m hysteresis for ascent/descent

/** Speed between two points: prefer position delta (GPS doppler speed is often null). */
export function legSpeed(a: Pt, b: Pt, d: number): number {
  const dt = (b.t - a.t) / 1000
  if (dt <= 0) return 0
  return b.speed !== null && b.speed >= 0 ? b.speed : d / dt
}

export function detectSegments(points: Pt[], alt: (number | null)[], minVertical = 30): Segment[] {
  const segs: Segment[] = []
  if (points.length < 2) return segs
  let dir: 'down' | 'up' | null = null
  let start = 0
  let ref = alt.find((a) => a !== null) ?? null
  let extreme = ref // running min while descending / max while ascending

  const close = (end: number, kind: 'run' | 'lift') => {
    let distance = 0
    const speeds: number[] = []
    for (let i = start + 1; i <= end; i++) {
      const d = haversine(points[i - 1], points[i])
      distance += d
      speeds.push(legSpeed(points[i - 1], points[i], d))
    }
    const maxSpeed = robustMax(speeds)
    const a0 = alt[start]
    const a1 = alt[end]
    const vertical = a0 !== null && a1 !== null ? Math.abs(a1 - a0) : 0
    const duration = (points[end].t - points[start].t) / 1000
    if (vertical >= minVertical && duration > 0) {
      segs.push({ kind, from: start, to: end, distance, duration, vertical, maxSpeed, avgSpeed: distance / duration })
    }
  }

  for (let i = 1; i < points.length; i++) {
    const a = alt[i]
    if (a === null || ref === null || extreme === null) continue
    if (dir === null) {
      if (a - ref <= -ELEV_THRESHOLD * 2) { dir = 'down'; extreme = a }
      else if (a - ref >= ELEV_THRESHOLD * 2) { dir = 'up'; extreme = a }
      else if (Math.abs(a - ref) < 1) ref = a
      continue
    }
    if (dir === 'down') {
      if (a < extreme) extreme = a
      else if (a - extreme > ELEV_THRESHOLD * 2) { close(i - 1, 'run'); dir = 'up'; start = i - 1; extreme = a }
    } else {
      if (a > extreme) extreme = a
      else if (extreme - a > ELEV_THRESHOLD * 2) { close(i - 1, 'lift'); dir = 'down'; start = i - 1; extreme = a }
    }
  }
  if (dir) close(points.length - 1, dir === 'down' ? 'run' : 'lift')
  return segs
}

export function computeStats(points: Pt[], sport: Sport): Stats {
  const empty: Stats = { distance: 0, elapsed: 0, movingTime: 0, ascent: 0, descent: 0, maxSpeed: 0, avgSpeed: 0, maxAlt: null, minAlt: null, segments: [] }
  if (points.length < 2) return empty
  const alt = smoothAlt(points)
  let distance = 0
  let movingTime = 0
  const legs: number[] = []
  const gaps = findGaps(points)
  const gapAt = new Set(gaps.map((g) => g.to))
  for (let i = 1; i < points.length; i++) {
    if (gapAt.has(i)) continue // no GPS data between these two fixes
    const d = haversine(points[i - 1], points[i])
    const dt = (points[i].t - points[i - 1].t) / 1000
    const v = legSpeed(points[i - 1], points[i], d)
    distance += d
    if (v >= MOVING_MPS[sport] && dt > 0 && dt < 60) movingTime += dt
    // ignore physically implausible spikes (limit depends on sport)
    if (v < SPEED_LIMIT[sport]) legs.push(v)
  }
  const maxSpeed = robustMax(legs)
  let ascent = 0
  let descent = 0
  let ref: number | null = null
  for (const a of alt) {
    if (a === null) continue
    if (ref === null) { ref = a; continue }
    if (a - ref >= ELEV_THRESHOLD) { ascent += a - ref; ref = a }
    else if (ref - a >= ELEV_THRESHOLD) { descent += ref - a; ref = a }
  }
  const alts = alt.filter((a): a is number => a !== null)
  const segments = sport === 'ski' || sport === 'snowboard' ? detectSegments(points, alt) : []
  return {
    distance,
    elapsed: (points[points.length - 1].t - points[0].t) / 1000,
    movingTime,
    ascent,
    descent,
    maxSpeed,
    avgSpeed: movingTime > 0 ? distance / movingTime : 0,
    maxAlt: alts.length ? Math.max(...alts) : null,
    minAlt: alts.length ? Math.min(...alts) : null,
    segments,
    gaps,
  }
}

export const fmtDist = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`)
export const fmtSpeed = (mps: number) => `${(mps * 3.6).toFixed(1)} km/h`
export function fmtDur(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`
}
