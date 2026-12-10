import { useEffect, useState } from 'react'
import { useOnline } from './hooks'
import { useLang } from './i18n'
import { tracker } from './tracker'
import { RecordScreen } from './screens/Record'
import { HistoryScreen } from './screens/History'
import { MapsScreen } from './screens/Maps'
import { SettingsScreen } from './screens/Settings'

type Tab = 'record' | 'history' | 'maps' | 'settings'
const ICON: Record<Tab, string> = { record: '●', history: '☰', maps: '🗺', settings: '⚙' }

export function App() {
  const [tab, setTab] = useState<Tab>('record')
  const { t } = useLang()
  const online = useOnline()
  useEffect(() => { void tracker.restore() }, [])
  return (
    <div className="app">
      <header>
        <b>{t('appName')}</b>
        <span className={online ? 'pill ok' : 'pill off'}>{online ? t('online') : t('offlineMode')}</span>
      </header>
      <main>
        {/* Record stays mounted so the map and GPS state survive tab switches */}
        <div hidden={tab !== 'record'}><RecordScreen visible={tab === 'record'} /></div>
        {tab === 'history' && <HistoryScreen />}
        {tab === 'maps' && <MapsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>
      <nav>
        {(['record', 'history', 'maps', 'settings'] as Tab[]).map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            <span>{ICON[k]}</span>{t(k)}
          </button>
        ))}
      </nav>
    </div>
  )
}
