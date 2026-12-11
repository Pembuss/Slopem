import { useState } from 'react'
import { createPortal } from 'react-dom'
import { download } from './gpx'
import { useLang } from './i18n'
import { fmtDist, fmtDur, fmtSpeed, haversine, smoothAlt } from './stats'
import type { Activity } from './types'

function Chart({ values, color, label }: { values: number[]; color: string; label: string }) {
  if (values.length < 2) return null
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(1e-6, hi - lo)
  const step = Math.ceil(values.length / 300)
  const d = values.filter((_, i) => i % step === 0).map((v, i, arr) => `${i ? 'L' : 'M'}${((i / (arr.length - 1)) * 300).toFixed(1)},${(58 - ((v - lo) / span) * 52).toFixed(1)}`).join('')
  return (
    <figure>
      <figcaption>{label}</figcaption>
      <svg viewBox="0 0 300 64" preserveAspectRatio="none" className="chart" role="img" aria-label={label}>
        <path d={d} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </figure>
  )
}

export function reportText(a: Activity, t: (k: any) => string): string {
  const s = a.stats
  const runs = s.segments.filter((x) => x.kind === 'run')
  const best = runs.reduce<typeof runs[number] | null>((m, r) => (!m || r.maxSpeed > m.maxSpeed ? r : m), null)
  const lines = [
    `${t(a.sport)} · ${new Date(a.startedAt).toLocaleString()}`,
    `${t('distance')}: ${fmtDist(s.distance)}`,
    `${t('time')}: ${fmtDur(s.elapsed)} (${t('moving')}: ${fmtDur(s.movingTime)})`,
    `${t('avgSpeed')}: ${fmtSpeed(s.avgSpeed)} · ${t('maxSpeed')}: ${fmtSpeed(s.maxSpeed)}`,
    `${t('ascent')}: ${Math.round(s.ascent)} m · ${t('descent')}: ${Math.round(s.descent)} m`,
  ]
  if (runs.length) lines.push(`${t('runs')}: ${runs.length}` + (best ? ` · ${t('bestRun')}: ${fmtDist(best.distance)}, max ${fmtSpeed(best.maxSpeed)}` : ''))
  return lines.join('\n')
}

export function Report({ a, onClose }: { a: Activity; onClose: () => void }) {
  const { t } = useLang()
  const [copied, setCopied] = useState(false)
  const text = reportText(a, t)
  const speeds = a.points.slice(1).map((p, i) => {
    const q = a.points[i], dt = (p.t - q.t) / 1000
    return dt > 0 ? Math.min(haversine(q, p) / dt, 60) * 3.6 : 0
  })
  const alt = smoothAlt(a.points).filter((x): x is number => x !== null)

  return createPortal(
    <div className="report-overlay" role="dialog" aria-modal="true" aria-label={t('report')}>
      <div className="report">
        <h2>{t('report')}</h2>
        <pre>{text}</pre>
        <Chart values={speeds} color="#e5383b" label={`${t('speedChart')} (km/h)`} />
        <Chart values={alt} color="#1d6fdc" label={`${t('altChart')} (m)`} />
        <div className="row noprint">
          <button className="ghost" onClick={async () => { await navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? t('copied') : t('copy')}</button>
          <button className="ghost" onClick={() => download(`report-${new Date(a.startedAt).toISOString().slice(0, 10)}.txt`, text, 'text/plain')}>{t('download')}</button>
          <button className="ghost" onClick={() => window.print()}>{t('print')}</button>
          <button className="ghost" onClick={onClose}>{t('close')}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
