import { useEffect, useMemo, useRef, useState } from 'react'
import { computeBadges } from '../badges'
import { getActivity, listActivities, removeActivity, saveActivity } from '../db'
import { download, toGpx } from '../gpx'
import { importFiles } from '../importer'
import { Icon } from '../Icon'
import { ProfileSwitcher } from '../ProfileSwitcher'
import { useProfileState } from '../profiles'
import { useLang, type Key } from '../i18n'
import { MapView } from '../MapView'
import { Profile } from '../Profile'
import { Report } from '../Report'
import { fmtDist, fmtDur, fmtSpeed } from '../stats'
import { groupByMonth, summarize } from '../summary'
import { useSignedIn } from '../sync'
import { SPORTS, type Activity, type Sport } from '../types'
import { ICON } from './Record'

export function HistoryScreen({ open, setOpen }: { open: string | null; setOpen: (id: string | null) => void }) {
  const { t, lang } = useLang()
  const [items, setItems] = useState<Activity[]>([])
  const [filter, setFilter] = useState<Sport | 'all'>('all')
  const signedIn = useSignedIn()
  const { active } = useProfileState()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [impSport, setImpSport] = useState<Sport | 'auto'>('auto')
  const reload = () => void listActivities(active).then(setItems)
  useEffect(reload, [open, active])

  const shown = useMemo(() => items.filter((a) => filter === 'all' || a.sport === filter), [items, filter])
  const sum = useMemo(() => summarize(shown), [shown])
  const groups = useMemo(() => groupByMonth(shown, lang), [shown, lang])
  const badges = useMemo(() => computeBadges(items), [items])
  const snowish = filter === 'all' || filter === 'ski' || filter === 'snowboard'

  if (open) return <Detail id={open} onBack={() => setOpen(null)} />

  const doImport = async (files: File[]) => {
    const r = await importFiles(files, impSport)
    setMsg(`${t('importOk')}: ${r.added}` + (r.duplicates ? ` · ${t('importDup')}: ${r.duplicates}` : '') + (r.failed ? ` · ${t('importFail')}: ${r.failed}` : ''))
    reload()
  }

  return (
    <section>
      <h1 className="title">{t('history')}</h1>
      <ProfileSwitcher />
      <div className="seg scroll" role="radiogroup" aria-label={t('history')}>
        {(['all', ...SPORTS] as const).map((s) => (
          <button key={s} role="radio" aria-checked={filter === s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>
            {s === 'all' ? t('allSports') : <><span aria-hidden="true">{ICON[s]}</span>{t(s)}</>}
          </button>
        ))}
      </div>

      {items.length === 0 && <p className="hint">{t('noActivities')}</p>}

      {shown.length > 0 && (
        <>
          <div className="card hero-card">
            <small className="eyebrow">{t('season')}</small>
            <div className="hero-row">
              <div><b>{sum.days}</b><small>{t('days')}</small></div>
              <div><b>{(sum.dist / 1000).toFixed(1)}</b><small>km</small></div>
              <div><b>{Math.round(snowish ? sum.descent : sum.ascent)}</b><small>{t('vertical')} (m)</small></div>
            </div>
          </div>
          <div className="card">
            <h2>{t('bestScores')}</h2>
            <div className="best">
              <div><small>{t('maxSpeed')}</small><b>{fmtSpeed(sum.maxSpeed)}</b></div>
              <div><small>{t('longest')}</small><b>{fmtDist(sum.longest)}</b></div>
              {snowish && <div><small>{t('bestVerticalDay')}</small><b>{Math.round(sum.bestVertical)} m</b></div>}
              {snowish && <div><small>{t('mostRuns')}</small><b>{sum.mostRuns}</b></div>}
            </div>
          </div>
        </>
      )}

      {groups.map((g) => (
        <div key={g.label}>
          <h2 className="month">{g.label}</h2>
          {g.items.map((a) => {
            const runs = a.stats.segments.filter((x) => x.kind === 'run').length
            return (
              <button key={a.id} className="item" onClick={() => setOpen(a.id)}>
                <span className="ico" aria-hidden="true">{ICON[a.sport]}</span>
                <span className="grow">
                  <b>{new Date(a.startedAt).toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'numeric' })} · {new Date(a.startedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</b>
                  <small>
                    {a.place ? `${a.place} · ` : ''}{runs > 0 ? `${runs}× ${t('run').toLowerCase()} · ` : ''}{fmtDist(a.stats.distance)} · ↓{Math.round(a.stats.descent)} m · {fmtSpeed(a.stats.maxSpeed)}
                    {signedIn && !a.synced ? ` · ${t('unsynced')}` : ''}
                  </small>
                </span>
              </button>
            )
          })}
        </div>
      ))}

      {items.length > 0 && (
        <div className="card">
          <h2>{t('badges')}</h2>
          <div className="badges">
            {badges.map((b) => <span key={b.id} className={b.earned ? 'badge on' : 'badge'}>{b.earned ? '🏅' : '🔒'} {t(b.id as Key)}</span>)}
          </div>
        </div>
      )}

      <div className="card">
        <h2>{t('importTitle')}</h2>
        <p className="hint">{t('importHint')}</p>
        <div className="row">
          <select aria-label={t('importAs')} value={impSport} onChange={(e) => setImpSport(e.target.value as Sport | 'auto')}>
            <option value="auto">{t('importAuto')}</option>
            {SPORTS.map((x) => <option key={x} value={x}>{t(x)}</option>)}
          </select>
          <button className="ghost" onClick={() => file.current?.click()}>{t('importGpx')}</button>
        </div>
        <input ref={file} type="file" multiple hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); if (f.length) void doImport(f); e.target.value = '' }} />
        {msg && <p className="hint" role="status">{msg}</p>}
      </div>
    </section>
  )
}

