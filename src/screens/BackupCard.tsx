import { useRef, useState } from 'react'
import { getLastBackup, restoreBackup, saveBackupFile } from '../backup'
import { useLang } from '../i18n'

export function BackupCard() {
  const { t, lang } = useLang()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState(getLastBackup())

  const save = async () => {
    setBusy(true); setMsg('')
    try {
      const r = await saveBackupFile()
      if (r !== 'cancelled') setMsg(t(r === 'shared' ? 'backupShared' : 'backupDownloaded'))
      setLast(getLastBackup())
    } catch { setMsg(t('syncFail')) } finally { setBusy(false) }
  }
  const restore = async (f: File) => {
    setBusy(true); setMsg('')
    try {
      const r = await restoreBackup(f)
      setMsg(`${t('backupRestored')}: ${r.added} ${t('backupAdded')}, ${r.updated} ${t('backupUpdated')}, ${r.skipped} ${t('backupSkipped')}`)
    } catch { setMsg(t('backupBad')) } finally { setBusy(false) }
  }

  return (
    <div className="card">
      <h2>{t('backupTitle')}</h2>
      <p className="hint">{t('backupHint')}</p>
      <p className="hint">{t('backupLast')}: {last ? new Date(last).toLocaleString(lang) : t('backupNever')}</p>
      <div className="row">
        <button className="big go" disabled={busy} onClick={() => void save()}>{t('backupSave')}</button>
        <button className="ghost" disabled={busy} onClick={() => file.current?.click()}>{t('backupRestore')}</button>
        <input ref={file} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = '' }} />
      </div>
      {msg && <p className="hint" role="status">{msg}</p>}
    </div>
  )
}
