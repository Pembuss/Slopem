import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { useLang } from './i18n'
import { tracker } from './tracker'
import { applyUpdate, fetchLatest, initPwa } from './pwa'
import { Toast, type ToastData } from './Toast'
import { RecordScreen } from './screens/Record'
import { HistoryScreen } from './screens/History'
import { MapsScreen } from './screens/Maps'
import { SettingsScreen } from './screens/Settings'

type Tab = 'record' | 'history' | 'maps' | 'settings'
const ICON: Record<Tab, string> = { record: 'record', history: 'list', maps: 'map', settings: 'user' }

export function App() {
  const [tab, setTab] = useState<Tab>('record')
  const { t } = useLang()
  const [open, setOpen] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)
  useEffect(() => { void tracker.restore() }, [])
  useEffect(() => {
    initPwa(() => void fetchLatest().then((l) => setToast({ msg: l ? `${t('newVersionAvail')} ${l.version} (${t('build')} ${l.build})` : t('updateAvail'), sticky: true, action: { label: t('refresh'), run: applyUpdate } })))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="app">
      <main className={tab === 'record' ? 'flush' : ''}>
        {/* Record stays mounted so the map and GPS state survive tab switches */}
        <div className="fill" hidden={tab !== 'record'}><RecordScreen visible={tab === 'record'} notify={setToast} onSaved={(a) => { setOpen(a.id); setTab('history') }} /></div>
        {tab === 'history' && <HistoryScreen open={open} setOpen={setOpen} />}
        {tab === 'maps' && <MapsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>
      <Toast data={toast} onDone={() => setToast(null)} />
      <nav aria-label="Navigation">
        {(['record', 'history', 'maps', 'settings'] as Tab[]).map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); if (k === 'history') setOpen(null) }}>
            <Icon name={ICON[k]} /><small>{t(k)}</small>
          </button>
        ))}
      </nav>
    </div>
  )
}
