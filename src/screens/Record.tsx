import { useEffect, useState } from 'react'
import { useNow, useTracker } from '../hooks'
import { useLang, type Key } from '../i18n'
import { MapView } from '../MapView'
import { getLastSport, setLastSport } from '../prefs'
import { computeStats, fmtDist, fmtDur, fmtSpeed } from '../stats'
import type { ToastData } from '../Toast'
import { SPORTS, type Activity, type Sport } from '../types'

const ICON: Record<Sport, string> = { ski: '⛷\uFE0F', snowboard: '🏂', hike: '🥾', bike: '🚴' }

export function RecordScreen({ visible, notify, onSaved }: { visible: boolean; notify: (t: ToastData) => void; onSaved: (a: Activity) => void }) {
  const tr = useTracker()
  const { t } = useLang()
  const last = getLastSport()
  const now = useNow(tr.status === 'recording' && visible)
  const [stats, setStats] = useState(() => computeStats(tr.points, tr.sport))

  // recompute at most once per second; cheap for a few thousand points
  useEffect(() => { setStats(computeStats(tr.points, tr.sport)) }, [now, tr.points.length, tr.status, tr.sport])

  const active = tr.status !== 'idle'
  const pt = tr.points[tr.points.length - 1]
  const errKey: Record<string, Key> = { 'permission-denied': 'gpsDenied', 'gps-error': 'gpsError', 'geolocation-unsupported': 'gpsUnsupported' }
  const snow = tr.sport === 'ski' || tr.sport === 'snowboard'

  const acc = tr.lastAcc
  const sig = acc === null ? { k: 'sigNone' as Key, c: 'none' } : acc <= 10 ? { k: 'sigGood' as Key, c: 'good' } : acc <= 25 ? { k: 'sigFair' as Key, c: 'fair' } : { k: 'sigBad' as Key, c: 'bad' }

  const finish = async () => {
    const a = await tr.finish()
    if (a) { notify({ msg: t('toastSaved'), action: { label: t('view'), run: () => onSaved(a) } }) }
    else notify({ msg: t('toastShort') })
  }

  return (
    <section className="record">
      {!active && (
        <>
          <p className="hint">{t('quickStart')}</p>
          <div className="sport-tiles">
            {SPORTS.map((s) => (
              <button key={s} className={s === last ? 'on' : ''} onClick={() => { setLastSport(s); tr.start(s) }}>
                <span className="big-ico" aria-hidden="true">{ICON[s]}</span>{t(s)}
              </button>
            ))}
          </div>
        </>
      )}
      {active && <p className={`signal ${sig.c}`}><i />{t('signal')}: {t(sig.k)}{acc !== null ? ` (±${Math.round(acc)} m)` : ''}</p>}
      {tr.error && <p className="err">{t(errKey[tr.error] ?? 'gpsError')}</p>}
      {tr.status === 'paused' && tr.points.length > 0 && <p className="hint">{t('resumeDraft')}</p>}
      {active && !pt && !tr.error && <p className="hint">{t('waitingGps')}</p>}
      {tr.status === 'recording' && tr.autoPaused && <p className="hint">⏸ {t('autoPaused')}</p>}
      {tr.status === 'recording' && <p className="hint">{t('screenHint')}</p>}

      {active && (
        <div className="tiles">
          <Tile label={t('distance')} v={fmtDist(stats.distance)} />
          <Tile label={t('time')} v={fmtDur(tr.status === 'recording' ? (now - tr.startedAt) / 1000 : stats.elapsed)} />
          <Tile label={t('speed')} v={tr.liveSpeed != null ? fmtSpeed(tr.liveSpeed) : '–'} />
          <Tile label={t('maxSpeed')} v={fmtSpeed(stats.maxSpeed)} />
          <Tile label={t('altitude')} v={pt?.alt != null ? `${Math.round(pt.alt)} m` : '–'} />
          <Tile label={snow ? t('runs') : t('ascent')} v={snow ? String(stats.segments.filter((s) => s.kind === 'run').length) : `${Math.round(stats.ascent)} m`} />
        </div>
      )}

      <MapView trail={tr.points} follow={tr.status === 'recording'} />

      {active && (
        <div className="controls">
          {tr.status === 'recording' && <button className="big" onClick={() => tr.pause()}>{t('pause')}</button>}
          {tr.status === 'paused' && <button className="big go" onClick={() => tr.resume()}>{t('resume')}</button>}
          <button className="big stop" onClick={() => void finish()}>{t('finish')}</button>
          {tr.status === 'paused' && <button className="ghost" onClick={() => { if (confirm(t('discard') + '?')) void tr.discard() }}>{t('discard')}</button>}
        </div>
      )}
    </section>
  )
}

const Tile = ({ label, v }: { label: string; v: string }) => (
  <div className="tile"><small>{label}</small><b>{v}</b></div>
)
