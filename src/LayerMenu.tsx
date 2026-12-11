import { useEffect, useState } from 'react'
import { useLang, type Key } from './i18n'
import { LAYER_KEYS, OVERLAY_KEYS, setLayerPref, useLayerPrefs } from './layerPrefs'
import { overlayLayerIds } from './maps'

const LABEL: Record<string, Key> = { roads: 'layRoads', trails: 'layTrails', hiking: 'layHiking', bike: 'layBike', pistes: 'layPistes', lifts: 'layLifts', green: 'layGreen', water: 'layWater', labels: 'layLabels' }

/** Round button on the map that opens a small panel with layer switches (remembered). */
export function LayerMenu() {
  const { t } = useLang()
  const prefs = useLayerPrefs()
  const [open, setOpen] = useState(false)
  const [have, setHave] = useState<Set<string>>(new Set())
  useEffect(() => { void overlayLayerIds().then(setHave) }, [])
  const keys = LAYER_KEYS.filter((k) => !OVERLAY_KEYS[k] || have.has(OVERLAY_KEYS[k]!))
  return (
    <div className="layer-menu">
      <button className="layer-btn" aria-label={t('layers')} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5" />
        </svg>
      </button>
      {open && (
        <div className="layer-panel" role="group" aria-label={t('layers')}>
          {keys.map((k) => (
            <label key={k} className="switch">
              <span>{t(LABEL[k])}</span>
              <input type="checkbox" checked={prefs[k]} onChange={(e) => setLayerPref(k, e.target.checked)} />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
