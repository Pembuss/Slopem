import { useState } from 'react'
import { useLang } from '../i18n'
import { checkForUpdate, forceUpdate, type CheckResult } from '../pwa'

const fmt = (iso: string, lang: string) => new Date(iso).toLocaleString(lang)

export function VersionCard() {
  const { t, lang } = useLang()
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<CheckResult | null>(null)

  const check = async () => { setBusy(true); setRes(null); setRes(await checkForUpdate(__APP_VERSION__)); setBusy(false) }

  return (
    <div className="card">
      <h2>{t('appVersion')}</h2>
      <p>{t('version')}: <b>{__APP_VERSION__}</b></p>
      <p className="hint">{t('builtAt')}: {fmt(__BUILD_TIME__, lang)}</p>
      <div className="row">
        <button className="ghost" disabled={busy} onClick={() => void check()}>{busy ? t('checking') : t('checkUpdate')}</button>
        {res?.state === 'available' && <button className="big go" onClick={() => void forceUpdate()}>{t('updateNow')}</button>}
      </div>
      <p className="hint" role="status">
        {res?.state === 'latest' && `✓ ${t('upToDate')} (${res.latest.version})`}
        {res?.state === 'available' && `${t('newVersion')}: ${res.latest.version} · ${fmt(res.latest.builtAt, lang)}`}
        {res?.state === 'offline' && t('checkOffline')}
      </p>
    </div>
  )
}
