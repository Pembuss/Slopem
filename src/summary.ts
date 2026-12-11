import type { Activity } from './types'

export interface Summary {
  n: number
  days: number
  dist: number
  time: number
  ascent: number
  descent: number
  maxSpeed: number
  longest: number // m, longest single activity
  bestVertical: number // m descent in one day
  mostRuns: number // runs in one activity
}

const dayKey = (t: number) => new Date(t).toDateString()
const runsOf = (a: Activity) => a.stats.segments.filter((s) => s.kind === 'run').length

/** Lifetime / season totals and best scores, shown in the Activity tab hero. */
export function summarize(acts: Activity[]): Summary {
  const perDay = new Map<string, number>()
  for (const a of acts) perDay.set(dayKey(a.startedAt), (perDay.get(dayKey(a.startedAt)) ?? 0) + a.stats.descent)
  return {
    n: acts.length,
    days: perDay.size,
    dist: acts.reduce((s, a) => s + a.stats.distance, 0),
    time: acts.reduce((s, a) => s + a.stats.movingTime, 0),
    ascent: acts.reduce((s, a) => s + a.stats.ascent, 0),
    descent: acts.reduce((s, a) => s + a.stats.descent, 0),
    maxSpeed: Math.max(0, ...acts.map((a) => a.stats.maxSpeed)),
    longest: Math.max(0, ...acts.map((a) => a.stats.distance)),
    bestVertical: Math.max(0, ...perDay.values()),
    mostRuns: Math.max(0, ...acts.map(runsOf)),
  }
}

/** Group newest-first activities by "month year" for the list. */
export function groupByMonth(acts: Activity[], locale?: string): { label: string; items: Activity[] }[] {
  const out: { label: string; items: Activity[] }[] = []
  for (const a of acts) {
    const label = new Date(a.startedAt).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
    const g = out[out.length - 1]
    if (g && g.label === label) g.items.push(a)
    else out.push({ label, items: [a] })
  }
  return out
}
