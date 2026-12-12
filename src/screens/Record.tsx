import { useEffect, useState } from 'react'
import { useLocate, useNow, useOnline, useTracker } from '../hooks'
import { useLang, type Key } from '../i18n'
import { DimOverlay } from '../DimOverlay'
import { MapView } from '../MapView'
import { getLastSport, setLastSport } from '../prefs'
import { computeStats, fmtDist, fmtDur } from '../stats'
import type { ToastData } from '../Toast'
import { SPORTS, type Activity, type Sport } from '../types'

export const ICON: Record<Sport, string> = { ski: '⛷️', snowboard: '🏂', hike: '🥾', bike: '🚴' }

export function RecordScreen({ visible, notify, onSaved }: { visible: boolean; notify: (t: ToastData) => void; onSaved: (a: Activity) => void }) {
  const tr = useTracker()
  const { t } = useLang()
  const online = useOnline()
  const loc = useLocate(visible)
  const [dim, setDim] = useState(false)
  const [sport, setSport] = useState<Sport>(getLastSport())
  const now = useNow(tr.status === 'recording' && visible)
  const [stats, setStats] = useState(() => computeStats(tr.points, tr.sport))

  // recompute at most once per second; cheap for a few thousand points
  useEffect(() => { setStats(computeStats(tr.points, tr.sport)) }, [now, tr.points.length, tr.status, tr.sport])

  const active = tr.status !== 'idle'
  const pt = tr.points[tr.points.length - 1]
  const errKey: Record<string, Key> = { 'permission-denied': 'gpsDenied', 'gps-error': 'gpsError', 'geolocation-unsupported': 'gpsUnsupported' }
  const snow = tr.sport === 'ski' || tr.sport === 'snowboard'
  const elapsed = tr.status === 'recording' ? (now - tr.startedAt) / 1000 : stats.elapsed

  const acc = tr.lastAcc
  const sig = acc === null ? { k: 'sigNone' as Key, c: 'none' } : acc <= 10 ? { k: 'sigGood' as Key, c: 'good' } : acc <= 25 ? { k: 'sigFair' as Key, c: 'fair' } : { k: 'sigBad' as Key, c: 'bad' }

  const finish = async () => {
    const a = await tr.finish()
    if (a) notify({ msg: t('toastSaved'), action: { label: t('view'), run: () => onSaved(a) } })
    else notify({ msg: t('toastShort') })
  }

  // seconds since the last GPS fix of any quality; the system pauses the page when the phone is locked
  const fixAge = tr.status === 'recording' && tr.lastFixAt ? Math.round((now - tr.lastFixAt) / 1000) : 0
  const speed = tr.liveSpeed != null ? Math.round(tr.liveSpeed * 3.6) : null

  return (
    <section className="record">
      <MapView className="map-full" trail={tr.points} follow={tr.status === 'recording'} me={loc.here} focus={loc.n} />

      <div className="chips" aria-live="polite">
        {active && <span className={`chip signal ${sig.c}`}><i />{t('signal')}: {t(sig.k)}{acc !== null ? ` ±${Math.round(acc)} m` : ''}</span>}
        {!online && <span className="chip warn">{t('offlineMode')}</span>}
        {tr.status === 'recording' && tr.autoPaused && <span className="chip">⏸ {t('autoPaused')}</span>}
        {fixAge >= 20 && <span className="chip warn">⚠ {t('noFix')} {fixAge} s</span>}
        {tr.status === 'paused' && <span className="chip">⏸ {t('hold')}</span>}
      </div>

      <div className="sheet">
        <div className="grab" aria-hidden="true" />
        <button className="locate" onClick={loc.locate} aria-label={t('locate')} disabled={loc.busy}>{loc.busy ? '…' : '◎'}</button>
        {loc.error && !tr.error && <p className="err">{t(errKey[loc.error] ?? 'gpsError')}</p>}
        {tr.error && <p className="err">{t(errKey[tr.error] ?? 'gpsError')}</p>}

        {!active && (
          <>
            <div className="seg" role="radiogroup" aria-label={t('record')}>
              {SPORTS.map((s) => (
                <button key={s} role="radio" aria-checked={sport === s} className={sport === s ? 'on' : ''} onClick={() => { setSport(s); setLastSport(s) }}>
                  <span aria-hidden="true">{ICON[s]}</span>{t(s)}
                </button>
              ))}
            </div>
            <button className="start-btn" onClick={() => tr.start(sport)}>{t('startBtn')}</button>
            {/iPhone|iPad|iPod/.test(navigator.userAgent) && <p className="hint small">{t('screenHintIos')}</p>}
          </>
        )}

        {active && (
          <>
            {tr.status === 'paused' && tr.points.length > 0 && <p className="hint">{t('resumeDraft')}</p>}
            {!pt && !tr.error && <p className="hint">{t('waitingGps')}</p>}
            <div className="hero"><b>{speed ?? 0}</b><small>km/h</small></div>
            <div className="stats3">
              <Stat label={t('time')} v={fmtDur(elapsed)} />
              <Stat label={t('distance')} v={fmtDist(stats.distance)} />
              <Stat label={snow ? t('descent') : t('ascent')} v={`${Math.round(snow ? stats.descent : stats.ascent)} m`} />
              <Stat label={t('maxSpeed')} v={`${(stats.maxSpeed * 3.6).toFixed(0)} km/h`} />
              <Stat label={t('altitude')} v={pt?.alt != null ? `${Math.round(pt.alt)} m` : '–'} />
              <Stat label={snow ? t('runs') : t('moving')} v={snow ? String(stats.segments.filter((s) => s.kind === 'run').length) : fmtDur(stats.movingTime)} />
            </div>
            <div className="controls">
              {tr.status === 'recording' && <button className="round" onClick={() => tr.pause()} aria-label={t('pause')}>⏸</button>}
              {tr.status === 'paused' && (
                <>
                  <button className="pill go" onClick={() => tr.resume()}>{t('resume')}</button>
                  <button className="pill stop" onClick={() => void finish()}>{t('finish')}</button>
                  <button className="ghost" onClick={() => { if (confirm(t('discard') + '?')) void tr.discard() }}>{t('discard')}</button>
                </>
              )}
            </div>
            {tr.status === 'recording' && (
              <>
                <div className="row center"><button className="ghost" onClick={() => setDim(true)}>🌙 {t('dimBtn')}</button></div>
                <p className="hint small">{t('screenHint')}</p>
              </>
            )}
          </>
        )}
      </div>
      {dim && <DimOverlay elapsed={elapsed} distance={stats.distance} onClose={() => setDim(false)} />}
    </section>
  )
}

const Stat = ({ label, v }: { label: string; v: string }) => (
  <div className="stat"><b>{v}</b><small>{label}</small></div>
)
