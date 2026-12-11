import { useState } from 'react'
import { useLang } from '../i18n'
import { checkForUpdate, forceUpdate, type CheckResult } from '../pwa'

const fmt = (iso: string, lang: string) => new Date(iso).toLocaleString(lang)

export function VersionCard() {
  const { t, lang } = useLang()
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<CheckResult | null>(null)
  const ver = (v: string, b: number) => `${v} (${t('build')} ${b})`

  const check = async () => { setBusy(true); setRes(null); setRes(await checkForUpdate(__APP_COMMIT__)); setBusy(false) }

  return (
    <>
      <div className="card">
        <h2>{t('appVersion')}</h2>
        <p><b>{ver(__APP_VERSION__, __APP_BUILD__)}</b></p>
        <p className="hint">{t('builtAt')}: {fmt(__BUILD_TIME__, lang)} · {t('techCode')} {__APP_COMMIT__}</p>
        <div className="row">
          <button className="ghost" disabled={busy} onClick={() => void check()}>{busy ? t('checking') : t('checkUpdate')}</button>
          {res?.state === 'available' && <button className="big go" onClick={() => void forceUpdate()}>{t('updateNow')}</button>}
        </div>
        <div role="status" className="hint">
          {res?.state === 'latest' && <p>✓ {t('upToDate')}: {ver(res.latest.version, res.latest.build)}</p>}
          {res?.state === 'available' && (
            <>
              <p><b>{t('newVersion')}: {ver(res.latest.version, res.latest.build)}</b> · {fmt(res.latest.builtAt, lang)}</p>
              <ul>{res.latest.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </>
          )}
          {res?.state === 'offline' && <p>{t('checkOffline')}</p>}
        </div>
      </div>
      <div className="card">
        <h2>{t('whatsNew')}</h2>
        {__CHANGELOG__.slice(0, 3).map((c) => (
          <div key={c.version} className="rel">
            <b>{c.version}</b> <small>{c.date}</small>
            <ul>{c.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        ))}
      </div>
    </>
  )
}
