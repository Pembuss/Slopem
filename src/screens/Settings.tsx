import { useEffect, useState } from 'react'
import { setLang, useLang } from '../i18n'
import { getAutoPause, setAutoPause } from '../prefs'
import { BackupCard } from './BackupCard'
import { VersionCard } from './VersionCard'
import { ProfilesCard } from './ProfilesCard'
import { supabase, syncAll, syncConfigured } from '../sync'

export function SettingsScreen() {
  const { t, lang } = useLang()
  const [user, setUser] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [auto, setAuto] = useState(getAutoPause())

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getUser().then(({ data }) => setUser(data.user?.email ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user.email ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true); setMsg('')
    try { setMsg((await fn()) || '') } catch (e) { setMsg((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <section>
      <h1 className="title">{t('settings')}</h1>
      <ProfilesCard />
      <BackupCard />
      <div className="card">
        <h3>{t('language')}</h3>
        <div className="seg">
          {(['sk', 'en'] as const).map((l) => <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
        </div>
      </div>
      <div className="card">
        <label className="check">
          <input type="checkbox" checked={auto} onChange={(e) => { setAuto(e.target.checked); setAutoPause(e.target.checked) }} />
          <span><b>{t('autoPause')}</b><small>{t('autoPauseHint')}</small></span>
        </label>
      </div>
      <div className="card">
        <h3>{t('installTitle')}</h3>
        <p className="hint">{t('installNote')}</p>
        <p>{t('installAndroid')}</p>
        <p>{t('installIos')}</p>
      </div>
      <div className="card">
        <h3>{t('account')}</h3>
        {!syncConfigured || !supabase ? <p className="hint">{t('syncOff')}</p> : user ? (
          <>
            <p>{user}</p>
            <div className="row">
              <button className="big go" disabled={busy} onClick={() => void run(async () => { const r = await syncAll(); return `${t('syncDone')}: ↑${r.pushed} ↓${r.pulled}` })}>{t('syncNow')}</button>
              <button className="ghost" onClick={() => void supabase!.auth.signOut()}>{t('signOut')}</button>
            </div>
          </>
        ) : (
          <>
            <input type="email" placeholder={t('email')} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <input type="password" placeholder={t('password')} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
            <div className="row">
              <button className="big go" disabled={busy} onClick={() => void run(async () => { const { error } = await supabase!.auth.signInWithPassword({ email, password: pw }); if (error) throw error })}>{t('signIn')}</button>
              <button className="ghost" disabled={busy} onClick={() => void run(async () => { const { error } = await supabase!.auth.signUp({ email, password: pw }); if (error) throw error; return 'OK – check email' })}>{t('signUp')}</button>
            </div>
          </>
        )}
        {msg && <p className="hint">{msg}</p>}
        <p className="hint">{t('privacyNote')}</p>
      </div>
      <VersionCard />
    </section>
  )
}
