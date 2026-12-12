export type Sport = 'ski' | 'snowboard' | 'hike' | 'bike'
export const SPORTS: Sport[] = ['ski', 'snowboard', 'hike', 'bike']

export interface Pt {
  t: number // epoch ms
  lat: number
  lon: number
  alt: number | null
  speed: number | null // m/s as reported by GPS
  acc: number // horizontal accuracy, m
}

export interface Segment {
  kind: 'run' | 'lift'
  from: number // index into points
  to: number
  distance: number
  duration: number // s
  vertical: number // m (positive magnitude)
  maxSpeed: number // m/s
  avgSpeed: number // m/s
}

export interface Gap { from: number; to: number; seconds: number } // indices of the points around the gap

export interface Stats {
  distance: number
  elapsed: number
  movingTime: number
  ascent: number
  descent: number
  maxSpeed: number
  avgSpeed: number // moving
  maxAlt: number | null
  minAlt: number | null
  segments: Segment[]
  gaps?: Gap[] // stretches without GPS fixes (e.g. the phone suspended the page)
}

export interface Activity {
  id: string
  sport: Sport
  startedAt: number
  endedAt: number
  points: Pt[]
  stats: Stats
  updatedAt: number
  synced: boolean
  deleted?: boolean
  profileId?: string // absent = default profile (data from before profiles existed)
  place?: string // e.g. resort name from an imported Slopes file
}

export interface Region {
  id: string
  name: string
  bbox: [number, number, number, number] // west, south, east, north
  minZoom: number
  maxZoom: number
  tiles: number
  bytes: number
  overlay?: boolean // also holds trails-overlay tiles (zoom OVERLAY_MIN..OVERLAY_MAX)
  createdAt: number
}
