import { useState } from 'react'
import { removeActivity, listActivities } from '../db'
import { useLang } from '../i18n'
import { useTracker } from '../hooks'
import { addProfile, EMOJIS, removeProfile, setActive, updateProfile, useProfileState } from '../profiles'

function Form({ initialName, initialEmoji, onSave, onCancel }: { initialName: string; initialEmoji: string; onSave: (name: string, emoji: string) => void; onCancel: () => void }) {
  const { t } = useLang()
  const [name, setName] = useState(initialName)
  const [emoji, setEmoji] = useState(initialEmoji)
  return (
    <div className="pform">
      <input aria-label={t('profileName')} placeholder={t('profileName')} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
      <div className="emojis" role="radiogroup">
        {EMOJIS.map((e) => <button key={e} role="radio" aria-checked={emoji === e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}
      </div>
      <div className="row">
        <button className="big go" disabled={!name.trim()} onClick={() => onSave(name, emoji)}>{t('save')}</button>
        <button className="ghost" onClick={onCancel}>{t('cancel')}</button>
      </div>
    </div>
  )
}

export function ProfilesCard() {
  const { t } = useLang()
  const { profiles, active } = useProfileState()
  const tr = useTracker()
  const locked = tr.status !== 'idle'
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [msg, setMsg] = useState('')

  const del = async (id: string) => {
    if (profiles.length <= 1) { setMsg(t('lastProfile')); return }
    if (!confirm(t('confirmDeleteProfile'))) return
    for (const a of await listActivities(id)) await removeActivity(a.id)
    removeProfile(id)
  }

  return (
    <div className="card">
      <h2>{t('profiles')}</h2>
      <p className="hint">{t('profileHint')}</p>
      {profiles.map((p) => (
        <div key={p.id} className={p.id === active ? 'prow on' : 'prow'}>
          {editing === p.id ? (
            <Form initialName={p.name} initialEmoji={p.emoji} onCancel={() => setEditing(null)} onSave={(name, emoji) => { updateProfile(p.id, { name, emoji }); setEditing(null) }} />
          ) : (
            <>
              <button className="pick" role="radio" aria-checked={p.id === active} disabled={locked && p.id !== active} onClick={() => setActive(p.id)} title={locked ? t('profileLocked') : undefined}>
                <span className="avatar big" style={{ background: p.color }} aria-hidden="true">{p.emoji}</span>
                <span className="grow"><b>{p.name}</b>{p.id === active && <small>{t('activeProfile')}</small>}</span>
              </button>
              <button className="ghost" onClick={() => setEditing(p.id)}>{t('edit')}</button>
              {profiles.length > 1 && <button className="ghost danger" onClick={() => void del(p.id)}>{t('delete')}</button>}
            </>
          )}
        </div>
      ))}
      {editing === 'new' ? (
        <Form initialName="" initialEmoji={EMOJIS[2]} onCancel={() => setEditing(null)} onSave={(name, emoji) => { addProfile(name, emoji); setEditing(null) }} />
      ) : (
        <button className="ghost" onClick={() => setEditing('new')} disabled={locked}>＋ {t('addProfile')}</button>
      )}
      {msg && <p className="err" role="status">{msg}</p>}
    </div>
  )
}
