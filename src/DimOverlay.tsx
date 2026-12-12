import { useRef } from 'react'
import { useLang } from './i18n'
import { fmtDist, fmtDur } from './stats'

/**
 * Black screen for use while recording: the phone stays awake (screen wake lock) but the display is dark, which saves battery.
 * It must be held for a moment to close, so touches in a pocket do not wake it.
 */
export function DimOverlay({ elapsed, distance, onClose }: { elapsed: number; distance: number; onClose: () => void }) {
  const { t } = useLang()
  const timer = useRef<number | undefined>(undefined)
  const down = () => { timer.current = window.setTimeout(onClose, 900) }
  const up = () => window.clearTimeout(timer.current)
  return (
    <div className="dim" role="dialog" aria-label={t('dimTitle')} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}>
      <div className="dim-info"><b>{fmtDur(elapsed)}</b><span>{fmtDist(distance)}</span></div>
      <p>{t('dimHold')}</p>
    </div>
  )
}
