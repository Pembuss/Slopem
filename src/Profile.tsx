import type { Pt } from './types'
import { smoothAlt } from './stats'

/** Elevation profile as inline SVG (no external dependencies). */
export function Profile({ points }: { points: Pt[] }) {
  const alt = smoothAlt(points)
  const pairs = alt.map((a, i) => [points[i].t, a] as const).filter((p): p is readonly [number, number] => p[1] !== null)
  if (pairs.length < 2) return null
  const t0 = pairs[0][0], t1 = pairs[pairs.length - 1][0]
  const lo = Math.min(...pairs.map((p) => p[1])), hi = Math.max(...pairs.map((p) => p[1]))
  const span = Math.max(1, hi - lo)
  const step = Math.ceil(pairs.length / 400)
  const d = pairs.filter((_, i) => i % step === 0).map(([t, a], i) => `${i ? 'L' : 'M'}${(((t - t0) / (t1 - t0)) * 300).toFixed(1)},${(58 - ((a - lo) / span) * 52).toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 300 64" className="profile" preserveAspectRatio="none">
      <path d={`${d}L300,64L0,64Z`} fill="rgba(124,196,255,.25)" />
      <path d={d} fill="none" stroke="#7cc4ff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
