import type { Map as MLMap } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { listRegions } from '../db'
import { useLang } from '../i18n'
import { MapView } from '../MapView'
import { countTiles, downloadRegion, MAX_TILES, PMTILES_URL, removeRegion } from '../maps'
import type { Region } from '../types'

export function MapsScreen() {
  const { t } = useLang()
  const map = useRef<MLMap | null>(null)
  const [regions, setRegions] = useState<Region[]>([])
  const [name, setName] = useState('')
  const [est, setEst] = useState(0)
  const [prog, setProg] = useState<{ done: number; total: number } | null>(null)
  const [err, setErr] = useState('')
  const abort = useRef<AbortController | null>(null)

  const reload = () => void listRegions().then(setRegions)
  useEffect(reload, [])

  const bounds = (): [number, number, number, number] | null => {
    const b = map.current?.getBounds()
    return b ? [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] : null
  }
  const refreshEst = () => { const b = bounds(); if (b) setEst(countTiles(b)) }

  const go = async () => {
    const b = bounds()
    if (!b) return
    setErr('')
    abort.current = new AbortController()
    setProg({ done: 0, total: est })
    try {
      await downloadRegion(name.trim() || new Date().toLocaleDateString(), b, setProg, abort.current.signal)
      setName(''); reload()
    } catch (e) {
      setErr((e as Error).message === 'too-big' ? t('tooBig') : (e as Error).message === 'aborted' ? '' : t('gpsError') + ' ' + (e as Error).message)
    } finally { setProg(null) }
  }

  if (!PMTILES_URL) return <section><h1 className="title">{t('mapsTitle')}</h1><p className="err">{t('noMapSource')}</p></section>

  return (
    <section>
      <h1 className="title">{t('mapsTitle')}</h1>
      <p className="hint">{t('mapsHint')}</p>
      <MapView onReady={(m) => { map.current = m; m.on('moveend', refreshEst); refreshEst() }} />
      <div className="row">
        <input placeholder={t('regionName')} value={name} onChange={(e) => setName(e.target.value)} />
        <span className="hint">{est} {t('tiles')}</span>
      </div>
      {err && <p className="err">{err}</p>}
      {prog ? (
        <div>
          <progress value={prog.done} max={prog.total} />
          <button className="ghost" onClick={() => abort.current?.abort()}>{t('cancel')}</button>
        </div>
      ) : (
        <button className="big go" disabled={est > MAX_TILES || est === 0} onClick={() => void go()}>{t('downloadArea')}</button>
      )}
      <h3>{t('savedRegions')}</h3>
      {regions.map((r) => (
        <div key={r.id} className="item static">
          <span><b>{r.name}</b><small>{(r.bytes / 1048576).toFixed(1)} MB · {r.tiles} {t('tiles')}</small></span>
          <button className="ghost danger" onClick={async () => { if (confirm(t('confirmDelete'))) { await removeRegion(r.id); reload() } }}>{t('delete')}</button>
        </div>
      ))}
    </section>
  )
}