function Detail({ id, onBack }: { id: string; onBack: () => void }) {
  const { t, lang } = useLang()
  const [a, setA] = useState<Activity | null>(null)
  const [rep, setRep] = useState(false)
  const [sel, setSel] = useState<number | null>(null)
  useEffect(() => { void getActivity(id).then((x) => setA(x ?? null)) }, [id])
  if (!a) return null
  const s = a.stats
  const runs = s.segments.map((seg, i) => ({ seg, i })).filter((x) => x.seg.kind === 'run')
  const snow = a.sport === 'ski' || a.sport === 'snowboard'

  return (
    <section>
      <button className="back" onClick={onBack}><Icon name="back" />{t('back')}</button>
      <h1 className="title">{ICON[a.sport]} {t(a.sport)}</h1>
      <p className="hint">{a.place ? `${a.place} · ` : ''}{new Date(a.startedAt).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {new Date(a.startedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}–{new Date(a.endedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</p>

      <MapView className="map tall" trail={a.points} segments={s.segments} selected={sel} fit />

      <div className="card hero-card">
        <div className="hero-row">
          <div><b>{(s.distance / 1000).toFixed(2)}</b><small>km</small></div>
          <div><b>{Math.round(snow ? s.descent : s.ascent)}</b><small>{snow ? t('descent') : t('ascent')} (m)</small></div>
          <div><b>{(s.maxSpeed * 3.6).toFixed(0)}</b><small>{t('maxSpeed')} (km/h)</small></div>
        </div>
      </div>

      <div className="grid3">
        <div className="stat"><b>{fmtDur(s.elapsed)}</b><small>{t('time')}</small></div>
        <div className="stat"><b>{fmtDur(s.movingTime)}</b><small>{t('moving')}</small></div>
        <div className="stat"><b>{fmtSpeed(s.avgSpeed)}</b><small>{t('avgSpeed')}</small></div>
        <div className="stat"><b>{s.maxAlt !== null ? `${Math.round(s.maxAlt)} m` : '–'}</b><small>{t('altitude')}</small></div>
        <div className="stat"><b>{Math.round(s.ascent)} m</b><small>{t('ascent')}</small></div>
        <div className="stat"><b>{Math.round(s.descent)} m</b><small>{t('descent')}</small></div>
      </div>

      <Profile points={a.points} />

      {(s.gaps?.length ?? 0) > 0 && (
        <div className="card warn-card" role="note">
          <b>⚠ {t('gapsTitle')}: {s.gaps!.length}× · {fmtDur(s.gaps!.reduce((q, g) => q + g.seconds, 0))}</b>
          <p className="hint">{t('gapsHint')}</p>
        </div>
      )}

      {runs.length > 0 && (
        <>
          <h2>{t('runs')} ({runs.length})</h2>
          <p className="hint small">{t('selectRun')}</p>
          {runs.map(({ seg, i }, n) => (
            <button key={i} className={sel === i ? 'run on' : 'run'} onClick={() => setSel(sel === i ? null : i)}>
              <span className="num">{n + 1}</span>
              <span className="grow"><b>{fmtDist(seg.distance)} · ↓{Math.round(seg.vertical)} m</b><small>{fmtDur(seg.duration)} · {t('avgSpeed')} {fmtSpeed(seg.avgSpeed)}</small></span>
              <span className="spd">{(seg.maxSpeed * 3.6).toFixed(0)}<small>km/h</small></span>
            </button>
          ))}
        </>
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
