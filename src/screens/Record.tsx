import { useEffect, useState } from 'react'
import { useNow, useTracker } from '../hooks'
import { useLang, type Key } from '../i18n'
import { MapView } from '../MapView'
import { computeStats, fmtDist, fmtDur, fmtSpeed } from '../stats'
import { SPORTS, type Sport } from '../types'

export function RecordScreen({ visible }: { visible: boolean }) {
  const tr = useTracker()
  const { t } = useLang()
  const [sport, setSport] = useState<Sport>('ski')
  const now = useNow(tr.status === 'recording' && visible)
  const [stats, setStats] = useState(() => computeStats(tr.points, tr.sport))

  // recompute at most once per second; cheap for a few thousand points
  useEffect(() => { setStats(computeStats(tr.points, tr.sport)) }, [now, tr.points.length, tr.status, tr.sport])

  const active = tr.status !== 'idle'
  const last = tr.points[tr.points.length - 1]
  const errKey: Record<string, Key> = { 'permission-denied': 'gpsDenied', 'gps-error': 'gpsError', 'geolocation-unsupported': 'gpsUnsupported' }

  return (
    <section className="record">
      {!active && (
        <div className="sports">
          {SPORTS.map((s) => (
            <button key={s} className={sport === s ? 'on' : ''} onClick={() => setSport(s)}>{t(s)}</button>
          ))}
        </div>
      )}
      {tr.error && <p className="err">{t(errKey[tr.error] ?? 'gpsError')}</p>}
      {tr.status === 'paused' && tr.points.length > 0 && <p className="hint">{t('resumeDraft')}</p>}
      {active && !last && !tr.error && <p className="hint">{t('waitingGps')}</p>}

      <div className="tiles">
        <Tile label={t('distance')} v={fmtDist(stats.distance)} />
        <Tile label={t('time')} v={fmtDur(tr.startedAt && tr.status !== 'idle' ? (tr.status === 'recording' ? (now - tr.startedAt) / 1000 : stats.elapsed) : 0)} />
        <Tile label={t('speed')} v={last?.speed != null ? fmtSpeed(last.speed) : '–'} />
        <Tile label={t('maxSpeed')} v={fmtSpeed(stats.maxSpeed)} />
        <Tile label={t('altitude')} v={last?.alt != null ? `${Math.round(last.alt)} m` : '–'} />
        <Tile label={tr.sport === 'ski' || tr.sport === 'snowboard' ? t('runs') : t('ascent')} v={tr.sport === 'ski' || tr.sport === 'snowboard' ? String(stats.segments.filter((s) => s.kind === 'run').length) : `${Math.round(stats.ascent)} m`} />
      </div>

      <MapView trail={tr.points} follow={tr.status === 'recording'} />

      <div className="controls">
        {tr.status === 'idle' && <button className="big go" onClick={() => tr.start(sport)}>{t('start')}</button>}
        {tr.status === 'recording' && <button className="big" onClick={() => tr.pause()}>{t('pause')}</button>}
        {tr.status === 'paused' && <button className="big go" onClick={() => tr.resume()}>{t('resume')}</button>}
        {tr.status !== 'idle' && <button className="big stop" onClick={() => void tr.finish()}>{t('finish')}</button>}
        {tr.status === 'paused' && <button className="ghost" onClick={() => { if (confirm(t('discard') + '?')) void tr.discard() }}>{t('discard')}</button>}
      </div>
    </section>
  )
}

const Tile = ({ label, v }: { label: string; v: string }) => (
  <div className="tile"><small>{label}</small><b>{v}</b></div>
)
