import { useEffect, useMemo, useRef, useState } from 'react'
import { allActivitiesRaw, getActivity, listActivities, removeActivity, saveActivity } from '../db'
import { download, fromGpx, toGpx } from '../gpx'
import { useLang, type Key } from '../i18n'
import { MapView } from '../MapView'
import { computeBadges } from '../badges'
import { Profile } from '../Profile'
import { Report } from '../Report'
import { useSignedIn } from '../sync'
import { fmtDist, fmtDur, fmtSpeed } from '../stats'
import { SPORTS, type Activity, type Sport } from '../types'

const ICON: Record<Sport, string> = { ski: '⛷\uFE0F', snowboard: '🏂', hike: '🥾', bike: '🚴' }

export function HistoryScreen({ open, setOpen }: { open: string | null; setOpen: (id: string | null) => void }) {
  const { t } = useLang()
  const [items, setItems] = useState<Activity[]>([])
  const signedIn = useSignedIn()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const reload = () => void listActivities().then(setItems)
  useEffect(reload, [open])

  const totals = useMemo(() => {
    const out: Partial<Record<Sport, { n: number; dist: number; descent: number; ascent: number; max: number; time: number }>> = {}
    for (const a of items) {
      const o = (out[a.sport] ??= { n: 0, dist: 0, descent: 0, ascent: 0, max: 0, time: 0 })
      o.n++; o.dist += a.stats.distance; o.descent += a.stats.descent; o.ascent += a.stats.ascent
      o.max = Math.max(o.max, a.stats.maxSpeed); o.time += a.stats.movingTime
    }
    return out
  }, [items])

  if (open) return <Detail id={open} onBack={() => setOpen(null)} />

  const importFile = async (f: File) => {
    try {
      const sport = (prompt(SPORTS.join(' / '), 'hike') as Sport) || 'hike'
      if (!SPORTS.includes(sport)) throw new Error('sport')
      await saveActivity(fromGpx(await f.text(), sport))
      setMsg(t('importOk')); reload()
    } catch { setMsg(t('importFail')) }
  }

  return (
    <section>
      {SPORTS.filter((s) => totals[s]).map((s) => {
        const x = totals[s]!
        return (
          <div key={s} className="card">
            <h3>{ICON[s]} {t(s)} <small>{t('season')} · {x.n}×</small></h3>
            <div className="grid">
              <span>{fmtDist(x.dist)}</span><span>{fmtDur(x.time)}</span>
              <span>↓ {Math.round(x.descent)} m</span><span>↑ {Math.round(x.ascent)} m</span>
              <span>{t('records')}: {fmtSpeed(x.max)}</span>
            </div>
          </div>
        )
      })}
      {items.length > 0 && (
        <div className="card">
          <h3>{t('badges')}</h3>
          <div className="badges">
            {computeBadges(items).map((b) => (
              <span key={b.id} className={b.earned ? 'badge on' : 'badge'}>{b.earned ? '🏅' : '🔒'} {t(b.id as Key)}</span>
            ))}
          </div>
        </div>
      )}
      <div className="row">
        <button className="ghost" onClick={() => file.current?.click()}>{t('importGpx')}</button>
        <input ref={file} type="file" accept=".gpx,application/gpx+xml" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = '' }} />
        {msg && <small>{msg}</small>}
      </div>
      {items.length === 0 && <p className="hint">{t('noActivities')}</p>}
      {items.map((a) => (
        <button key={a.id} className="item" onClick={() => setOpen(a.id)}>
          <span className="ico">{ICON[a.sport]}</span>
          <span>
            <b>{new Date(a.startedAt).toLocaleString()}</b>
            <small>{fmtDist(a.stats.distance)} · {fmtDur(a.stats.elapsed)} · ↓{Math.round(a.stats.descent)} m {signedIn && !a.synced ? `· ${t('unsynced')}` : ''}</small>
          </span>
        </button>
      ))}
    </section>
  )
}

function Detail({ id, onBack }: { id: string; onBack: () => void }) {
  const { t } = useLang()
  const [a, setA] = useState<Activity | null>(null)
  const [rep, setRep] = useState(false)
  useEffect(() => { void getActivity(id).then((x) => setA(x ?? null)) }, [id])
  if (!a) return null
  const s = a.stats
  const runs = s.segments.filter((x) => x.kind === 'run')
  return (
    <section>
      <button className="ghost" onClick={onBack}>← {t('back')}</button>
      <h2>{ICON[a.sport]} {t(a.sport)} · {new Date(a.startedAt).toLocaleString()}</h2>
      <MapView trail={a.points} fit />
      <Profile points={a.points} />
      <div className="tiles">
        <div className="tile"><small>{t('distance')}</small><b>{fmtDist(s.distance)}</b></div>
        <div className="tile"><small>{t('time')}</small><b>{fmtDur(s.elapsed)}</b></div>
        <div className="tile"><small>{t('moving')}</small><b>{fmtDur(s.movingTime)}</b></div>
        <div className="tile"><small>{t('maxSpeed')}</small><b>{fmtSpeed(s.maxSpeed)}</b></div>
        <div className="tile"><small>{t('avgSpeed')}</small><b>{fmtSpeed(s.avgSpeed)}</b></div>
        <div className="tile"><small>{t('altitude')}</small><b>{s.maxAlt !== null ? `${Math.round(s.maxAlt)} m` : '–'}</b></div>
        <div className="tile"><small>{t('ascent')}</small><b>{Math.round(s.ascent)} m</b></div>
        <div className="tile"><small>{t('descent')}</small><b>{Math.round(s.descent)} m</b></div>
      </div>
      {runs.length > 0 && (
        <div className="card">
          <h3>{t('runs')} ({runs.length})</h3>
          {runs.map((r, i) => (
            <div key={i} className="seg">#{i + 1} · {fmtDist(r.distance)} · ↓{Math.round(r.vertical)} m · max {fmtSpeed(r.maxSpeed)}</div>
          ))}
        </div>
      )}
      <div className="row">
        <button className="ghost" onClick={() => setRep(true)}>{t('report')}</button>
        <button className="ghost" onClick={() => download(`${a.sport}-${new Date(a.startedAt).toISOString().slice(0, 10)}.gpx`, toGpx(a))}>{t('exportGpx')}</button>
        <button className="ghost danger" onClick={async () => { if (confirm(t('confirmDelete'))) { await removeActivity(a.id); onBack() } }}>{t('delete')}</button>
      </div>
      {rep && <Report a={a} onClose={() => setRep(false)} />}
    </section>
  )
}

// keep tree-shaking honest: used by Settings count
export const _all = allActivitiesRaw
