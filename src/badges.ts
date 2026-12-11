import type { Activity } from './types'

export interface Badge { id: string; earned: boolean }

const isSnow = (a: Activity) => a.sport === 'ski' || a.sport === 'snowboard'

/** Season badges computed from all local activities. */
export function computeBadges(acts: Activity[]): Badge[] {
  const dist = acts.reduce((s, a) => s + a.stats.distance, 0)
  const vert = acts.filter(isSnow).reduce((s, a) => s + a.stats.descent, 0)
  const maxSpeed = Math.max(0, ...acts.map((a) => a.stats.maxSpeed))
  const maxRuns = Math.max(0, ...acts.filter(isSnow).map((a) => a.stats.segments.filter((x) => x.kind === 'run').length))
  const longest = Math.max(0, ...acts.map((a) => a.stats.elapsed))
  return [
    { id: 'bFirst', earned: acts.length >= 1 },
    { id: 'bKm10', earned: dist >= 10_000 },
    { id: 'bKm100', earned: dist >= 100_000 },
    { id: 'bVert10k', earned: vert >= 10_000 },
    { id: 'bRuns10', earned: maxRuns >= 10 },
    { id: 'bFast80', earned: maxSpeed >= 80 / 3.6 },
    { id: 'bLong', earned: longest >= 3 * 3600 },
  ]
}
