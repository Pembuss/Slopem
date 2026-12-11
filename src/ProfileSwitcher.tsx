import { useTracker } from './hooks'
import { useLang } from './i18n'
import { setActive, useProfileState } from './profiles'

/** Chips for switching the active profile. Locked while a recording is running. */
export function ProfileSwitcher() {
  const { t } = useLang()
  const { profiles, active } = useProfileState()
  const tr = useTracker()
  const locked = tr.status !== 'idle'
  if (profiles.length < 2) return null
  return (
    <div className="seg scroll profile-chips" role="radiogroup" aria-label={t('profiles')}>
      {profiles.map((p) => (
        <button key={p.id} role="radio" aria-checked={active === p.id} className={active === p.id ? 'on' : ''} disabled={locked && active !== p.id} title={locked ? t('profileLocked') : undefined} onClick={() => setActive(p.id)}>
          <span className="avatar" style={{ background: p.color }} aria-hidden="true">{p.emoji}</span>{p.name}
        </button>
      ))}
    </div>
  )
}
